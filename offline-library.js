(() => {
  const drawer = document.querySelector('#drawerDeck');
  if (!drawer) return;
  const entry = document.createElement('button');
  entry.type = 'button';
  entry.textContent = '↓ 离线牌库';
  entry.className = 'offline-library-entry';
  const footer = document.createElement('div');
  footer.className = 'offline-library-footer';
  const explanation = document.createElement('p');
  explanation.textContent = '下载常用牌组，断网或飞行模式下也能抽牌、查看牌面与牌义。';
  footer.append(entry, explanation);
  drawer.append(footer);
  const themeSheet = document.querySelector('#themeSheet');
  if (themeSheet) {
    const wallpapers = document.createElement('button');
    wallpapers.type = 'button';
    wallpapers.className = 'offline-library-entry';
    wallpapers.textContent = '↓ 离线下载壁纸';
    wallpapers.onclick = () => entry.click();
    themeSheet.querySelector('.wallpaper-section')?.append(wallpapers);
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'offline-dialog';
  dialog.setAttribute('aria-labelledby', 'offline-title');
  dialog.innerHTML = '<header class="offline-header"><div><span class="offline-eyebrow">随身图库</span><h2 id="offline-title">离线图库</h2></div><div class="offline-header-actions"><button type="button" class="offline-collapse">收起并继续</button><button type="button" class="offline-close" aria-label="收起（下载继续）">✕</button></div></header>' +
    '<div class="offline-layout"><section class="offline-guide"><h3>如何使用</h3><ol><li>连接 Wi-Fi，选择想带走的牌组或壁纸。</li><li>可同时选择多个牌组，它们共用一个最多 6 路并发的下载池；单张图片失败会自动重试。</li><li>断网后照常使用已下载的牌图和壁纸。</li></ol><p>可随时暂停某个牌组，已下载部分会保留；再次点击即可补齐。</p><small>更新无需重新添加主屏幕图标。请从原主屏幕应用打开牌库；清理网站数据或移除应用可能影响本地缓存。</small>' +
    '<div class="offline-backup"><h3>整包备份</h3><p>把已下载的牌组图片和魔法档案打包成一个 .zip，可保存到「文件」或 iCloud Drive。</p><div class="offline-backup-actions"><button type="button" class="offline-action offline-backup-export">导出完整备份</button><button type="button" class="offline-action offline-backup-restore">从备份恢复</button></div><input type="file" accept=".zip" class="offline-backup-file" hidden><div class="offline-backup-status" aria-live="polite"></div><div class="offline-backup-result"></div></div>' +
    '</section><section class="offline-downloads"><h3>下载牌组与壁纸</h3><button type="button" class="offline-action offline-download-all">全部下载</button><div class="offline-decks">正在检查…</div></section></div>';
  document.body.append(dialog);
  const floating = document.createElement('button');
  floating.type = 'button';
  floating.className = 'offline-floating';
  floating.hidden = true;
  floating.setAttribute('aria-live', 'polite');
  document.body.append(floating);
  floating.onclick = () => entry.click();
  const rows = dialog.querySelector('.offline-decks');
  const allButton = dialog.querySelector('.offline-download-all');
  const backupExport = dialog.querySelector('.offline-backup-export');
  const backupRestore = dialog.querySelector('.offline-backup-restore');
  const backupFile = dialog.querySelector('.offline-backup-file');
  const backupStatus = dialog.querySelector('.offline-backup-status');
  const backupResult = dialog.querySelector('.offline-backup-result');
  const base = new URL('./', document.baseURI);
  const ART_CACHE = 'magiccat-' + base.pathname + 'art-v1';
  const HASH_HEADER = 'X-MagicCat-Verified-SHA256';
  const MAX_CONCURRENT = 6;
  const RETRY_LIMIT = 2;
  let groups = null, decks = [], rendering = false, backupBusy = false, hasDownloadActivity = false;

  function collapseDialog() { if (dialog.open) dialog.close(); updateFloating(); }
  dialog.querySelector('.offline-close').onclick = collapseDialog;
  dialog.querySelector('.offline-collapse').onclick = collapseDialog;
  dialog.addEventListener('cancel', event => { event.preventDefault(); collapseDialog(); });
  dialog.addEventListener('close', () => updateFloating());

  // One shared pool for every group: total in-flight work never exceeds MAX_CONCURRENT.
  let activeSlots = 0;
  const slotQueue = [];
  function takeSlot() {
    if (activeSlots < MAX_CONCURRENT) { activeSlots++; return Promise.resolve(); }
    return new Promise(resolve => slotQueue.push(resolve));
  }
  function freeSlot() {
    const next = slotQueue.shift();
    if (next) next(); else activeSlots--;
  }
  async function withSlot(task) {
    await takeSlot();
    try { return await task(); } finally { freeSlot(); }
  }
  function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

  function bounded(promise, ms, message) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); })]).finally(() => clearTimeout(timer));
  }
  async function worker(onWaiting) {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) throw new Error('请通过 HTTPS 网站打开离线牌库');
    // A waiting update must not block an already working offline library.
    if (navigator.serviceWorker.controller) return navigator.serviceWorker.controller;
    let registration = await bounded(navigator.serviceWorker.getRegistration(base.href), 8000, '离线程序检查超时，请重试');
    if (registration?.active) return registration.active;
    if (!registration) registration = await bounded(navigator.serviceWorker.register(new URL('sw.js', base), {updateViaCache: 'none'}), 12000, '离线程序安装超时，请保持联网后重试');
    if (registration.active) return registration.active;
    onWaiting?.();
    const started = Date.now();
    while (true) {
      if (navigator.serviceWorker.controller) return navigator.serviceWorker.controller;
      if (registration.active) return registration.active;
      const current = await navigator.serviceWorker.getRegistration(base.href).catch(() => null);
      if (current?.active) return current.active;
      if (Date.now() - started >= 120000) throw new Error('离线核心仍在安装，请保持联网后重试');
      await Promise.race([navigator.serviceWorker.ready, delay(1000)]);
    }
  }
  function checkOrDownload(controller, file, type) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => { channel.port1.close(); reject(new Error('牌库响应超时，可稍后继续')); }, type === 'CHECK_ART' ? 8000 : 35000);
      channel.port1.onmessage = event => {
        clearTimeout(timer); channel.port1.close();
        event.data.ok ? resolve(event.data) : reject(new Error(event.data.error));
      };
      controller.postMessage({type, url: new URL(file.url, base).href, sha256: file.sha256}, [channel.port2]);
    });
  }
  function checkArtBatch(controller, files) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => { channel.port1.close(); reject(new Error('本机缓存核对超时')); }, 7000);
      channel.port1.onmessage = event => {
        clearTimeout(timer); channel.port1.close();
        if (event.data?.ok && Array.isArray(event.data.results)) resolve(event.data.results);
        else reject(new Error(event.data?.error || '本机缓存核对失败'));
      };
      controller.postMessage({type: 'CHECK_ART_BATCH', files}, [channel.port2]);
    });
  }
  async function scanReady(controller, group) {
    const ready = new Set();
    const CHUNK = 64;
    const starts = [];
    for (let start = 0; start < group.files.length; start += CHUNK) starts.push(start);
    try {
      const results = await Promise.all(starts.map(start => withSlot(() => checkArtBatch(controller,
        group.files.slice(start, start + CHUNK).map(file => ({url: new URL(file.url, base).href, sha256: file.sha256}))))));
      for (let bucket = 0; bucket < starts.length; bucket++)
        for (let offset = 0; offset < results[bucket].length; offset++)
          if (results[bucket][offset]?.reused) ready.add(starts[bucket] + offset);
      return ready;
    } catch (_) {
      // Older workers only know CHECK_ART: fall back to one message per image.
      let cursor = 0;
      await Promise.all(Array.from({length: 4}, async () => {
        while (cursor < group.files.length) {
          const index = cursor++;
          const result = await withSlot(() => checkOrDownload(controller, group.files[index], 'CHECK_ART'));
          if (result.reused) ready.add(index);
        }
      }));
      return ready;
    }
  }
  async function downloadWithRetry(controller, file) {
    let lastError;
    for (let attempt = 0; attempt <= RETRY_LIMIT; attempt++) {
      try { return controller ? await checkOrDownload(controller, file, 'CACHE_ART') : await pageCacheDownload(file); }
      catch (error) {
        lastError = error;
        if (attempt < RETRY_LIMIT) await delay(300 * (attempt + 1));
      }
    }
    throw lastError;
  }
  async function sha256Hex(data) {
    const buffer = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  }
  async function pageCacheDownload(file) {
    const url = new URL(file.url, base).href;
    const response = await fetch(url, {cache: 'no-cache'});
    if (!response.ok) throw new Error('下载失败，请联网后重试');
    const type = response.headers.get('content-type') || '';
    let body, data;
    if (/text\/|javascript|json/.test(type)) {
      const text = await response.text();
      body = text;
      data = new TextEncoder().encode(text.replace(/\r\n/g, '\n'));
    } else {
      body = await response.arrayBuffer();
      data = new Uint8Array(body);
    }
    if (await sha256Hex(data) !== file.sha256) throw new Error('图片已更新，请重新打开离线牌库后重试');
    const cache = await caches.open(ART_CACHE);
    await cache.put(url, new Response(body, {headers: {'Content-Type': type || 'application/octet-stream', [HASH_HEADER]: file.sha256}}));
  }
  async function scanLocal(group) {
    const ready = new Set();
    if (typeof caches === 'undefined') return ready;
    let cache;
    try { cache = await caches.open(ART_CACHE); } catch (_) { return ready; }
    let keys;
    try { keys = await cache.keys(); } catch (_) { return ready; }
    if (!keys.length) return ready;
    const cachedUrls = new Set(keys.map(request => String(request.url || request)));
    let cursor = 0;
    await Promise.all(Array.from({length: 8}, async () => {
      while (cursor < group.files.length) {
        const index = cursor++;
        const url = new URL(group.files[index].url, base).href;
        if (!cachedUrls.has(url)) continue;
        try {
          const response = await cache.match(url);
          if (response && response.headers.get(HASH_HEADER) === group.files[index].sha256) ready.add(index);
        } catch (_) {}
      }
    }));
    return ready;
  }
  function syncAllButton() {
    if (!decks.length || !allButton) return;
    const complete = decks.every(state => state.verified.size === state.group.files.length);
    allButton.disabled = complete;
    allButton.textContent = complete ? '全部已下载' : '全部下载';
  }
  function updateFloating() {
    if (dialog.open) { floating.hidden = true; return; }
    const active = decks.filter(state => state.running);
    let text = '';
    if (active.length) {
      let done = 0, total = 0;
      for (const state of active) { done += state.verified.size; total += state.group.files.length; }
      text = `正在下载 ${active.length} 组 · 已完成 ${done}/${total} · 查看`;
    } else if (hasDownloadActivity) {
      const paused = decks.filter(state => state.paused && state.verified.size < state.group.files.length);
      if (paused.length) {
        let done = 0, total = 0;
        for (const state of paused) { done += state.verified.size; total += state.group.files.length; }
        text = `已暂停 ${paused.length} 组 · 已完成 ${done}/${total} · 查看`;
      } else {
        text = '下载完成';
      }
    }
    floating.textContent = text;
    floating.hidden = !text;
  }
  function applyReady(state, ready) {
    state.verified = ready;
    const total = state.group.files.length;
    state.progress.value = ready.size;
    state.progress.max = total;
    state.button.dataset.complete = String(ready.size === total);
    state.button.disabled = ready.size === total;
    state.button.textContent = ready.size === total ? '已下载' : '下载 / 补齐';
    state.status.textContent = `${total} 张图片 · ${state.size} MB · 已完成 ${ready.size}/${total}`;
    syncAllButton();
    updateFloating();
  }
  async function scanRemote(state, controller, checkId) {
    const ready = await bounded(scanReady(controller, state.group), 8000, '本机缓存检查超时');
    if (checkId !== state.checkId || state.running) return;
    applyReady(state, ready);
  }
  async function checkDeck(state) {
    const checkId = ++state.checkId;
    try {
      const local = await scanLocal(state.group);
      if (checkId !== state.checkId || state.running) return;
      applyReady(state, local);
      if (local.size === state.group.files.length) return;
      let controller = navigator.serviceWorker?.controller || null;
      if (!controller) {
        try { controller = (await navigator.serviceWorker.getRegistration(base.href))?.active || null; } catch (_) {}
      }
      if (!controller) return;
      if (checkId !== state.checkId || state.running) return;
      await scanRemote(state, controller, checkId);
    } catch (error) {
      if (checkId === state.checkId && !state.running && !state.verified.size && state.button.isConnected) {
        state.button.disabled = false;
        state.status.textContent = '缓存暂时无法核对，可以点击下载 / 补齐重试';
      }
    }
  }
  function recheckDeck(state) {
    if (state.running || state.paused) return;
    state.status.textContent = '正在核对本机图片，可直接点击下载 / 补齐';
    void checkDeck(state);
  }
  async function startDeck(state) {
    if (state.running) return;
    state.running = true;
    state.paused = false;
    state.fail = 0;
    hasDownloadActivity = true;
    updateFloating();
    state.button.textContent = '暂停下载';
    navigator.storage?.persist?.().catch(() => {});
    const total = state.group.files.length;
    let controller = null;
    try {
      const pageFallback = !navigator.serviceWorker?.controller && typeof caches !== 'undefined' && typeof crypto !== 'undefined' && crypto.subtle;
      if (!pageFallback) controller = await worker(() => { state.status.textContent = '正在安装离线核心…'; });
    }
    catch (error) {
      state.running = false;
      state.button.textContent = state.verified.size === total ? '已下载' : '下载 / 补齐';
      state.status.textContent = error.message + '；已保留 ' + state.verified.size + '/' + total + '，可再次继续';
      syncAllButton();
      updateFloating();
      return;
    }
    await Promise.all(state.group.files.map((file, index) => withSlot(async () => {
      if (state.paused || state.verified.has(index)) return;
      try {
        await downloadWithRetry(controller, file);
        state.verified.add(index);
        state.progress.value = state.verified.size;
        state.status.textContent = '下载中 ' + state.verified.size + '/' + total + ' · 失败 ' + state.fail;
        updateFloating();
      } catch (error) {
        if (state.paused) return;
        state.fail++;
        state.status.textContent = '下载中 ' + state.verified.size + '/' + total + ' · 失败 ' + state.fail;
      }
    })));
    state.running = false;
    state.button.dataset.complete = String(state.verified.size === total);
    state.button.disabled = state.verified.size === total;
    if (state.paused) {
      state.button.textContent = state.verified.size === total ? '已下载' : '继续下载';
      state.status.textContent = '已暂停 · 已保留 ' + state.verified.size + '/' + total;
    } else if (state.verified.size === total) {
      state.button.textContent = '已下载';
      state.status.textContent = '已完成 ' + state.verified.size + '/' + total + ' · 失败 ' + state.fail + ' · 可以离线使用';
    } else {
      state.button.textContent = '下载 / 补齐';
      state.status.textContent = '完成 ' + state.verified.size + '/' + total + ' · 失败 ' + state.fail + ' · 可再次点击只补缺失';
    }
    syncAllButton();
    updateFloating();
  }
  function toggleDeck(state) {
    if (state.running) {
      if (!state.paused) { state.paused = true; state.button.textContent = '正在暂停…'; updateFloating(); }
      return;
    }
    void startDeck(state);
  }
  async function loadGroups() {
    let response = null;
    try { const cached = await bounded(caches.match(new URL('offline-library.json', base).href), 3000, '读取本机清单超时'); if (cached?.ok) response = cached; } catch (_) {}
    if (!response) {
      try { response = await bounded(fetch(new URL('offline-library.json', base)), 10000, '牌库清单加载超时'); if (!response.ok) throw Error('清单请求失败'); }
      catch (_) { throw Error('牌库清单暂时无法加载，请联网后点击重试'); }
    }
    return await bounded(response.json(), 15000, '牌库清单读取超时，请重试');
  }
  async function render() {
    groups = await loadGroups();
    rows.replaceChildren();
    decks = [];
    const checks = [];
    for (const group of groups) {
      const row = document.createElement('section');
      row.className = 'offline-deck';
      const title = document.createElement('strong'); title.textContent = group.name;
      const status = document.createElement('div'); status.setAttribute('aria-live', 'polite');
      const progress = document.createElement('progress'); progress.max = group.files.length; progress.style.width = '100%';
      const button = document.createElement('button'); button.type = 'button'; button.textContent = '下载 / 补齐';
      button.className = 'offline-download';
      const size = (group.bytes / 1024 / 1024).toFixed(1);
      row.append(title, status, progress, button); rows.append(row);
      status.textContent = '正在核对本机图片，可直接点击下载 / 补齐'; button.disabled = false;
      button.dataset.complete = 'false';
      const state = {group, size, status, progress, button, running: false, paused: false, verified: new Set(), fail: 0, checkId: 0};
      button.onclick = () => toggleDeck(state);
      decks.push(state);
      checks.push(() => checkDeck(state));
    }
    syncAllButton();
    void Promise.all(checks.map(check => check()));
  }

  // ---- Whole-library backup (JSON archive + downloaded images) ----
  backupExport.onclick = async () => {
    if (backupBusy) return;
    backupBusy = true;
    backupExport.disabled = true;
    backupResult.replaceChildren();
    backupStatus.textContent = '正在准备完整备份…';
    try {
      const result = await MagicBackup.exportPackage();
      backupStatus.textContent = `已生成完整备份：${result.groups} 组 · ${result.files} 张图片 · ${(result.bytes / 1024 / 1024).toFixed(1)} MB`;
      let share = false;
      try { share = navigator.canShare?.({files: [result.file]}); } catch {}
      if (share) {
        const shareButton = document.createElement('button');
        shareButton.type = 'button'; shareButton.className = 'offline-action';
        shareButton.textContent = '分享或保存到「文件」';
        shareButton.onclick = async () => { try { await navigator.share({files: [result.file]}); } catch (error) { if (error.name !== 'AbortError') backupStatus.textContent = '未能分享：' + (error.message || error.name); } };
        backupResult.append(shareButton);
      }
      const anchor = document.createElement('a');
      anchor.className = 'offline-action'; anchor.download = result.file.name;
      anchor.href = URL.createObjectURL(result.file); anchor.textContent = '保存备份文件 .zip';
      backupResult.append(anchor);
    } catch (error) {
      backupStatus.textContent = error.message || '导出完整备份失败';
    } finally {
      backupBusy = false;
      backupExport.disabled = false;
    }
  };
  backupRestore.onclick = () => { backupFile.value = ''; backupFile.click(); };
  backupFile.onchange = async () => {
    const file = backupFile.files?.[0];
    if (!file || backupBusy) return;
    backupBusy = true;
    backupRestore.disabled = true;
    backupStatus.textContent = '正在读取备份并验证图片…';
    try {
      const result = await MagicBackup.restorePackage(file);
      backupStatus.textContent = `恢复 ${result.restored}/${result.total}` + (result.skipped ? ` · 跳过 ${result.skipped}` : '');
      for (const state of decks) if (!state.running) void checkDeck(state);
    } catch (error) {
      backupStatus.textContent = error.message || '从备份恢复失败';
    } finally {
      backupBusy = false;
      backupRestore.disabled = false;
      backupFile.value = '';
    }
  };

  allButton.onclick = () => {
    for (const state of decks) if (!state.running && state.verified.size < state.group.files.length) void startDeck(state);
  };
  entry.onclick = async () => {
    if (!dialog.open) {
      dialog.showModal();
      if (hasDownloadActivity && decks.length && decks.every(state => !state.running && !state.paused)) hasDownloadActivity = false;
      updateFloating();
    }
    if (rendering) return;
    if (decks.length) {
      for (const state of decks) recheckDeck(state);
      return;
    }
    rendering = true;
    rows.textContent = '正在检查…';
    try { await render(); } catch (error) {
      decks = [];
      rows.textContent = error.message;
      const retry = document.createElement('button');
      retry.type = 'button'; retry.textContent = '重新检查'; retry.className = 'offline-download';
      retry.onclick = () => entry.click();
      rows.append(document.createElement('br'), retry);
    } finally { rendering = false; }
  };
})();
