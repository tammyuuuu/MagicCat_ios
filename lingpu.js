/* 太虚灵境 · 青龙灵圃 — the reference-led home prototype. */
(() => {
  'use strict'

  const scene = document.querySelector('#lingpuScene')
  if (!scene) return

  // The numbers reproduce the supplied reference as a layout sample.  They are
  // not a ruleset: 灵植灵性 / 品阶 / 契合度 still need their own rule document.
  const DATA = {name: '青木灵根', verse: '青龙守木 · 灵植生息', essence: 60, rank: '灵芽', fit: '1.76×', collected: 2, total: 16}

  const DOORS = [
    {id: 'garden', title: '灵植园', sub: '培育 · 照料', art: '图片/灵圃/garden.webp', blurb: '种下一株灵植，浇水、照料，看它慢慢长成。'},
    {id: 'dew', title: '灵露池', sub: '滋养 · 进阶', art: '图片/灵圃/dew.webp', blurb: '以灵露滋养灵植，让灵性与品阶继续生长。'},
    {id: 'codex', title: '万木录', sub: '图鉴 · 收藏', art: '图片/灵圃/codex.webp', blurb: '收录遇见过的灵植，翻看它们的来历与图鉴。'},
  ]

  const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]))

  function homeHtml() {
    const pct = Math.max(0, Math.min(100, Number(DATA.essence) || 0))
    return `<section class="lp-home" aria-label="青龙灵圃">
      <img class="lp-hero" src="图片/灵圃/lingpu-hero.webp" width="940" height="842" alt="月洞金环里，青木灵根生在青玉莲台上">
      <h1 class="lp-name">${esc(DATA.name)}</h1>
      <p class="lp-verse">${esc(DATA.verse)}</p>
      <section class="lp-summary" aria-label="灵植总览">
        <div class="lp-bar">
          <span class="lp-bar-label">灵植灵性</span>
          <div class="lp-meter" role="progressbar" aria-label="灵植灵性" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-valuetext="${pct}%"><i style="--v:${pct}%"></i></div>
          <b>${pct}%</b>
        </div>
        <div class="lp-metrics">
          <div><span>灵植品阶</span><strong>${esc(DATA.rank)}</strong></div>
          <div><span>灵气契合</span><strong>${esc(DATA.fit)}</strong></div>
          <div><span>灵植收藏</span><strong>${esc(DATA.collected)} / ${esc(DATA.total)}</strong></div>
        </div>
      </section>
      <div class="lp-doors">
        ${DOORS.map((door) => `<button type="button" class="lp-door" data-door="${door.id}" aria-label="${esc(door.title)}，${esc(door.sub)}"><img src="${door.art}" width="320" height="320" alt=""><b>${esc(door.title)}</b><small>${esc(door.sub)}</small></button>`).join('')}
      </div>
    </section>`
  }

  function subHtml(door) {
    return `<section class="lp-sub" aria-labelledby="lpSubTitle">
      <button type="button" class="lp-back" data-action="home" aria-label="返回青龙灵圃">‹ 灵圃</button>
      <div class="lp-sub-art"><img src="${door.art}" width="320" height="320" alt=""></div>
      <h1 id="lpSubTitle">${esc(door.title)}</h1>
      <p class="lp-sub-sub">${esc(door.sub)}</p>
      <div class="lp-sub-card"><p>${esc(door.blurb)}</p><p>入口已接通 · 完整玩法将在下一阶段接入</p></div>
    </section>`
  }

  const findDoor = (id) => DOORS.find((door) => door.id === id)
  const currentView = () => findDoor(location.hash.slice(1)) ? location.hash.slice(1) : 'home'

  function draw() {
    const view = currentView()
    if (location.hash && view === 'home') history.replaceState(history.state, '', location.pathname + location.search)
    const door = findDoor(view)
    scene.innerHTML = door ? subHtml(door) : homeHtml()
    document.title = (door ? door.title : '灵圃') + ' · 魔法猫'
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
