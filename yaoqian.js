/* 玄鸟占卜桌 · 朱雀 · 摇签 — 静态占位页：不改数据，不跳转抽签内页。 */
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

    /* 摇签暂无内页：按钮只保留占位，不跳转、不抽签。 */
    const btn = document.getElementById('yaoqianBtn');
    if (btn) btn.addEventListener('click', () => {
      btn.classList.remove('is-tapped');
      void btn.offsetWidth;
      btn.classList.add('is-tapped');
    });
    btn?.addEventListener('animationend', () => btn.classList.remove('is-tapped'));
  });
})();
