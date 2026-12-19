const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const ctx=vm.createContext({structuredClone})
for(const name of ['ling_calendar','ling_rules','quiet_rules','magic_store','magic_archive_data'])
  vm.runInContext(fs.readFileSync(name+'.js','utf8'),ctx)
const {QuietRules:Q,LingRules:R,MagicStore:M}=ctx
const t=new Date(2026,1,28,16).getTime(),m=Q.minute,h=Q.hour
const ice=()=>R.transition(R.blank(),{mode:'measure',pillars:'庚辰 戊寅 丁酉 甲辰'},t-1)
const run=(s,cmd,now=t)=>M.validate(Q.transition(s,cmd,now))
const start=(s,changes={})=>run(s,{type:'begin-practice',timing:'down',minutes:20,mode:'sit',id:'practice1',...changes})
const end=(s,at,changes={})=>run(s,{type:'finish-practice',id:'practice1',...changes},at)
const retreat=(s,hours=3)=>run(s,{type:'begin-retreat',id:'retreat1',hours})
const exit=(s,at)=>run(s,{type:'finish-retreat',id:'retreat1'},at)
test('all four modes, paused clock, resume from disk, capped end and single credit',()=>{
 for(const mode of Object.keys(Q.modes)){
  const s=start(ice(),{mode})
  assert.throws(()=>start(s,{id:'practice2'}))
  const p=run(s,{type:'pause',id:'practice1'},t+5*m)
  assert.equal(Q.elapsed(p.cultivation.quiet.practice,t+5*h),5*m)
  const r=run(JSON.parse(JSON.stringify(p)),{type:'resume',id:'practice1'},t+h)
  const done=end(r,t+50*h)
  assert.equal(done.cultivation.records[0].end,t+h+15*m)
  assert.equal(Q.xp(done.cultivation),46.8)
  assert.equal(done.collection.冰.purity,61)
  assert.equal(done.collection.冰.peak,61)
  assert.equal(end(done,t+51*h),done)
  assert.throws(()=>start(done))
 }
})
test('unmeasured, count up, rollback, adjustment and zero time',()=>{
 const s=start(R.blank(),{timing:'up'})
 assert.equal(Q.elapsed(s.cultivation.quiet.practice,t-1000),0)
 assert.equal(Q.elapsed(s.cultivation.quiet.practice,t+37*h),24*h)
 assert.throws(()=>end(s,t+10*m,{duration:11*m}))
 assert.equal(end(s,t+10*m,{duration:0}).cultivation.records.length,0)
 assert.equal(Q.xp(end(s,t+10*m,{duration:7*m} ).cultivation),7)
 for(const minutes of [0,1.1,-5,1441,NaN])assert.throws(()=>start(R.blank(),{minutes}))
})
test('retreat limits and real practice are independent, consecutive finish is harmless',()=>{
 for(const hours of [1,3,6,12,24]){
  const s=retreat(start(ice()),hours)
  assert.throws(()=>retreat(s))
  const r=exit(s,t+40*h)
  assert.equal(Q.xp(r.cultivation),hours*4.68)
  assert.equal(r.cultivation.records[0].end,t+hours*h)
  assert.equal(r.cultivation.records[0].early,false)
  assert.equal(Q.summary(r.cultivation.records).days,0)
  assert.equal(exit(r,t+41*h),r)
  const x=end(r,t+41*h)
  assert.equal(Q.summary(x.cultivation.records).days,1)
  assert.equal(Q.summary(x.cultivation.records).virtual,hours*h)
  assert.equal(Q.summary(x.cultivation.records).actual,20*m)
 }
 assert.throws(()=>retreat(R.blank(),2))
 const early=exit(retreat(ice()),t+h/2)
 assert.equal(Q.xp(early.cultivation),2.34)
 assert.equal(early.cultivation.records[0].early,true)
})
test('nurture carries fractions, caps at 100, snapshots survive remeasurement without restoring discarded roots',()=>{
 const initial=ice()
 const ten=end(start(initial),t+10*m)
 assert.equal(ten.cultivation.quiet.nurture.冰.carry,500)
 const before=exit(retreat(ten,6),t+5*h)
 assert.equal(before.collection.冰.purity,61)
 const s=start(initial)
 const switched=R.transition(s,{mode:'measure',pillars:'庚申 戊寅 戊午 壬戌'},t+1)
 const done=end(switched,t+20*m)
 assert.equal(Q.xp(done.cultivation),46.8)
 assert.equal(done.collection.冰,undefined)
 assert.equal(done.collection.水.purity,60)
 assert.equal(Q.shownRate(done),1.3)
 const all=end(start(done,{id:'practice2',minutes:100}),t+100*m,{id:'practice2'})
 for(const x of all.equipped)assert.equal(all.collection[x].purity,61)
 initial.collection.冰.purity=initial.collection.冰.peak=99
 const full=exit(retreat(initial,24),t+24*h)
 assert.equal(full.collection.冰.purity,100)
 assert.equal(full.cultivation.records[0].nurture[0].points,1)
})
test('43 ordered stages, gated breakthrough, stale double clicks, no deduction or regression',()=>{
 let s=R.blank()
 assert.equal(Q.levels.length,43)
 assert.throws(()=>run(s,{type:'advance',level:0}))
 for(const [i,gate] of Q.gates.entries())assert.equal(Q.levels.find(l=>l.stage===i).xp,gate)
 for(let level=0;level<Q.levels.length-1;level++){
  const next=Q.levels[level+1]
  assert(next.xp>Q.levels[level].xp)
  s.cultivation.xp=next.xp
  const cmd={type:'advance',level}
  s=run(s,cmd)
  assert.equal(run(s,cmd),s)
  assert.equal(s.cultivation.xp,next.xp)
  assert.equal(s.cultivation.realm,next.name)
 }
 assert.equal(s.cultivation.realm,'飞升')
 assert.equal(s.cultivation.quiet.milestones.length,42)
 assert.equal(run(s,{type:'advance',level:42}),s)
})
test('legacy and diverging archives merge by id without duplicating settled records',()=>{
 const legacy=ice()
 legacy.cultivation.xp=120
 legacy.cultivation.records.push({id:'old',memo:'保留'})
 const a=end(start(legacy),t+10*m),b=exit(retreat(legacy),t+3*h)
 const merged=M.validate(M.mergePlayer(a,b))
 assert.equal(Q.xp(merged.cultivation),157.44)
 assert.equal(merged.cultivation.records.length,3)
 assert.equal(merged.cultivation.records[0].memo,'保留')
 assert.deepEqual(M.mergePlayer(merged,b).cultivation,merged.cultivation)
 assert.equal(M.mergePlayer(retreat(legacy),b).cultivation.quiet.retreat,null)
 assert.equal(M.mergePlayer(legacy,retreat(legacy)).cultivation.quiet.retreat,null)
 assert.equal(M.mergePlayer(R.blank(),retreat(legacy)).cultivation.quiet.retreat.id,'retreat1')
})
test('bad imports reject invalid rates, wrong durations, fabricated credits and duplicate ids',()=>{
 for(const bad of [0,NaN,Infinity,-1]){
  const s=retreat(ice())
  s.cultivation.quiet.retreat.rate=bad
  assert.throws(()=>M.validate(s))
 }
 const invalid=retreat(ice())
 invalid.cultivation.quiet.retreat.limit=2*h
 assert.throws(()=>M.validate(invalid))
 const s=end(start(ice()),t+20*m)
 s.cultivation.records[0].gain++
 assert.throws(()=>M.validate(s))
 s.cultivation.records[0].gain--
 s.cultivation.records.push(structuredClone(s.cultivation.records[0]))
 assert.throws(()=>M.validate(s))
})
