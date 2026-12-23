/* 玄鸟占卜桌 · 玄武 · 小六壬 — 传统起课规则（纯函数，无 DOM、无存储）
 *
 * 底本：《万宝玉匣记》卷下〈李淳风六壬时课〉：
 *   「每从大安上起正月，月上起日，日上起时。」
 *   例：三月初五日辰时 → 三月在速喜，速喜上起初一，初五在大安，大安上起子时，数至辰时是小吉。
 *
 * 六宫顺序（循环）：大安 → 留连 → 速喜 → 赤口 → 小吉 → 空亡
 * 六神 · 五行 · 主数（1896 年广州多文堂《中外褆福》「六壬时课」见本）：
 *   大安 属木青龙 一五七 ｜ 留连 属水玄武 二八十 ｜ 速喜 属火朱雀 三六九
 *   赤口 属金白虎 四七十 ｜ 小吉 属木六合 一五七 ｜ 空亡 属土勾陈 三六九
 *
 * 本页锁定的口径（不混用别派）：
 *   · 历法：农历月、农历日、时辰地支，不用节气月、不直接用公历月日。
 *   · 数法：含起点计一、接力顺数 —— 自大安起正月数到本月，自月宫起初一数到本日，
 *           自日宫起子时数到本时辰。
 *   · 闰月：按所闰之月的本月序计（闰四月作四月）。
 *   · 时辰：23:00 起子时；晚子时不换农历日（仍按钟表日期取农历日）；不做真太阳时校正。
 */
