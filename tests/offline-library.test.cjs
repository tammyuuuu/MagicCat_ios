// Behaviour tests for offline-library.js scheduling: shared pool, multiple groups,
// per-group pause and per-image retry/timeout that does not stop the rest of the group.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');

const ROOT = require('node:path').join(__dirname, '..');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');

class FakeElement {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.className = '';
    this.dataset = {};
    this.style = {};
    this.attributes = {};
    this.listeners = {};
    this.textContent = '';
    this.disabled = false;
    this.value = 0;
    this.max = 0;
    this.hidden = false;
    this.open = false;
    this.isConnected = true;
    this.type = '';
    this.onclick = null;
    this.onchange = null;
    this._html = '';
    this._desc = [];
  }
  append(...nodes) { for (const node of nodes) if (node && node.tagName) { node.parentNode = this; this.children.push(node); } }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  showModal() { this.open = true; }
  close() { this.open = false; }
  click() { if (this.onclick) return this.onclick(); }
  focus() {}
  querySelector(selector) { return this.all().find(node => matches(node, selector)) || null; }
  all() {
    const out = [];
    const walk = node => {
      for (const child of node.children) { out.push(child); walk(child); }
      for (const child of node._desc) out.push(child);
    };
    walk(this);
    return out;
  }
  set innerHTML(html) {
    this._html = html;
    this._desc = [];
    const re = /<(\w+)([^>]*)>/g;
    let match;
    while ((match = re.exec(html))) {
      const tag = match[1].toLowerCase();
      if (!['button', 'div', 'section', 'header', 'h2', 'h3', 'span', 'ol', 'li', 'p', 'small', 'input'].includes(tag)) continue;
      const node = new FakeElement(tag);
      node.className = (match[2].match(/class="([^"]*)"/) || [])[1] || '';
      const stop = html.indexOf('<', re.lastIndex);
      node.textContent = (stop < 0 ? html.slice(re.lastIndex) : html.slice(re.lastIndex, stop)).trim();
      this._desc.push(node);
    }
  }
  get innerHTML() { return this._html; }
}
function matches(node, selector) {
  if (selector.startsWith('.')) return node.className.split(/\s+/).includes(selector.slice(1));
  if (selector.startsWith('#')) return node.attributes.id === selector.slice(1) || node.id === selector.slice(1);
  return node.tagName.toLowerCase() === selector.toLowerCase();
}

class MemoryCache {
  constructor() { this.map = new Map(); }
  key(value) { return typeof value === 'string' ? value : value.url; }
  async match(key) { return this.map.get(this.key(key))?.clone(); }
  async put(key, value) { this.map.set(this.key(key), value.clone()); }
  async keys() { return [...this.map.keys()].map(url => ({url})); }
  async delete(key) { return this.map.delete(this.key(key)); }
}

function groupOf(id, name, count) {
  const files = Array.from({length: count}, (_, i) => {
    const url = `图片/${name}/${i}.webp`;
    const data = Buffer.from(`fixture:${name}:${i}`);
    const file = {url, bytes: data.length, sha256: sha(data)};
    Object.defineProperty(file, 'data', {value: data});
    return file;
  });
  return {id, name, files, bytes: files.reduce((sum, file) => sum + file.bytes, 0)};
}

