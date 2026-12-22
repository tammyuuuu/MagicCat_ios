/* 玄鸟占卜桌四页：固定单屏，禁止整页滚动。
   默认 .aux / .main-stage overflow:hidden；只有内容确实超出（is-scrollable）
   或输入框聚焦（:focus-within）时才允许在该局部内容区内滚动。 */
(() => {
  'use strict';
  const PANES = '.aux, .main-stage';
  const list = () => document.querySelectorAll(PANES);
  const sync = () => list().forEach(pane => pane.classList.toggle('is-scrollable', pane.scrollHeight > pane.clientHeight + 1));
  const boot = () => {
    sync();
    if (document.body) new MutationObserver(sync).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', sync);
    window.addEventListener('load', sync, { once: true });
    if (document.fonts?.ready) document.fonts.ready.then(sync).catch(() => {});
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();

  // iOS 橡皮筋回弹：除确实可滚动的局部内容区外，任何 touchmove 都阻止。
  document.addEventListener('touchmove', event => {
    if (event.touches.length !== 1) { if (event.cancelable) event.preventDefault(); return; }
    let el = event.target;
    while (el && el !== document.documentElement) {
      const style = getComputedStyle(el);
      if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) return;
      el = el.parentElement;
    }
    if (event.cancelable) event.preventDefault();
  }, { passive: false });
})();
