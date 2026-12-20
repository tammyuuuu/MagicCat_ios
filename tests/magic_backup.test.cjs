// Tests for the self-written store-only ZIP and the full (JSON archive + images) backup.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const nodeCrypto = require('node:crypto');
const { File } = require('node:buffer');

const ROOT = path.join(__dirname, '..');
const sha = value => nodeCrypto.createHash('sha256').update(value).digest('hex');

class MemoryCache {
  constructor() { this.map = new Map(); }
  key(value) { return typeof value === 'string' ? value : value.url; }
  async match(key) { return this.map.get(this.key(key))?.clone(); }
  async put(key, value) { this.map.set(this.key(key), value.clone()); }
  async keys() { return [...this.map.keys()].map(url => ({url})); }
  async delete(key) { return this.map.delete(this.key(key)); }
}

function boot(manifest, archive = {format: 'magiccat', version: 1, local: {}, player: null}) {
  const stores = new Map();
  const caches = {
    async open(name) { if (!stores.has(name)) stores.set(name, new MemoryCache()); return stores.get(name); },
    async match(url) { for (const cache of stores.values()) { const hit = await cache.match(url); if (hit) return hit; } return undefined; }
  };
  const context = {
    TextEncoder, TextDecoder, Blob, File, Response, Headers, URL, Uint8Array, DataView, Map, Set,
    crypto: nodeCrypto.webcrypto, DecompressionStream,
    document: {baseURI: 'https://example.test/tarot/reading_ios.html'},
    caches,
    fetch: async url => {
      if (String(url).includes('offline-library.json')) return new Response(JSON.stringify(manifest), {status: 200});
      throw new Error('unexpected fetch ' + url);
    },
    MagicArchive: {backup: async () => archive}
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'magic_backup.js'), 'utf8'), context);
  const MagicBackup = vm.runInContext('MagicBackup', context);
  return {context, caches, stores, MagicBackup, archive};
}

function groupOf(id, name, count) {
  const files = Array.from({length: count}, (_, i) => {
    const url = `图片/${name}/${i}.webp`;
    const data = Buffer.from(`backup-fixture:${name}:${i}`);
    return {url, bytes: data.length, sha256: sha(data), data};
  });
  return {id, name, files, bytes: files.reduce((sum, file) => sum + file.bytes, 0)};
}

async function putVerified(caches, file) {
  const cache = await caches.open('magiccat-/tarot/art-v1');
  await cache.put(new URL(file.url, 'https://example.test/tarot/reading_ios.html').href,
    new Response(file.data, {headers: {'X-MagicCat-Verified-SHA256': file.sha256}}));
}

test('store-only ZIP round-trips backup.json and Chinese relative image paths', async () => {
  const {MagicBackup} = boot([]);
  const entries = [
    {name: 'backup.json', data: new TextEncoder().encode('{"format":"magiccat-backup"}')},
    {name: '图片/维特塔罗/0.webp', data: new Uint8Array([0, 1, 2, 250, 255])}
  ];
  const blob = MagicBackup.buildZip(entries);
  const buffer = await blob.arrayBuffer();
  const view = new DataView(buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint16(6, true) & 0x0800, 0x0800, 'UTF-8 names flag');
  assert.equal(view.getUint16(8, true), 0, 'method 0 (store)');
  assert.equal(view.getUint32(18, true), entries[0].data.length);
  const back = await MagicBackup.unzip(buffer);
  assert.deepEqual([...back.keys()], ['backup.json', '图片/维特塔罗/0.webp']);
  assert.equal(new TextDecoder().decode(back.get('backup.json')), '{"format":"magiccat-backup"}');
  assert.deepEqual([...back.get('图片/维特塔罗/0.webp')], [0, 1, 2, 250, 255]);
});

