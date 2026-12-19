const fs=require('node:fs'),vm=require('node:vm');for(const f of ['ling_calendar','ling_rules'])vm.runInThisContext(fs.readFileSync(f+'.js','utf8'));const R=LingRules;
const reference=require('../docs/灵境试算v2/model.cjs')
const assert=require('node:assert/strict')
for(const [start,day] of [[1960,15],[1930,22]]){
 let held=0, provisional=0
 const counts=[0,0,0,0,0],mutations={},samples={}
 for(let year=start;year<start+60;year++)for(let m=1;m<=12;m++)for(let h=0;h<24;h+=2){
   const t=LingCalendar.grid(year,m,day,h)
   const r=R.measure(t)
   const j=LingCalendar.natal(t)
   assert.deepEqual(r.decision,reference.decide(j,reference.energy(j)))
   if(r.decision.state==='待核'){assert.equal(r.roots.length,0);held++;continue}
   if(r.decision.state==='暂拟')provisional++
   counts[r.roots.length-1]++
   assert(R.validGroup(r.roots))
   if(r.roots.length>1)assert(!r.mutation)
   const key=r.mutation?.[1]||r.roots.length
   if(r.mutation)mutations[key]=(mutations[key]||0)+1
   samples[key]??=t
 }
 console.log({start,day,counts,held,provisional,mutations,samples})
 assert(counts.every(x=>x>0)&&Object.keys(mutations).length===4)
}
