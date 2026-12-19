// node docs/灵境试算v2/run.cjs [--all]  只在当前脚本目录写入试算结果。
'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict'),crypto=require('node:crypto')
const M=require('./model.cjs'),context=vm.createContext({structuredClone}),hashes={}
for(const f of ['ling_calendar','ling_rules']){
  const src=fs.readFileSync(path.join(__dirname,'../..',f+'.js'),'utf8')
  hashes[f]=crypto.createHash('sha256').update(src).digest('hex')
  vm.runInContext(src,context)
}
const L=context.LingCalendar,R=context.LingRules
function point(t){
  const j=L.natal(t),e=M.energy(j),v=M.decide(j,e),old=R.verifyRecord({pillars:t,version:1})
  return {t,j,e,v,old}
}
function compact({t,j,e,v,old}){
  return {pillars:t,special:j.special,level:j.strength.level,weights:j.strength.weights,
    reasons:j.preferences.reasons,evaluations:j.preferences.evaluations,branches:j.facts.natal.map(x=>x.branch),
    old:old.roots.join(''),...e,...v}
}
const save=(name,data)=>fs.writeFileSync(path.join(__dirname,name),JSON.stringify(data,null,2)+'\n')
const variants={
  strict:{floor:12,ceiling:28,peak:35,dominance:10,h5:.22,h4:.24,meanBand:6},
  narrow:{cutoff:14,step:2.5,span:4,retain:.65},
  wide:{cutoff:16,step:3.5,span:6,retain:.55},
  lowerPeak:{peak:33,dominance:1.5},
  softerPeak:{peak:36,dominance:1.7}
}
const opts=Object.entries(variants).map(([k,c])=>[k,{...M.cfg,...c}])
function* dates(start,d){
  for(let y=start;y<start+60;y++)for(let m=1;m<=12;m++)for(let h=0;h<24;h+=2)yield L.grid(y,m,d,h)
}
// 60 年柱 × 12 依年干推定的月柱 × 60 日柱 × 12 依日干推定的时柱。
// 覆盖干支相容组合，不假设每一种组合都能落在某个给定的公历年代里。
function* all(){
  const cycle=Array.from({length:60},(_,i)=>'甲乙丙丁戊己庚辛壬癸'[i%10]+'子丑寅卯辰巳午未申酉戌亥'[i%12])
  for(let y=0;y<60;y++)for(let m=0;m<12;m++)for(let d=0;d<60;d++)for(let h=0;h<12;h++)
    yield [cycle[y],cycle[(y%5*12+2+m)%60],cycle[d],cycle[(d%5*12+h)%60]].join(' ')
}
function check({j,e,v}){
  const ids=[...v.ids]
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(v.state==='待核',!ids.length)
  if(v.path==='特殊'){
    assert.equal(j.special.status,'established')
    assert.equal(ids.length,1)
    assert(j.special.favorable.includes(ids[0]))
  }else if(v.path==='缺口'){
    assert(ids.length<=3)
    for(const id of ids){
      const r=e.rows.find(x=>x.id===id)
      assert(r.p<=M.cfg.cutoff&&r.status!=='avoid'&&v.tiers[v.tier-1].includes(id))
      if(v.state==='通过')assert(['neutral','favorable'].includes(r.status))
    }
  }else if(v.path!=='待核'){
    const [a,b]=e.rows.map(x=>x.p).sort((x,y)=>y-x)
    assert(a<=M.cfg.peak&&a<=b*M.cfg.dominance+.000001)
    assert.equal(ids.length,v.path==='四行'?4:5)
    if(ids.length===4)assert(!v.ids.includes(v.outlier))
  }
  if(j.special.status==='uncertain')assert(v.path!=='特殊'&&v.state!=='通过')
  const pair=ids.length===1&&M.mutations[ids[0]]
  assert.equal(v.roots,pair&&j.facts.natal.some(x=>x.branch===pair[0])?pair[1]:v.ids)
}
function sweep(input,extra){
  const stats={},samples={},changes={},diff={},seen=extra?new Set():null
  const inc=(k,l)=>{const o=stats[k]??={};o[l]=(o[l]||0)+1}
  let total=0
  for(const t of input){
    total++
    seen?.add(t)
    const pt=point(t),{j,e,v,old}=pt
    check(pt)
    // 首梯独缺且为喜或中性，后来各梯和范围外的喜用都不能增加根数。
    if(v.tiers?.[0]?.length===1){
      const first=e.rows.find(x=>x.id===v.tiers[0])
      if(['favorable','neutral'].includes(first.status)){
        inc('independent','首梯独缺可取')
        assert.equal(v.ids,first.id)
        assert.equal(v.tier,1)
        if(e.rows.some(x=>x.id!==first.id&&x.status==='favorable')){
          inc('independent','另有喜用仍取单根')
          if(e.rows.some(x=>x.p>35&&x.status==='favorable'))inc('independent','过旺亦喜但未入选')
        }
      }
    }
    const pick=k=>{if(!Object.hasOwn(samples,k))samples[k]=t}
    const max=Math.max(...e.rows.map(x=>x.p))
    inc('status',v.state);inc('path',v.path);inc('size',v.ids.length);inc('oldSize',old.roots.length)
    inc('byState',v.state+v.ids.length);inc('specialStatus',j.special.status)
    if(v.state!=='待核'){
      if(v.ids!==v.roots)inc('mutation',v.roots)
      if(v.state==='通过'&&v.ids!==v.roots)inc('confirmedMutation',v.roots)
      if(v.ids.length===1)inc('single',v.ids)
    }
    if(v.reason){inc('hold',v.reason);pick(v.reason)}
    if(v.state==='暂拟'){inc('pending',v.fallback||'关键争议');pick(v.fallback||'关键争议')}
    if(v.path==='缺口'){
      inc('tier',v.tier);inc('ordinary',v.ids.length)
      if(v.tier>1)pick('顺延')
      if(v.state==='通过')pick('普通'+v.ids.length)
      if(v.ids!==v.roots&&v.state==='通过')pick(v.roots)
    }
    if(v.path==='特殊'){
      inc('pattern',j.special.name);pick(j.special.name)
      if(v.ids!==v.roots)pick('特殊变异')
      if(j.special.name==='从强格'&&j.element!==v.ids){pick('从强印');inc('other','印主导')}
    }
    if(v.path==='四行'){
      const dir=e.rows.find(x=>x.id===v.outlier).p>20?'高':'低'
      inc('four',dir);pick('四'+dir)
    }
    if(v.path==='五行')pick('五行')
    if(j.special.status!=='established'){
      const oldOver=e.rows.some(x=>x.p>35&&old.directions.includes(x.id))
      const oldAvoid=e.rows.some(x=>x.status==='avoid'&&old.directions.includes(x.id))
      if(oldOver)inc('risk','v1过旺')
      if(oldAvoid&&old.directions.length<4)inc('risk','v1一至三含忌')
      if(old.directions.length>=4&&max>35)inc('risk','v1四五且过旺')
      if(max>35&&v.ids.length>=4)inc('risk','v2四五且过旺')
      if(e.rows.some(x=>x.p>35&&v.ids.includes(x.id)))inc('risk','v2过旺')
      if(e.rows.some(x=>x.status==='avoid'&&v.ids.includes(x.id))&&v.path==='缺口')inc('risk','v2缺口含忌')
    }
    if(extra)for(const [key,c] of opts){
      const u=M.decide(j,e,c)
      inc(key,u.ids.length)
      if(u.roots!==v.roots||u.state!==v.state){
        changes[key]=(changes[key]||0)+1
        diff[key]??=t
      }
    }
  }
  return {total,unique:seen?.size,stats,samples,changes,diff}
}
const P=['庚辰 戊寅 丁酉 甲辰','庚辰 戊寅 丁酉 癸卯','丙午 庚子 戊午 己未']
function main(){
  if(process.argv.includes('--all')){
    const z=sweep(all(),false)
    save('全组合.json',{hashes,cfg:M.cfg,...z})
    console.log(z)
    return
  }
  const a=sweep(dates(1960,15),true),b=sweep(dates(1930,22),true)
  const cases=[...new Set([...P,'辛酉 丁酉 丙申 戊戌','丁未 乙巳 丙寅 甲午','癸亥 乙卯 壬寅 丁未',
    '己亥 丁丑 壬寅 乙巳','庚子 戊寅 癸酉 癸丑','庚子 戊寅 癸酉 壬子',...Object.values(a.samples),...Object.values(b.samples)])]
  const full=path.join(__dirname,'全组合.json')
  if(fs.existsSync(full)){
    const file=JSON.parse(fs.readFileSync(full,'utf8'))
    if(JSON.stringify(file.cfg)===JSON.stringify(M.cfg))cases.push(...Object.values(file.samples))
  }
  const records=[...new Set(cases)].map(t=>{
    const pt=point(t);check(pt)
    return {...compact(pt),variants:Object.fromEntries(opts.map(([k,c])=>[k,M.decide(pt.j,pt.e,c).roots]))}
  })
  assert.equal(records[0].roots,'冰')
  assert(!records[1].tiers.join('').includes('木'))
  assert.equal(records[2].ids,'木')
  assert.equal(records[2].roots,'风')
  save('双网格.json',{hashes,cfg:M.cfg,variants,a,b})
  save('案例.json',records)
  const template=fs.readFileSync(path.join(__dirname,'浏览模板.html'),'utf8')
  fs.writeFileSync(path.join(__dirname,'命例对照.html'),template.replace('/*CASES*/[]',()=>JSON.stringify(records).replaceAll('<','\\u003c')))
  console.log(a,b)
}
if(require.main===module)main()
module.exports={point,check,compact,dates,all,P}