test('exportPackage only includes fully downloaded groups and the required backup fields', async () => {
  const full = groupOf('full', '完整组', 3);
  const partial = groupOf('partial', '缺一张组', 3);
  const env = boot([full, partial]);
  for (const file of full.files) await putVerified(env.caches, file);
  await putVerified(env.caches, partial.files[0]);
  env.caches; // partial has only one of three files → must not be exported

  const result = await env.MagicBackup.exportPackage();
  assert.equal(result.groups, 1);
  assert.equal(result.files, 3);
  assert.match(result.file.name, /\.zip$/);
  const map = await env.MagicBackup.unzip(await result.file.arrayBuffer());
  const meta = JSON.parse(new TextDecoder().decode(map.get('backup.json')));
  assert.equal(meta.format, 'magiccat-backup');
  assert.equal(meta.version, 1);
  assert.ok(!Number.isNaN(Date.parse(meta.createdAt)));
  assert.deepEqual(meta.files, full.files.map(({url, sha256, bytes}) => ({url, sha256, bytes})));
  assert.deepEqual(meta.archive, env.archive);
  assert.ok(map.has('图片/完整组/0.webp'));
  assert.equal(map.has('图片/缺一张组/0.webp'), false);
  // No server compression for the payloads: local header method stays store-only.
  const view = new DataView(await result.file.arrayBuffer());
  assert.equal(view.getUint16(8, true), 0);
});

test('restorePackage verifies url+sha256 against the current inventory and keeps existing cache', async () => {
  const manifest = [groupOf('a', '测试甲', 2)];
  const files = manifest[0].files;
  const env = boot(manifest);
  const cache = await env.caches.open('magiccat-/tarot/art-v1');
  await cache.put('https://example.test/tarot/keep.webp', new Response('keep me'));

  const valid = files[0];
  const wrongHash = files[1];
  const unknown = {url: '图片/不存在/0.webp', sha256: 'a'.repeat(64), bytes: 3};
  const meta = {
    format: 'magiccat-backup', version: 1, createdAt: new Date().toISOString(),
    files: [valid, wrongHash, unknown], archive: {format: 'magiccat', version: 1}
  };
  const entries = [
    {name: 'backup.json', data: new TextEncoder().encode(JSON.stringify(meta))},
    {name: valid.url, data: valid.data},
    {name: wrongHash.url, data: new Uint8Array([1, 2, 3])},
    {name: unknown.url, data: new Uint8Array([1, 2, 3])}
  ];
  const zip = await env.MagicBackup.buildZip(entries).arrayBuffer();
  const file = new File([zip], 'backup.zip', {type: 'application/zip'});
  const result = await env.MagicBackup.restorePackage(file);
  assert.equal(result.restored, 1);
  assert.equal(result.total, 3);
  assert.equal(result.skipped, 2);

  const stored = await cache.match(new URL(valid.url, 'https://example.test/tarot/reading_ios.html').href);
  assert.equal(stored.headers.get('X-MagicCat-Verified-SHA256'), valid.sha256);
  assert.deepEqual([...new Uint8Array(await stored.arrayBuffer())], [...valid.data]);
  assert.equal(await (await cache.match('https://example.test/tarot/keep.webp')).text(), 'keep me', 'existing cache is not cleared');
  assert.equal(await cache.match(new URL(wrongHash.url, 'https://example.test/tarot/reading_ios.html').href), undefined);
});

test('restorePackage rejects a backup whose image data does not match its sha256', async () => {
  const manifest = [groupOf('a', '测试甲', 1)];
  const file = manifest[0].files[0];
  const env = boot(manifest);
  const meta = {format: 'magiccat-backup', version: 1, createdAt: new Date().toISOString(), files: [file]};
  const zip = await env.MagicBackup.buildZip([
    {name: 'backup.json', data: new TextEncoder().encode(JSON.stringify(meta))},
    {name: file.url, data: new TextEncoder().encode('tampered')}
  ]).arrayBuffer();
  const result = await env.MagicBackup.restorePackage(new File([zip], 'bad.zip'));
  assert.equal(result.restored, 0);
  assert.equal(result.skipped, 1);
  const cache = await env.caches.open('magiccat-/tarot/art-v1');
  assert.equal(await cache.match(new URL(file.url, 'https://example.test/tarot/reading_ios.html').href), undefined);
});

test('magic settings keeps only the full backup section and no legacy archive buttons', () => {
  const source = fs.readFileSync(path.join(ROOT, 'magic_archive_panel.js'), 'utf8');
  assert.ok(!source.includes('导出档案'));
  assert.ok(!source.includes('导入档案'));
  assert.ok(!source.includes("'魔法档案'"));
  assert.ok(source.includes('导出完整备份') && source.includes('从备份恢复'));
});

test('manifest (显化之境) magic settings skips the full backup block', () => {
  const source = fs.readFileSync(path.join(ROOT, 'magic_archive_panel.js'), 'utf8');
  assert.ok(source.includes("if (panel.matches('dialog#themeSheet')) return;"));
});