function makeController() {
  const state = {
    ready: new Set(), attempts: new Map(), active: 0, maxActive: 0,
    rules: new Map(), timer: null
  };
  const relative = url => decodeURIComponent(new URL(url).pathname).replace(/^\/tarot\//, '');
  function reply(port, data, ms = 0) { setTimeout(() => port.postMessage(data), ms); }
  const controller = {
    postMessage(message, ports) {
      const port = ports[0];
      if (message.type === 'CHECK_ART_BATCH') {
        state.checkBatches = (state.checkBatches || 0) + 1;
        reply(port, {ok: true, results: message.files.map(file => ({ok: true, reused: state.ready.has(relative(file.url))}))});
        return;
      }
      const path = relative(message.url);
      if (message.type === 'CHECK_ART') {
        state.checkRequests = (state.checkRequests || 0) + 1;
        reply(port, state.ready.has(path) ? {ok: true, reused: true} : {ok: true, reused: false});
        return;
      }
      const attempt = (state.attempts.get(path) || 0) + 1;
      state.attempts.set(path, attempt);
      const rule = typeof state.rules.get(path) === 'function' ? state.rules.get(path)(attempt) : state.rules.get(path);
      if (rule === 'hang') return;
      state.active++;
      state.maxActive = Math.max(state.maxActive, state.active);
      const delay = rule?.delay ?? 4;
      setTimeout(() => {
        state.active--;
        if (rule === 'fail' || rule === 'bad' || (rule && rule.kind === 'fail')) return port.postMessage({ok: false, error: rule?.message || '网络错误'});
        state.ready.add(path);
        port.postMessage({ok: true, reused: false});
      }, delay);
    }
  };
  return {controller, state};
}

function boot(manifest, controller, serviceWorker = {}) {
  const fetchLog = [];
  const doc = {
    baseURI: 'https://example.test/tarot/reading_ios.html',
    body: new FakeElement('body'),
    createElement(tag) { return new FakeElement(tag); },
    querySelector(selector) { return doc._top.get(selector) || null; },
    _top: new Map()
  };
  const drawer = new FakeElement('div');
  doc._top.set('#drawerDeck', drawer);
  const stores = new Map();
  const caches = {
    async open(name) { if (!stores.has(name)) stores.set(name, new MemoryCache()); return stores.get(name); },
    async match(url) { for (const cache of stores.values()) { const hit = await cache.match(url); if (hit) return hit; } return undefined; }
  };
  const timers = { real: setTimeout };
  const scaledTimeout = (fn, ms) => setTimeout(fn, ms >= 30000 ? 30 : ms >= 8000 ? 300 : ms >= 3000 ? 50 : ms >= 300 ? 10 : ms);
  const context = {
    document: doc,
    window: {isSecureContext: true},
    navigator: {serviceWorker: Object.assign(serviceWorker, {controller}), storage: {persist: async () => true}, canShare: undefined, share: async () => {}},
    MessageChannel: class {
      constructor() {
        const self = this;
        this.port1 = {onmessage: null, close() {}, postMessage(data) { if (self.port1.onmessage) self.port1.onmessage({data}); }};
        this.port2 = {postMessage(data) { if (self.port1.onmessage) self.port1.onmessage({data}); }};
      }
    },
    URL, setTimeout: scaledTimeout, clearTimeout, fetch: async (url, options = {}) => {
      fetchLog.push({url: String(url), cache: options.cache || ''});
      if (String(url).includes('offline-library.json')) return new Response(JSON.stringify(manifest), {status: 200, headers: {'Content-Type': 'application/json'}});
      const file = manifest.flatMap(group => group.files).find(item => new URL(item.url, doc.baseURI).href === String(url));
      if (file?.data) return new Response(file.data, {status: 200, headers: {'Content-Type': 'application/octet-stream', 'X-Test-Cache': options.cache || ''}});
      throw new Error('unexpected fetch ' + url);
    },
    caches, crypto: crypto.webcrypto, TextEncoder, TextDecoder, Response, Headers, Blob
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(ROOT + '/offline-library.js', 'utf8'), context);
  const entry = drawer.children[0].children[0];
  const dialog = doc.body.children.find(node => node.tagName === 'DIALOG');
  const floating = doc.body.children.find(node => node.className.split(/\s+/).includes('offline-floating'));
  const rows = dialog.querySelector('.offline-decks');
  return {context, doc, dialog, rows, entry, floating, fetchLog};
}

async function waitFor(check, timeout = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await check()) return;
    await new Promise(resolve => setTimeout(resolve, 4));
  }
  throw new Error('condition timeout');
}
const buttonOf = row => row.children.find(node => node.tagName === 'BUTTON');
const statusOf = row => row.children[1];
const progressOf = row => row.children[2];

