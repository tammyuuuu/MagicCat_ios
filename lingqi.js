/* 玄鸟占卜桌 · 白虎 · 灵棋 — 四色羽翼面板（灵棋占卜流程由 lingqi_qian.js 渲染）。 */
(() => {
  'use strict';

  const THEMES = [['rouge', '朱雀'], ['paper', '白虎'], ['jade', '玄武'], ['apricot', '青龙']];

  document.addEventListener('DOMContentLoaded', () => {
    /* east_nav.js 会给 #birdThemeToggle 挂上四象面板；页面自己填四色按钮。 */
    const box = document.querySelector('.bird-palette');
    if (box && !box.children.length) {
      box.innerHTML = THEMES.map(([id, name]) =>
        `<button type="button" data-palette="${id}" aria-label="${name}" title="${name}" aria-pressed="${id === 'paper'}">${EastNav.beastBadge(id)}<span>${name}</span></button>`
      ).join('');
    }
    box?.addEventListener('click', event => {
      const button = event.target.closest('button[data-palette]');
      if (!button || button.dataset.palette === 'paper') return;
      location.href = EastNav.aspectPage(button.dataset.palette);
    });

  });
})();
