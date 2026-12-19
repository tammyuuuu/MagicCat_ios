// Serve the previous release and the working tree at the same URL and update a real worker.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require(require.resolve('playwright', {
  paths: [__dirname, 'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'],
}));

const root = path.resolve(__dirname, '..');
const subpath = '/MagicCat_ios/';
const previous = process.env.PWA_PREVIOUS_RELEASE || '7351cba';
const liveBase = process.env.PWA_LIVE_UPGRADE_URL;
const liveTag = process.env.PWA_LIVE_RELEASE_TAG;
const changed = execFileSync('git', ['diff', '--name-only', '-z', previous], {cwd: root, encoding: 'utf8'}).split('\0').filter(Boolean);
const previousFiles = new Map();
for (const name of changed) {
  try {
    previousFiles.set(name, execFileSync('git', ['show', previous + ':' + name], {cwd: root, stdio: ['ignore', 'pipe', 'ignore']}));
  } catch {
    previousFiles.set(name, null);
  }
}
const mime = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp'};

async function run() {
  let upgraded = false;
  const artRequests = [];
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    if (!url.pathname.startsWith(subpath)) { response.writeHead(404).end(); return; }
    const name = decodeURIComponent(url.pathname.slice(subpath.length)) || 'index.html';
    const file = path.resolve(root, name);
    if (!file.startsWith(root + path.sep)) { response.writeHead(404).end(); return; }
    const body = !upgraded && previousFiles.has(name)
      ? previousFiles.get(name)
      : fs.existsSync(file) && fs.statSync(file).isFile() ? fs.readFileSync(file) : null;
    if (!body) { response.writeHead(404).end(); return; }
    if (name.startsWith('图片/维特塔罗/')) artRequests.push(name);
    const type = mime[path.extname(file)] || 'application/octet-stream';
    response.writeHead(200, {'Content-Type': type === 'image/webp' ? type : type + '; charset=utf-8', 'Cache-Control': 'no-store'}).end(body);
  });
  if (!liveBase) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = liveBase || `http://127.0.0.1:${server.address().port}${subpath}`;
  let browser;
  try {
    browser = await chromium.launch({channel: 'msedge', args: ['--no-proxy-server']});
    const context = await browser.newContext({viewport: {width: 393, height: 852}, hasTouch: true, isMobile: true});
    if (liveBase) context.on('request', request => {
      if (request.serviceWorker() && decodeURIComponent(request.url()).includes('/图片/维特塔罗/')) {
        artRequests.push(request.url());
      }
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    if (liveBase) {
      page.on('console', message => {
        if (message.type() === 'error' || message.type() === 'warning') console.error(message.text());
      });
    }
    const snapshot = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key])=>key!=='magiccat:last-visit').sort()));
    const identity = () => page.evaluate(async () => {
      const url = document.querySelector('link[rel=manifest]').href;
      const manifest = await (await fetch(url)).json();
      const resolve = value => new URL(value, url).href;
      return {id: resolve(manifest.id || manifest.start_url), start: resolve(manifest.start_url),
        scope: resolve(manifest.scope), display: manifest.display, worker: navigator.serviceWorker.controller.scriptURL};
    });
    await page.goto(base);
    await page.waitForURL(base + 'reading_ios.html');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined,
      {timeout: liveBase ? 90000 : 30000});
    const installed = await identity();
    assert.equal(installed.start, page.url());
    assert.equal(installed.scope, base);
    assert.equal(installed.display, 'standalone');

    await page.evaluate(() => drawerDeck.classList.add('open'));
    await page.locator('#drawerDeck .offline-library-entry').click();
    const waite = page.locator('.offline-deck').filter({hasText: '维特塔罗'}).first();
    const download = waite.locator('button');
    await download.click();
    await waite.locator('button:has-text("已下载")').waitFor({timeout: 60000});
    await page.locator('.offline-close').click();
    await page.evaluate(() => {
      drawerDeck.classList.remove('open');
      placeCardWithFlip(currentDeck[0], 0, 115, 150, false);
      beginTarotRecord();
    });
    await page.fill('#rpQuestion', '旧版占卜问题');
    await page.fill('#rpInterp', '旧版占卜记录');
    await page.click('#rpSave');
    await page.click('#themeToggle');
    await page.click('#themeSheet [data-theme=parchment]');
    await page.goto(base + 'manifest_ios.html');
    // Use historical on-device data, including a crystal ID from the original altar.
    await page.evaluate(() => {
      localStorage.setItem('manifest_records', JSON.stringify([{
        id: 'legacy-wish', ts: 1750000000000, name: '旧版显化记录',
        mind: {wish: {text: '旧版愿望'}}, items: [{id: 'crystal2', type: 'crystal'}],
      }]));
      localStorage.setItem('manifest_xinnian_v1', JSON.stringify({
        affirmations: [{id: 'legacy-affirmation', text: '旧版心念记录', theme: '自我实现'}],
      }));
      localStorage.setItem('magiccat_sanctum', JSON.stringify([{id: 'historic', name: '原有设备数据'}]));
    });
    const oldData = await snapshot();
    assert.ok(oldData.magiccat_records.includes('旧版占卜记录'));
    assert.ok(oldData.manifest_records.includes('旧版愿望'));
    assert.ok(oldData.manifest_xinnian_v1.includes('旧版心念记录'));
    assert.equal(oldData.magiccat_reading_theme, 'parchment');

    if (liveBase) {
      assert.ok(liveTag, 'live check needs the expected deployed tag');
      assert.equal(await page.locator('#divinationDrawer').count(), 1);
      console.log('READY: installed the production predecessor and seeded the test records and card pack.');
      const deadline = Date.now() + 360000;
      let published = false;
      while (!published && Date.now() < deadline) {
        try {
          const response = await context.request.get(`${base}sw.js?verify=${Date.now()}`, {timeout: 10000});
          published = response.ok() && (await response.text()).includes(`const RELEASE_TAG = '${liveTag}';`);
          await response.dispose();
        } catch {}
        if (!published) await new Promise(resolve => setTimeout(resolve, 5000));
      }
      assert.ok(published, 'timed out waiting for the production worker');
    }

    await page.evaluate(async () => {
      await (await caches.open('magiccat-'+new URL('./', location.href).pathname+'art-v1')).put(
        new URL('图片/壁纸/dopamine-moon.webp', location.href), new Response('retired'));
      localStorage.setItem('magiccat:last-visit', 'manifest_ios.html');
    });

    artRequests.length = 0;
    upgraded = true;
    if (liveBase) {
      // Pages edges may finish serving the worker and its assets at different times.
      await page.waitForFunction(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration.waiting || document.getElementById('pwaUpdateButton')) return true;
        await registration.update().catch(() => {});
        return !!registration.waiting;
      }, undefined, {timeout: 160000, polling: 3000});
    } else await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await page.waitForSelector('#pwaUpdateButton');
    page.once('dialog', dialog => dialog.accept());
    // Both versions can have the same altar. Wait for controllerchange's actual reload.
    await Promise.all([page.waitForEvent('load'), page.tap('#pwaUpdateButton')]);
    await page.waitForFunction(() => !!document.querySelector('#mysticLetter') && !document.querySelector('#divinationDrawer'));
    assert.deepEqual(await identity(), installed);
    assert.deepEqual(await snapshot(), oldData);

    assert.equal(await page.evaluate(async () => !!(await (await caches.open('magiccat-'+new URL('./', location.href).pathname+'art-v1')).match(
      new URL('图片/壁纸/dopamine-moon.webp', location.href)))), false);
    assert.equal(await page.evaluate(()=>localStorage.getItem('magiccat:last-visit')), 'manifest_ios.html');
    await page.goto(base + 'reading_ios.html?view=decks');
    await page.evaluate(() => drawerDeck.classList.add('open'));
    await page.locator('#drawerDeck .offline-library-entry').click();
    await waite.locator('button:has-text("已下载")').waitFor({timeout: 60000});
    await page.locator('.offline-close').click();
    assert.deepEqual(artRequests, [], 'checking the downloaded pack after update must not fetch its cards');

    await context.setOffline(true);
    await page.goto(base);
    assert.equal(page.url(), installed.start);
    const offlineCard = await page.evaluate(async () => {
      const groups = await (await fetch('offline-library.json')).json();
      const file = groups.find(group => group.name.includes('维特塔罗')).files.find(item => item.url.endsWith('.webp'));
      const img = new Image();
      img.src = file.url + '?card_retry=1';
      await img.decode();
      return img.naturalWidth;
    });
    assert.ok(offlineCard > 0);
    assert.ok(await page.evaluate(() => loadRecords().some(record => record.interp === '旧版占卜记录')));
    await page.tap('a.ui-nav-link');
    await page.waitForURL(base + 'manifest_ios.html');
    assert.deepEqual(await snapshot(), oldData);
    assert.equal(await page.locator('#amberRitual [data-action=start]').isDisabled(), true);
    await page.tap('#themeToggle');
    await page.tap('#themeSheet [data-theme=mystic]');
    await page.tap('#themeSheet .ts-close');
    const atHome = () => page.waitForFunction(() =>
      !document.body.classList.contains('ritual-special') && !document.querySelector('dialog[open]') &&
      !document.querySelector('#recordPage.active') && !history.state?.magiccatManifestSubpage);
    const cdp = await context.newCDPSession(page);
    async function swipe(x, y, dx, dy) {
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]});
      for (let i = 1; i <= 6; i++) {
        await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x + dx * i / 6, y: y + dy * i / 6}]});
      }
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    }
    await page.tap('.ms-affirmations .ms-object');
    await swipe(220, 430, 0, -135);
    assert.ok(await page.locator('#lovePreview.active').count(), 'vertical scrolling keeps the library open');
    await swipe(310, 420, -205, 0);
    await atHome();
    assert.equal(page.url(), base + 'manifest_ios.html');

    await page.tap('.ms-sats .ms-object');
    await page.locator('[data-l-action=preview]').first().tap();
    await swipe(75, 330, 220, 0);
    await atHome();
    await page.tap('#recTab');
    await page.waitForFunction(() => history.state?.magiccatManifestSubpage);
    await page.goBack();
    await atHome();
    assert.equal(page.url(), base + 'manifest_ios.html');
    await page.tap('.ms-affirmations .ms-object');
    await page.tap('[data-l-action=home]');
    await atHome();
    await page.tap('#themeToggle');
    await page.tap('#themeSheet [data-theme=parchment]');
    await page.tap('#themeSheet .ts-close');
    await atHome();
    await page.goBack();
    assert.equal(page.url(), installed.start);
    assert.deepEqual(await snapshot(), oldData);
    await page.tap('a.ui-nav-link');
    await page.tap('#themeToggle');
    await page.tap('#themeSheet [data-theme=mystic]');
    await page.tap('#themeSheet .ts-close');
    await page.tap('#recTab');
    await page.getByRole('button', {name: /旧版愿望/}).tap();
    await page.getByRole('button', {name: '恢复到魔法阵'}).tap();
    const image = page.locator('.ms-crystals img');
    assert.match(await image.getAttribute('src'), /crystal2\.webp$/);
    assert.ok(await image.evaluate(async img => { await img.decode(); return img.naturalWidth; }));
    assert.equal(await page.locator('#divinationDrawer, #recordDrawer, #layoutSaveDialog, #captureOverlay').count(), 0);
    assert.equal((await snapshot()).magiccat_sanctum, oldData.magiccat_sanctum);
    assert.deepEqual(errors, []);
    console.log('PASS: previous release installed and updated in place, complete Waite download reused, records and settings preserved, gestures and Back remain inside Manifestation.');
  } finally {
    await browser?.close();
    if (server.listening) await new Promise(resolve => server.close(resolve));
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