test('two groups share one pool with at most six in-flight image requests', async () => {
  const manifest = [groupOf('a', '测试甲', 18), groupOf('b', '测试乙', 16)];
  const {controller, state} = makeController();
  const {entry, rows, dialog} = boot(manifest, controller);
  await entry.onclick();
  await waitFor(() => rows.children.length === 2 && [...rows.children].every(row => /已完成 \d+\/\d+/.test(statusOf(row).textContent)));
  assert.ok(state.checkBatches > 0, 'the readiness scan uses batched CHECK_ART_BATCH messages');
  assert.equal(state.checkRequests || 0, 0, 'no per-image CHECK_ART round trips');
  const [a, b] = rows.children;
  buttonOf(a).click();
  buttonOf(b).click();
  await waitFor(() => buttonOf(a).textContent === '已下载' && buttonOf(b).textContent === '已下载', 5000);
  assert.equal(state.maxActive, 6, 'total in-flight cap is six across both groups');
  assert.equal(state.attempts.size, 34, 'both groups downloaded');
  assert.equal(progressOf(a).value, 18);
  assert.equal(progressOf(b).value, 16);
  assert.equal(buttonOf(a).textContent, '已下载');
  assert.equal(buttonOf(b).textContent, '已下载');
  assert.equal(dialog.querySelector('.offline-download-all').disabled, true);
});

test('the all-download button starts every unfinished group through the same pool', async () => {
  const manifest = [groupOf('a', '测试甲', 8), groupOf('b', '测试乙', 8), groupOf('c', '测试丙', 8)];
  const {controller, state} = makeController();
  const {entry, rows, dialog} = boot(manifest, controller);
  await entry.onclick();
  await waitFor(() => rows.children.length === 3 && [...rows.children].every(row => /已完成 \d+\/\d+/.test(statusOf(row).textContent)));
  dialog.querySelector('.offline-download-all').click();
  await waitFor(() => [...rows.children].every(row => buttonOf(row).textContent === '已下载'), 5000);
  assert.equal(state.maxActive, 6);
  assert.equal(state.attempts.size, 24);
});

test('a failed or timed-out image retries twice, is counted as failed, and the rest continue', async () => {
  const manifest = [groupOf('a', '测试甲', 6)];
  const {controller, state} = makeController();
  state.rules.set('图片/测试甲/1.webp', 'fail');
  state.rules.set('图片/测试甲/2.webp', 'hang');
  const {entry, rows} = boot(manifest, controller);
  await entry.onclick();
  await waitFor(() => rows.children.length === 1 && /已完成 \d+\/\d+/.test(statusOf(rows.children[0]).textContent));
  const row = rows.children[0];
  buttonOf(row).click();
  await waitFor(() => /完成 4\/6/.test(statusOf(row).textContent), 5000);
  assert.equal(state.attempts.get('图片/测试甲/1.webp'), 3, 'initial try plus two retries');
  assert.equal(state.attempts.get('图片/测试甲/2.webp'), 3, 'timed out image also retried twice');
  assert.equal(progressOf(row).value, 4);
  assert.match(statusOf(row).textContent, /完成 4\/6/);
  assert.match(statusOf(row).textContent, /失败 2/);
  assert.equal(buttonOf(row).textContent, '下载 / 补齐');
  assert.equal(buttonOf(row).disabled, false);
  assert.equal(state.ready.size, 4);
  // Clicking again only retries the missing images; confirmed files are not requested again.
  state.rules.set('图片/测试甲/1.webp', undefined);
  state.rules.set('图片/测试甲/2.webp', undefined);
  const before = state.attempts.get('图片/测试甲/0.webp');
  buttonOf(row).click();
  await waitFor(() => /已完成 6\/6/.test(statusOf(row).textContent), 5000);
  assert.equal(state.attempts.get('图片/测试甲/0.webp'), before, 'successful images are skipped on a later attempt');
  assert.equal(state.attempts.get('图片/测试甲/1.webp'), 4);
  assert.equal(buttonOf(row).textContent, '已下载');
});

test('a pending readiness scan never takes a download slot', async () => {
  // 300 files split into five 64-file CHECK_ART_BATCH buckets plus one more
  // from the second group: enough to fill all six shared slots when checks
  // and downloads share one pool.
  const manifest = [groupOf('a', '测试甲', 300), groupOf('b', '测试乙', 1)];
  const {controller, state} = makeController();
  const post = controller.postMessage.bind(controller);
  let batches = 0;
  controller.postMessage = (message, ports) => {
    if (message.type === 'CHECK_ART_BATCH') { batches++; return; } // leave the scan pending
    return post(message, ports);
  };
  const {entry, rows} = boot(manifest, controller);
  await entry.onclick();
  await waitFor(() => rows.children.length === 2 && batches >= 1);
  await new Promise(resolve => setTimeout(resolve, 10));
  const row = rows.children[0];
  buttonOf(row).click();
  await waitFor(() => state.active > 0, 40); // downloads start while the scan is still pending
  await waitFor(() => buttonOf(row).textContent === '已下载', 5000);
});

