const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const ctx=vm.createContext({structuredClone})
for(const f of ['ling_calendar','ling_rules','magic_store','magic_archive_data','magic_archive'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),ctx)
const {LingRules:R,LingCalendar:L,MagicStore:M}=ctx
const ice='庚辰 戊寅 丁酉 甲辰',five='庚申 戊寅 戊午 壬戌'
const birth=(pillars,s=R.blank())=>R.transition(s,{mode:'measure',pillars},456)
test('time, date rollover, DST gap and fold, direct validation',()=>{
 const b={date:'2000-02-09',time:'08:00',longitude:121.4737,timezoneId:'Asia/Shanghai'}
 const x=L.civil(b)
 assert.equal(x.pillars,ice)
 assert.equal(x.basis.used,'2000-02-09 07:51:48')
 assert.equal(L.civil({...b,trueSolarTime:false}).basis.used,'2000-02-09 08:00:00')
 assert.notEqual(L.civil({...b,time:'23:30'}).pillars,L.civil({...b,time:'23:30',dayBoundaryRule:'zi_hour'}).pillars)
 const ny={timezoneId:'America/New_York',longitude:-74,date:'2024-11-03',time:'01:30'}
 const f=L.civil(ny)
 assert.equal(f.offsets.length,2)
 assert.notEqual(...f.offsets.map(offset=>L.civil({...ny,offset}).basis.used))
 assert.throws(()=>L.civil({...ny,date:'2024-03-10',time:'02:30'}))
 assert.throws(()=>L.civil({...b,date:'1900-02-09'}))
 assert.throws(()=>R.measure('甲丑 戊寅 丁酉 甲辰'))
 assert.throws(()=>R.measure('庚辰 丙寅 丁酉 甲辰'))
 assert.throws(()=>R.measure('庚辰 戊寅 丁酉 丙辰'))
})
test('藏癸, 配平、从财、专旺、化气、冲突、多库',()=>{
 const x=R.measure(ice)
 assert.equal(x.columns.filter(c=>c.hidden.includes('癸')).length,2)
 assert.equal(x.directions.join(''),'水')
 assert.equal(x.roots.join(''),'冰')
 assert.equal(R.measure('辛酉 丁酉 丙申 戊戌').roots.join(''),'金')
 assert.equal(R.measure('丁未 乙巳 丙寅 甲午').roots.join(''),'火')
 assert.equal(R.measure('癸亥 乙卯 壬寅 丁未').roots.join(''),'风')
 assert.match(R.measure('己亥 丁丑 壬寅 乙巳').path,/分歧/)
 const multi=R.measure('己亥 丁丑 壬寅 甲辰')
 assert(multi.roots.includes('金')&&multi.roots.includes('水')&&!multi.mutation)
 assert.equal(R.measure(five).roots.length,5)
})
test('重测替换当前根，反复测灵不能积累先天收藏',()=>{
 const s=birth(ice)
 s.cultivation.xp=22;s.cultivation.realm='test'
 s.cultivation.records.push({id:'r1'})
 s.inventory.引雷竹=4
 const awakened=R.transition(s,{mode:'direct',id:'雷'})
 assert.equal(awakened.equipped.join(),'雷')
 awakened.collection.雷.purity=80;awakened.collection.雷.peak=80
 const n=birth(five,awakened)
 assert.equal(n.natal.length,1)
 assert.equal(n.equipped.length,5)
 assert(!n.collection.冰)
 assert.equal(n.collection.雷.purity,80)
 assert.equal(n.cultivation.records[0].id,'r1')
 assert.equal(n.cultivation.xp,22)
 assert.equal(birth(five,n),n)
 const empty=R.transition(n,{mode:'equip',roots:[]})
 assert.equal(empty.equipped.length,0)
 assert.equal(empty.cultivation.realm,'test')
 assert.equal(birth(five,empty).equipped.length,5)
 const returned=birth(ice,empty)
 assert.equal(Object.keys(returned.collection).sort().join(),'冰,雷')
 assert.throws(()=>R.transition(n,{mode:'equip',roots:['冰']}))
})
test('所有灵根后天可达，融合保留原根，重复与不足零扣，蕴养封顶',()=>{
 let s=birth(five)
 for(const id of R.ids){
  const mode=R.base(id)?'direct':'fusion',herb=R.catalog[id].herb
  const cost=R.quote(s,id,mode).cost
  assert(cost>0)
  s.inventory[herb]=cost-1
  assert.throws(()=>R.transition(s,{mode,id}))
  assert.equal(s.inventory[herb],cost-1)
  s.inventory[herb]=cost
  s=R.transition(s,{mode,id})
  assert.equal(s.inventory[herb],0)
  assert.throws(()=>R.transition(s,{mode,id}))
 }
 assert.equal(R.available(s).length,16)
 assert.equal(s.equipped.join(),'混沌')
 s.inventory.寒魄莲=9
 for(let i=0;i<8;i++)s=R.transition(s,{mode:'nurture',id:'冰'})
 assert.equal(s.collection.冰.peak,100)
 assert.throws(()=>R.transition(s,{mode:'nurture',id:'冰'}))
 assert.equal(s.inventory.寒魄莲,1)
 assert(M.validate(s))
})
test('效率边界与多属性减耗',()=>{
 for(const id of R.ids){
  let last=0
  for(let p=0;p<=100;p++){
   const a=R.stats([id],{[id]:{purity:p}})
   assert(a.total>last&&a.total<=3);last=a.total
  }
 }
 assert.equal(R.stats(['冰']).total.toFixed(2),'2.34')
 const s=birth(five)
 const d=R.quote(s,'太阴','fusion').cost
 s.equipped=['水']
 assert(R.quote(s,'太阴','fusion').cost>d)
})
test('archive v0 + v1, non-app keys rejected, merge idempotent',()=>{
 const A=vm.runInContext('MagicArchive',ctx),D=vm.runInContext('MagicArchiveData',ctx)
 const v=A.parse(JSON.stringify({magiccat_records:'[]'}))
 assert.equal(v.version,1)
 for(const k of ['unrelated','__proto__','magiccat_cache'])assert.throws(()=>A.parse(JSON.stringify({[k]:'[]'})))
 assert.throws(()=>A.parse('{"format":"magiccat","version":99}'))
 v.player=birth(ice)
 const M=vm.runInContext("MagicStore",ctx)
 assert(D.equal(M.mergePlayer(R.blank(),v.player),v.player))
 assert(D.equal(M.mergePlayer(v.player,v.player),v.player))
 assert(A.parse(JSON.stringify(v)))
 v.player.collection.冰.purity=101
 assert.throws(()=>A.parse(JSON.stringify(v)))
 const a={magiccat_records:'[{"id":"a"}]'},b={magiccat_records:'[{"id":"a"},{"id":"b"}]'}
 const merged=D.mergeLocal(a,b)
 assert.equal(D.mergeLocal(merged,b).magiccat_records,merged.magiccat_records)
})

