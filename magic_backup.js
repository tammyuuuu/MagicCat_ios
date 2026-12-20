/* Whole-library backup helpers: an in-house, store-only ZIP reader/writer.
   No third-party code and no File System Access API (iOS Safari lacks both pickers). */
const MagicBackup = (() => {
  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder();
  const HASH_HEADER = 'X-MagicCat-Verified-SHA256';

  let crcTable;
  function crc32(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    if (!crcTable) {
      crcTable = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let value = i;
        for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
        crcTable[i] = value >>> 0;
      }
    }
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function toBytes(data) {
    if (data instanceof Uint8Array) return data;
    if (typeof data === 'string') return textEncoder.encode(data);
    return new Uint8Array(data);
  }

  // Store-only (method 0) ZIP. Entries keep their site-relative paths verbatim.
  function buildZip(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const dosTime = 0;
    const dosDate = 0x21; // 1980-01-01
    for (const entry of entries) {
      const name = textEncoder.encode(entry.name);
      const data = toBytes(entry.data);
      const crc = crc32(data);
      const local = new Uint8Array(30 + name.length);
      const localView = new DataView(local.buffer);
      localView.setUint32(0, 0x04034b50, true);
      localView.setUint16(4, 20, true);
      localView.setUint16(6, 0x0800, true); // UTF-8 file name
      localView.setUint16(8, 0, true); // store only
      localView.setUint16(10, dosTime, true);
      localView.setUint16(12, dosDate, true);
      localView.setUint32(14, crc, true);
      localView.setUint32(18, data.length, true);
      localView.setUint32(22, data.length, true);
      localView.setUint16(26, name.length, true);
      localView.setUint16(28, 0, true);
      local.set(name, 30);
      localParts.push(local, data);

      const central = new Uint8Array(46 + name.length);
      const centralView = new DataView(central.buffer);
      centralView.setUint32(0, 0x02014b50, true);
      centralView.setUint16(4, 20, true);
      centralView.setUint16(6, 20, true);
      centralView.setUint16(8, 0x0800, true);
      centralView.setUint16(10, 0, true);
      centralView.setUint16(12, dosTime, true);
      centralView.setUint16(14, dosDate, true);
      centralView.setUint32(16, crc, true);
      centralView.setUint32(20, data.length, true);
      centralView.setUint32(24, data.length, true);
      centralView.setUint16(28, name.length, true);
      centralView.setUint16(30, 0, true);
      centralView.setUint16(32, 0, true);
      centralView.setUint16(34, 0, true);
      centralView.setUint16(36, 0, true);
      centralView.setUint32(38, 0, true);
      centralView.setUint32(42, offset, true);
      central.set(name, 46);
      centralParts.push(central);
      offset += local.length + data.length;
    }
    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22);
    const endView = new DataView(end.buffer);
    endView.setUint32(0, 0x06054b50, true);
    endView.setUint16(4, 0, true);
    endView.setUint16(6, 0, true);
    endView.setUint16(8, entries.length, true);
    endView.setUint16(10, entries.length, true);
    endView.setUint32(12, centralSize, true);
    endView.setUint32(16, offset, true);
    endView.setUint16(20, 0, true);
    return new Blob([...localParts, ...centralParts, end], {type: 'application/zip'});
  }

  async function inflateRaw(data) {
    if (typeof DecompressionStream === 'undefined') throw new Error('此压缩包需要解压，请使用本应用导出的备份');
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  // Accepts our store-only archives and, when the runtime supports it, ordinary deflated ZIPs.
  async function unzip(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('不是有效的 ZIP 文件');
    const total = view.getUint16(eocd + 10, true);
    let cursor = view.getUint32(eocd + 16, true);
    if (cursor + 46 > bytes.length) throw new Error('ZIP 目录损坏');
    const result = new Map();
    for (let index = 0; index < total; index++) {
      if (view.getUint32(cursor, true) !== 0x02014b50) throw new Error('ZIP 目录损坏');
      const method = view.getUint16(cursor + 10, true);
      const size = view.getUint32(cursor + 20, true);
      const nameLength = view.getUint16(cursor + 28, true);
      const extraLength = view.getUint16(cursor + 30, true);
      const commentLength = view.getUint16(cursor + 32, true);
      const name = textDecoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
      const localOffset = view.getUint32(cursor + 42, true);
      if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('ZIP 文件头损坏');
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const start = localOffset + 30 + localNameLength + localExtraLength;
      let data = bytes.subarray(start, start + size);
      if (method === 8) data = await inflateRaw(data);
      else if (method !== 0) throw new Error('不支持的 ZIP 压缩方式');
      result.set(name, data);
      cursor += 46 + nameLength + extraLength + commentLength;
    }
    return result;
  }

  function cacheName() {
    return 'magiccat-' + new URL('./', document.baseURI).pathname + 'art-v1';
  }

  async function sha256Hex(data) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async function loadManifest() {
    const href = new URL('offline-library.json', document.baseURI).href;
    let response;
    try {
      response = await fetch(href);
      if (!response.ok) throw new Error('清单请求失败');
    } catch (_) {
      response = await caches.match(href);
    }
    if (!response || !response.ok) throw new Error('牌库清单暂时无法加载，请联网后重试');
    return response.json();
  }

  function contentType(name) {
    if (/\.webp$/i.test(name)) return 'image/webp';
    if (/\.svg$/i.test(name)) return 'image/svg+xml';
    if (/\.png$/i.test(name)) return 'image/png';
    if (/\.jpe?g$/i.test(name)) return 'image/jpeg';
    if (/\.json$/i.test(name)) return 'application/json';
    return 'application/octet-stream';
  }

  function backupFileName(date = new Date()) {
    const stamp = date.toISOString().replace(/\.\d+Z$/, '').replace(/[-:T]/g, '').replace(/(\d{8})(\d{6})/, '$1-$2');
    return '魔法猫完整备份-' + stamp + '.zip';
  }

  // Packs every fully downloaded group (verified against offline-library.json) plus the archive.
  async function exportPackage() {
    const groups = await loadManifest();
    const cache = await caches.open(cacheName());
    const files = [];
    const payloads = [];
    const exportedGroups = [];
    let totalBytes = 0;
    for (const group of groups) {
      const picked = [];
      let complete = true;
      for (const file of group.files) {
        const response = await cache.match(new URL(file.url, document.baseURI).href);
        if (!response || response.headers.get(HASH_HEADER) !== file.sha256) { complete = false; break; }
        const data = new Uint8Array(await response.arrayBuffer());
        if (data.length !== file.bytes || await sha256Hex(data) !== file.sha256) { complete = false; break; }
        picked.push({file, data});
      }
      if (!complete) continue;
      for (const {file, data} of picked) {
        files.push({url: file.url, sha256: file.sha256, bytes: file.bytes});
        payloads.push({name: file.url, data});
        totalBytes += data.length;
      }
      exportedGroups.push({id: group.id, name: group.name, fileCount: group.files.length});
    }
    if (!files.length) throw new Error('还没有已下载完成的牌组，请先下载后再导出完整备份');
    if (typeof MagicArchive === 'undefined') throw new Error('魔法档案模块尚未加载，请刷新页面后重试');
    const archive = await MagicArchive.backup();
    const meta = {
      format: 'magiccat-backup', version: 1, createdAt: new Date().toISOString(),
      groups: exportedGroups, files, archive
    };
    const entries = [{name: 'backup.json', data: textEncoder.encode(JSON.stringify(meta))}, ...payloads];
    const blob = buildZip(entries);
    const file = new File([blob], backupFileName(), {type: 'application/zip'});
    return {file, groups: exportedGroups.length, files: files.length, bytes: totalBytes};
  }

  // Restores only images that still exist in the current inventory with the same sha256.
  async function restorePackage(file) {
    let entries;
    try { entries = await unzip(await file.arrayBuffer()); }
    catch (error) { throw new Error('无法读取备份压缩包：' + error.message); }
    let raw = entries.get('backup.json');
    if (!raw) {
      for (const [name, data] of entries) if (/(^|\/)backup\.json$/.test(name)) { raw = data; break; }
    }
    if (!raw) throw new Error('备份中缺少 backup.json');
    let info;
    try { info = JSON.parse(textDecoder.decode(raw)); } catch { throw new Error('backup.json 无法解析'); }
    if (!info || info.format !== 'magiccat-backup' || info.version !== 1 || !Array.isArray(info.files)) {
      throw new Error('备份格式不受支持');
    }
    const groups = await loadManifest();
    const inventory = new Map();
    for (const group of groups) for (const item of group.files) inventory.set(item.url, item.sha256);
    const cache = await caches.open(cacheName());
    let restored = 0, skipped = 0;
    const total = info.files.length;
    for (const item of info.files) {
      const expected = item && typeof item.url === 'string' ? inventory.get(item.url) : null;
      const data = item && typeof item.url === 'string' ? entries.get(item.url) : null;
      if (!expected || expected !== item.sha256 || !data ||
          (typeof item.bytes === 'number' && item.bytes !== data.length) ||
          await sha256Hex(data) !== item.sha256) { skipped++; continue; }
      const headers = new Headers({'Content-Type': contentType(item.url), [HASH_HEADER]: item.sha256});
      await cache.put(new URL(item.url, document.baseURI).href, new Response(data, {headers}));
      restored++;
    }
    return {restored, total, skipped, archive: info.archive || null};
  }

  return {crc32, buildZip, unzip, exportPackage, restorePackage, backupFileName};
})();
