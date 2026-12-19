(() => {
  const subpages = 'dialog[open], body.ritual-special, #recordPage.active, #captureOverlay.active, ' +
    '#layoutSaveDialog.open, #intentionPanel.open, #divinationDrawer.open, #recordDrawer.open';
  const inSubpage = () => !!document.querySelector(subpages);
  const historyKey = 'magiccatManifestSubpage';
  let returning = false;
  let touch;

  function returnHome() {
    // Run the existing cancel handlers so playback, pending dialogs and downloads are cleaned up.
    for (const dialog of [...document.querySelectorAll('dialog[open]')].reverse()) {
      if (dialog.dispatchEvent(new Event('cancel', {cancelable: true}))) dialog.close();
    }
    if (currentRitualMode !== 'free') setRitualMode('free');
    if (recordPage.classList.contains('active')) closeRecordPage();
    if (captureOverlay.classList.contains('active')) captureCancel.click();
    if (layoutSaveDialog.classList.contains('open')) closeLayoutSaveDialog();
    if (intentionPanel.classList.contains('open')) setIntentionPanel(false);
    for (const drawer of [divDrawer, recDrawer]) {
      drawer.classList.remove('open');
      drawer.classList.add('closed');
    }
  }

  function syncHistory() {
    if (returning) return;
    if (inSubpage()) {
      if (!history.state?.[historyKey]) history.pushState({...history.state, [historyKey]: true}, '');
    } else if (history.state?.[historyKey]) {
      returning = true;
      history.back();
    }
  }
  window.addEventListener('popstate', event => {
    if (returning) {
      returning = false;
      syncHistory();
    } else if (!event.state?.[historyKey] && inSubpage()) {
      returnHome();
    } else if (event.state?.[historyKey] && !inSubpage()) {
      // A reload or Forward must not recreate an editor or replay a session.
      const state = {...event.state};
      delete state[historyKey];
      history.replaceState(state, '');
    }
  });
  const observer = new MutationObserver(syncHistory);
  observer.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'open']});
  syncHistory();

  document.addEventListener('touchstart', event => {
    touch = null;
    if (event.touches.length !== 1 || !inSubpage() ||
        event.target.closest('input, textarea, select, [contenteditable], .xn-categories, #captureOverlay, [data-altar-token]')) return;
    const {identifier, clientX, clientY} = event.touches[0];
    touch = {identifier, clientX, clientY, horizontal: false};
  }, {passive: true});
  document.addEventListener('touchmove', event => {
    if (!touch) return;
    if (event.touches.length !== 1) { touch = null; return; }
    const dx = Math.abs(event.touches[0].clientX - touch.clientX);
    const dy = Math.abs(event.touches[0].clientY - touch.clientY);
    if (!touch.horizontal && dy > 12 && dy >= dx) { touch = null; return; }
    if (dx > 12 && dx > dy * 1.5) touch.horizontal = true;
    if (touch.horizontal && event.cancelable) event.preventDefault();
  }, {passive: false});
  document.addEventListener('touchend', event => {
    const start = touch;
    touch = null;
    if (!start || !inSubpage()) return;
    const end = Array.from(event.changedTouches).find(point => point.identifier === start.identifier);
    if (!end) return;
    const dx = Math.abs(end.clientX - start.clientX);
    const dy = Math.abs(end.clientY - start.clientY);
    if (dx >= 64 && dx > dy * 1.5) {
      if (event.cancelable) event.preventDefault();
      returnHome();
    }
  }, {passive: false});
  document.addEventListener('touchcancel', () => { touch = null; }, {passive: true});
})();
