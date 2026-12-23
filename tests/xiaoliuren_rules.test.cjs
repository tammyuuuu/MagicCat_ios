// 玄武 · 小六壬：传统起课规则单测（纯函数，无 DOM）。
const {test}=require('node:test')
const assert=require('node:assert/strict')
const core=require('../xiaoliuren_core.js')

test('六宫顺序固定为 大安→留连→速喜→赤口→小吉→空亡，六神/五行/主数依《玉匣记》见本',()=>{
 assert.deepEqual(core.PALACES.map(p=>p.name),['大安','留连','速喜','赤口','小吉','空亡'])
 const expect={
   大安:['木','青龙','一、五、七','身不动时','吉'],
   留连:['水','玄武','二、八、十','卒未归时','凶'],
   速喜:['火','朱雀','三、六、九','人便至时','吉'],
   赤口:['金','白虎','四、七、十','官事凶时','凶'],
   小吉:['木','六合','一、五、七','人来喜时','吉'],
   空亡:['土','勾陈','三、六、九','音信稀时','凶']
 }
 for(const p of core.PALACES) assert.deepEqual([p.element,p.spirit,p.numbers,p.omen,p.luck],expect[p.name],p.name)
 for(const p of core.PALACES) assert.equal(p.verse.length,4,p.name+' 断曰四句')
})

test('《玉匣记》原例：三月初五辰时 → 月速喜、日大安、时小吉',()=>{
 const r=core.castByLunar(3,5,4)
 assert.equal(r.month.name,'速喜')
 assert.equal(r.day.name,'大安')
 assert.equal(r.hour.name,'小吉')
 assert.deepEqual(r.month.path.map(x=>x.name),['大安','留连','速喜'])
 assert.deepEqual(r.day.path.map(x=>x.name),['速喜','赤口','小吉','空亡','大安'])
 assert.deepEqual(r.hour.path.map(x=>x.name),['大安','留连','速喜','赤口','小吉'])
})

test('含起点计一：下标 = (月−1)、+日−1、+时辰序−1 全部连续顺数（216 种全查）',()=>{
 for(let month=1;month<=12;month++)for(let day=1;day<=30;day++)for(let hi=0;hi<12;hi++){
  const [mi,di,hi2]=core.indicesFor(month,day,hi)
  assert.equal(mi,(month-1)%6)
  assert.equal(di,(mi+day-1)%6)
  assert.equal(hi2,(di+hi)%6)
  const r=core.castByLunar(month,day,hi)
  assert.equal(r.final.name,core.PALACES[hi2].name)
  assert.equal(r.month.path.length,month); assert.equal(r.day.path.length,day); assert.equal(r.hour.path.length,hi+1)
  assert.equal(r.month.path[0].name,'大安')
  assert.equal(r.day.path[0].name,r.month.name)
  assert.equal(r.hour.path[0].name,r.day.name)
 }
})

test('2026-04-03 10:30 → 农历二月十六巳时 → 留连→小吉→赤口',()=>{
 const r=core.cast(new Date(2026,3,3,10,30))
 assert.equal(r.lunar.month,2);assert.equal(r.lunar.day,16);assert.equal(r.lunar.monthName,'二月');assert.equal(r.lunar.dayName,'十六')
 assert.equal(r.lunar.yearName,'丙午年')
 assert.equal(r.hour.name,'巳时');assert.equal(r.hour.index,5)
 assert.deepEqual(r.steps.map(s=>s.name),['留连','小吉','赤口'])
})

test('闰月按本月序（闰六月初八作六月）：2025-08-01 10:30 → 空亡→大安→空亡',()=>{
 const r=core.cast(new Date(2025,7,1,10,30))
 assert.equal(r.lunar.isLeap,true);assert.equal(r.lunar.month,6);assert.equal(r.lunar.monthName,'闰六月');assert.equal(r.lunar.day,8)
 assert.deepEqual(r.steps.map(s=>s.name),['空亡','大安','空亡'])
})

test('23:00 起子时，晚子时不换农历日：2026-04-03 23:30 仍为二月十六 → 留连→小吉→小吉',()=>{
 const r=core.cast(new Date(2026,3,3,23,30))
 assert.equal(r.lunar.month,2);assert.equal(r.lunar.day,16);assert.equal(r.hour.index,0);assert.equal(r.hour.name,'子时')
 assert.deepEqual(r.steps.map(s=>s.name),['留连','小吉','小吉'])
 assert.equal(core.hourOf(new Date(2026,3,3,0,30)).name,'子时')
 assert.equal(core.hourOf(new Date(2026,3,3,1,0)).name,'丑时')
 assert.equal(core.hourOf(new Date(2026,3,3,22,59)).name,'亥时')
 assert.equal(core.hourOf(new Date(2026,3,3,10,59)).name,'巳时')
 assert.equal(core.hourOf(new Date(2026,3,3,11,0)).name,'午时')
})

test('农历换算：春节 / 闰月 / 年末边界',()=>{
 assert.deepEqual(core.solarToLunar(new Date(2024,1,10)), {year:2024,month:1,day:1,isLeap:false,monthName:'正月',dayName:'初一',yearName:'甲辰年'})
 assert.deepEqual(core.solarToLunar(new Date(2023,2,22)), {year:2023,month:2,day:1,isLeap:true,monthName:'闰二月',dayName:'初一',yearName:'癸卯年'})
 assert.deepEqual(core.solarToLunar(new Date(2025,6,25)), {year:2025,month:6,day:1,isLeap:true,monthName:'闰六月',dayName:'初一',yearName:'乙巳年'})
 assert.equal(core.solarToLunar(new Date(2026,11,23)).monthName,'十一月')
 assert.equal(core.solarToLunar(new Date(2026,11,23)).day,15)
 assert.equal(core.solarToLunar(new Date(2100,11,31)).year,2100)
 assert.equal(core.cast(new Date(1900,0,1)),null)
 assert.ok(core.cast(new Date(1901,0,1)))
})

test('农历表与 Intl 中国农历 1900–2100 逐日一致（73,384 天）',()=>{
 const fmt=new Intl.DateTimeFormat('zh-CN-u-ca-chinese',{year:'numeric',month:'numeric',day:'numeric',timeZone:'Asia/Shanghai'})
 const label={'正月':1,'二月':2,'三月':3,'四月':4,'五月':5,'六月':6,'七月':7,'八月':8,'九月':9,'十月':10,'十一月':11,'腊月':12}
 let days=0
 const start=Date.UTC(1900,0,31,4), end=Date.UTC(2100,11,31,4)
 for(let t=start;t<=end;t+=86400000){
  const u=new Date(t); const y=u.getUTCFullYear(),m=u.getUTCMonth()+1,d=u.getUTCDate()
  const a=core.solarToLunar(new Date(y,m-1,d,12))
  const p=fmt.formatToParts(new Date(t)); const mm=p.find(x=>x.type==='month').value; const dd=+p.find(x=>x.type==='day').value
  assert.equal(a.day,dd,`${y}-${m}-${d} day`); assert.equal(a.isLeap,mm.startsWith('闰'),`${y}-${m}-${d} leap`)
  assert.equal(a.month,label[mm.replace('闰','')],`${y}-${m}-${d} month`)
  days++
 }
 assert.equal(days,73384)
})
