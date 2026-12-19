const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium, webkit, devices} = require(require.resolve('playwright', {
  paths: [__dirname, 'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'],
}));

const output = 'output/magic-archive';
const root = path.resolve(__dirname, '..');
const mime = {'.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.json': 'application/json'};
const server = http.createServer((request, response) => {
  const file = path.join(root, decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {'Content-Type': mime[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});

async function run() {
  const useEdge = process.env.MAGIC_ARCHIVE_BROWSER === 'edge';
  const browser = await (useEdge ? chromium.launch({channel: 'msedge'}) : webkit.launch());
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  fs.mkdirSync(output, {recursive: true});
  try {
    const context = await browser.newContext({...devices['iPhone 15'], viewport: {width: 393, height: 852},
      acceptDownloads: true, reducedMotion: 'reduce'});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const click = name => page.getByRole('button', {name, exact: true}).click();
    const shot = async name => {
      await page.waitForTimeout(250);
      await page.screenshot({path: output + '/' + (useEdge ? 'edge-' : '') + name + '.png', scale: 'css'});
    };
    const archive = () => page.evaluate(() => MagicArchive.backup());
    const upload = file => page.locator('.magic-archive input').setInputFiles({
      name: '魔法档案.json', mimeType: 'application/json', buffer: Buffer.isBuffer(file) ? file : Buffer.from(JSON.stringify(file))
    });
    const apply = async name => {
      page.once('dialog', dialog => dialog.accept());
      try { await Promise.all([page.waitForEvent('load', {timeout: 8000}), click(name)]); }
      catch (error) {
        console.error(await page.locator('.magic-review').textContent());
        throw error;
      }
    };

    await page.goto(base + '/reading_ios.html');
    await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true),
      new Promise((_, reject) => setTimeout(() => reject(new Error('未安装 PWA 工作线程')), 45000))]));
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
    if (useEdge) assert(controlled, 'Expected an active service worker controller');
    const cacheHasArchive = await page.evaluate(() => caches.match(new URL('magic_archive.js', location.href).href).then(Boolean));
    assert(cacheHasArchive, 'Expected the archive script in the release cache');
    await page.addScriptTag({url: base + '/ling_calendar.js'});
    const source = await page.evaluate(async () => {
      placeCardWithFlip({id: 'sample-card', name: '验收塔罗牌', number: '1'}, 0, 100, 120, true);
      placedCards[0].classList.add('revealed');
      const rows = {
        magiccat_records: [{id: 'spread-1', question: '验收牌阵', spread: captureSpread()},
          {id: 'dice-1', question: '验收骰子', dice: {astro: {house: 1}}, ts: 123}],
        xuanniao_records: [{full: '验收旧卦', time: 123}, {full: '验收六爻', time: 124, lines: [6, 7, 8, 9, 7, 8]}],
        manifest_records: [{id: 'manifest-1', title: '验收愿望'}],
        manifest_wish_practices_v1: [{id: 'draft-1'}],
        manifest_hidden_wishes_v1: ['removed-1'],
        manifest_xinnian_v1: {affirmations: [{id: 'affirmation-1'}]},
        manifest_xinjing_v1: {sats: [{id: 'sats-1'}]},
        manifest_abundance_longterm_v2: {version: 2, values: ['旧丰盛']},
        manifest_abundance_v1: {values: ['旧版原型']},
        manifest_layouts_v1: [{id: 'layout-1'}],
        magiccat_sanctum: [{id: 'sanctum-1'}],
        magiccat_reading_wallpapers: {mystic: 'default'},
        magiccat_candle_room_v1: {slots: [null, null, null], entries: []},
        'magiccat_amber_history_v1:sample': {id: 'sample'},
        'magiccat_noir_history_v1:sample': {id: 'sample'},
        zhudao_ting_wishes_v1: [{id: 'wish-1', status: 'active', ritual: 'paper', traces: [{text: '验收行愿'}]}],
        qinglong_flower_harvests_v1: [{at: 123, variety: 'pink'}],
      };
      for (const [key, value] of Object.entries(rows)) localStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem('magicbird_theme', 'paper');
      localStorage.setItem('xuanniao_sound', '0');
      localStorage.setItem('outside_archive', 'preserve');
      const player = await MagicStore.read();
      await MagicStore.apply({mode: 'measure', pillars: '庚辰 戊寅 丁酉 甲辰'}, player.meta.revision);
      await (await caches.open('magiccat-test-offline-sentinel')).put('sentinel', new Response('offline'));
      return MagicArchive.backup();
    });
    assert.equal(source.player.natal.length, 1);
    assert.equal(Object.keys(source.local).length >= 19, true);
    assert.equal(source.local.outside_archive, undefined);

    await page.goto(base + '/reading_ios.html');
    await click('魔法设置');
    await page.locator('.wallpaper-section').waitFor();
    assert(await page.locator('#themeSheet > :last-child').evaluate(node => node.matches('.magic-archive')));
    await page.waitForFunction(() => [...document.querySelectorAll('.wallpaper-option img')].every(img => img.naturalWidth));
    await click('魔法设置');
    await page.reload();
    await context.setOffline(true);
    await click('魔法设置');
    for (const theme of ['noir', 'parchment', 'dopamine', 'mystic']) {
      await page.locator('#themeSheet [data-theme="' + theme + '"]').click();
      assert(await page.getByRole('button', {name: '导出档案', exact: true}).isVisible());
    }
    await shot('01-magiccat-settings');
    await click('导出档案');
    await shot('02-export');
    const download = page.waitForEvent('download');
    await click('保存到文件');
    const saved = await download;
    assert.match(saved.suggestedFilename(), /^魔法档案-v1-.*\.json$/);
    const bytes = await fs.promises.readFile(await saved.path());
    const expected = JSON.parse(bytes);
    assert.equal(expected.local.xuanniao_records, source.local.xuanniao_records);
    assert.deepEqual(expected.player, source.player);

    // This Windows WebKit runner errors on a new origin navigation with its offline flag set,
    // even when a worker has a verified response. Edge exercises the offline page reloads.
    if (!useEdge) await context.setOffline(false);
    await page.goto(base + '/bird_ios.html?aspect=jade');
    for (const theme of ['rouge', 'paper', 'apricot', 'jade']) {
      await click('魔法设置');
      await page.locator('#birdPalette [data-palette="' + theme + '"]').click();
      assert.equal(await page.locator('html').getAttribute('data-bird-theme'), theme);
    }
    await click('魔法设置');
    await shot('03-xuanniao-settings');
    await page.evaluate(() => {
      localStorage.removeItem('xuanniao_records');
      localStorage.setItem('qinglong_grass_watering_v1', '7');
    });
    await upload(bytes);
    await page.getByRole('heading', {name: '预览导入档案'}).waitFor();
    await shot('04-import-preview');
    page.once('dialog', dialog => dialog.dismiss());
    await click('完整恢复');
    assert.equal((await archive()).local.xuanniao_records, undefined);
    await apply('合并导入');
    assert.equal((await archive()).local.xuanniao_records, expected.local.xuanniao_records);
    assert.equal((await archive()).local.magicbird_theme, 'jade');
    const idempotent = await page.evaluate(async incoming => {
      const before = await MagicArchive.backup();
      return MagicArchive.restore(incoming, 'merge', before);
    }, expected);
    assert.equal(idempotent, false);

    await page.evaluate(async () => {
      const player = await MagicStore.read();
      await MagicStore.apply({mode: 'equip', roots: []}, player.meta.revision);
    });
    await click('魔法设置');
    await upload(bytes);
    await page.getByRole('heading', {name: '预览导入档案'}).waitFor();
    await apply('完整恢复');
    assert.equal(new URL(page.url()).search, '');
    const afterRestore = await archive();
    assert.deepEqual(afterRestore.local, expected.local);
    assert(afterRestore.player.meta.revision > expected.player.meta.revision);
    afterRestore.player.meta.revision = expected.player.meta.revision;
    assert.deepEqual(afterRestore.player, expected.player);
    assert.equal(await page.evaluate(() => localStorage.outside_archive), 'preserve');
    assert.equal(await page.evaluate(() => caches.has('magiccat-test-offline-sentinel')), true);

    const outcomes = await page.evaluate(async () => {
      const before = await MagicArchive.backup();
      const candidate = structuredClone(before);
      candidate.local.magicbird_theme = 'jade';
      candidate.local.xuanniao_sound = '1';
      candidate.player.equipped = [];
      const original = Storage.prototype.setItem;
      let writes = 0, failed = false, stale = false;
      Storage.prototype.setItem = function (key, value) {
        if (++writes === 2) throw new DOMException('test quota', 'QuotaExceededError');
        return original.call(this, key, value);
      };
      try { await MagicArchive.restore(candidate, 'replace', before); }
      catch (e) { failed = e.name === 'QuotaExceededError'; }
      finally { Storage.prototype.setItem = original; }
      const after = await MagicArchive.backup();
      localStorage.setItem('xuanniao_sound', '1');
      try { await MagicArchive.restore(candidate, 'replace', before); }
      catch (e) { stale = e.message.includes('已有变化'); }
      return {failed, stale, after, before};
    });
    assert.equal(outcomes.failed, true);
    assert.equal(outcomes.stale, true);
    assert.deepEqual(outcomes.after, outcomes.before);

    // Simulate interruption after the legacy change, before the journal deletion committed.
    await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('magicbird_cultivation', 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise((resolve, reject) => {
        const tx = db.transaction('meta', 'readwrite');
        tx.objectStore('meta').put({rows: [['xuanniao_sound', '1', '0']]}, 'magic-archive:pending-v1');
        tx.oncomplete = resolve;
        tx.onabort = reject;
      });
      db.close();
      localStorage.setItem('xuanniao_sound', '0');
    });
    assert.equal((await archive()).local.xuanniao_sound, '1');
    await click('魔法设置');
    await upload({...expected, local: {...expected.local, xuanniao_sound: '1'}});
    await page.getByRole('heading', {name: '档案操作失败'}).waitFor();
    assert.match(await page.locator('.magic-review').innerText(), /校验失败/);
    await page.locator('.magic-review > button').click();
    await upload({...expected, version: 999});
    await page.getByRole('heading', {name: '档案操作失败'}).waitFor();
    assert.match(await page.locator('.magic-review').innerText(), /版本暂不支持/);
    await page.locator('.magic-review > button').click();
    await upload({format: 'magiccat', version: 0, local: {xuanniao_sound: '0'}});
    await page.getByRole('heading', {name: '预览导入档案'}).waitFor();
    assert.match(await page.locator('.magic-review').innerText(), /未包含/);
    assert.deepEqual(errors, []);
    console.log(`PASS ${useEdge ? 'Edge' : 'WebKit'} ${browser.version()}: offline download, cross-page upload, cancel, merge, replace, rollback, stale snapshot and version checks`);
    console.log('Cross-page navigation: ' + (useEdge ? 'offline' : 'online, worker precache verified separately'));
    console.log('Archive script found in browser CacheStorage: ' + cacheHasArchive);
  } finally {
    await browser.close();
    server.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
