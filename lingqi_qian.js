/* 玄鸟占卜桌 · 白虎 · 灵棋：灵棋占卜 / 掷棋 / 结果 / 竹册记录（本地存储） */
(() => {
  'use strict'

  const scene = document.querySelector('#lingqiScene')
  if (!scene) return
  const DATA = window.LINGQI_QIAN_DATA
  if (!Array.isArray(DATA) || DATA.length !== 125) {
    scene.innerHTML = '<section class="lqg-qview"><div class="lqg-empty"><b>灵棋课数据未能载入</b><p>请刷新页面后重试。</p></div></section>'
    return
  }

  const BY_COUNTS = new Map(DATA.map((entry) => [entry.counts.join(','), entry]))
  const RECORD_KEY = 'lingqi_records'
  const RECORD_LIMIT = 120
  const MAX_QUESTION = 80
  const CN = ['○', '一', '二', '三', '四']
  const POS = ['上', '中', '下']
  const SPAN = ['天', '人', '地']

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
  function newId() {
    return 'lq_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
  }

  /* ---------- 「上 a 中 b 下 c」的课名写法（含「○○○」阴漫课） ---------- */
  function codeText(counts) {
    const parts = []
    if (counts[0]) parts.push(CN[counts[0]] + '上')
    if (counts[1]) parts.push(CN[counts[1]] + '中')
    if (counts[2]) parts.push(CN[counts[2]] + '下')
    return parts.join('') || '○○○'
  }

  /* ---------- 十二枚棋子一次掷：四枚上、四枚中、四枚下；字面朝上才计入 ---------- */
  function countsFromBits(bits) {
    const out = [0, 0, 0]
    for (let i = 0; i < 12; i++) if (bits[i]) out[Math.floor(i / 4)]++
    return out
  }
  function randomCounts() {
    if (!window.crypto || !window.crypto.getRandomValues) throw new Error('安全随机数不可用')
    const buf = new Uint32Array(12)
    window.crypto.getRandomValues(buf)
    return countsFromBits(Array.from(buf, (n) => n & 1))
  }

  /* ---------- 六戊日不占（日柱天干 = 戊；锚点 2000-01-01 = 戊午日，甲子序 54，同 liuyao_core.ganzhi.day） ---------- */
  function isWuDay(date) {
    const d = date instanceof Date ? date : (date == null ? new Date() : new Date(date))
    if (Number.isNaN(d.getTime())) return false
    const days = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2000, 0, 1)) / 86400000)
    const idx = (((days + 54) % 60) + 60) % 60
    return idx % 10 === 4
  }
  function wuNoticeHtml() {
    if (!isWuDay()) return ''
    return '<p class="lqg-wu" role="alert"><b>六戊日不占</b>　今日是六戊日，古法忌占，不宜起卦，请改日再来。</p>'
  }

  /* ---------- 竹册记录（lingqi_records，接入 MagicArchive「占卜记录」组） ---------- */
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
  function pushRecord(rec) {
    const list = loadRecords()
    list.unshift(rec)
    return saveRecords(list)
  }

  function makeRecord(entry, question) {
    const q = String(question || '').trim().slice(0, MAX_QUESTION)
    return {
      id: newId(), no: entry.id, name: entry.name, zhi: entry.zhi,
      counts: entry.counts.slice(), question: q, time: Date.now(),
      entry: JSON.parse(JSON.stringify(entry))
    }
  }

  /* ---------- AI 解读：现代白话，明确与原文/四家注分开 ---------- */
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
  const TOPIC_TIP = {
    career: '落在事业上，先把职责与时机看清：能推进的按部就班去做，拿不准的先小步验证。',
    study: '落在学业上，先稳住日常功课，把目标拆成今天能完成的一步。',
    love: '落在感情上，重在看彼此的真实态度与相处，不凭一时情绪下结论。',
    wealth: '落在财务上，先看清收支与风险，不把预期当作确定收入。',
    health: '落在健康上，只作作息与情绪上的提醒，身体问题请及时就医。',
    family: '落在家庭上，先把话说开，多听对方的想法，再商量分工。',
    travel: '落在出行上，先核对时间、路线与准备，再决定是否动身。',
    lawsuit: '落在诉讼或纠纷上，先留存凭据、了解规则，必要时咨询专业人士。',
    other: '请结合所问之事的具体处境，取此课象辞中可印证的部分自省。'
  }
  function detectTopic(question) {
    const text = String(question || '')
    for (const [key, re] of TOPIC_RULES) if (re.test(text)) return key
    return 'other'
  }
  const AI_STEPS = [
    '先把所问之事写成一句具体、可核对的话，分清哪些是自己能做的。',
    '从象辞里挑出最触动你的一句，写下它与你处境的对应，再去核对事实。',
    '若涉及健康、法律或重要财物，请找对应专业人士，不以占卜代替。'
  ]
  function aiLines(rec) {
    const e = rec.entry
    const q = String(rec.question || '').trim()
    const topic = detectTopic(q)
    return [
      (q ? `你问「${q}」。` : '你未填写所占之事，可把它当作一次泛问。')
        + `这一课以「${e.zhi}」为象题，象辞说：「${e.xiang}」`,
      `把象辞当作一面镜子：先看「${e.zhi.replace(/之象$/, '')}」所写的处境与你眼前的事哪里相应，再决定是进、是守，还是先缓一步。`,
      TOPIC_TIP[topic],
      '以上是现代白话的 AI 辅助解读，不是《灵棋经》原文，也不是对未来的确定预言；请与原文和四家注分开看。'
    ]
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

  /* ---------- 首页：只保留「灵棋占卜」「查看记录」两个入口 ---------- */
  function homeHtml() {
    const records = loadRecords()
    return `<section class="lqg-qview lqg-yqhome" aria-label="白虎 · 灵棋">
      <header class="lq-hero">
        <h1 class="lq-title">白虎 · 灵棋</h1>
        <p class="lq-verse">运筹帷幄 · 决断吉凶</p>
      </header>
      <section class="lq-card lqg-home-card" aria-label="灵棋入口">
        <div class="lq-section-label">灵棋问卜</div>
        <button type="button" class="lqg-home-entry lqg-home-entry--main" id="lingqiBtn" data-go="draw">
          <span class="lqg-home-entry-ico" aria-hidden="true">棋</span>
          <span class="lqg-home-entry-body"><b>灵棋占卜</b><small>十二枚棋子 · 一掷成卦</small></span>
          <span class="lqg-home-entry-arrow" aria-hidden="true">›</span>
        </button>
        <button type="button" class="lqg-home-entry" id="lingqiRecordsBtn" data-go="records">
          <span class="lqg-home-entry-ico" aria-hidden="true">册</span>
          <span class="lqg-home-entry-body"><b>查看记录</b><small>白虎竹册 · 已存 ${records.length} 条</small></span>
          <span class="lqg-home-entry-arrow" aria-hidden="true">›</span>
        </button>
      </section>
      ${wuNoticeHtml()}
      <div class="lq-hint"><span class="lq-hint-line" aria-hidden="true"></span><span class="lq-hint-mark" aria-hidden="true">!</span><span>静心凝神，方得良卦。</span><span class="lq-hint-line" aria-hidden="true"></span></div>
    </section>`
  }

  /* ---------- 灵棋占卜（掷棋） ---------- */
  let drawing = false

  function coinsHtml() {
    return `<div class="lqg-coins" id="lqgCoins" role="img" aria-label="十二枚灵棋：上四枚、中四枚、下四枚">
      ${POS.map((p, i) => `<div class="lqg-coin-col"><span class="lqg-coin-label">${p} · ${SPAN[i]}</span><span class="lqg-coin-row">${Array.from({length: 4}, () => `<i class="lqg-coin">${p}</i>`).join('')}</span></div>`).join('')}
    </div>`
  }

  function drawHtml() {
    const blocked = isWuDay()
    return `<section class="lqg-qview lqg-draw" aria-labelledby="lqgDrawTitle">
      <div class="lqg-qtop"><button type="button" class="lqg-back" data-go="home">‹ 白虎 · 灵棋</button><span class="lqg-qtop-note">玄鸟占卜桌</span></div>
      <header class="lqg-qhead">
        <p class="lqg-qeyebrow">灵棋经 · 十二棋子</p>
        <h1 class="lqg-qtitle" id="lqgDrawTitle">灵棋占卜</h1>
        <p class="lqg-qsub">十二棋一时掷 · 依上中下成卦</p>
      </header>
      ${wuNoticeHtml()}
      ${coinsHtml()}
      <section class="lqg-ask">
        <label for="lingqiQuestion">所占之事 <small>可留空</small></label>
        <textarea id="lingqiQuestion" name="lingqiQuestion" maxlength="${MAX_QUESTION}" rows="2" placeholder="请输入您想占卜的事情..." enterkeyhint="done"></textarea>
      </section>
      <button type="button" class="lqg-drawbtn" id="lingqiDrawBtn"${blocked ? ' disabled' : ''}>${blocked ? '今日不宜占卜' : '掷 棋'}</button>
      <p class="lqg-drawstate" id="lqgDrawState" role="status" aria-live="polite"></p>
      <p class="lqg-drawhint">静心凝神，方得良卦。</p>
      <div class="lqg-drawfoot"><button type="button" class="lqg-textlink" data-go="records">查看竹册记录 ›</button></div>
      <p class="lqg-qnote">十二枚棋子同时掷出，只掷一次；按「上／中／下」字面朝上的枚数成卦。<br>原文以《四库全书》本《灵棋经》为主，道藏本对校。</p>
    </section>`
  }

  function bindDraw() {
    drawing = false
    const btn = document.getElementById('lingqiDrawBtn')
    const input = document.getElementById('lingqiQuestion')
    const coins = document.getElementById('lqgCoins')
    const state = document.getElementById('lqgDrawState')
    if (!btn || btn.disabled) return
    btn.addEventListener('click', () => {
      if (drawing) return
      drawing = true
      btn.disabled = true
      btn.textContent = '掷棋中…'
      if (coins) coins.classList.add('is-rolling')
      state.textContent = '十二枚灵棋一时掷出，请静心…'
      const question = (input && input.value ? input.value : '').trim().slice(0, MAX_QUESTION)
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const wait = reduce ? 80 : 1350
      window.setTimeout(() => {
        try {
          const counts = randomCounts()
          const entry = BY_COUNTS.get(counts.join(','))
          if (!entry) throw new Error('没有对应的灵棋课')
          const rec = makeRecord(entry, question)
          if (!pushRecord(rec)) throw new Error('无法写入白虎竹册')
          location.hash = 'result/' + rec.id
        } catch (err) {
          drawing = false
          btn.disabled = false
          btn.textContent = '掷 棋'
          if (coins) coins.classList.remove('is-rolling')
          state.textContent = '未能完成掷棋，请稍后再试。'
        }
      }, wait)
    })
  }

  /* ---------- 棋子排列 ---------- */
  function arrangeHtml(entry) {
    const c = entry.counts
    const total = c[0] + c[1] + c[2]
    const cols = POS.map((p, i) => `<div class="lqg-arrange-col">
        <span class="lqg-arrange-pos">${p}<small>${SPAN[i]}</small></span>
        <span class="lqg-arrange-dots" aria-hidden="true">${Array.from({length: 4}, (_, j) => `<i${j < c[i] ? ' class="is-on"' : ''}></i>`).join('')}</span>
        <b class="lqg-arrange-n">${c[i]}</b>
      </div>`).join('')
    return `<section class="lqg-panel lqg-arrange-panel" aria-label="棋子排列：${esc(codeText(c))}，上 ${c[0]} 枚、中 ${c[1]} 枚、下 ${c[2]} 枚">
      <div class="lqg-ph"><h2>棋子排列</h2><span class="lqg-origin-tag">三才位</span></div>
      <div class="lqg-arrange">${cols}</div>
      <p class="lqg-arrange-code">${esc(codeText(c))}</p>
      <p class="lqg-arrange-note">${total === 0 ? '十二棋皆覆，无字 · 阴漫课（无象卦）' : `上为天 · 中为人 · 下为地　｜　仰面 ${total} 枚，覆面 ${12 - total} 枚`}</p>
    </section>`
  }

  /* ---------- 结果：原文 · 四家注 · AI 解读 ---------- */
  function notesHtml(e) {
    const notes = [
      ['yan', '颜注', '晋 · 颜幼明', e.yan],
      ['he', '何注', '宋 · 何承天', e.he],
      ['chen', '陈注', '元 · 陈师凯', e.chen],
      ['liu', '刘注', '明 · 刘基', e.liu]
    ]
    return `<section class="lqg-panel lqg-notes" aria-label="四家注">
      <div class="lqg-ph"><h2>四家注</h2><span class="lqg-origin-tag">古籍注疏</span></div>
      ${notes.map(([key, title, who, text]) => `<article class="lqg-note" data-note="${key}">
        <h3>${title}<small>${who}</small>${(e.filled || []).includes(key) ? '<em>清刘晚荣辑本补</em>' : ''}</h3>
        <p>${esc(text)}</p>
      </article>`).join('')}
    </section>`
  }

  function aiHtml(rec) {
    return `<section class="lqg-panel lqg-ai-panel" aria-label="AI 解读">
      <div class="lqg-ph"><h2>AI 解读</h2><span class="lqg-ai-tag">AI 辅助 · 非古籍原文</span></div>
      ${aiLines(rec).map((line) => `<p class="lqg-para">${esc(line)}</p>`).join('')}
      <ul class="lqg-advice">${AI_STEPS.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
    </section>`
  }

  function resultHtml(rec) {
    const e = rec.entry
    if (!e) return missingHtml()
    return `<section class="lqg-qview lqg-result" aria-labelledby="lqgResultTitle">
      <div class="lqg-qtop"><button type="button" class="lqg-back" data-go="home">‹ 白虎 · 灵棋</button><span class="lqg-qtop-note">玄鸟占卜桌</span></div>
      <header class="lqg-rhead">
        <p class="lqg-reyebrow">灵棋经 · 第 ${e.id} 课</p>
        <h1 class="lqg-rname" id="lqgResultTitle">${esc(e.name)} · ${esc(e.zhi)}</h1>
        <p class="lqg-rmeta">${esc(codeText(e.counts))}${e.qi ? `　·　${esc(e.qi)} · ${esc(e.gua)} · ${esc(e.fang)}` : ''}</p>
      </header>
      ${arrangeHtml(e)}
      <section class="lqg-panel lqg-panel-original">
        <div class="lqg-ph"><h2>象曰</h2><span class="lqg-origin-tag">古籍原文</span></div>
        <p class="lqg-xiang">${esc(e.xiang)}</p>
      </section>
      <section class="lqg-panel">
        <div class="lqg-ph"><h2>诗曰</h2><span class="lqg-origin-tag">古籍原文</span></div>
        <p class="lqg-shi">${esc(e.shi)}</p>
      </section>
      ${notesHtml(e)}
      ${aiHtml(rec)}
      <div class="lqg-result-actions">
        <button type="button" class="lqg-button-line" data-go="draw">再占一卦</button>
        <button type="button" class="lqg-button-line" data-go="records">查看竹册</button>
      </div>
      <p class="lqg-qnote">占问时间：${esc(fmtTime(rec.time))} · 已写入白虎竹册<br>原文以《四库全书》本《灵棋经》为主，道藏本对校。</p>
    </section>`
  }

  /* ---------- 竹册记录 ---------- */
  function recordItemHtml(rec) {
    const e = rec.entry || {}
    return `<article class="lqg-recit" data-recid="${esc(rec.id)}">
      <button type="button" class="lqg-recit-main" data-view-record="${esc(rec.id)}" aria-label="查看完整结果：${esc(e.name || rec.name || '')} ${esc(e.zhi || rec.zhi || '')}">
        <span class="lqg-recit-top"><span class="lqg-recit-sys">灵棋经 · 第 ${esc(rec.no || e.id || '')} 课</span><span class="lqg-recit-time">${esc(fmtTime(rec.time))}</span></span>
        <strong class="lqg-recit-name">${esc(e.name || rec.name || '')} · ${esc(e.zhi || rec.zhi || '')}</strong>
        <span class="lqg-recit-grade">${esc(codeText(rec.counts || e.counts || [0, 0, 0]))} · ${esc(rec.question || '未填写所占之事')}</span>
        <span class="lqg-recit-more">查看完整结果 ›</span>
      </button>
      <button type="button" class="lqg-recit-del" data-delete="${esc(rec.id)}" aria-label="删除这条记录" title="删除">✕</button>
    </article>`
  }

  function recordsHtml() {
    const list = loadRecords()
    return `<section class="lqg-qview lqg-records" aria-labelledby="lqgRecordsTitle">
      <div class="lqg-qtop"><button type="button" class="lqg-back" data-go="home">‹ 白虎 · 灵棋</button><span class="lqg-qtop-note">玄鸟占卜桌</span></div>
      <header class="lqg-qhead">
        <p class="lqg-qeyebrow">白 虎 竹 册</p>
        <h1 class="lqg-qtitle" id="lqgRecordsTitle">查看记录</h1>
        <p class="lqg-qsub">${list.length ? `共 ${list.length} 条灵棋记 · 点一条可重看完整结果` : '尚无一课'}</p>
      </header>
      ${list.length ? `<div class="lqg-reclist">${list.map(recordItemHtml).join('')}</div>` :
        `<div class="lqg-empty"><b>竹册空空</b><p>掷一棋，结果会自动写入这里。</p><button type="button" class="lqg-button-line" data-go="draw">去灵棋占卜</button></div>`}
      <p class="lqg-qnote">竹册记在本地（lingqi_records），随魔法档案备份，不上传网络。</p>
    </section>`
  }

  function missingHtml() {
    return `<section class="lqg-qview"><div class="lqg-qtop"><button type="button" class="lqg-back" data-go="records">‹ 竹册</button><span class="lqg-qtop-note">玄鸟占卜桌</span></div>
      <div class="lqg-empty"><b>找不到这条记录</b><p>它可能已被删除，或被其他页面改动了。</p><button type="button" class="lqg-button-line" data-go="records">回到竹册</button></div></section>`
  }

  /* ---------- 事件 ---------- */
  scene.addEventListener('click', (event) => {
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
  })

  /* ---------- 渲染入口 ---------- */
  function render() {
    const route = getRoute()
    scene.dataset.view = route.view
    scene.removeAttribute('data-chart')
    drawing = false
    if (route.view === 'draw') {
      scene.innerHTML = drawHtml()
      bindDraw()
      document.title = '灵棋占卜 · 白虎 · 灵棋 · 魔法猫'
    } else if (route.view === 'records') {
      scene.innerHTML = recordsHtml()
      document.title = '查看记录 · 白虎 · 灵棋 · 魔法猫'
    } else if (route.view === 'saved') {
      const rec = findRecord(route.id)
      if (!rec) { scene.innerHTML = missingHtml(); document.title = '记录不存在 · 白虎 · 灵棋 · 魔法猫'; return }
      scene.innerHTML = resultHtml(rec)
      document.title = (rec.name || '灵棋结果') + ' · 白虎 · 灵棋 · 魔法猫'
    } else {
      scene.innerHTML = homeHtml()
      document.title = '白虎 · 灵棋 · 魔法猫'
    }
    if (window.MagicVisit) {
      try { MagicVisit.record() } catch (_) {}
    }
  }

  window.LingqiQian = { isWuDay, countsFromBits, codeText }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0) })
  render()
})()