test('a failed attempt releases its slot during backoff so a queued image starts', async () => {
  const manifest = [groupOf('a', '测试甲', 7)];
  const {controller, state} = makeController();
  state.rules.set('图片/测试甲/0.webp', 'fail');
  for (let i = 1; i <= 5; i++) state.rules.set(`图片/测试甲/${i}.webp`, 'hang');
  const order = [];
  const post = controller.postMessage.bind(controller);
  controller.postMessage = (message, ports) => {
    if (message.type === 'CACHE_ART') order.push(message.url.split('/').pop());
    return post(message, ports);
  };
  const {entry, rows} = boot(manifest, controller);
  await entry.onclick();
  await waitFor(() => rows.children.length === 1 && /已完成 \d+\/\d+/.test(statusOf(rows.children[0]).textContent));
  const row = rows.children[0];
  buttonOf(row).click();
  await waitFor(() => /完成 1\/7/.test(statusOf(row).textContent), 5000);
  const firstAttempt = order.indexOf('0.webp');
  assert.ok(firstAttempt >= 0);
  assert.ok(order.indexOf('6.webp') > firstAttempt, 'the queued image was tried after the first attempt');
  assert.ok(order.indexOf('6.webp') < order.indexOf('0.webp', firstAttempt + 1),
    'the queued image starts before the failed image is retried (slot is free during backoff)');
  assert.equal(state.attempts.get('图片/测试甲/0.webp'), 3);
  assert.equal(state.attempts.get('图片/测试甲/6.webp'), 1);
  assert.equal(state.attempts.get('图片/测试甲/1.webp'), 3);
});

test('pausing one group and closing the dialog leaves another group running', async () => {
  const manifest = [groupOf('a', '测试甲', 20), groupOf('b', '测试乙', 20)];
  const {controller, state} = makeController();
  const {entry, rows, dialog} = boot(manifest, controller);
  await entry.onclick();
  await waitFor(() => rows.children.length === 2 && [...rows.children].every(row => /已完成 \d+\/\d+/.test(statusOf(row).textContent)));
  for (const rule of state.rules.keys()) state.rules.delete(rule);
  // Slow both groups down a little.
  state.rules = new Map();
  const [a, b] = rows.children;
  buttonOf(a).click();
  buttonOf(b).click();
  await waitFor(() => state.active >= 2);
  buttonOf(a).click(); // pause only group A
  assert.equal(buttonOf(a).textContent, '正在暂停…');
  dialog.querySelector('.offline-close').click(); // closing must not pause B
  await waitFor(() => buttonOf(b).textContent === '已下载', 5000);
  assert.equal(buttonOf(b).textContent, '已下载');
  assert.match(statusOf(a).textContent, /已暂停/);
  assert.ok(progressOf(a).value < 20);
  assert.equal(buttonOf(a).textContent, '继续下载');
  buttonOf(a).click();
  await waitFor(() => buttonOf(a).textContent === '已下载', 5000);
  assert.equal(progressOf(a).value, 20);
});

