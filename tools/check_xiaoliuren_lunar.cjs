// 核对 xiaoliuren_core.js 的农历表：与 Node Intl 中国农历逐日比对 1900-01-31 → 2100-12-31。
// 用法：node tools/check_xiaoliuren_lunar.cjs
const core = require('../xiaoliuren_core.js')
const fmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Asia/Shanghai'})
const label = {'正月': 1, '二月': 2, '三月': 3, '四月': 4, '五月': 5, '六月': 6, '七月': 7, '八月': 8, '九月': 9, '十月': 10, '十一月': 11, '腊月': 12}
let days = 0
for (let t = Date.UTC(1900, 0, 31, 4); t <= Date.UTC(2100, 11, 31, 4); t += 86400000) {
  const u = new Date(t)
  const y = u.getUTCFullYear(), m = u.getUTCMonth() + 1, d = u.getUTCDate()
  const got = core.solarToLunar(new Date(y, m - 1, d, 12))
  const p = fmt.formatToParts(new Date(t))
  const mm = p.find(x => x.type === 'month').value
  const dd = +p.find(x => x.type === 'day').value
  if (!got || got.day !== dd || got.isLeap !== mm.startsWith('闰') || got.month !== label[mm.replace('闰', '')]) {
    throw new Error(`农历不一致: ${y}-${m}-${d} → ${JSON.stringify(got)} / ${mm}${dd}`)
  }
  days++
}
console.log(`PASS xiaoliuren lunar table: ${days} days match Intl Chinese calendar (${core.LUNAR_INFO_LENGTH} years)`)
