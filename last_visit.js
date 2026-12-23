/* Persist only routes that can open safely without a pending operation. */
var MagicVisit = (() => {
  'use strict';
  const key = 'magiccat:last-visit';
  const pages = {
    'reading_ios.html': ['decks', 'records'],
    'manifest_ios.html': ['love', 'abundance', 'records'],
    'bird_ios.html': ['records'],
    'wish_ios.html': [],
    'lingjing_ios.html': ['report', 'pool', 'book'],
    'jing_ios.html': ['practice', 'timer', 'retreat', 'realm', 'journal'],
    'lingpu_ios.html': ['garden', 'dew', 'codex'],
    'zhuque_ios.html': ['talisman', 'altar', 'record'],
    'yaoqian_ios.html': ['pool', 'records', 'draw/guanyin', 'draw/guandi', 'draw/zhouyi'],
    'lingqi_ios.html': ['draw', 'records'],
    'xiaoliuren_ios.html': []
  };
  const aspects = ['rouge', 'paper', 'apricot', 'jade'];
  const base = new URL('./', location.href);
  const isFrame = window.parent !== window;
  const navType = performance.getEntriesByType('navigation')[0]?.type;
  const pageName = url => url.pathname.split('/').pop();
  function clean(value) {
    try {
      if (typeof value !== 'string' || value.length > 256) return null;
      const url = new URL(value, base);
      const page = pageName(url);
      if (!Object.hasOwn(pages, page) || url.href.split('?')[0].split('#')[0] !== new URL(page, base).href) return null;
      // 旧「六爻 · 朱雀 / 白虎 / 玄武」保存入口 -> 新「朱雀 · 摇签 / 白虎 · 灵棋 / 玄武 · 小六壬」页
      if (page === 'bird_ios.html' && url.searchParams.get('aspect') === 'rouge') return new URL('yaoqian_ios.html?aspect=rouge', base);
      if (page === 'bird_ios.html' && url.searchParams.get('aspect') === 'paper') return new URL('lingqi_ios.html?aspect=paper', base);
      if (page === 'bird_ios.html' && url.searchParams.get('aspect') === 'jade') return new URL('xiaoliuren_ios.html?aspect=jade', base);
      const route = new URL(page, base);
      const aspect = url.searchParams.get('aspect');
      const east = page === 'bird_ios.html' || page === 'wish_ios.html' || page === 'yaoqian_ios.html' || page === 'lingqi_ios.html' || page === 'xiaoliuren_ios.html';
      if (east && aspects.includes(aspect)) route.searchParams.set('aspect', aspect);
      if (page === 'yaoqian_ios.html') route.searchParams.set('aspect', 'rouge');
      if (page === 'lingqi_ios.html') route.searchParams.set('aspect', 'paper');
      if (page === 'xiaoliuren_ios.html') route.searchParams.set('aspect', 'jade');
      const cast = url.searchParams.get('cast');
      if (page === 'bird_ios.html' && ['time', 'yarrow'].includes(cast)) route.searchParams.set('cast', cast);
      if (page === 'wish_ios.html' && ['rouge','paper','jade','apricot'].includes(url.searchParams.get('legacy'))) {
        route.searchParams.delete('aspect');
        route.searchParams.set('legacy', url.searchParams.get('legacy'));
      }
      const view = url.searchParams.get('view');
      if (pages[page].includes(view)) route.searchParams.set('view', view);
      if (page === 'lingjing_ios.html' || page === 'jing_ios.html' || page === 'lingpu_ios.html' || page === 'zhuque_ios.html') {
        const hash = url.hash.slice(1);
        const safeView = pages[page].includes(hash) ? hash :
          ['edit', 'preview'].includes(hash) ? 'report' : hash.startsWith('detail:') ? 'book' : '';
        route.searchParams.delete('view');
        if (safeView) route.hash = safeView;
      }
      if (page === 'yaoqian_ios.html' || page === 'lingqi_ios.html') {
        const hash = url.hash.slice(1);
        const safeView = pages[page].includes(hash) ? hash :
          /^(?:record|result)\/[\w-]+$/.test(hash) ? hash : '';
        route.searchParams.delete('view');
        if (safeView) route.hash = safeView;
      }
      return route;
    } catch (_) { return null; }
  }
  function last() {
    try { return clean(localStorage.getItem(key)); } catch (_) { return null; }
  }
  function save(target) {
    if (target) try { localStorage.setItem(key, pageName(target) + target.search + target.hash); } catch (_) {}
  }
  function record(view) {
    const url = new URL(location.href);
    const page = pageName(url);
    if (!Object.hasOwn(pages, page)) return;
    if (page === 'bird_ios.html' || page === 'wish_ios.html' || page === 'yaoqian_ios.html' || page === 'lingqi_ios.html' || page === 'xiaoliuren_ios.html') {
      const aspect = document.documentElement.dataset[page === 'wish_ios.html' ? 'wishTheme' : 'birdTheme'];
      if (aspects.includes(aspect)) url.searchParams.set('aspect', aspect);
    }
    if (page === 'bird_ios.html' && document.querySelector('.sj-btn.active')) {
      url.searchParams.delete('cast');
      const selected = document.querySelector('.sj-btn.active').dataset.sj;
      const cast = selected === 'yarrow' ? selected : document.querySelector('input[name="method"]:checked')?.value;
      if (['time', 'yarrow'].includes(cast)) url.searchParams.set('cast', cast);
    }
    if (page !== 'lingjing_ios.html') {
      url.searchParams.delete('view');
      if (view) url.searchParams.set('view', view);
    }
    const target = clean(url.href);
    save(target);
    if (target && isFrame) window.parent.postMessage({
      magiccatVisit: pageName(target) + target.search + target.hash
    }, location.protocol === 'file:' ? '*' : location.origin);
  }
  function boot() {
    const page = pageName(new URL(location.href));
    if (!Object.hasOwn(pages, page)) return false;
    const saved = last();
    if (!isFrame && page === 'reading_ios.html' && !location.search && !location.hash &&
        !document.referrer && navType !== 'back_forward' &&
        saved && saved.href !== location.href) {
      location.replace(saved.href);
      return true;
    }
    return false;
  }
  function observe() {
    const page = pageName(new URL(location.href));
    const saved = last();
    const query = new URLSearchParams(location.search);
    const requested = query.get('view');
    const sameReload = navType === 'reload' && saved && pageName(saved) === page;
    const cast = query.get('cast') || (sameReload ? saved.searchParams.get('cast') : null);
    const view = pages[page]?.includes(requested) ? requested :
      sameReload ? saved.searchParams.get('view') : null;
    if (requested || query.has('cast') || query.get('entry') === 'cat') {
      const url = new URL(location.href);
      url.searchParams.delete('view');
      url.searchParams.delete('entry');
      url.searchParams.delete('cast');
      history.replaceState(history.state, '', url);
    }
    const drawers = page === 'reading_ios.html' ? [
      ['decks', '#drawerDeck', '#tabDeck'], ['records', '#drawerRec', '#tabRec']
    ] : page === 'bird_ios.html' ? [['records', '#recDrawer', '#recProp']] : [];
    if (page === 'manifest_ios.html' && ['love', 'abundance'].includes(view)) {
      // Re-enter the collection through its regular handler. Session and editor state stay ephemeral.
      setRitualMode(view);
    }
    if (page === 'bird_ios.html') {
      if (cast === 'yarrow') document.getElementById('sjYarrow').click();
      if (cast === 'time') document.querySelector('input[name="method"][value="time"]').click();
      new MutationObserver(capture).observe(document.getElementById('yarrowMode'), {
        attributes: true, attributeFilter: ['hidden']
      });
      document.addEventListener('change', event => {
        if (event.target.matches('input[name="method"]')) capture();
      });
    }
    const recordDetail = document.getElementById('recordPage');
    if (page === 'reading_ios.html' && recordDetail)
      new MutationObserver(capture).observe(recordDetail, {attributes: true, attributeFilter: ['class']});
    if (page === 'manifest_ios.html') {
      const sheet = document.getElementById('mysticSheet');
      if (view === 'records') document.getElementById('recTab').click();
      new MutationObserver(capture).observe(sheet, {attributes: true, attributeFilter: ['open', 'data-panel']});
    }
    for (const [name, selector, button] of drawers) {
      if (name === view) document.querySelector(button)?.click();
      const el = document.querySelector(selector);
      if (el) new MutationObserver(capture).observe(el, {attributes: true, attributeFilter: ['class']});
    }
    function capture() {
      if (page === 'manifest_ios.html') {
        const records = document.querySelector('#mysticSheet[open][data-panel="records"]');
        const mode = currentRitualMode === 'free' ? (records ? 'records' : null) : currentRitualMode;
        record(mode);
      } else {
        const drawer = drawers.find(([, selector]) => document.querySelector(selector + '.open'))?.[0];
        record(page === 'reading_ios.html' && recordDetail?.classList.contains('active') ? 'records' : drawer);
      }
    }
    if (page === 'bird_ios.html' || page === 'wish_ios.html') {
      new MutationObserver(capture).observe(document.documentElement, {
        attributes: true, attributeFilter: ['data-bird-theme', 'data-wish-theme']
      });
    }
    window.addEventListener('pageshow', capture);
    window.addEventListener('hashchange', capture);

    capture();
  }
  return {clean, last, save, record, boot, observe};
})();