test('X collapse keeps downloading; the floating bar tracks progress and reopens without reset', async () => {
  const manifest = [groupOf('a', '测试甲', 12)];
  const {controller, state} = makeController();
  for (const file of manifest[0].files) state.rules.set(file.url, {delay: 20});
  const {entry, rows, dialog, floating} = boot(manifest, controller);
  assert.equal(floating.hidden, true, 'no task: no floating bar');
  await entry.onclick();
  await waitFor(() => rows.children.length === 1 && /已完成 \d+\/\d+/.test(statusOf(rows.children[0]).textContent));
  assert.equal(floating.hidden, true, 'dialog open: no floating bar');
  const row = rows.children[0];
  buttonOf(row).click();
  dialog.querySelector('.offline-close').click();
  assert.equal(dialog.open, false);
  assert.equal(floating.hidden, false);
  assert.equal(floating.textContent, '正在下载 1 组 · 已完成 0/12 · 查看');
  await waitFor(() => state.active > 0);
  assert.ok(state.active > 0, 'closing did not stop the download');
  await waitFor(() => progressOf(row).value > 0);
  await waitFor(() => floating.textContent.includes('已完成 ') && floating.textContent !== '正在下载 1 组 · 已完成 0/12 · 查看');
  assert.match(floating.textContent, /^正在下载 1 组 · 已完成 \d+\/12 · 查看$/);
  const before = progressOf(row).value;
  floating.click();
  assert.equal(dialog.open, true);
  assert.equal(floating.hidden, true);
  assert.equal(rows.children[0], row, 'reopening reused the deck row instead of rebuilding it');
  assert.equal(buttonOf(row).textContent, '暂停下载');
  assert.ok(progressOf(row).value >= before);
  await waitFor(() => buttonOf(row).textContent === '已下载', 5000);
  dialog.querySelector('.offline-close').click();
  assert.equal(floating.hidden, false);
  assert.equal(floating.textContent, '下载完成');
});

test('Escape and 收起并继续 only collapse; close button aria-label says downloads continue', async () => {
  const source = fs.readFileSync(ROOT + '/offline-library.js', 'utf8');
  assert.ok(source.includes('aria-label="收起（下载继续）"'));
  const manifest = [groupOf('a', '测试甲', 6)];
  const {controller, state} = makeController();
  for (const file of manifest[0].files) state.rules.set(file.url, {delay: 20});
  const {entry, rows, dialog, floating} = boot(manifest, controller);
  await entry.onclick();
  await waitFor(() => rows.children.length === 1 && /已完成 \d+\/\d+/.test(statusOf(rows.children[0]).textContent));
  const row = rows.children[0];
  buttonOf(row).click();
  assert.equal(dialog.open, true);
  let prevented = false;
  dialog.listeners.cancel[0]({preventDefault() { prevented = true; }});
  assert.equal(prevented, true);
  assert.equal(dialog.open, false, 'Escape collapses the dialog');
  assert.equal(floating.hidden, false);
  assert.match(floating.textContent, /^正在下载 1 组 · 已完成 \d+\/6 · 查看$/);
  await waitFor(() => state.active > 0);
  assert.ok(state.active > 0, 'Escape did not stop the download');
  floating.click();
  assert.equal(dialog.open, true);
  assert.equal(floating.hidden, true);
  dialog.querySelector('.offline-collapse').click();
  assert.equal(dialog.open, false);
  assert.equal(floating.hidden, false);
  await waitFor(() => buttonOf(row).textContent === '已下载', 5000);
  assert.equal(floating.textContent, '下载完成');
});

test('without a controller the local Cache API result shows immediately without 正在安装 wait', async () => {
  const manifest = [groupOf('a', '测试甲', 4)];
  const {controller, state} = makeController();
  const {entry, rows} = boot(manifest, null);
  await entry.onclick();
  const row = rows.children[0];
  await waitFor(() => /已完成 0\/4/.test(statusOf(row).textContent));
  assert.equal(statusOf(row).textContent.includes('正在安装'), false);
  assert.equal(state.checkBatches || 0, 0);
});

test('download goes through the worker; there is no page Cache API fallback', async () => {
  const manifest = [groupOf('a', '测试甲', 4)];
  const {controller, state} = makeController();
  const registration = {active: controller};
  const serviceWorker = {
    controller: null,
    getRegistration: async () => registration,
    register: async () => registration,
    ready: new Promise(() => {})
  };
  const env = boot(manifest, null, serviceWorker);
  await env.entry.onclick();
  await waitFor(() => env.rows.children.length === 1);
  const row = env.rows.children[0];
  buttonOf(row).click();
  await waitFor(() => buttonOf(row).textContent === '已下载', 3000);
  assert.equal(progressOf(row).value, 4);
  assert.equal(state.attempts.size, 4, 'every image is cached through the worker message channel');
  assert.ok(!env.fetchLog.some(entry => entry.cache === 'no-cache' && /\.webp/.test(entry.url)),
    'no page-level image download fallback');
});

