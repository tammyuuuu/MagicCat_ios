/* M-157: 玄鸟主题小样；仅保存配色偏好，不触碰卦册。 */
(() => {
  const themes = [['rouge','朱雀'],['paper','白虎'],['jade','玄武'],['apricot','青龙']];
  let selected = 'rouge';
  try { selected = localStorage.getItem('magicbird_theme') || selected; } catch (_) {}
  selected=EastNav.resolve(selected)
  if (!themes.some(([id]) => id === selected)) selected = 'rouge';
  document.documentElement.dataset.birdTheme = selected;
  // 六爻的朱雀、白虎、玄武席位已分别由「朱雀 · 摇签」「白虎 · 灵棋」「玄武 · 小六壬」接替：旧链接与默认入口统一转去新页。
  if (selected === 'rouge' || selected === 'paper' || selected === 'jade') { location.replace(EastNav.aspectPage(selected)); return; }
  document.addEventListener('DOMContentLoaded', () => {
    const box = document.createElement('div');
    box.className = 'bird-palette';
    box.setAttribute('role','group');
    box.setAttribute('aria-label','页面配色');
    box.innerHTML = themes.map(([id,name]) => `<button type="button" data-palette="${id}" aria-label="${name}" title="${name}">${EastNav.beastBadge(id)}<span>${name}</span></button>`).join('');
    document.body.append(box);
    function apply(id) {
      document.documentElement.dataset.birdTheme = id;
      box.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.palette === id)));
      const color = getComputedStyle(document.body).getPropertyValue('--bg0').trim();
      const stroke = getComputedStyle(document.body).getPropertyValue('--motif').trim();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" style="--cut:${color}"><g color="${stroke}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M76 151A207 207 0 0 1 399 111M435 190A207 207 0 0 1 362 420M291 452A207 207 0 0 1 54 284" stroke-width="13"/><path d="M65 162A219 219 0 0 1 341 49M450 231A203 203 0 0 1 406 379M250 457A207 207 0 0 1 73 338" stroke-width="4"/>${EastNav.beasts[id]}</g></svg>`;
      document.documentElement.style.setProperty('--beast-pattern', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',color);
    }
    box.addEventListener('click', event => {
      const button = event.target.closest('button[data-palette]');
      if (!button) return;
      if (button.dataset.palette === 'rouge' || button.dataset.palette === 'paper' || button.dataset.palette === 'jade') { location.href = EastNav.aspectPage(button.dataset.palette); return; }
      apply(button.dataset.palette);
      try { localStorage.setItem('magicbird_theme',button.dataset.palette); } catch (_) {}
    });
    apply(selected);
  });
})();
document.addEventListener('DOMContentLoaded',()=>{
 const record=document.getElementById('recProp');record.setAttribute('role','button');record.tabIndex=0;record.setAttribute('aria-label','卦录');record.title='卦录';record.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();record.click()}});
});
