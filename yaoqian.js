/* 玄鸟占卜桌 · 朱雀 · 摇签 — 本页的四色羽翼面板填充（摇签内容由 zhuque_qian.js 渲染）。 */
(() => {
  'use strict';

  const THEMES = [['rouge', '朱雀'], ['paper', '白虎'], ['jade', '玄武'], ['apricot', '青龙']];

  document.addEventListener('DOMContentLoaded', () => {
    /* east_nav.js 会给 #birdThemeToggle 挂上四象面板；页面自己填四色按钮。 */
    const box = document.querySelector('.bird-palette');
    if (box && !box.children.length) {
      box.innerHTML = THEMES.map(([id, name]) =>
        `<button type="button" data-palette="${id}" aria-label="${name}" title="${name}" aria-pressed="${id === 'rouge'}">${EastNav.beastBadge(id)}<span>${name}</span></button>`
      ).join('');
    }
    box?.addEventListener('click', event => {
      const button = event.target.closest('button[data-palette]');
      if (!button || button.dataset.palette === 'rouge') return;
      location.href = EastNav.aspectPage(button.dataset.palette);
    });
  });
})();