test('cached bytes without a worker are not claimed as 已下载', async () => {
  const manifest = [groupOf('a', '测试甲', 3)];
  const serviceWorker = {
    controller: null,
    getRegistration: async () => null,
    register: async () => ({active: null}),
    ready: new Promise(() => {})
  };
  const env = boot(manifest, null, serviceWorker);
  const cache = await env.context.caches.open('magiccat-/tarot/art-v1');
  for (const file of manifest[0].files) {
    await cache.put(new URL(file.url, 'https://example.test/tarot/reading_ios.html').href,
      new Response(file.data, {headers: {'X-MagicCat-Verified-SHA256': file.sha256}}));
  }
  await env.entry.onclick();
  const row = env.rows.children[0];
  await waitFor(() => /已完成 0\/3/.test(statusOf(row).textContent));
  assert.equal(buttonOf(row).textContent, '下载 / 补齐');
  assert.equal(progressOf(row).value, 0);
  assert.equal(statusOf(row).textContent.includes('正在安装'), false);
});

test('reopening the dialog rechecks non-running decks without rebuilding rows', async () => {
  const manifest = [groupOf('a', '测试甲', 3)];
  const {controller, state} = makeController();
  const env = boot(manifest, controller);
  await env.entry.onclick();
  await waitFor(() => env.rows.children.length === 1 && /已完成 0\/3/.test(statusOf(env.rows.children[0]).textContent));
  const row = env.rows.children[0];
  for (const file of manifest[0].files) state.ready.add(file.url);
  env.dialog.querySelector('.offline-close').click();
  assert.equal(env.dialog.open, false);
  await env.entry.onclick();
  await waitFor(() => /已完成 3\/3/.test(statusOf(row).textContent));
  assert.equal(env.rows.children[0], row, 'row was not rebuilt');
  assert.equal(buttonOf(row).textContent, '已下载');
});

test('reopening picks up the controller scan once a controller becomes active', async () => {
  const manifest = [groupOf('a', '测试甲', 3)];
  const {controller, state} = makeController();
  const registration = {active: null};
  const serviceWorker = {
    controller: null,
    getRegistration: async () => null,
    register: async () => registration,
    ready: new Promise(() => {})
  };
  const env = boot(manifest, null, serviceWorker);
  await env.entry.onclick();
  const row = env.rows.children[0];
  await waitFor(() => /已完成 0\/3/.test(statusOf(row).textContent));
  assert.equal(state.checkBatches || 0, 0);
  for (const file of manifest[0].files) state.ready.add(file.url);
  registration.active = controller;
  serviceWorker.controller = controller;
  env.dialog.querySelector('.offline-close').click();
  await env.entry.onclick();
  await waitFor(() => /已完成 3\/3/.test(statusOf(row).textContent));
  assert.equal(env.rows.children[0], row, 'row was not rebuilt');
  assert.ok(state.checkBatches > 0);
});

test('offline list is read from the local cache first without waiting on the network', async () => {
  const manifest = [groupOf('a', '测试甲', 2)];
  const {controller} = makeController();
  const env = boot(manifest, controller);
  const cache = await env.context.caches.open('cached-list');
  await cache.put(new URL('offline-library.json', 'https://example.test/tarot/reading_ios.html').href,
    new Response(JSON.stringify(manifest), {headers: {'Content-Type': 'application/json'}}));
  env.context.fetch = async () => { throw new Error('network should not be needed'); };
  await env.entry.onclick();
  const row = env.rows.children[0];
  assert.ok(row);
  assert.equal(row.children[0].textContent, '测试甲');
});

test('core gate surfaces the install failure reason and disables downloads without a controller', async () => {
  const manifest = [groupOf('a', '测试甲', 2)];
  const serviceWorker = {
    controller: null,
    getRegistration: async () => null,
    register: async () => ({active: null}),
    ready: new Promise(() => {})
  };
  const env = boot(manifest, null, serviceWorker);
  const cache = await env.context.caches.open('magiccat-/tarot/client-versions-v1');
  const key = new URL('__pwa_install_error__/latest', 'https://example.test/tarot/reading_ios.html').href;
  await cache.put(key, new Response('发布资源不完整：offline-library.js'));
  await env.entry.onclick();
  const gate = env.dialog.querySelector('.offline-core-gate');
  const reason = env.dialog.querySelector('.offline-core-reason');
  await waitFor(() => gate.hidden === false && /安装失败/.test(reason.textContent) && buttonOf(env.rows.children[0]).disabled === true);
  assert.match(reason.textContent, /发布资源不完整：offline-library\.js/);
  assert.equal(env.dialog.querySelector('.offline-download-all').disabled, true);
  assert.match(statusOf(env.rows.children[0]).textContent, /已完成 0\/2/, 'row status is not overwritten by the gate');
});

