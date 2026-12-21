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
    '</section><section class="offline-downloads"><h3>下载牌组与壁纸</h3><div class="offline-core-gate" hidden><span class="offline-core-reason" aria-live="polite"></span><button type="button" class="offline-action offline-core-recheck">重新检查核心</button></div><button type="button" class="offline-action offline-download-all">全部下载</button><div class="offline-decks">正在检查…</div></section></div>';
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
  const coreGate = dialog.querySelector('.offline-core-gate');
  const coreReason = dialog.querySelector('.offline-core-reason');
  const coreRecheck = dialog.querySelector('.offline-core-recheck');
  const backupExport = dialog.querySelector('.offline-backup-export');
  const backupRestore = dialog.querySelector('.offline-backup-restore');
  const backupFile = dialog.querySelector('.offline-backup-file');
  const backupStatus = dialog.querySelector('.offline-backup-status');
  const backupResult = dialog.querySelector('.offline-backup-result');
  const base = new URL('./', document.baseURI);
  const ART_CACHE = 'magiccat-' + base.pathname + 'art-v1';
  const HASH_HEADER = 'X-MagicCat-Verified-SHA256';
  const INSTALL_ERROR_KEY = new URL('__pwa_install_error__/latest', base).href;
  const MAX_CONCURRENT = 6;
  const RETRY_LIMIT = 2;
  let groups = null, decks = [], rendering = false, backupBusy = false, hasDownloadActivity = false, coreInfo = {ready: null};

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
  // Readiness checks have their own small pool: a CHECK_ART_BATCH must never
  // hold one of the download slots above.
  const CHECK_CONCURRENT = 2;
  let activeCheckSlots = 0;
  const checkSlotQueue = [];
  function takeCheckSlot() {
    if (activeCheckSlots < CHECK_CONCURRENT) { activeCheckSlots++; return Promise.resolve(); }
    return new Promise(resolve => checkSlotQueue.push(resolve));
  }
  function freeCheckSlot() {
    const next = checkSlotQueue.shift();
    if (next) next(); else activeCheckSlots--;
  }
  async function withCheckSlot(task) {
    await takeCheckSlot();
    try { return await task(); } finally { freeCheckSlot(); }
  }
  function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

  function bounded(promise, ms, message) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); })]).finally(() => clearTimeout(timer));
  }
  // "ready" means an active worker can receive CACHE_ART; "installing" is
  // informational only and never blocks a ready download.
  async function coreState() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return {ready: false, reason: '请通过 HTTPS 网站打开离线牌库'};
    const controller = navigator.serviceWorker.controller;
    let registration = null;
    try {
      if (typeof navigator.serviceWorker.getRegistration === 'function')
        registration = await bounded(navigator.serviceWorker.getRegistration(base.href), 15000, '离线程序检查超时，请稍后重新检查');
    } catch (error) {
      // A live controller can still download even if the probe failed.
      if (controller) return {ready: true, controller, installing: false};
      return {ready: false, reason: error.message};
    }
    const active = controller || registration?.active || null;
    const installing = Boolean(registration?.installing);
    // An active worker (even before it controls this page) can receive CACHE_ART.
    if (active) return {ready: true, controller: active, installing};
    // No active: installing is reported at once, with no implicit wait.
    if (installing) return {ready: false, installing: true, reason: '核心首次安装中，无 active 不可下载'};
    // Error key counts only if no active/controller took over (a later install clears it).
    try {
      const failed = await caches.match(INSTALL_ERROR_KEY);
      if (failed?.ok) {
        const message = await failed.text();
        if (message) return {ready: false, reason: '离线核心安装失败：' + message};
      }
    } catch (_) {}
    if (registration?.waiting) return {ready: false, reason: '离线核心等待更新，请在页面点击「新版已就绪 · 更新页面」'};
    return {ready: false, reason: '无 active 不可下载，请检查网络后重新检查'};
  }
  function setCoreGate(state) {
    coreInfo = state;
    const info = state.ready && state.installing ? '核心安装中（可先下载）' : '';
    coreReason.textContent = state.ready ? info : state.reason;
    coreGate.hidden = state.ready && !state.installing;
    // Gate download buttons, but never touch per-row status text.
    for (const deck of decks) {
      if (!deck.running) deck.button.disabled = deck.verified.size === deck.group.files.length || state.ready === false;
    }
    syncAllButton();
  }
  async function refreshCoreGate() {
    const state = await coreState();
    setCoreGate(state);
    return state;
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
      const results = await Promise.all(starts.map(start => withCheckSlot(() => checkArtBatch(controller,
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
          const result = await withCheckSlot(() => checkOrDownload(controller, group.files[index], 'CHECK_ART'));
          if (result.reused) ready.add(index);
        }
      }));
      return ready;
    }
  }
  // Each attempt takes its own slot: a failing image waits out its backoff
  // without holding a download slot, so one bad file cannot stall the pool.
  async function downloadWithRetry(controller, file, isStopped) {
    let lastError;
    for (let attempt = 0; attempt <= RETRY_LIMIT; attempt++) {
      if (isStopped?.()) return null;
      try {
        const result = await withSlot(() => isStopped?.() ? null : checkOrDownload(controller, file, 'CACHE_ART'));
        if (result === null) return null;
        return result;
      } catch (error) {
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
  // Same normalization as sw.js digest(): a header alone never proves the bytes.
  async function responseDigest(response) {
    const type = response.headers.get('content-type') || '';
    const data = /text\/|javascript|json/.test(type)
      ? new TextEncoder().encode((await response.text()).replace(/\r\n/g, '\n'))
      : new Uint8Array(await response.arrayBuffer());
    return sha256Hex(data);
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
          if (response && response.headers.get(HASH_HEADER) === group.files[index].sha256 &&
              await responseDigest(response) === group.files[index].sha256) ready.add(index);
        } catch (_) {}
      }
    }));
    return ready;
  }
  function syncAllButton() {
    if (!decks.length || !allButton) return;
    const complete = decks.every(state => state.verified.size === state.group.files.length);
    allButton.disabled = complete || coreInfo.ready === false;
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
  // Progress text is coalesced to at most one write per 250ms: with ~800
  // images, an aria-live text node written per file forces a layout and an
  // announcement for every single image.
  const PROGRESS_INTERVAL = 250;
  function flushProgress(state) {
    state.progress.value = state.verified.size;
    state.status.textContent = '下载中 ' + state.verified.size + '/' + state.group.files.length + ' · 失败 ' + state.fail;
    updateFloating();
  }
  function scheduleProgress(state) {
    if (!state.progressAt || Date.now() - state.progressAt >= PROGRESS_INTERVAL) {
      state.progressAt = Date.now();
      flushProgress(state);
      return;
    }
    if (state.progressTimer) return;
    state.progressTimer = setTimeout(() => {
      state.progressTimer = 0;
      state.progressAt = Date.now();
      flushProgress(state);
    }, PROGRESS_INTERVAL);
  }
  function stopProgress(state) {
    if (state.progressTimer) clearTimeout(state.progressTimer);
    state.progressTimer = 0;
    state.progressAt = 0;
  }
  function applyReady(state, ready) {
    state.verified = ready;
    const total = state.group.files.length;
    state.progress.value = ready.size;
    state.progress.max = total;
    state.button.dataset.complete = String(ready.size === total);
    state.button.disabled = ready.size === total || coreInfo.ready === false;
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
    if (state.running) return;
    const checkId = ++state.checkId;
    try {
      const local = await scanLocal(state.group);
      if (checkId !== state.checkId || state.running) return;
      // Local bytes are only a hint; a worker must confirm they are servable offline.
      applyReady(state, local);
      let controller = navigator.serviceWorker?.controller || null;
      if (!controller) {
        try { controller = (await navigator.serviceWorker.getRegistration(base.href))?.active || null; } catch (_) {}
      }
      if (!controller) {
        // With no worker nothing can be served offline; cache bytes alone are not 已下载.
        if (checkId === state.checkId && !state.running) applyReady(state, new Set());
        return;
      }
      if (checkId !== state.checkId || state.running) return;
      await scanRemote(state, controller, checkId);
    } catch (error) {
      if (checkId === state.checkId && !state.running && state.button.isConnected) {
        // Verification failed or timed out: downgrade, never keep a local full set.
        applyReady(state, new Set());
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
    state.checkId++;
    state.paused = false;
    state.fail = 0;
    hasDownloadActivity = true;
    updateFloating();
    state.button.textContent = '暂停下载';
    navigator.storage?.persist?.().catch(() => {});
    const total = state.group.files.length;
    const core = await coreState();
    if (!core.ready) {
      // Not ready: stop immediately, surface the reason, never block on an install.
      state.running = false;
      setCoreGate(core);
      state.button.disabled = true;
      updateFloating();
      return;
    }
    setCoreGate(core);
    const controller = core.controller;
    state.status.setAttribute('aria-live', 'off');
    await Promise.all(state.group.files.map(async (file, index) => {
      if (state.paused || state.verified.has(index)) return;
      try {
        const result = await downloadWithRetry(controller, file, () => state.paused);
        if (result === null) return;
        state.verified.add(index);
        scheduleProgress(state);
      } catch (error) {
        if (state.paused) return;
        state.fail++;
        scheduleProgress(state);
      }
    }));
    state.running = false;
    stopProgress(state);
    state.status.setAttribute('aria-live', 'polite');
    state.progress.value = state.verified.size;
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
      const state = {group, size, status, progress, button, running: false, paused: false, verified: new Set(), fail: 0, checkId: 0, progressTimer: 0, progressAt: 0};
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
  coreRecheck.onclick = async () => {
    coreRecheck.disabled = true;
    coreReason.textContent = '正在重新检查核心…';
    const state = await refreshCoreGate();
    coreRecheck.disabled = false;
    if (state.ready) {
      syncAllButton();
      for (const deck of decks) if (!deck.running) recheckDeck(deck);
    }
  };
  entry.onclick = async () => {
    if (!dialog.open) {
      dialog.showModal();
      if (hasDownloadActivity && decks.length && decks.every(state => !state.running && !state.paused)) hasDownloadActivity = false;
      updateFloating();
      void refreshCoreGate();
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
