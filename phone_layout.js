// Use the same resume and desktop preview routing for all spaces.
(() => {
  if (MagicVisit.boot()) return;
  if (window.self !== window.top || window.innerWidth <= 600) {
    if ((location.pathname.endsWith('/lingjing_ios.html') || location.pathname.endsWith('/lingpu_ios.html') || location.pathname.endsWith('/zhuque_ios.html') || location.pathname.endsWith('/yaoqian_ios.html') || location.pathname.endsWith('/lingqi_ios.html')) && location.hash) {
      const safe = MagicVisit.clean(location.href);
      if (safe && safe.hash !== location.hash) history.replaceState(history.state, '', safe.href);
    }
    document.addEventListener('DOMContentLoaded', MagicVisit.observe, {once: true});
    return;
  }
  const shell = new URL('./phone.html', location.href);
  const current = new URL(location.href);
  const saved = MagicVisit.last();
  if (performance.getEntriesByType('navigation')[0]?.type === 'reload' &&
      saved?.pathname === current.pathname && !current.search) current.search = saved.search;
  shell.searchParams.set('page', current.pathname.split('/').pop() + current.search + current.hash);
  shell.searchParams.set('fromPage', '1');
  location.replace(shell.href);
})();