test('active worker ignores a stale install error and the recheck button re-enables downloads', async () => {
  const manifest = [groupOf('a', '测试甲', 2)];
  const {controller, state} = makeController();
  const registration = {active: null};
  const serviceWorker = {
    controller: null,
    getRegistration: async () => registration,
    register: async () => registration,
    ready: new Promise(() => {})
  };
  const env = boot(manifest, null, serviceWorker);
  const cache = await env.context.caches.open('magiccat-/tarot/client-versions-v1');
  const key = new URL('__pwa_install_error__/latest', 'https://example.test/tarot/reading_ios.html').href;
  await cache.put(key, new Response('过期的失败原因'));
  await env.entry.onclick();
  const gate = env.dialog.querySelector('.offline-core-gate');
  const reason = env.dialog.querySelector('.offline-core-reason');
  await waitFor(() => gate.hidden === false && /安装失败/.test(reason.textContent) && buttonOf(env.rows.children[0]).disabled === true);
  // A later install succeeded: active appears, stale error must be ignored.
  registration.active = controller;
  serviceWorker.controller = controller;
  const recheck = env.dialog.querySelector('.offline-core-recheck');
  await recheck.click();
  await waitFor(() => gate.hidden === true);
  assert.equal(reason.textContent, '');
  assert.equal(buttonOf(env.rows.children[0]).disabled, false);
  buttonOf(env.rows.children[0]).click();
  await waitFor(() => buttonOf(env.rows.children[0]).textContent === '已下载', 3000);
  assert.equal(state.attempts.size, 2, 'download proceeds through the active worker after recheck');
});

test('active worker with a slow install still allows download and shows 核心安装中（可先下载）', async () => {
  const manifest = [groupOf('a', '测试甲', 2)];
  const {controller, state} = makeController();
  const registration = {active: controller, installing: {state: 'installing'}};
  const serviceWorker = {
    controller: null,
    getRegistration: async () => registration,
    register: async () => registration,
    ready: new Promise(() => {})
  };
  const env = boot(manifest, null, serviceWorker);
  await env.entry.onclick();
  const gate = env.dialog.querySelector('.offline-core-gate');
  const reason = env.dialog.querySelector('.offline-core-reason');
  await waitFor(() => gate.hidden === false && /核心安装中（可先下载）/.test(reason.textContent));
  assert.equal(buttonOf(env.rows.children[0]).disabled, false, 'download stays enabled during install');
  assert.equal(env.dialog.querySelector('.offline-download-all').disabled, false);
  buttonOf(env.rows.children[0]).click();
  await waitFor(() => buttonOf(env.rows.children[0]).textContent === '已下载', 3000);
  assert.equal(state.attempts.size, 2, 'download proceeds through active without waiting for install');
});

test('only installing with no active disables download and explains 核心首次安装中', async () => {
  const manifest = [groupOf('a', '测试甲', 2)];
  const registration = {active: null, installing: {state: 'installing'}};
  const serviceWorker = {
    controller: null,
    getRegistration: async () => registration,
    register: async () => registration,
    ready: new Promise(() => {})
  };
  const env = boot(manifest, null, serviceWorker);
  await env.entry.onclick();
  const gate = env.dialog.querySelector('.offline-core-gate');
  const reason = env.dialog.querySelector('.offline-core-reason');
  await waitFor(() => gate.hidden === false && /核心首次安装中/.test(reason.textContent) && buttonOf(env.rows.children[0]).disabled === true);
  assert.match(reason.textContent, /无 active 不可下载/);
  assert.equal(env.dialog.querySelector('.offline-download-all').disabled, true);
});
