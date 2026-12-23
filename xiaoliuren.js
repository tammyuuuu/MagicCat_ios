/* 玄鸟占卜桌 · 玄武 · 小六壬：首页 / 起课 / 结果 / 竹册记录（本地存储）
 * 四色羽翼面板也在这里填充。
 * 起课规则与农历换算在 xiaoliuren_core.js（纯函数，可单测）。
 */
(() => {
  'use strict'

  const THEMES = [['rouge', '朱雀'], ['paper', '白虎'], ['jade', '玄武'], ['apricot', '青龙']]

  document.addEventListener('DOMContentLoaded', () => {
    /* east_nav.js 会给 #birdThemeToggle 挂上四象面板；页面自己填四色按钮。 */
    const box = document.querySelector('.bird-palette')
    if (box && !box.children.length) {
      box.innerHTML = THEMES.map(([id, name]) =>
        `<button type="button" data-palette="${id}" aria-label="${name}" title="${name}" aria-pressed="${id === 'jade'}">${EastNav.beastBadge(id)}<span>${name}</span></button>`
      ).join('')
    }
    box?.addEventListener('click', event => {
      const button = event.target.closest('button[data-palette]')
      if (!button || button.dataset.palette === 'jade') return
      location.href = EastNav.aspectPage(button.dataset.palette)
    })

    boot()
  })

  /* ---------- 小工具 ---------- */
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => (
    {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]
  ))
  const pad2 = (n) => String(n).padStart(2, '0')
  function fmtTime(ts) {
    const d = new Date(ts)
    if (Number.isNaN(d.getTime())) return ''
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  }
  function fmtDateInput(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` }
  function fmtTimeInput(d) { return `${pad2(d.getHours())}:${pad2(d.getMinutes())}` }
  function newId() { return 'xl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8) }

  const RECORD_KEY = 'xiaoliuren_records'
  const RECORD_LIMIT = 120
  const MAX_QUESTION = 80
  const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

  let scene = null
  let CORE = null

  /* ---------- 竹册记录（xiaoliuren_records，接入 MagicArchive「占卜记录」组） ---------- */
  function loadRecords() {
    try {
      const list = JSON.parse(localStorage.getItem(RECORD_KEY) || '[]')
      return Array.isArray(list) ? list.filter((r) => r && typeof r === 'object' && r.id) : []
    } catch (_) { return [] }
  }
  function saveRecords(list) {
    try { localStorage.setItem(RECORD_KEY, JSON.stringify(list.slice(0, RECORD_LIMIT))); return true }
    catch (_) { return false }
  }
  function findRecord(id) { return loadRecords().find((r) => r.id === id) || null }
  function pushRecord(rec) { const list = loadRecords(); list.unshift(rec); return saveRecords(list) }

  function makeRecord(c, question, mode) {
    return {
      id: newId(),
      question: String(question || '').trim().slice(0, MAX_QUESTION),
      time: c.time,
      mode: (mode === 'set' || mode === 'time') ? 'set' : 'now',
      createdAt: Date.now(),
      lunar: {
        year: c.lunar.year, month: c.lunar.month, day: c.lunar.day, isLeap: c.lunar.isLeap,
        yearName: c.lunar.yearName, monthName: c.lunar.monthName, dayName: c.lunar.dayName
      },
      hourIndex: c.hour.index,
      hourName: c.hour.name,
      finalId: c.final.id,
      finalName: c.final.name
    }
  }

  /* ---------- 现代辅助：所问之事的主题（AI 辅助，不是古籍原文） ---------- */
  const TOPIC_RULES = [
    ['career', /工作|事业|职业|求职|面试|升职|加薪|跳槽|创业|项目|合作|同事|领导|老板|公司|岗位|职称|业绩|客户/],
    ['study', /学习|学业|考试|升学|考研|高考|中考|成绩|录取|学校|读书|论文|留学|功课/],
    ['love', /感情|恋爱|爱情|婚姻|姻缘|对象|男友|女友|伴侣|夫妻|结婚|离婚|复婚|桃花|暗恋|相亲|复合|分手|喜欢/],
    ['wealth', /财运|财富|钱|投资|股票|基金|理财|收入|买房|房价|中奖|贷款|债务|赚钱|工资|薪资|生意|买卖|盈利|回本/],
    ['health', /健康|身体|生病|疾病|手术|康复|怀孕|孕|体检|失眠|病情/],
    ['family', /家庭|家人|父母|子女|孩子|亲戚|爸妈|儿子|女儿/],
    ['travel', /出行|旅行|旅游|搬家|出差|移民|签证|远行/],
    ['lawsuit', /诉讼|官司|纠纷|合同|仲裁/]
  ]
  const TOPIC_LABEL = {career: '事业', study: '学业', love: '感情', wealth: '财运', health: '健康',
    family: '家庭', travel: '出行', lawsuit: '诉讼', other: '所问之事'}
  const TOPIC_TIP = {
    career: '落在事业上，先把手上的职责与时机看清：能推进的按部就班去做，拿不准的先小步验证。',
    study: '落在学业上，先稳住日常功课，把目标拆成今天能完成的一步。',
    love: '落在感情上，重在看彼此的真实态度与相处，不凭一时情绪下结论。',
    wealth: '落在财务上，先看清收支与风险，不把预期当作确定收入。',
    health: '落在健康上，只作作息与情绪上的提醒，身体问题请及时就医。',
    family: '落在家庭上，先把话说开，多听对方的想法，再商量分工。',
    travel: '落在出行上，先核对时间、路线与准备，再决定是否动身。',
    lawsuit: '落在诉讼或纠纷上，先留存凭据、了解规则，必要时咨询专业人士。',
    other: '请结合所问之事的具体处境，取此课中可印证的部分自省。'
  }
  const TOPIC_ACTION = {
    career: '就所问的工作：先确认目标与截止时间，再把下一步拆成今天就能做完的一件事。',
    study: '就所问的学业：先稳住每天的复习节奏，把目标拆成今天能完成的一小步。',
    love: '就所问的感情：多听对方的真实想法，不凭一时情绪下结论。',
    wealth: '就所问的财务：先看清收支与风险，不把预期当作确定收入。',
    health: '就所问的健康：只作作息与情绪上的提醒，身体问题请及时就医。',
    family: '就所问的家庭：先把话说开，多听对方的想法，再商量分工。',
    travel: '就所问的出行：先核对时间、路线与准备，再决定是否动身。',
    lawsuit: '就所问的诉讼或纠纷：先留存凭据、了解规则，必要时咨询专业人士。',
    other: '把所问之事写成一句具体、可核对的话，只做下一步能验证的行动。'
  }
  function detectTopic(question) {
    const text = String(question || '')
    for (const [key, re] of TOPIC_RULES) if (re.test(text)) return key
    return 'other'
  }

  function aiLines(rec, c) {
    const q = String(rec.question || '').trim()
    const topic = detectTopic(q)
    const f = c.final
    return [
      (q ? `你问「${q}」。` : '你没有填写所占之事，可按一次泛问来读。')
        + `这一课以农历${c.lunar.monthName}${c.lunar.dayName}${c.hour.name}起，月落「${c.steps[0].name}」、日落「${c.steps[1].name}」、时落「${f.name}」，最终落宫为「${f.name}」。`,
      `「${f.name}」的课象提示：${f.sense}`,
      `把三宫连起来看：月宫为远因、日宫为近况、时宫为结果。${topic === 'other' ? TOPIC_TIP.other : `所问之事归入「${TOPIC_LABEL[topic]}」：${TOPIC_TIP[topic]}`}`,
      '以上是 AI 辅助的现代解读，不是古籍原文，也不是对未来的确定预言；请结合现实情况自行判断。'
    ]
  }

  function actionLines(rec) {
    const topic = detectTopic(rec.question)
    const c = CORE.cast(new Date(rec.time))
    const base = c ? c.final.advice.slice() : []
    base.push(TOPIC_ACTION[topic])
    return base
  }

  /* ---------- 路由 ---------- */
  function getRoute() {
    let hash = ''
    try { hash = decodeURIComponent(location.hash.replace(/^#\/?/, '')) } catch (_) { hash = location.hash.replace(/^#\/?/, '') }
    if (hash === '') return {view: 'home'}
    if (hash === 'draw') return {view: 'draw'}
    if (hash === 'records') return {view: 'records'}
    let m = /^(result|record)\/([A-Za-z0-9_\-]+)$/.exec(hash)
    if (m) return {view: 'saved', id: m[2], from: m[1]}
    return {view: 'home'}
  }
  function go(target) {
    if (target === 'home') {
      history.replaceState(history.state, '', location.pathname + location.search)
      render(); window.scrollTo(0, 0); return
    }
    if (target === 'draw') { location.hash = 'draw'; return }
    if (target === 'records') { location.hash = 'records'; return }
  }

  /* ---------- 首页：只留「开始起课」「查看记录」两个入口 ---------- */
  function homeHtml() {
    const records = loadRecords()
    return `<section class="xl-qview xl-yhome" aria-label="玄武 · 小六壬">
      <header class="xl-hero">
        <h1 class="xl-title">玄武 · 小六壬</h1>
        <p class="xl-verse">洞察时运 · 趋吉避凶</p>
      </header>
      <section class="xl-home-card" aria-label="小六壬入口">
        <div class="xl-section-label">起课问卜</div>
        <button type="button" class="xl-home-entry xl-home-entry--main" id="xiaoliurenBtn" data-go="draw">
          <span class="xl-home-entry-ico" aria-hidden="true">课</span>
          <span class="xl-home-entry-body"><b>开始起课</b><small>月 · 日 · 时 三数落宫</small></span>
          <span class="xl-home-entry-arrow" aria-hidden="true">›</span>
        </button>
        <button type="button" class="xl-home-entry" id="xiaoliurenRecordsBtn" data-go="records">
          <span class="xl-home-entry-ico" aria-hidden="true">册</span>
          <span class="xl-home-entry-body"><b>查看记录</b><small>玄武竹册 · 已存 ${records.length} 条</small></span>
          <span class="xl-home-entry-arrow" aria-hidden="true">›</span>
        </button>
      </section>
      <div class="xl-hint"><span class="xl-hint-line" aria-hidden="true"></span><span class="xl-hint-mark" aria-hidden="true">!</span><span>静心凝神，方得良卦。</span><span class="xl-hint-line" aria-hidden="true"></span></div>
    </section>`
  }

  /* ---------- 起课：两种方式 + 所占之事 ---------- */
  let casting = false
  function drawHtml() {
    const now = new Date()
    const order = CORE.PALACES.map((p) => `<span>${esc(p.name)}</span>`).join('<i>→</i>')
    return `<section class="xl-qview xl-draw" aria-labelledby="xlDrawTitle">
      <div class="xl-qtop"><button type="button" class="xl-back" data-go="home">‹ 玄武 · 小六壬</button><span class="xl-qtop-note">玄鸟占卜桌</span></div>
      <header class="xl-qhead">
        <p class="xl-qeyebrow">月 · 日 · 时 · 三 数 落 宫</p>
        <h1 class="xl-qtitle" id="xlDrawTitle">开始起课</h1>
        <p class="xl-qsub">从大安起正月 · 月上起日 · 日上起时</p>
      </header>
      <section class="xl-methodbox" aria-label="起课方式">
        <div class="xl-section-label">起课方式</div>
        <div class="xl-methods" role="radiogroup" aria-label="起课方式">
          <label class="xl-method"><input type="radio" name="xl-method" value="now" checked><svg class="xl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg><span>按当前时间起课</span></label>
          <label class="xl-method"><input type="radio" name="xl-method" value="time"><svg class="xl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2"/></svg><span>指定时间起课</span></label>
        </div>
        <div class="xl-clock" id="xlClock">
          <div class="xl-clock-row">
            <label class="xl-clock-field">日期<input type="date" id="xlDate" value="${fmtDateInput(now)}" min="1901-01-01" max="2100-12-31"></label>
            <label class="xl-clock-field">时刻<input type="time" id="xlTime" value="${fmtTimeInput(now)}"></label>
          </div>
          <p class="xl-clock-note">按当地钟表时间取农历月、日与时辰；23:00 起子时，晚子时不换农历日。</p>
        </div>
      </section>
      <section class="xl-ask">
        <label for="xiaoliurenQuestion">所占之事 <small>可留空</small></label>
        <textarea id="xiaoliurenQuestion" name="xiaoliurenQuestion" maxlength="${MAX_QUESTION}" rows="2" placeholder="请输入您想占卜的事情..." enterkeyhint="done"></textarea>
      </section>
      <button type="button" class="xl-castbtn" id="xlCastBtn">起 课</button>
      <p class="xl-drawstate" id="xlDrawState" role="status" aria-live="polite"></p>
      <p class="xl-drawhint">静心凝神，方得良卦。</p>
      <div class="xl-drawfoot"><button type="button" class="xl-textlink" data-go="records">查看竹册记录 ›</button></div>
      <div class="xl-rulebox">
        <h2>六宫顺序</h2>
        <div class="xl-ruleorder">${order}<i>…</i></div>
        <p>《万宝玉匣记》卷下〈李淳风六壬时课〉：「每从大安上起正月，月上起日，日上起时。」含起点计一，顺数至农历月、日与时辰；闰月按本月序。</p>
      </div>
    </section>`
  }

  function parseLocalDateTime(dateStr, timeStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) return null
    const [y, m, d] = dateStr.split('-').map(Number)
    const [hh, mm] = timeStr.split(':').map(Number)
    if (y < 1901 || y > 2100 || hh > 23 || mm > 59) return null
    const date = new Date(y, m - 1, d, hh, mm, 0, 0)
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null
    return date
  }

  function bindDraw() {
    casting = false
    const btn = document.getElementById('xlCastBtn')
    const input = document.getElementById('xiaoliurenQuestion')
    const state = document.getElementById('xlDrawState')
    const clock = document.getElementById('xlClock')
    const methods = document.querySelectorAll('input[name="xl-method"]')
    if (!btn) return

    const syncClock = () => {
      const isTime = !!document.querySelector('input[name="xl-method"]:checked')?.value.includes('time')
      if (clock) clock.classList.toggle('is-open', isTime)
    }
    const clearState = () => { if (state) state.textContent = '' }
    methods.forEach((el) => el.addEventListener('change', () => { syncClock(); clearState() }))
    const fieldIds = ['xlDate', 'xlTime', 'xiaoliurenQuestion']
    fieldIds.forEach((fieldId) => {
      const el = document.getElementById(fieldId)
      if (el) el.addEventListener('input', clearState)
    })
    syncClock()

    btn.addEventListener('click', () => {
      if (casting) return
      const methodEl = document.querySelector('input[name="xl-method"]:checked')
      const method = methodEl ? methodEl.value : 'now'
      let when
      if (method === 'time') {
        const dateStr = (document.getElementById('xlDate') || {}).value || ''
        const timeStr = (document.getElementById('xlTime') || {}).value || ''
        when = parseLocalDateTime(dateStr, timeStr)
        if (!when) { if (state) state.textContent = '请填写有效的日期与时刻（1901–2100）。'; return }
      } else {
        when = new Date()
      }
      const c = CORE.cast(when)
      if (!c) { if (state) state.textContent = '这个时间超出可起课的范围（1901–2100）。'; return }
      casting = true
      btn.disabled = true
      btn.textContent = '起课中…'
      if (state) state.textContent = '六宫流转，请静心…'
      const question = (input && input.value ? input.value : '').trim().slice(0, MAX_QUESTION)
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const wait = reduce ? 60 : 620
      window.setTimeout(() => {
        try {
          const rec = makeRecord(c, question, method)
          if (!pushRecord(rec)) throw new Error('无法写入玄武竹册')
          location.hash = 'result/' + rec.id
        } catch (err) {
          casting = false
          btn.disabled = false
          btn.textContent = '起 课'
          if (state) state.textContent = '未能完成起课，请稍后再试。'
        }
      }, wait)
    })
  }

  /* ---------- 结果 ---------- */
  function pathHtml(step) {
    const chips = step.path.map((p, i) =>
      `<span class="xl-path-chip${i === step.path.length - 1 ? ' is-hit' : ''}"><span class="xl-path-no">${p.no}</span>${esc(p.name)}</span>`).join('')
    return `<div class="xl-path" aria-label="${esc(step.label)}：${esc(step.countText)}，落 ${esc(step.name)}">${chips}</div>`
  }

  function stepsHtml(c) {
    const steps = c.steps
    const rules = [
      `从「大安」起正月，顺数至农历${esc(c.lunar.monthName)}（第 ${c.lunar.month} 数）——月落「${esc(steps[0].name)}」。`,
      `从月宫「${esc(steps[0].name)}」起初一，顺数至${esc(c.lunar.dayName)}（第 ${c.lunar.day} 数）——日落「${esc(steps[1].name)}」。`,
      `从日宫「${esc(steps[1].name)}」起子时，顺数至${esc(c.hour.name)}（第 ${c.hour.index + 1} 数）——时落「${esc(steps[2].name)}」。`
    ]
    const labels = ['起月 · 月宫', '起日 · 日宫', '起时 · 时宫']
    const items = steps.map((step, i) =>
      `<li class="xl-step"><div class="xl-step-head"><span class="xl-step-tag">${labels[i]}</span><span class="xl-step-title">${esc(step.countText)}</span><span class="xl-step-result">落宫 · ${esc(step.name)}</span></div><p class="xl-step-rule">${rules[i]}</p>${pathHtml(step)}</li>`).join('')
    const order = CORE.PALACES.map((p, i) =>
      `<li class="xl-orderitem${i === c.finalIndex ? ' is-final' : ''}"><span>${esc(p.name)}</span><small>${esc(p.spirit)}</small></li>`).join('<li class="xl-orderarrow" aria-hidden="true">→</li>')
    return `<section class="xl-panel xl-process-panel" aria-label="推算过程">
      <div class="xl-ph"><h2>推算过程</h2><span class="xl-origin-tag">含起点计一 · 接力顺数</span></div>
      <ol class="xl-steps">${items}</ol>
      <p class="xl-formula">每步含起点计一：起点就是第一数，再依次顺数。下标从 0 起：0 大安 · 1 留连 · 2 速喜 · 3 赤口 · 4 小吉 · 5 空亡。<br>验算：月位 (${c.lunar.month}−1) mod 6 = ${c.steps[0].index}；日位 (${c.steps[0].index}+${c.lunar.day}−1) mod 6 = ${c.steps[1].index}；时位 (${c.steps[1].index}+${c.hour.index + 1}−1) mod 6 = ${c.steps[2].index}。</p>
      <div class="xl-orderline"><b>六宫顺序 · 六神</b><ul class="xl-orderlist">${order}</ul></div>
    </section>`
  }

  function finalHtml(c) {
    const f = c.final
    return `<section class="xl-panel xl-palace-panel" aria-label="最终落宫">
      <div class="xl-ph"><h2>最终落宫</h2><span class="xl-origin-tag">时宫</span></div>
      <div class="xl-palacehero">
        <span class="xl-palace-seal" aria-hidden="true">${esc(f.name)}</span>
        <div class="xl-palace-main"><b>${esc(f.name)}</b><small>${esc(f.omen)} · 属${esc(f.element)} · ${esc(f.spirit)} · 主数 ${esc(f.numbers)}</small></div>
      </div>
      <div class="xl-palaceattrs">
        <div><span>宫位</span><b>第 ${c.finalIndex + 1} 宫 / 6</b></div>
        <div><span>五行</span><b>${esc(f.element)}</b></div>
        <div><span>六神</span><b>${esc(f.spirit)}</b></div>
        <div><span>主数</span><b>${esc(f.numbers)}</b></div>
        <div><span>象语</span><b>${esc(f.omen)}</b></div>
        <div><span>通行吉凶</span><b>${esc(f.luck)}</b></div>
      </div>
      <p class="xl-palace-note">「${esc(f.name)}」是六宫的第 ${c.finalIndex + 1} 位。五行、六神与主数依《玉匣记》「六壬时课」见本；「通行吉凶」为通行的小六壬分类，不是《玉匣记》断辞的原文。</p>
    </section>`
  }

  function resultHtml(rec) {
    const c = CORE.cast(new Date(rec.time))
    if (!c) return missingHtml()
    const f = c.final
    const d = new Date(rec.time)
    const weekday = WEEKDAYS[d.getDay()]
    const asked = rec.question ? esc(rec.question) : '未填写（泛问）'
    const ai = aiLines(rec, c).map((t) => `<p class="xl-para">${esc(t)}</p>`).join('')
    const acts = actionLines(rec).map((t) => `<li>${esc(t)}</li>`).join('')
    return `<section class="xl-qview xl-result" aria-labelledby="xlResultTitle">
      <div class="xl-qtop"><button type="button" class="xl-back" data-go="home">‹ 玄武 · 小六壬</button><span class="xl-qtop-note">玄鸟占卜桌</span></div>
      <header class="xl-rhead">
        <p class="xl-reyebrow">小六壬 · 月日时起课</p>
        <h1 class="xl-rname" id="xlResultTitle">${esc(f.name)}</h1>
        <p class="xl-rmeta"><span class="xl-grade">${esc(f.luck)}</span><span class="xl-rno">属${esc(f.element)} · ${esc(f.spirit)} · 主数 ${esc(f.numbers)}</span></p>
      </header>
      <div class="xl-qasked"><span>所占之事</span><p>${asked}</p></div>

      <section class="xl-panel xl-time-panel" aria-label="起课时间">
        <div class="xl-ph"><h2>起课时间</h2><span class="xl-origin-tag">钟表时 · 农历</span></div>
        <dl class="xl-timegrid">
          <dt>公历</dt><dd>${esc(c.dateText)} ${esc(c.clockText)} <small>星期${weekday}</small></dd>
          <dt>农历</dt><dd>${esc(c.lunar.yearName)} ${esc(c.lunar.monthName)}${esc(c.lunar.dayName)}</dd>
          <dt>时辰</dt><dd>${esc(c.hour.name)} <small>${esc(c.hour.range)}</small></dd>
          <dt>起课方式</dt><dd>${rec.mode === 'set' ? '指定时间起课' : '按当前时间起课'}</dd>
        </dl>
      </section>

      ${stepsHtml(c)}
      ${finalHtml(c)}

      <section class="xl-panel xl-panel-original" aria-label="课象解释">
        <div class="xl-ph"><h2>课象解释</h2><span class="xl-origin-tag">古籍断辞</span></div>
        <div class="xl-oracle" aria-label="断曰原文">${f.verse.map((line) => `<span>${esc(line)}</span>`).join('')}</div>
        <div class="xl-classic-note"><b>白话直解</b><p>${esc(f.gloss)}</p></div>
        <div class="xl-sense"><b>现代提示</b>${esc(f.sense)}</div>
        <p class="xl-src">断辞据 1896 年广州多文堂《中外褆福》「六壬时课」见本（转简体）；起课法见《万宝玉匣记》卷下〈李淳风六壬时课〉。</p>
      </section>

      <section class="xl-panel xl-ai-panel" aria-label="AI 分析">
        <div class="xl-ph"><h2>AI 分析</h2><span class="xl-ai-tag">AI 辅助 · 非古籍原文</span></div>
        ${ai}
      </section>
      <section class="xl-panel xl-ai-panel" aria-label="行动建议">
        <div class="xl-ph"><h2>行动建议</h2><span class="xl-ai-tag">AI 辅助 · 非古籍原文</span></div>
        <ul class="xl-advice">${acts}</ul>
      </section>

      <div class="xl-result-actions">
        <button type="button" class="xl-button-line" data-go="draw">再起一课</button>
        <button type="button" class="xl-button-line" data-go="records">查看竹册</button>
      </div>
      <p class="xl-qnote">起课时间：${esc(c.dateText)} ${esc(c.clockText)} · 已写入玄武竹册</p>
      <p class="xl-disclaimer">本页内容为传统民俗文化与娱乐参考，不构成医疗、法律、财务等专业建议。</p>
    </section>`
  }

  /* ---------- 竹册记录 ---------- */
  function recordItemHtml(rec) {
    const c = CORE.cast(new Date(rec.time))
    const name = c ? c.final.name : (rec.finalName || '')
    const sub = c ? `${c.lunar.monthName}${c.lunar.dayName} · ${c.hour.name}` : ''
    return `<article class="xl-recit" data-recid="${esc(rec.id)}">
      <button type="button" class="xl-recit-main" data-view-record="${esc(rec.id)}" aria-label="查看完整结果：${esc(name)} ${esc(sub)} ${esc(rec.question || '未填写所占之事')}">
        <span class="xl-recit-top"><span class="xl-recit-sys">小六壬 · 月日时课</span><span class="xl-recit-time">${esc(fmtTime(rec.time))}</span></span>
        <strong class="xl-recit-name">${esc(name)} · ${esc(c ? c.final.spirit : '')}</strong>
        <span class="xl-recit-sub">${esc(sub)} · ${esc(rec.question || '未填写所占之事')}</span>
        <span class="xl-recit-more">查看完整结果 ›</span>
      </button>
      <button type="button" class="xl-recit-del" data-delete="${esc(rec.id)}" aria-label="删除这条记录" title="删除">✕</button>
    </article>`
  }

  function recordsHtml() {
    const list = loadRecords()
    return `<section class="xl-qview xl-records" aria-labelledby="xlRecordsTitle">
      <div class="xl-qtop"><button type="button" class="xl-back" data-go="home">‹ 玄武 · 小六壬</button><span class="xl-qtop-note">玄鸟占卜桌</span></div>
      <header class="xl-qhead">
        <p class="xl-qeyebrow">玄 武 竹 册</p>
        <h1 class="xl-qtitle" id="xlRecordsTitle">查看记录</h1>
        <p class="xl-qsub">${list.length ? `共 ${list.length} 条小六壬记 · 点一条可重看完整结果` : '尚无一课'}</p>
      </header>
      ${list.length ? `<div class="xl-reclist">${list.map(recordItemHtml).join('')}</div>` :
        `<div class="xl-empty"><b>竹册空空</b><p>起一课，结果会自动写入这里。</p><button type="button" class="xl-button-line" data-go="draw">去开始起课</button></div>`}
      <p class="xl-qnote">竹册记在本地（xiaoliuren_records），随魔法档案备份，不上传网络。</p>
    </section>`
  }

  function missingHtml() {
    return `<section class="xl-qview"><div class="xl-qtop"><button type="button" class="xl-back" data-go="records">‹ 竹册</button><span class="xl-qtop-note">玄鸟占卜桌</span></div>
      <div class="xl-empty"><b>找不到这条记录</b><p>它可能已被删除，或被其他页面改动了。</p><button type="button" class="xl-button-line" data-go="records">回到竹册</button></div></section>`
  }

  /* ---------- 事件 ---------- */
  function onSceneClick(event) {
    const goEl = event.target.closest('[data-go]')
    if (goEl) { go(goEl.dataset.go); return }
    const viewEl = event.target.closest('[data-view-record]')
    if (viewEl) { location.hash = 'record/' + viewEl.dataset.viewRecord; return }
    const delEl = event.target.closest('[data-delete]')
    if (delEl) {
      const id = delEl.dataset.delete
      if (!confirm('删除这条记录？删除后无法恢复。')) return
      saveRecords(loadRecords().filter((r) => r.id !== id))
      render()
    }
  }

  /* ---------- 渲染入口 ---------- */
  function render() {
    const route = getRoute()
    scene.dataset.view = route.view
    casting = false
    if (route.view === 'draw') {
      scene.innerHTML = drawHtml()
      bindDraw()
      document.title = '开始起课 · 玄武 · 小六壬 · 魔法猫'
    } else if (route.view === 'records') {
      scene.innerHTML = recordsHtml()
      document.title = '查看记录 · 玄武 · 小六壬 · 魔法猫'
    } else if (route.view === 'saved') {
      const rec = findRecord(route.id)
      if (!rec) { scene.innerHTML = missingHtml(); document.title = '记录不存在 · 玄武 · 小六壬 · 魔法猫'; return }
      scene.innerHTML = resultHtml(rec)
      document.title = (rec.finalName || '小六壬结果') + ' · 玄武 · 小六壬 · 魔法猫'
    } else {
      scene.innerHTML = homeHtml()
      document.title = '玄武 · 小六壬 · 魔法猫'
    }
    try { scene.scrollTop = 0 } catch (_) {}
    if (window.MagicVisit) {
      try { MagicVisit.record() } catch (_) {}
    }
  }

  function boot() {
    scene = document.querySelector('#xiaoliurenScene')
    if (!scene) return
    CORE = window.XiaoliurenCore
    if (!CORE) {
      scene.innerHTML = '<section class="xl-qview"><div class="xl-empty"><b>小六壬课数据未能载入</b><p>请刷新页面后重试。</p></div></section>'
      return
    }
    scene.addEventListener('click', onSceneClick)
    window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0) })
    render()
  }
})()
