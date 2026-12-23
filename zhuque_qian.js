/* 朱雀灵境 · 摇签：签谱选择 / 摇签 / 结果 / 竹册记录（本地存储） */
(() => {
  'use strict'

  const scene = document.querySelector('#yaoqianScene')
  if (!scene) return
  const DATA = window.ZHUQUE_QIAN_DATA
  if (!DATA) {
    scene.innerHTML = '<section class="zq-qview"><div class="zq-empty"><b>签谱数据未能载入</b><p>请刷新页面后重试。</p></div></section>'
    return
  }

  const CHART_ORDER = ['guanyin', 'guandi', 'zhouyi']
  const CHARTS = {
    guanyin: {
      key: 'guanyin', name: '观音灵签', short: '观音', unit: '签', seal: '观',
      edition: '清光绪十年（1884）刻本', fields: '签诗 · 签题 · 吉凶 · 典故',
      tagline: '观音慈航 · 百签照心', intro: '《观音灵》清光绪十年（1884）刻本 · 共 100 签'
    },
    guandi: {
      key: 'guandi', name: '关帝灵签', short: '关帝', unit: '签', seal: '帝',
      edition: '清刊本 · 姑苏钮氏藏板', fields: '圣意 · 东坡解 · 碧仙注',
      tagline: '关圣帝君 · 忠义鉴心', intro: '《关圣帝君灵签》清刊本 · 共 100 签'
    },
    zhouyi: {
      key: 'zhouyi', name: '周易签', short: '周易', unit: '卦', seal: '易',
      edition: '《周易》通行本', fields: '卦辞 · 彖传 · 象传 · 六爻',
      tagline: '六十四卦 · 观象玩辞', intro: '《周易》六十四卦 · 共 64 卦'
    }
  }

  const RECORD_KEY = 'zhuque_qian_records'
  const RECORD_LIMIT = 120
  const MAX_QUESTION = 80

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
  function safeArray(value) { return Array.isArray(value) ? value : [] }

  /* ---------- 竹册记录（统一保存在 zhuque_qian_records） ---------- */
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
  function newId() {
    return 'zq_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
  }

  /* ---------- 所占之事的主题判断（只作现代辅助分析的入口） ---------- */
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
    career: '落在事业上，先把职责与时机看清：能推进的按部就班去做，拿不准的先小步验证。',
    study: '落在学业上，先稳住日常功课，把目标拆成今天能完成的一步。',
    love: '落在感情上，重在看彼此的真实态度与相处，不凭一时情绪下结论。',
    wealth: '落在财务上，先看清收支与风险，不把预期当作确定收入。',
    health: '落在健康上，只作作息与情绪上的提醒，身体问题请及时就医。',
    family: '落在家庭上，先把话说开，多听对方的想法，再商量分工。',
    travel: '落在出行上，先核对时间、路线与准备，再决定是否动身。',
    lawsuit: '落在诉讼或纠纷上，先留存凭据、了解规则，必要时咨询专业人士。',
    other: '请结合所问之事的具体处境，取此签中可印证的部分自省。'
  }
  function detectTopic(question) {
    const text = String(question || '')
    for (const [key, re] of TOPIC_RULES) if (re.test(text)) return key
    return 'other'
  }

  function overallOf(system, entry) {
    if (system === 'zhouyi') return entry.ai.meaning
    if (system === 'guandi') return entry.modern.overall
    return entry.modern.text
  }
  function focusedFor(system, entry, question, topic) {
    const q = String(question || '').trim()
    if (!q) return '未填写所占之事。可把此签当作泛问参考：' + overallOf(system, entry)
    if (system === 'guanyin') {
      const key = topic === 'study' ? 'education' : topic
      const theme = entry.modern.topics && entry.modern.topics[key]
      if (theme) return '你问「' + q + '」。' + theme
      return '你问「' + q + '」。' + entry.modern.text + ' 就' + TOPIC_LABEL[topic] + '而言，可依此签的' + (entry.grade || '') + '之意，结合眼前实际的轻重缓急来体会。'
    }
    if (system === 'guandi') {
      const hint = topic !== 'other' ? '圣意说：「' + entry.original.shengyi + '」。' : ''
      return '你问「' + q + '」。此签为' + entry.grade + '。' + hint + '整体寓意为：' + entry.modern.overall
    }
    return '你问「' + q + '」。' + entry.full + '（' + entry.symbol + '）：' + entry.ai.meaning + ' ' + TOPIC_TIP[topic]
  }

  function buildReading(system, entry, question) {
    const topic = detectTopic(question)
    return {
      topic,
      topicLabel: TOPIC_LABEL[topic],
      focused: focusedFor(system, entry, question, topic),
      advice: safeArray(entry.ai && entry.ai.advice).slice(),
      overall: overallOf(system, entry)
    }
  }

  function makeRecord(system, entry, question) {
    const q = String(question || '').trim().slice(0, MAX_QUESTION)
    const name = system === 'zhouyi' ? entry.full : system === 'guanyin' ? entry.title : safeArray(entry.allusions).join(' · ')
    const no = system === 'zhouyi' ? entry.seq : entry.no
    return {
      id: newId(), system, no, name,
      grade: entry.grade || '',
      question: q, time: Date.now(),
      entry: JSON.parse(JSON.stringify(entry)),
      reading: buildReading(system, entry, q)
    }
  }

  function pushRecord(rec) {
    const list = loadRecords()
    list.unshift(rec)
    return saveRecords(list)
  }

  /* ---------- 路由 ---------- */
  function getRoute() {
    let hash = ''
    try { hash = decodeURIComponent(location.hash.replace(/^#\/?/, '')) } catch (_) { hash = location.hash.replace(/^#\/?/, '') }
    if (hash === '') return {view: 'home'}
    if (hash === 'pool') return {view: 'pool'}
    if (hash === 'records') return {view: 'records'}
    let m = /^draw\/(guanyin|guandi|zhouyi)$/.exec(hash)
    if (m) return {view: 'draw', chart: m[1]}
    m = /^(result|record)\/([A-Za-z0-9_\-]+)$/.exec(hash)
    if (m) return {view: 'saved', id: m[2], from: m[1]}
    return {view: 'home'}
  }
  function go(target) {
    if (target === 'home') {
      history.replaceState(history.state, '', location.pathname + location.search)
      render(); window.scrollTo(0, 0); return
    }
    if (target === 'pool') { location.hash = 'pool'; return }
    if (target === 'records') { location.hash = 'records'; return }
    if (target.startsWith('draw:')) { location.hash = 'draw/' + target.slice(5); return }
  }

  /* ---------- 玄鸟占卜桌 · 朱雀主页（沿用原 yq-hero / yq-card 视觉） ---------- */
  function homeHtml() {
    const records = loadRecords()
    return `<section class="zq-qview zq-yqhome" aria-label="朱雀 · 摇签">
      <header class="yq-hero">
        <h1 class="yq-title">朱雀 · 摇签</h1>
        <p class="yq-verse">摇签问卜 · 心诚则灵</p>
      </header>
      <section class="yq-card zq-home-card" aria-label="摇签入口">
        <div class="yq-section-label">摇签问卜</div>
        <button type="button" class="zq-home-entry zq-home-entry--main" id="yaoqianBtn" data-go="pool">
          <span class="zq-home-entry-ico" aria-hidden="true">签</span>
          <span class="zq-home-entry-body"><b>选择签筒</b><small>观音灵签 · 关帝灵签 · 周易签</small></span>
          <span class="zq-home-entry-arrow" aria-hidden="true">›</span>
        </button>
        <button type="button" class="zq-home-entry" data-go="records">
          <span class="zq-home-entry-ico" aria-hidden="true">册</span>
          <span class="zq-home-entry-body"><b>查看记录</b><small>朱雀竹册 · 已存 ${records.length} 条</small></span>
          <span class="zq-home-entry-arrow" aria-hidden="true">›</span>
        </button>
      </section>
      <div class="yq-hint"><span class="yq-hint-line" aria-hidden="true"></span><span class="yq-hint-mark" aria-hidden="true">!</span><span>摇动签筒，静待天意</span><span class="yq-hint-line" aria-hidden="true"></span></div>
    </section>`
  }

  /* ---------- 签谱选择 ---------- */
  function poolHtml() {
    const records = loadRecords()
    const cards = CHART_ORDER.map((key) => {
      const c = CHARTS[key]
      const total = DATA[key].length
      return `<button type="button" class="zq-chart" data-chart="${key}" aria-label="${esc(c.name)}，共 ${total} ${esc(c.unit)}，进入摇签">
        <span class="zq-chart-seal" aria-hidden="true"><i>${esc(c.seal)}</i></span>
        <span class="zq-chart-main">
          <span class="zq-chart-name">${esc(c.name)}</span>
          <span class="zq-chart-meta">${esc(c.edition)} · 共 ${total} ${esc(c.unit)}</span>
          <span class="zq-chart-fields">${esc(c.fields)}</span>
        </span>
        <span class="zq-chart-arrow" aria-hidden="true">›</span>
      </button>`
    }).join('')
    return `<section class="zq-qview zq-qpool" aria-labelledby="zqPoolTitle">
      <div class="zq-qtop"><button type="button" class="zq-back" data-go="home">‹ 朱雀 · 摇签</button><span class="zq-qtop-note">玄鸟占卜桌</span></div>
      <header class="zq-qhead">
        <p class="zq-qeyebrow">三 谱 · 选 筒</p>
        <h1 class="zq-qtitle" id="zqPoolTitle">选择签筒</h1>
        <p class="zq-qsub">三谱各承其法 · 心诚则灵</p>
      </header>
      <div class="zq-charts" role="group" aria-label="签谱">${cards}</div>
      <button type="button" class="zq-record-link" data-go="records">
        <span class="zq-record-link-name">查看记录</span>
        <span class="zq-record-link-meta">竹册 · ${records.length} 条 ›</span>
      </button>
      <p class="zq-qnote">三谱彼此独立，签号、签文与解释互不混用。<br>古籍原文、现代白话与 AI 辅助解读分层标注。</p>
    </section>`
  }

  /* ---------- 摇签 ---------- */
  let drawing = false
  function drawHtml(key) {
    const c = CHARTS[key]
    const total = DATA[key].length
    const sticks = Array.from({length: 13}, (_, i) =>
      `<i class="zq-stick" style="--x:${(i - 6) * 6}px;--r:${((i * 37) % 15) - 7}deg;--d:${i}"></i>`).join('')
    return `<section class="zq-qview zq-qdraw zq-qdraw--${key}" aria-labelledby="zqDrawTitle">
      <div class="zq-qtop"><button type="button" class="zq-back" data-go="pool">‹ 签谱</button><span class="zq-qtop-note">朱雀 · 摇签</span></div>
      <header class="zq-qhead zq-dhead">
        <p class="zq-qeyebrow">${esc(c.name)} · 共 ${total} ${esc(c.unit)}</p>
        <h1 class="zq-qtitle" id="zqDrawTitle">${esc(c.name)}</h1>
        <p class="zq-qsub">${esc(c.tagline)}</p>
      </header>
      <div class="zq-shaker-host">
        <div class="zq-shaker" id="zqShaker" role="img" aria-label="${esc(c.name)}的签筒">
          <span class="zq-shaker-halo" aria-hidden="true"></span>
          <div class="zq-tube" aria-hidden="true">${sticks}<span class="zq-tube-rim"></span><span class="zq-tube-body"><b>签</b></span></div>
          <span class="zq-shaker-shadow" aria-hidden="true"></span>
        </div>
      </div>
      <section class="zq-ask">
        <label for="zqQuestion">所占之事 <small>可留空</small></label>
        <textarea id="zqQuestion" name="zqQuestion" maxlength="${MAX_QUESTION}" rows="2" placeholder="请输入您想占卜的事情..." enterkeyhint="done"></textarea>
      </section>
      <button type="button" class="zq-drawbtn" id="zqDrawBtn">摇 签</button>
      <p class="zq-drawhint">摇动签筒，静待天意</p>
      <p class="zq-drawstate" id="zqDrawState" role="status" aria-live="polite"></p>
      <div class="zq-drawfoot"><button type="button" class="zq-textlink" data-go="records">查看竹册记录 ›</button></div>
      <p class="zq-qnote">${esc(c.intro)}<br>本谱签文取自传统文本，现代白话与 AI 辅助解读不冒充古籍原文。</p>
    </section>`
  }

  function randomIndex(length) {
    if (length <= 1) return 0
    const buf = new Uint32Array(1)
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(buf)
    else buf[0] = Math.floor(Math.random() * 4294967296)
    return buf[0] % length
  }

  function bindDraw(key) {
    drawing = false
    const btn = document.getElementById('zqDrawBtn')
    const input = document.getElementById('zqQuestion')
    const shaker = document.getElementById('zqShaker')
    const state = document.getElementById('zqDrawState')
    if (!btn) return
    btn.addEventListener('click', () => {
      if (drawing) return
      drawing = true
      btn.disabled = true
      btn.textContent = '摇签中…'
      shaker.classList.add('shaking')
      state.textContent = '签筒摇动中，请静心…'
      const question = (input && input.value ? input.value : '').trim().slice(0, MAX_QUESTION)
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const wait = reduce ? 80 : 1350
      window.setTimeout(() => {
        try {
          const list = DATA[key]
          const entry = list[randomIndex(list.length)]
          const rec = makeRecord(key, entry, question)
          if (!pushRecord(rec)) throw new Error('无法写入竹册')
          location.hash = 'result/' + rec.id
        } catch (err) {
          drawing = false
          btn.disabled = false
          btn.textContent = '摇 签'
          shaker.classList.remove('shaking')
          state.textContent = '未能完成摇签，请稍后再试。'
        }
      }, wait)
    })
  }

  /* ---------- 结果 ---------- */
  function poemHtml(lines, cls) {
    return `<div class="${cls || 'zq-poem'}" aria-label="签诗原文">${safeArray(lines).map((line) => `<span>${esc(line)}</span>`).join('')}</div>`
  }

  function linesHtml(lines, sourceLines) {
    const arr = safeArray(lines)
    return `<ol class="zq-linotes">${arr.map((note, i) => (
      `<li><span class="zq-linote-src">${esc(safeArray(sourceLines)[i] || '')}</span><p>${esc(note)}</p></li>`
    )).join('')}</ol>`
  }

  function adviceHtml(advice) {
    return `<ul class="zq-advice">${safeArray(advice).map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`
  }

  function guanyinResult(rec) {
    const e = rec.entry
    const src = e.source || {}
    return `
      <section class="zq-panel zq-panel-original">
        <div class="zq-ph"><h2>签诗原文</h2><span class="zq-origin-tag">古籍原文</span></div>
        ${poemHtml(e.original.poem)}
        ${e.original.note ? `<div class="zq-classic-note"><b>原签解</b><p>${esc(e.original.note)}</p></div>` : ''}
      </section>
      <section class="zq-panel">
        <div class="zq-ph"><h2>典故及出处</h2></div>
        <p class="zq-allusion"><b>${esc(e.title)}</b></p>
        <p class="zq-src">《观音灵》· 清光绪十年（1884）刻本 · 底本第 ${esc(src.page || '')} 页 · 天津图书馆藏本</p>
      </section>
      <section class="zq-panel">
        <div class="zq-ph"><h2>逐句白话解释</h2><span class="zq-modern-tag">现代白话</span></div>
        ${linesHtml(e.modern.lines, e.original.poem)}
      </section>
      <section class="zq-panel">
        <div class="zq-ph"><h2>整体寓意</h2><span class="zq-modern-tag">现代解释</span></div>
        <p class="zq-para">${esc(e.modern.text)}</p>
      </section>
      <section class="zq-panel zq-panel-ai">
        <div class="zq-ph"><h2>所占之事的针对性分析</h2><span class="zq-ai-tag">AI 辅助</span></div>
        <p class="zq-para">${esc(rec.reading.focused)}</p>
      </section>
      <section class="zq-panel zq-panel-ai">
        <div class="zq-ph"><h2>实际行动建议</h2><span class="zq-ai-tag">AI 辅助</span></div>
        ${adviceHtml(e.ai.advice)}
      </section>`
  }

  function guandiResult(rec) {
    const e = rec.entry
    const o = e.original
    return `
      <section class="zq-panel zq-panel-original">
        <div class="zq-ph"><h2>签诗原文</h2><span class="zq-origin-tag">古籍原文</span></div>
        ${poemHtml(o.poem)}
        <div class="zq-fields">
          <div><b>圣意</b><p>${esc(o.shengyi)}</p></div>
          <div><b>东坡解</b><p>${esc(o.dongpo)}</p></div>
          <div><b>碧仙注</b><p>${esc(o.bixian)}</p></div>
          ${o.jieyue ? `<div><b>解曰</b><p>${esc(o.jieyue)}</p></div>` : ''}
          ${o.shiyi ? `<div><b>释义</b><p>${esc(o.shiyi)}</p></div>` : ''}
          ${o.zhanyan ? `<div><b>占验</b><p>${esc(o.zhanyan)}</p></div>` : ''}
        </div>
        ${!o.jieyue ? '<p class="zq-src">（维基文库底本此页「解曰」待录，未以他本补字。）</p>' : ''}
        ${!o.shiyi ? '<p class="zq-src">（维基文库底本此页「释义」待录，未以他本补字。）</p>' : ''}
      </section>
      <section class="zq-panel">
        <div class="zq-ph"><h2>典故及出处</h2></div>
        <p class="zq-allusion"><b>${esc(safeArray(e.allusions).join(' · '))}</b></p>
        ${o.story ? `<details class="zq-story"><summary>典故事略</summary><p>${esc(o.story)}</p></details>` : ''}
        <p class="zq-src">《关圣帝君灵签》清刊本（姑苏钮氏藏板）· 第 ${esc(rec.no)} 签</p>
      </section>
      <section class="zq-panel">
        <div class="zq-ph"><h2>逐句白话解释</h2><span class="zq-modern-tag">现代白话</span></div>
        ${linesHtml(e.modern.lines, e.original.poem)}
      </section>
      <section class="zq-panel">
        <div class="zq-ph"><h2>整体寓意</h2><span class="zq-modern-tag">现代解释</span></div>
        <p class="zq-para">${esc(e.modern.overall)}</p>
      </section>
      <section class="zq-panel zq-panel-ai">
        <div class="zq-ph"><h2>所占之事的针对性分析</h2><span class="zq-ai-tag">AI 辅助</span></div>
        <p class="zq-para">${esc(rec.reading.focused)}</p>
      </section>
      <section class="zq-panel zq-panel-ai">
        <div class="zq-ph"><h2>实际行动建议</h2><span class="zq-ai-tag">AI 辅助</span></div>
        ${adviceHtml(e.ai.advice)}
      </section>`
  }

  function zhouyiResult(rec) {
    const e = rec.entry
    const o = e.original
    const m = e.modern
    const yaoRows = safeArray(o.yao).map((text, i) => (
      `<li><span class="zq-yao-text">${esc(text)}</span><p>${esc(safeArray(m.yao)[i] || '')}</p></li>`
    )).join('')
    return `
      <section class="zq-panel zq-hex-panel">
        <div class="zq-hexbox"><span class="zq-hexsym" aria-label="卦象 ${esc(e.symbol)}">${esc(e.symbol)}</span>
          <div><p class="zq-hexname">${esc(e.name)}卦 · ${esc(e.full)}</p>
          <p class="zq-hexmeta">上${esc(e.upper)}下${esc(e.lower)} · 第 ${esc(e.seq)} 卦</p></div></div>
        <p class="zq-src">出处：《周易》通行本 · 第 ${esc(e.seq)} 卦 · 卦辞、彖传、象传与六爻爻辞原文</p>
      </section>
      <section class="zq-panel zq-panel-original">
        <div class="zq-ph"><h2>卦辞原文</h2><span class="zq-origin-tag">古籍原文</span></div>
        <p class="zq-oracle">${esc(o.guaCi)}</p>
        <div class="zq-ph"><h2>彖传</h2><span class="zq-origin-tag">古籍原文</span></div>
        <p class="zq-oracle">${esc(o.tuan)}</p>
        <div class="zq-ph"><h2>象传</h2><span class="zq-origin-tag">古籍原文</span></div>
        <p class="zq-oracle">${esc(o.xiang)}</p>
        <div class="zq-ph"><h2>六爻爻辞</h2><span class="zq-origin-tag">古籍原文</span></div>
        <ol class="zq-yaolist">${safeArray(o.yao).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
        ${o.yong ? `<p class="zq-oracle zq-yong">${esc(o.yong)}</p>` : ''}
      </section>
      <section class="zq-panel">
        <div class="zq-ph"><h2>逐句白话解释</h2><span class="zq-modern-tag">现代白话</span></div>
        <div class="zq-plaingroups">
          <p><b>卦辞</b>${esc(m.guaCi)}</p>
          <p><b>彖传</b>${esc(m.tuan)}</p>
          <p><b>象传</b>${esc(m.xiang)}</p>
        </div>
        <ol class="zq-linotes zq-linotes-yao">${yaoRows}</ol>
        ${m.yong ? `<p class="zq-plain"><b>${esc(o.yong.split('：')[0])}</b>${esc(m.yong)}</p>` : ''}
      </section>
      <section class="zq-panel">
        <div class="zq-ph"><h2>整体寓意</h2><span class="zq-modern-tag">现代解释</span></div>
        <p class="zq-para">${esc(e.ai.meaning)}</p>
      </section>
      <section class="zq-panel zq-panel-ai">
        <div class="zq-ph"><h2>所占之事的针对性分析</h2><span class="zq-ai-tag">AI 辅助</span></div>
        <p class="zq-para">${esc(rec.reading.focused)}</p>
      </section>
      <section class="zq-panel zq-panel-ai">
        <div class="zq-ph"><h2>实际行动建议</h2><span class="zq-ai-tag">AI 辅助</span></div>
        ${adviceHtml(e.ai.advice)}
      </section>`
  }

  function resultHtml(rec) {
    const c = CHARTS[rec.system] || {name: '签谱'}
    const isZhouyi = rec.system === 'zhouyi'
    const noLabel = isZhouyi ? `第 ${rec.no} 卦` : `第 ${rec.no} 签`
    const grade = rec.grade ? `<span class="zq-grade">${esc(rec.grade)}</span>` : ''
    const body = rec.system === 'guanyin' ? guanyinResult(rec) : rec.system === 'guandi' ? guandiResult(rec) : zhouyiResult(rec)
    return `<section class="zq-qview zq-qresult" aria-labelledby="zqResultTitle">
      <div class="zq-qtop"><button type="button" class="zq-back" data-go="pool">‹ 签谱</button><span class="zq-qtop-note">朱雀 · 摇签</span></div>
      <header class="zq-rhead">
        <p class="zq-reyebrow">${esc(c.name)} · ${esc(noLabel)}</p>
        <h1 class="zq-rname" id="zqResultTitle">${esc(rec.name)}</h1>
        <p class="zq-rmeta">${grade}<span class="zq-rno">${isZhouyi ? '《周易》通行本' : esc(noLabel)}</span></p>
      </header>
      <div class="zq-qasked"><span>所占之事</span><p>${rec.question ? esc(rec.question) : '未填写（泛问）'}</p></div>
      ${body}
      <div class="zq-result-actions">
        <button type="button" class="zq-button-line" data-go="draw:${esc(rec.system)}">再摇一签</button>
        <button type="button" class="zq-button-line" data-go="records">查看竹册</button>
      </div>
      <p class="zq-qnote">抽签时间：${esc(fmtTime(rec.time))} · 已写入朱雀竹册</p>
    </section>`
  }

  /* ---------- 竹册记录 ---------- */
  function recordItemHtml(rec) {
    const c = CHARTS[rec.system] || {name: rec.system || '签谱'}
    const noLabel = rec.system === 'zhouyi' ? `第 ${rec.no} 卦` : `第 ${rec.no} 签`
    return `<article class="zq-recit" data-recid="${esc(rec.id)}">
      <button type="button" class="zq-recit-main" data-view-record="${esc(rec.id)}" aria-label="查看完整结果：${esc(c.name)} ${esc(noLabel)} ${esc(rec.name)}">
        <span class="zq-recit-top"><span class="zq-recit-sys">${esc(c.name)}</span><span class="zq-recit-time">${esc(fmtTime(rec.time))}</span></span>
        <strong class="zq-recit-name">${esc(noLabel)} · ${esc(rec.name)}</strong>
        <span class="zq-recit-grade">${rec.grade ? esc(rec.grade) + ' · ' : ''}${esc(rec.question || '未填写所占之事')}</span>
        <span class="zq-recit-more">查看完整结果 ›</span>
      </button>
      <button type="button" class="zq-recit-del" data-delete="${esc(rec.id)}" aria-label="删除这条记录" title="删除">✕</button>
    </article>`
  }

  function recordsHtml() {
    const list = loadRecords()
    return `<section class="zq-qview zq-qrecords" aria-labelledby="zqRecordsTitle">
      <div class="zq-qtop"><button type="button" class="zq-back" data-go="pool">‹ 签谱</button><span class="zq-qtop-note">朱雀 · 摇签</span></div>
      <header class="zq-qhead">
        <p class="zq-qeyebrow">朱 雀 竹 册</p>
        <h1 class="zq-qtitle" id="zqRecordsTitle">查看记录</h1>
        <p class="zq-qsub">${list.length ? `共 ${list.length} 条签记 · 点一条可重看完整结果` : '尚无一签'}</p>
      </header>
      ${list.length ? `<div class="zq-reclist">${list.map(recordItemHtml).join('')}</div>` :
        `<div class="zq-empty"><b>竹册空空</b><p>摇一签，结果会自动写入这里。</p><button type="button" class="zq-button-line" data-go="pool">去选择签筒</button></div>`}
      <p class="zq-qnote">竹册记在本地（zhuque_qian_records），随魔法档案备份，不上传网络。</p>
    </section>`
  }

  function missingHtml() {
    return `<section class="zq-qview"><div class="zq-qtop"><button type="button" class="zq-back" data-go="records">‹ 竹册</button><span class="zq-qtop-note">朱雀 · 摇签</span></div>
      <div class="zq-empty"><b>找不到这条记录</b><p>它可能已被删除，或被其他页面改动了。</p><button type="button" class="zq-button-line" data-go="records">回到竹册</button></div></section>`
  }

  /* ---------- 事件 ---------- */
  scene.addEventListener('click', (event) => {
    const goEl = event.target.closest('[data-go]')
    if (goEl) { go(goEl.dataset.go); return }
    const chartEl = event.target.closest('[data-chart]')
    if (chartEl) { location.hash = 'draw/' + chartEl.dataset.chart; return }
    const viewEl = event.target.closest('[data-view-record]')
    if (viewEl) { location.hash = 'record/' + viewEl.dataset.viewRecord; return }
    const delEl = event.target.closest('[data-delete]')
    if (delEl) {
      const id = delEl.dataset.delete
      if (!confirm('删除这条记录？删除后无法恢复。')) return
      const list = loadRecords().filter((r) => r.id !== id)
      saveRecords(list)
      render()
      return
    }
  })

  /* ---------- 渲染入口 ---------- */
  function render() {
    const route = getRoute()
    scene.dataset.view = route.view
    if (route.view === 'draw') {
      scene.dataset.chart = route.chart
      scene.innerHTML = drawHtml(route.chart)
      bindDraw(route.chart)
      document.title = CHARTS[route.chart].name + ' · 朱雀 · 摇签 · 魔法猫'
    } else if (route.view === 'records') {
      scene.removeAttribute('data-chart')
      scene.innerHTML = recordsHtml()
      document.title = '查看记录 · 朱雀 · 摇签 · 魔法猫'
    } else if (route.view === 'saved') {
      const rec = findRecord(route.id)
      if (!rec) { scene.innerHTML = missingHtml(); document.title = '记录不存在 · 朱雀 · 摇签 · 魔法猫'; return }
      scene.dataset.chart = rec.system
      scene.innerHTML = resultHtml(rec)
      document.title = (rec.name || '抽签结果') + ' · ' + (CHARTS[rec.system] ? CHARTS[rec.system].name : '朱雀') + ' · 魔法猫'
    } else if (route.view === 'pool') {
      scene.removeAttribute('data-chart')
      scene.innerHTML = poolHtml()
      document.title = '选择签筒 · 朱雀 · 摇签 · 魔法猫'
    } else {
      scene.removeAttribute('data-chart')
      scene.innerHTML = homeHtml()
      document.title = '朱雀 · 摇签 · 魔法猫'
    }
    if (window.MagicVisit) {
      try { MagicVisit.record() } catch (_) {}
    }
  }

  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0) })
  render()
})()
