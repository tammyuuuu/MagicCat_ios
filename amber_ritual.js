(() => {
  const { chapters, circles } = window.AmberCodex;
  const byId = new Map(circles.map(circle => [circle.id, circle]));
  const isAmber = () => document.body.dataset.theme === 'parchment';
  const folder = '图片/琥珀秘卷/阵法/';
  const historyPrefix = 'magiccat_amber_history_v1:';
  const pending = new Map();
  const verseDuration = 4500;
  const resonanceDuration = 3000;
  const themeSheet = document.getElementById('themeSheet');
  let current = null;

  const room = document.createElement('section');
  room.id = 'amberRitual';
  room.innerHTML = `
    <div class="ar-verse" role="status" aria-atomic="true"><span></span></div>
    <div class="ar-wheel"></div>
    <div class="ar-actions">
      <button type="button" data-action="select" aria-label="选择阵法" aria-haspopup="dialog"></button>
      <button type="button" data-action="history" aria-label="历史记录" aria-haspopup="dialog"></button>
      <button type="button" data-action="start">启动阵法</button>
    </div>
    <dialog class="ar-panel" aria-labelledby="arHeading">
      <header>
        <h2 id="arHeading"></h2>
        <form method="dialog"><button aria-label="关闭">×</button></form>
      </header>
      <div class="ar-chapters" role="group" aria-label="阵法分类"></div>
      <div class="ar-entries"></div>
    </dialog>`;
  const verse = room.querySelector('.ar-verse > span');
  const wheel = room.querySelector('.ar-wheel');
  const start = room.querySelector('[data-action=start]');
  const panel = room.querySelector('dialog');
  const chapterBar = panel.querySelector('.ar-chapters');
  const entries = panel.querySelector('.ar-entries');
  let seals = [];
  let run = null;
  let previewTimer;

  // 缩略图和主阵共用阵心、位置和阵位美术。仅主阵创建按钮和描金层。
  function illustration(circle, interactive) {
    const original = circle.id === 'solitude';
    const art = original ? '图片/琥珀秘卷/wheel.webp' : folder + circle.id + '.webp';
    const tag = interactive ? 'button' : 'span';
    const marks = circle.stations.map(({x, y, symbol, image}, index) => {
      const controls = interactive ? `type="button" aria-label="${symbol}" aria-pressed="false"` : '';
      if (original) {
        return `<${tag} ${controls} class="ar-seal" style="--angle:${index * 90}deg"><span>${symbol}</span></${tag}>`;
      }
      const asset = image || circle.id + '-seal';
      return `<${tag} ${controls} class="ar-token" style="left:${x}%;top:${y}%;--size:${circle.size || 22}cqw">
        <span style="background-image:url('${folder}${asset}.webp')">${image ? '' : symbol}</span>
      </${tag}>`;
    });
    const trace = interactive ? `
      <svg class="ar-trace" viewBox="0 0 100 100" aria-hidden="true">
        <path d="${circle.path}" pathLength="100"/>
      </svg>
      <span class="ar-halo"></span>` : '';
    return `<div class="ar-dial" style="background-image:url('${art}')"></div>${trace}${marks.join('')}`;
  }

  function draw() {
    start.disabled = !current;
    if (!current) {
      delete room.dataset.circle;
      room.setAttribute('aria-label', '琥珀秘卷');
      wheel.replaceChildren();
      seals = [];
      return;
    }
    room.dataset.circle = current.id;
    room.setAttribute('aria-label', current.name);
    wheel.innerHTML = illustration(current, true);
    seals = [...wheel.querySelectorAll('button')];
    seals.forEach((seal, index) => {
      seal.addEventListener('click', () => {
        if (run) return;
        clearPreview();
        showVerse(index);
        seal.classList.add('ar-preview');
        previewTimer = setTimeout(clearPreview, 1400);
      });
    });
  }

  function showVerse(index) {
    const line = current.stations[index].verse;
    const ending = line.match(/[。！？]+$/u);
    if (!ending) {
      verse.textContent = line;
      return;
    }
    const punctuation = document.createElement('span');
    punctuation.className = 'ar-verse-ending';
    punctuation.textContent = ending[0];
    verse.replaceChildren(line.slice(0, ending.index), punctuation);
  }

  function clearPreview() {
    clearTimeout(previewTimer);
    for (const seal of seals) seal.classList.remove('ar-preview');
  }

  function reset() {
    clearPreview();
    if (run) clearTimeout(run.timer);
    run = null;
    room.classList.remove('ar-running', 'ar-resonance', 'ar-paused');
    start.textContent = '启动阵法';
    for (const seal of seals) {
      seal.disabled = false;
      seal.setAttribute('aria-pressed', 'false');
    }
    verse.textContent = '';
  }

  // 每次完成写一个独立键，多个窗口的记录互不覆盖。阵图按稳定 ID 还原。
  function saveEntry(entry) {
    try {
      localStorage.setItem(historyPrefix + entry.id, JSON.stringify(entry));
      pending.delete(entry.id);
    } catch {
      pending.set(entry.id, entry);
    }
  }

  function historyEntries() {
    for (const entry of [...pending.values()]) saveEntry(entry);
    const rows = new Map(pending);
    let unavailable = false;
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(historyPrefix)) continue;
        let entry;
        try { entry = JSON.parse(localStorage.getItem(key)); } catch { continue; }
        if (entry && historyPrefix + entry.id === key && byId.has(entry.circle) &&
            Number.isFinite(entry.time) && Number.isFinite(new Date(entry.time).getTime())) {
          rows.set(entry.id, entry);
        }
      }
    } catch { unavailable = true; }
    return { rows: [...rows.values()].sort((a, b) => b.time - a.time), unavailable };
  }

  function schedule(session, delay) {
    session.due = performance.now() + delay;
    session.timer = setTimeout(() => {
      if (run !== session || session.paused) return;
      if (!isAmber() || document.hidden) return reset();
      advance(session);
    }, delay);
  }

  function advance(session) {
    const index = session.step++;
    if (index < seals.length) {
      seals[index].setAttribute('aria-pressed', 'true');
      showVerse(index);
      schedule(session, verseDuration);
    } else if (index === seals.length) {
      room.classList.add('ar-resonance');
      schedule(session, resonanceDuration);
    } else {
      const entry = { id: session.id, circle: current.id, name: current.name, time: Date.now() };
      reset();
      saveEntry(entry);
      if (pending.size) openPanel('history');
    }
  }

  start.addEventListener('click', () => {
    if (!current) return;
    if (run) return reset();
    reset();
    const id = crypto.randomUUID?.() || crypto.getRandomValues(new Uint32Array(4)).join('-');
    run = { id, step: 0, paused: false };
    start.textContent = '结束阵法';
    room.classList.add('ar-running');
    for (const seal of seals) seal.disabled = true;
    advance(run);
  });

  function syncPause() {
    if (!run || !isAmber()) return;
    const paused = panel.open || themeSheet.open;
    if (paused === run.paused) return;
    run.paused = paused;
    room.classList.toggle('ar-paused', paused);
    if (paused) {
      clearTimeout(run.timer);
      run.remaining = Math.max(0, run.due - performance.now());
    } else {
      schedule(run, run.remaining);
    }
  }

  function rowFor(circle, time) {
    const row = document.createElement(time ? 'article' : 'button');
    row.className = 'ar-entry';
    row.innerHTML = `<div class="ar-mini" aria-hidden="true">${illustration(circle, false)}</div>
      <div class="ar-caption"><strong>${circle.name}</strong></div>`;
    const caption = row.querySelector('.ar-caption');
    if (time) {
      const stamp = document.createElement('time');
      stamp.dateTime = time.toISOString();
      stamp.textContent = time.toLocaleString('zh-CN', {
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      });
      caption.append(stamp);
    } else {
      row.type = 'button';
      row.dataset.id = circle.id;
      row.setAttribute('aria-pressed', String(current?.id === circle.id));
      const description = document.createElement('small');
      description.textContent = circle.meaning;
      caption.append(description);
      row.addEventListener('click', () => {
        reset();
        current = circle;
        draw();
        panel.close();
      });
    }
    return row;
  }

  function turnTo(chapter) {
    [...chapterBar.children].forEach((button, index) => {
      button.setAttribute('aria-pressed', String(chapter === index));
    });
    const choices = circles.filter(circle => circle.chapter === chapter);
    entries.dataset.count = choices.length;
    entries.replaceChildren(...choices.map(circle => rowFor(circle)));
    entries.scrollTop = 0;
  }
  chapters.forEach((chapter, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = chapter;
    button.addEventListener('click', () => turnTo(index));
    chapterBar.append(button);
  });

  function renderHistory() {
    const { rows, unavailable } = historyEntries();
    delete entries.dataset.count;
    entries.replaceChildren();
    const note = document.createElement('p');
    if (unavailable) note.textContent = '暂时无法读取本机记录。';
    else if (pending.size) note.textContent = '本机存储不可用，新记录暂存于本页。';
    else if (!rows.length) note.textContent = '尚无阵法记录';
    if (note.textContent) entries.append(note);
    let visible = 0;
    function more() {
      for (const entry of rows.slice(visible, visible + 20)) {
        entries.append(rowFor(byId.get(entry.circle), new Date(entry.time)));
        visible++;
      }
      if (visible < rows.length) {
        const next = document.createElement('button');
        next.className = 'ar-more';
        next.textContent = '翻阅更早记录';
        next.onclick = () => { next.remove(); more(); };
        entries.append(next);
      }
    }
    more();
    entries.scrollTop = 0;
  }

  function openPanel(mode) {
    const selecting = mode === 'select';
    panel.dataset.mode = mode;
    panel.querySelector('h2').textContent = selecting ? '阵法秘典' : '历史记录';
    chapterBar.hidden = !selecting;
    if (selecting) turnTo(current?.chapter ?? 0);
    else renderHistory();
    panel.showModal();
    syncPause();
  }

  for (const button of room.querySelectorAll('.ar-actions [aria-haspopup]')) {
    button.addEventListener('click', () => openPanel(button.dataset.action));
  }
  panel.addEventListener('click', event => {
    if (event.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) panel.close();
  });

  const dialogs = new MutationObserver(syncPause);
  for (const dialog of [panel, themeSheet]) dialogs.observe(dialog, {attributeFilter: ['open']});

  function leave() {
    reset();
    if (panel.open) panel.close();
    current = null;
    draw();
  }
  function syncTheme() {
    if (isAmber() && !room.isConnected) {
      document.body.append(room);
      draw();
    } else if (!isAmber() && room.isConnected) {
      leave();
      room.remove();
    }
  }
  window.addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && room.isConnected) reset();
  });
  new MutationObserver(syncTheme).observe(document.body, {attributeFilter: ['data-theme']});
  syncTheme();
})();