(function (global) {
  'use strict'

  /* 农历数据 1900–2100（每年一个 17 位整数）：
   * 低 4 位 = 闰月月份（0 为无闰）；0x10000 = 闰月天数（30 或 29）；
   * 0x8000 >> (月-1) 表示该年该月是否有 30 天。由 Node Intl 中国农历全量生成并逐日核对。 */
  const LUNAR_INFO = [
    0x4bd8, 0x4ae0, 0xa570, 0x54d5, 0xd260, 0xd950, 0x16554, 0x56a0, 0x9ad0, 0x55d2,
    0x4ae0, 0xa5b6, 0xa4d0, 0xd250, 0x1d255, 0xb540, 0xd6a0, 0x18da3, 0x95b0, 0x14977,
    0x4970, 0xa4b0, 0x1b0b6, 0x6a50, 0x6d40, 0x1ab54, 0x2b60, 0x9570, 0x52f2, 0x4970,
    0x6566, 0xd4a0, 0xea50, 0x16a95, 0x5ad0, 0x2b60, 0x186e3, 0x92e0, 0x1c8d7, 0xc950,
    0xd4a0, 0x1d8a6, 0xb550, 0x56a0, 0x1a5b4, 0x25d0, 0x92d0, 0xd2b2, 0xa950, 0xb557,
    0x6ca0, 0xb550, 0x15355, 0x4db0, 0x25b0, 0x18573, 0x52b0, 0xa9a8, 0xe950, 0x6aa0,
    0xaea6, 0xab50, 0x4b60, 0xaae4, 0xa570, 0x5260, 0xf263, 0xd950, 0x5b57, 0x56a0,
    0x96d0, 0x4dd5, 0x4ad0, 0xa4d0, 0xd4d4, 0xd250, 0xd558, 0xb540, 0xb6a0, 0x195a6,
    0x95b0, 0x49b0, 0xa974, 0xa4b0, 0xb27a, 0x6a50, 0x6d40, 0x1ad47, 0xab60, 0x9570,
    0x4af5, 0x4970, 0x64b0, 0x74a3, 0xea50, 0x6b58, 0x5ac0, 0xab60, 0x96e5, 0x92e0,
    0xc960, 0xd954, 0xd4a0, 0xda50, 0x7552, 0x56a0, 0xabb7, 0x25d0, 0x92d0, 0xcab5,
    0xa950, 0xb4a0, 0xbca4, 0xad50, 0x55d9, 0x4ba0, 0xa5b0, 0x15176, 0x5270, 0xa930,
    0x7954, 0x6aa0, 0xad50, 0x5b52, 0x4b60, 0xa6e6, 0xa4f0, 0x5260, 0xea65, 0xd520,
    0xdaa0, 0x76a3, 0x96d0, 0x4afb, 0x4ad0, 0xa4d0, 0x1d0b6, 0xd250, 0xd520, 0xdd45,
    0xb5a0, 0x56d0, 0x55b2, 0x49b0, 0xa577, 0xa4b0, 0xaa50, 0x1b255, 0x6d20, 0xada0,
    0x14b63, 0x9370, 0x49f8, 0x4970, 0x64b0, 0x168a6, 0xea50, 0x6b20, 0x1a6c4, 0xaae0,
    0x92e0, 0xd2e3, 0xc960, 0xd557, 0xd4a0, 0xda50, 0x5d55, 0x56a0, 0xa6d0, 0x55d4,
    0x92d0, 0xa9b8, 0xa950, 0xb4a0, 0xb6a6, 0xad50, 0x55a0, 0xaba4, 0xa5b0, 0x52b0,
    0xb273, 0x6930, 0x7337, 0x6aa0, 0xad50, 0x14b55, 0x4b60, 0xa570, 0x54e4, 0xd160,
    0xe968, 0xd520, 0xdaa0, 0x16aa6, 0x56d0, 0x4ae0, 0xa9d4, 0xa2d0, 0xd150, 0xf252,
    0xd520
  ]

  const MONTH_NAMES = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
  const DAY_NAMES = [
    '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
  ]
  const HOUR_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
  const HOUR_RANGES = [
    '23:00–00:59', '01:00–02:59', '03:00–04:59', '05:00–06:59',
    '07:00–08:59', '09:00–10:59', '11:00–12:59', '13:00–14:59',
    '15:00–16:59', '17:00–18:59', '19:00–20:59', '21:00–22:59'
  ]
  const STEMS = '甲乙丙丁戊己庚辛壬癸'
  const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'

  /* 六宫（固定顺序，循环）。verse 依 1896 年广州多文堂《中外褆福》「六壬时课」见本，
   * 仅转为简体；gloss / sense 是本站现代白话，不是古籍原文。 */
  const PALACES = [
    {
      id: 'daan', name: '大安', element: '木', spirit: '青龙', numbers: '一、五、七',
      omen: '身不动时', luck: '吉',
      verse: ['大安事事昌，求财在坤方。', '失物去不远，宅舍保安康。', '行人身未动，病者主无妨。', '将军回田野，仔细与推详。'],
      sense: '局势平稳，适合守成与按计划推进。',
      gloss: '大安取“安稳”之意，是六宫里偏吉的一宫。所谋之事大体顺遂，求财可往西南（坤方），失物去得不远，宅舍平安；出行的人尚未动身，病者并无大碍。末两句叮嘱从容行事、仔细推详。',
      advice: ['按原定计划稳步推进，先把手头的事做扎实，不急于求成。', '做决定前把事实与推测分开，再检查计划里有没有疏漏。', '若涉及重要财物、健康或法律问题，请以专业人士的意见为准。']
    },
    {
      id: 'liulian', name: '留连', element: '水', spirit: '玄武', numbers: '二、八、十',
      omen: '卒未归时', luck: '凶',
      verse: ['留连事难成，求谋日未明。', '官事只宜缓，去者未回程。', '失物南方见，急讨方称心。', '更须防口舌，人口且平平。'],
      sense: '进展迟缓，宜耐心等待并重新检查条件。',
      gloss: '留连取“迟滞、牵连”之意。所谋之事一时难成，求谋的时机还没有明朗；官事宜缓办，出门的人尚未回程。失物可往南方去找，急去讨要才称心；还要提防口舌是非。',
      advice: ['先别催：把卡住的环节找出来，是缺资料、等回复，还是条件没谈拢。', '给这件事定一个明确的跟进时间，到点再确认一次。', '重要的决定暂缓一步，先补齐信息再动手。']
    },
    {
      id: 'suxi', name: '速喜', element: '火', spirit: '朱雀', numbers: '三、六、九',
      omen: '人便至时', luck: '吉',
      verse: ['速喜喜来临，求财向南行。', '失物申未午，逢人路上寻。', '官事有福德，病者无祸侵。', '田家六畜吉，行人有信音。'],
      sense: '消息来得较快，适合把握眼前时机。',
      gloss: '速喜取“迅速、有喜”之意。喜讯将至，求财宜往南方；失物可在申、未、午的方位或时辰于路上寻得。官事有福德，病者无祸侵，田家六畜吉，远行的人有信音。',
      advice: ['趁热打铁：尽快回复对方，或把准备好的材料交出去。', '行动前再核对时间、地点、对象等关键信息，别忙中出错。', '消息没确认前，不把预期当作定论。']
    },
    {
      id: 'chikou', name: '赤口', element: '金', spirit: '白虎', numbers: '四、七、十',
      omen: '官事凶时', luck: '凶',
      verse: ['赤口主口舌，官非切要防。', '失物急去寻，行人有惊慌。', '鸡犬多作怪，病者出西方。', '更须防咒咀，恐怕染瘟癀。'],
      sense: '容易发生争执或误解，沟通时应格外谨慎。',
      gloss: '赤口取“口舌、争执”之意。所问之事要防口舌是非，官事尤其要提防；失物要赶紧寻找，出行的人有惊慌。古诀还提到鸡犬、病者西方与咒咀瘟疫，属于旧时的说法。',
      advice: ['开口前先缓一缓：把事实与评价分开，少说气话。', '重要沟通尽量留下文字记录，避免转述失真。', '若涉及合同或纠纷，先咨询专业意见，别在情绪里表态。']
    },
    {
      id: 'xiaoji', name: '小吉', element: '木', spirit: '六合', numbers: '一、五、七',
      omen: '人来喜时', luck: '吉',
      verse: ['小吉最吉昌，路上好商量。', '阴人来报喜，失物在坤方。', '行人立便至，交关甚是强。', '凡事皆和合，病者祷上苍。'],
      sense: '有合作与转机的空间，适合温和推进。',
      gloss: '小吉取“和合、顺遂”之意。所问之事有商量余地，会有阴人来报喜；失物在西南方可寻，行人很快就到，交易也顺当。凡事和合，病人可祷上苍。',
      advice: ['可以主动找人商量，听听身边人的意见，也许会有意外的帮助。', '从一件小事开始推进，慢慢积累，不必一口吃成胖子。', '合作之前把各自的分工和期待讲清楚。']
    },
    {
      id: 'kongwang', name: '空亡', element: '土', spirit: '勾陈', numbers: '三、六、九',
      omen: '音信稀时', luck: '凶',
      verse: ['空亡事不长，阴人小乖张。', '求财无利益，行人有灾殃。', '失物寻不见，官事有刑伤。', '病人逢暗鬼，禳解保安康。'],
      sense: '条件尚未成形，宜暂停并避免投入过多。',
      gloss: '空亡取“落空、无着”之意。所问之事音信稀少，求财没有利益，行人可能有灾殃，失物寻找不见，官事有刑伤，病人逢暗鬼。旧说多带夸张，可用作“条件未成、不宜强求”的提醒。',
      advice: ['先暂停投入，把预期降一降，盘点现有条件是否到位。', '再多问几句、多查一遍，确认信息是不是完整的。', '把精力放回能掌控的事上，等条件成熟再启动。']
    }
  ]

  const PALACE_BY_ID = Object.fromEntries(PALACES.map((p, i) => [p.id, {...p, order: i + 1}]))

  function lunarLeapMonth(year) { return LUNAR_INFO[year - 1900] & 0xf }
  function lunarLeapDays(year) {
    if (!lunarLeapMonth(year)) return 0
    return (LUNAR_INFO[year - 1900] & 0x10000) ? 30 : 29
  }
  function lunarMonthDays(year, month) {
    return (LUNAR_INFO[year - 1900] & (0x10000 >> month)) ? 30 : 29
  }
  function lunarYearDays(year) {
    let sum = 348
    for (let i = 0x8000; i > 0x8; i >>= 1) if (LUNAR_INFO[year - 1900] & i) sum += 1
    return sum + lunarLeapDays(year)
  }

  const LUNAR_BASE = Date.UTC(1900, 0, 31) // 1900 年正月初一
  const DAY_MS = 86400000

  /* 公历 → 农历（只接受 1900-01-31 至 2100-12-31） */
  function solarToLunar(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null
    const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate()
    let offset = Math.round((Date.UTC(y, m - 1, d) - LUNAR_BASE) / DAY_MS)
    if (offset < 0) return null
    let year = 1900
    while (year <= 2100) {
      const days = lunarYearDays(year)
      if (offset < days) break
      offset -= days
      year++
    }
    if (year > 2100) return null
    const leap = lunarLeapMonth(year)
    const months = []
    for (let mm = 1; mm <= 12; mm++) {
      months.push({ month: mm, isLeap: false, days: lunarMonthDays(year, mm) })
      if (leap === mm) months.push({ month: mm, isLeap: true, days: lunarLeapDays(year) })
    }
    let i = 0
    for (; i < months.length; i++) {
      if (offset < months[i].days) break
      offset -= months[i].days
    }
    if (i >= months.length) return null
    const month = months[i].month
    const isLeap = months[i].isLeap
    const stem = STEMS[((year - 4) % 10 + 10) % 10]
    const branch = BRANCHES[((year - 4) % 12 + 12) % 12]
    return {
      year, month, day: offset + 1, isLeap,
      monthName: (isLeap ? '闰' : '') + MONTH_NAMES[month - 1],
      dayName: DAY_NAMES[offset],
      yearName: stem + branch + '年'
    }
  }

  /* 钟表时 → 十二时辰：23:00 起子时（子 0 … 亥 11）。晚子时不改农历日。 */
  function hourOf(date) {
    const h = date.getHours()
    const index = Math.floor((h + 1) / 2) % 12
    return { index, name: HOUR_BRANCHES[index] + '时', branch: HOUR_BRANCHES[index], range: HOUR_RANGES[index] }
  }

  /* 三步落宫的下标：月 → 日 → 时，均含起点计一。 */
  function indicesFor(month, day, hourIndex) {
    const mi = ((month - 1) % 6 + 6) % 6
    const di = (mi + day - 1) % 6
    const hi = (di + hourIndex) % 6
    return [mi, di, hi]
  }

  function pathFrom(startIndex, count) {
    const out = []
    for (let i = 0; i < count; i++) out.push({ no: i + 1, name: PALACES[(startIndex + i) % 6].name })
    return out
  }

  /* 只按 农历月 / 农历日 / 时辰序 起课（给规则测试用） */
  function castByLunar(month, day, hourIndex) {
    const [mi, di, hi] = indicesFor(month, day, hourIndex)
    return {
      monthIndex: mi, dayIndex: di, hourIndex: hi,
      month: { index: mi, name: PALACES[mi].name, path: pathFrom(0, month) },
      day: { index: di, name: PALACES[di].name, path: pathFrom(mi, day) },
      hour: { index: hi, name: PALACES[hi].name, path: pathFrom(di, hourIndex + 1) },
      final: PALACES[hi]
    }
  }

  /* 完整起课：一个本地时刻 → 农历、时辰、三步落宫与最终落宫 */
  function cast(date) {
    const d = date instanceof Date ? date : new Date(date)
    if (Number.isNaN(d.getTime())) return null
    const lunar = solarToLunar(d)
    if (!lunar) return null
    const hour = hourOf(d)
    const [mi, di, hi] = indicesFor(lunar.month, lunar.day, hour.index)
    const pad2 = (n) => String(n).padStart(2, '0')
    return {
      time: d.getTime(),
      dateText: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
      clockText: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`,
      lunar,
      hour,
      steps: [
        { key: 'month', label: '起月', count: lunar.month, countText: lunar.monthName, startName: '大安', index: mi, name: PALACES[mi].name, path: pathFrom(0, lunar.month) },
        { key: 'day', label: '起日', count: lunar.day, countText: lunar.dayName, startName: PALACES[mi].name, index: di, name: PALACES[di].name, path: pathFrom(mi, lunar.day) },
        { key: 'hour', label: '起时', count: hour.index + 1, countText: hour.name, startName: PALACES[di].name, index: hi, name: PALACES[hi].name, path: pathFrom(di, hour.index + 1) }
      ],
      finalIndex: hi,
      final: PALACES[hi]
    }
  }

  const api = {
    PALACES, PALACE_BY_ID, MONTH_NAMES, DAY_NAMES, HOUR_BRANCHES,
    LUNAR_INFO_LENGTH: LUNAR_INFO.length,
    lunarLeapMonth, lunarLeapDays, lunarMonthDays, lunarYearDays,
    solarToLunar, hourOf, indicesFor, castByLunar, cast
  }

  global.XiaoliurenCore = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
