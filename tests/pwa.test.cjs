const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup() {
  const events = {}, stores = new Map(), requests = [], fetches = [];
  let activeFetches = 0, maxActiveFetches = 0;
  let online = true, revision = 'first', unavailable = false;
  const self = { location: { href: 'https://example.test/tarot/sw.js' },
    clients: { claim: async () => {}, matchAll: async () => [] }, addEventListener(type, fn) { events[type] = fn; } };
  const caches = { async keys() { return [...stores.keys()]; }, async delete(name) { return stores.delete(name); }, async open(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return { async match(key) { return store.get(String(key))?.clone(); },
      async keys() { return [...store.keys()].map(url => new Request(url)); },
      async put(key, value) { store.set(String(key), value.clone()); },
      async addAll(list) {
        for (const request of list) {
          assert.ok(!decodeURI(request.url).includes('图片/'));
          store.set(request.url, new Response('core'));
        }
      } };
  } };
  vm.runInNewContext(fs.readFileSync('sw.js', 'utf8'), {
    self, caches, URL, Request, Response, Headers, TextEncoder, Uint8Array, setTimeout, clearTimeout,
    AbortController, crypto: require('node:crypto').webcrypto,
    importScripts() { self.PWA_ART = { '图片/card.png': 'optimized/card.webp?v=one' }; },
    async fetch(url, options = {}) {
      requests.push(String(url));
      fetches.push({url: String(url), cache: options.cache || ''});
      activeFetches++;
      maxActiveFetches = Math.max(maxActiveFetches, activeFetches);
      try {
        await new Promise(resolve => setTimeout(resolve, 0));
        if (!online) throw new Error('offline');
        if (unavailable) return new Response('unavailable', {status:503});
        const file = decodeURIComponent(new URL(String(url)).pathname.replace('/tarot/', ''));
        if (fs.existsSync(file) && fs.statSync(file).isFile()) {
          // Pages serves git blob bytes (LF); normalize like the release builder so
          // Windows CRLF checkouts don't diverge from what install actually fetches.
          let bytes = fs.readFileSync(file);
          if (/\.(html|js|css|json|svg)$/.test(file)) bytes = Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'));
          return new Response(bytes, {headers: {'Content-Type': /\.(html|js|css|json)$/.test(file) ? 'text/plain' : 'application/octet-stream'}});
        }
        return new Response(revision);
      } finally {
        activeFetches--;
      }
    }
  });
  async function lifecycle(type) {
    const waits = [];
    events[type]({ waitUntil(p) { waits.push(p); } });
    await Promise.all(waits);
  }
  async function request(path, destination = '') {
    const waits = []; let response;
    events.fetch({ request: { url: new URL(path, self.location.href).href, method: 'GET', destination },
      waitUntil(p) { waits.push(p); }, respondWith(p) { response = p; } });
    const result = await response;
    await Promise.all(waits);
    return result;
  }
  return { lifecycle, request, requests, fetches, stores, open(name) { return caches.open(name); },
    get maxActiveFetches() { return maxActiveFetches; },
    offline() { online = false; },
    update() { revision = 'second'; }, unavailable() { unavailable = true; },
    async pack(url, sha256, type = 'CACHE_ART') {
      const waits = []; let reply;
      events.message({ data:{type,url,sha256}, ports:[{postMessage(value) {reply=value;}}], waitUntil(p) {waits.push(p);} });
      await Promise.all(waits); return reply;
    },
    async batch(files) {
      const waits = []; let reply;
      events.message({ data:{type:'CHECK_ART_BATCH',files}, ports:[{postMessage(value) {reply=value;}}], waitUntil(p) {waits.push(p);} });
      await Promise.all(waits); return reply;
    } };
}
test('all precached files and optimized mappings exist on disk', () => {
  const source = fs.readFileSync('sw.js', 'utf8');
  const list = source.match(/const CORE = \[([\s\S]*?)\]/)[1];
  for (const match of list.matchAll(/'([^']+)'/g)) {
    assert.ok(fs.existsSync(match[1].split('?')[0]), match[1]);
  }
  const context = { self: {} };
  vm.runInNewContext(fs.readFileSync('pwa-art.js', 'utf8'), context);
  for (const [original, optimized] of Object.entries(context.self.PWA_ART)) {
    assert.ok(fs.existsSync(original), original);
    assert.ok(fs.existsSync(optimized.split('?')[0]), optimized);
  }

});
test('install precaches all four pages under repository scope without artwork', async () => {
  const app = setup(); await app.lifecycle('install'); await app.lifecycle('activate');
  app.offline();
  for (const page of ['reading_ios.html', 'manifest_ios.html', 'bird_ios.html', 'wish_ios.html', 'reading_catalog.js', 'reading_meanings.js', 'reading-data/waite.json']) {
    // Pages serves git blob bytes (LF); normalize the same way as the mock fetch.
    const expected = fs.readFileSync(page, 'utf8').replace(/\r\n/g, '\n');
    assert.equal(await (await app.request(page)).text(), expected);
  }
  for (const url of ['./', './index.html']) {
    const alias = await app.request(url);
    assert.equal(alias.status, 302);
    assert.equal(alias.headers.get('location'), 'https://example.test/tarot/reading_ios.html');
  }
});
test('visited optimized artwork survives offline and retry parameters', async () => {
  const app = setup();
  assert.equal(await (await app.request('图片/card.png', 'image')).text(), 'first');
  assert.ok(app.requests[0].endsWith('optimized/card.webp?v=one'));
  app.offline();
  assert.equal(await (await app.request('图片/card.png', 'image')).text(), 'first');
  assert.equal(await (await app.request('图片/card.png?card_retry=123', 'image')).text(), 'first');
});
test('one changed card refreshes without clearing any other card', async () => {
  const app = setup();
  await app.request('图片/card.png', 'image');
  await app.request('图片/other.webp', 'image');
  app.update();
  assert.equal(await (await app.request('图片/card.png', 'image')).text(), 'first');
  app.offline();
  assert.equal(await (await app.request('图片/card.png', 'image')).text(), 'second');
  assert.equal(await (await app.request('图片/other.webp', 'image')).text(), 'first');
});
test('manual retry retains cached artwork when the server returns an error', async () => {
  const app = setup();
  await app.request('图片/other.webp', 'image');
  app.unavailable();
  assert.equal(await (await app.request('图片/other.webp?card_retry=123', 'image')).text(), 'first');
});
test('optional pack reuses complete files offline and updates only changed files', async () => {
  const hash = value => require('node:crypto').createHash('sha256').update(value).digest('hex');
  const app = setup();
  assert.equal((await app.pack('图片/other.webp',hash('first'))).reused,false);
  const before = app.requests.length;
  app.offline();
  assert.equal((await app.pack('图片/other.webp',hash('first'))).reused,true);
  assert.equal(app.requests.length,before);
  assert.equal((await app.pack('图片/missing.webp',hash('first'))).ok,false);
});
test('checking a missing pack image makes no network request', async () => {
  const app = setup();
  const status = await app.pack('图片/missing.webp','a'.repeat(64),'CHECK_ART');
  assert.equal(status.ok,true);
  assert.equal(status.reused,false);
  assert.equal(app.requests.length,0);
});
test('batch artwork checks return reuse flags without network requests', async () => {
  const hash = value => require('node:crypto').createHash('sha256').update(value).digest('hex');
  const app = setup();
  await app.pack('图片/other.webp',hash('first'));
  const before = app.requests.length;
  const reply = await app.batch([
    {url:'图片/other.webp', sha256:hash('first')},
    {url:'图片/missing.webp', sha256:'a'.repeat(64)},
    {url:'图片/other.webp', sha256:'a'.repeat(64)}
  ]);
  assert.equal(reply.ok,true);
  assert.deepEqual(Array.from(reply.results, result => result.reused), [true, false, false]);
  assert.equal(app.requests.length,before);
  const invalid = await app.batch([{url:'https://elsewhere.test/x.webp', sha256:'a'.repeat(64)}]);
  assert.equal(invalid.results[0].ok,false);
});
test('optional pack rejects invalid paths and mismatched deployed artwork', async () => {
  const app = setup(), hash = 'a'.repeat(64);
  assert.equal((await app.pack('https://example.test/elsewhere/card.webp',hash)).ok,false);
  assert.equal(app.requests.length,0);
  assert.equal((await app.pack('图片/card.webp',hash)).ok,false);
  app.offline();
  assert.equal((await app.request('图片/card.webp','image')).status,504);
});
test('offline inventory matches current image hashes and includes every deck', () => {
  const groups = JSON.parse(fs.readFileSync('offline-library.json','utf8'));
  const decks = vm.runInNewContext(fs.readFileSync('decks.js','utf8') + '\nDECKS');
  assert.equal(groups.length,decks.length + 1 + 4 + 1);
  for (const deck of decks) {
    const group = groups.find(group => group.name === deck.name);
    assert.ok(group,deck.name);
    assert.equal(group.files.length,deck.cardCount + 1);
  }
  assert.equal(groups.find(group => group.id === 'theme-tarot').files.length,316);
  for (const group of groups) {
    assert.equal(group.bytes,group.files.reduce((total,file)=>total+file.bytes,0));
    for (const file of group.files) {
      const bytes = fs.readFileSync(file.url);
      assert.equal(bytes.length,file.bytes);
      assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),file.sha256);
    }
  }
});
test('install reuses unchanged files from the previous core cache and only fetches changed ones', async () => {
  const app = setup();
  const source = fs.readFileSync('sw.js', 'utf8');
  const tag = source.match(/const RELEASE_TAG = '([^']+)'/)[1];
  const hashes = JSON.parse(source.match(/const RELEASE_HASHES = (.*);/)[1]);
  const base = 'https://example.test/tarot/';
  const previousName = 'magiccat-/tarot/core-previous';
  const previous = await app.open(previousName);
  const oldHashes = {};
  for (const [path, hash] of Object.entries(hashes)) {
    const url = new URL(path, base).href;
    oldHashes[url] = path === 'pwa.js' ? 'f'.repeat(64) : hash;
    if (path !== 'pwa.js') await previous.put(url, new Response(fs.readFileSync(path.split('?')[0])));
  }
  await previous.put(new URL('__pwa_release__', base).href, new Response(JSON.stringify({hashes: oldHashes})));
  await app.lifecycle('install');
  assert.equal(app.requests.length, 1, 'only the changed file is fetched');
  assert.equal(app.requests[0], new URL('pwa.js', base).href);
  assert.equal(app.fetches[0].cache, 'no-cache');
  const core = await app.open('magiccat-/tarot/core-' + tag);
  assert.ok(await core.match(new URL('pwa.js', base).href));
  assert.ok(await core.match(new URL('magic_archive.js', base).href), 'unchanged file copied from previous cache');
  assert.ok(app.stores.has(previousName), 'previous cache is kept');
});
test('install fetches six to eight files at once with cache no-cache', async () => {
  const app = setup();
  await app.lifecycle('install');
  assert.ok(app.maxActiveFetches >= 6 && app.maxActiveFetches <= 8, `max concurrency ${app.maxActiveFetches}`);
  assert.ok(app.fetches.length >= 300);
  assert.ok(app.fetches.every(entry => entry.cache === 'no-cache'));
  const source = fs.readFileSync('sw.js', 'utf8');
  const install = source.slice(source.indexOf("self.addEventListener('install'"), source.indexOf("self.addEventListener('activate'"));
  assert.ok(install.includes('digestAndRebuild('), 'install hashes the response it will store');
  assert.ok(!install.includes('digest(response.clone())'), 'install does not read the body twice');
});
