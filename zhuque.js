/* 太虚灵境 · 朱雀灵境 — the reference-led home prototype. */
(() => {
  'use strict'

  const scene = document.querySelector('#zhuqueScene')
  if (!scene) return

  // The numbers reproduce the supplied reference as a layout sample. They are
  // not a ruleset: 灵性纯度 / 品阶 / 修炼倍率 still need their own rule document.
  const DATA = {name: '朱雀灵境', verse: '朱雀之火 · 明理通达', essence: 60, rank: '灵羽', fit: '1.76×', collected: 2, total: 16}

  const DOORS = [
    {id: 'talisman', title: '符箓阁', sub: '炼符 · 护道', art: '图片/朱雀/talisman.webp', blurb: '炼一道护身符箓，把心意写进朱砂与金纹里。'},
    {id: 'altar', title: '灵火台', sub: '淬炼 · 升华', art: '图片/朱雀/fire-altar.webp', blurb: '以灵火淬炼，让灵性与品阶继续升华。'},
    {id: 'record', title: '朱雀录', sub: '图鉴 · 收藏', art: '图片/朱雀/zhuque-book.webp', blurb: '收录遇见过的朱雀灵相，翻看它们的来历与图鉴。'},
  ]

  const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]))

  function homeHtml() {
    const pct = Math.max(0, Math.min(100, Number(DATA.essence) || 0))
    return `<section class="zq-home" aria-label="朱雀灵境">
      <img class="zq-hero" src="图片/朱雀/zhuque-hero.webp" width="940" height="872" alt="月洞金环里，朱雀展翼，立在粉金莲台上">
      <h1 class="zq-name">${esc(DATA.name)}</h1>
      <p class="zq-verse">${esc(DATA.verse)}</p>
      <section class="zq-summary" aria-label="灵性总览">
        <div class="zq-bar">
          <span class="zq-bar-label">灵性纯度</span>
          <div class="zq-meter" role="progressbar" aria-label="灵性纯度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-valuetext="${pct}%"><i style="--v:${pct}%"></i></div>
          <b>${pct}%</b>
        </div>
        <div class="zq-metrics">
          <div><span>灵性品阶</span><strong>${esc(DATA.rank)}</strong></div>
          <div><span>修炼倍率</span><strong>${esc(DATA.fit)}</strong></div>
          <div><span>灵根收藏</span><strong>${esc(DATA.collected)} / ${esc(DATA.total)}</strong></div>
        </div>
      </section>
      <div class="zq-doors">
        ${DOORS.map((door) => `<button type="button" class="zq-door" data-door="${door.id}" aria-label="${esc(door.title)}，${esc(door.sub)}"><img src="${door.art}" width="320" height="320" alt=""><b>${esc(door.title)}</b><small>${esc(door.sub)}</small></button>`).join('')}
      </div>
    </section>`
  }

  function subHtml(door) {
    return `<section class="zq-sub" aria-labelledby="zqSubTitle">
      <button type="button" class="zq-back" data-action="home" aria-label="返回朱雀灵境">‹ 灵境</button>
      <div class="zq-sub-art"><img src="${door.art}" width="320" height="320" alt=""></div>
      <h1 id="zqSubTitle">${esc(door.title)}</h1>
      <p class="zq-sub-sub">${esc(door.sub)}</p>
      <div class="zq-sub-card"><p>${esc(door.blurb)}</p><p>入口已接通 · 完整玩法将在下一阶段接入</p></div>
    </section>`
  }

  const findDoor = (id) => DOORS.find((door) => door.id === id)
  const currentView = () => findDoor(location.hash.slice(1)) ? location.hash.slice(1) : 'home'

  function draw() {
    const view = currentView()
    if (location.hash && view === 'home') history.replaceState(history.state, '', location.pathname + location.search)
    const door = findDoor(view)
    scene.innerHTML = door ? subHtml(door) : homeHtml()
    document.title = (door ? door.title : '朱雀灵境') + ' · 魔法猫'
    if (window.MagicVisit) MagicVisit.record()
  }

  scene.addEventListener('click', (event) => {
    const doorButton = event.target.closest('[data-door]')
    if (doorButton) {
      location.hash = doorButton.dataset.door
      return
    }
    if (event.target.closest('[data-action="home"]')) {
      history.replaceState(history.state, '', location.pathname + location.search)
      draw()
      window.scrollTo(0, 0)
    }
  })

  window.addEventListener('hashchange', () => {
    draw()
    window.scrollTo(0, 0)
  })

  draw()
})()