test('多根本命不能无成本拆出单根，后天解锁后允许换上并保留本命',()=>{
 const s=birth(five)
 assert.throws(()=>R.transition(s,{mode:'equip',roots:['水']}))
 s.inventory.凝露莲=1
 const n=R.transition(s,{mode:'direct',id:'水'})
 const single=R.transition(n,{mode:'equip',roots:['水']})
 assert.equal(single.inventory.凝露莲,0)
 assert.equal(single.equipped.length,1)
 assert.equal(R.transition(single,{mode:'equip',roots:s.equipped}).equipped.length,5)
})

test('从变异单根起步，供应对应灵植后可逐阶合成全部属性，无配方环依赖',()=>{
 let s=birth(ice)
 for(const id of R.ids){
   const item=R.catalog[id],mode=R.base(id)?'direct':'fusion'
   assert(item.requires.every(x=>R.available(s).includes(x)))
   const q=R.quote(s,id,mode)
   assert(q.cost>=1)
   s.inventory[item.herb]=q.cost
   s=R.transition(s,{mode,id})
 }
 assert.equal(R.available(s).length,16)
 assert.equal(s.equipped.join(),'混沌')
 assert.equal(Object.values(s.inventory).reduce((a,b)=>a+b),0)
})

test('v2 三盘及各结构和特殊格，实际业务入口',()=>{
 for(const [t,base,root] of [
 ['庚辰 戊寅 丁酉 甲辰','水','冰'],['庚辰 戊寅 丁酉 癸卯','火','火'],['丙午 庚子 戊午 己未','木','风'],
 ['己亥 丁丑 壬寅 甲辰','金水','金水'],['庚子 庚辰 癸酉 丙辰','木水火','木水火'],
 ['辛亥 癸巳 庚子 己卯','木火土水','木火土水'],[five,'木火土金水','木火土金水'],['辛酉 丁酉 丙申 戊戌','金','金']]){
 const v=R.current(birth(t))
 assert.equal(v.version,2);assert.equal(v.directions.join(''),base);assert.equal(v.roots.join(''),root)
 }
 assert.throws(()=>birth('庚子 癸未 甲辰 乙亥'))
 assert.throws(()=>birth('己亥 丁丑 壬寅 乙巳'))
})
test('旧档修复并逐次覆盖，保留实得属性和修行进度',()=>{
 const pillars='丙午 庚子 戊午 己未',s=R.blank()
 delete s.meta.rootState
 const old=R.verifyRecord({pillars,version:1})
 const past=R.measure(ice)
 s.natal.push({...past,at:0},{...old,at:1});s.meta.current=pillars;s.equipped=past.roots
 for(const x of [...past.roots,...old.roots,'雷'])s.collection[x]={first:1,peak:89,purity:80,earned:x==='雷'}
 s.operations=[{mode:'measure',at:1,rev:1,roots:['冰']}]
 s.cultivation.xp=99;s.inventory.凝露莲=3
 const fixed=R.migrate(M.validate(s))
 assert.equal(fixed.equipped.join(),'木,金,水')
 assert.equal(fixed.natal.length,1);assert(!fixed.collection.冰)
 const recent=structuredClone(s)
 recent.operations.push({mode:'fusion',id:'雷',at:2,rev:2,roots:['冰']})
 assert.equal(R.migrate(recent).equipped.join(),'雷')
 recent.equipped=[];recent.operations.push({mode:'equip',at:3,rev:3,roots:[]})
 assert.equal(R.migrate(recent).equipped.length,0)
 const n=birth(pillars,fixed)
 assert.equal(n.natal.length,1);assert.equal(R.current(n).roots[0],'风')
 assert.equal(n.collection.雷.purity,80);assert(!n.collection.木)
 assert.equal(n.equipped.join(),'风');assert.equal(n.inventory.凝露莲,3)
 assert.equal(n.cultivation.xp,99);assert.equal(birth(pillars,n),n)
 const merged=M.validate(M.mergePlayer(n,s))
 assert.equal(merged.natal.length,1);assert(!merged.collection.木)
 assert.equal(R.current(merged).version,2)
})
