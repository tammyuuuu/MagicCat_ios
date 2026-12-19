// 离线试算专用。不导入应用或写入用户数据。输入为星藏的原局判断。
'use strict'
const elements=[...'木火土金水']
const mutations={水:'辰冰',金:'丑雷',木:'未风',火:'戌炎'}
const cfg={floor:12,ceiling:32,outerMin:5,peak:35,dominance:1.6,meanBand:10,isolation:4,h5:.23,h4:.245,
  cutoff:15,step:3,span:5,retain:.60}
const add=(a,b)=>a+b
const round=x=>Math.round(x*1e6)/1e6
const label=list=>list.map(x=>x.id).join('')
function energy(j){
  const w=j.strength.weights, total=elements.map(e=>w[e]).reduce(add,0)
  if(!Number.isFinite(total)||total<=0||elements.some(e=>w[e]<0))throw Error('五行权重无效')
  const rows=elements.map(id=>{
    const p=round(100*w[id]/total)
    const ev=j.preferences.evaluations.find(x=>x.element===id)
    return {id,p,d:round(Math.max(0,20-p)),status:ev.status}
  })
  const H=round(elements.map(e=>(w[e]/total)**2).reduce(add,0))
  return {rows,H}
}
function specialLead(j){
  const {special:s,element:e,strength:u,preferences:p}=j
  if(s.status!=='established')return null
  if(s.blockers?.length||u.uncertain||p.criticalConflict||s.name?.includes('假')||!p.ready)return null
  const offset={从儿格:1,从财格:2,从杀格:3,从官格:3,从官杀格:3,从旺格:0}
  const pure={曲直格:'木',炎上格:'火',稼穑格:'土',从革格:'金',润下格:'水'}
  const next=n=>elements[(elements.indexOf(e)+n)%5]
  let lead
  if(s.level==='化气'&&/^化[木火土金水]格$/.test(s.name))lead=s.name[1]
  else if(s.name==='从强格'&&s.level==='从强')lead=u.weights[next(4)]>u.weights[e]?next(4):e
  else if(pure[s.name]===e&&s.level==='从强')lead=e
  else if(Object.hasOwn(offset,s.name)&&s.level===(offset[s.name]?'从弱':'从强'))lead=next(offset[s.name])
  return lead&&s.favorable.includes(lead)&&p.favorable.includes(lead)?lead:null
}
function balance(rows,H,c){
  const [first,second]=rows.map(x=>x.p).sort((a,b)=>b-a)
  if(first>c.peak||first>round(second*c.dominance))return
  const core=rows.filter(x=>x.p>=c.floor&&x.p<=c.ceiling)
  if(core.length===5&&H<=c.h5)return {path:'五行',ids:label(rows)}
  if(core.length!==4||H>c.h4)return
  const o=rows.find(x=>!core.includes(x))
  const mean=core.map(x=>x.p).reduce(add,0)/4
  const spread=round(Math.max(...core.map(x=>Math.abs(x.p-mean))))
  const separation=round(Math.min(...core.map(x=>Math.abs(x.p-o.p))))
  if(o.p<c.outerMin||o.p>c.peak||spread>c.meanBand||separation<c.isolation)return
  return {path:'四行',ids:label(core),outlier:o.id,mean:round(mean),spread,separation}
}
function groups(rows,c){
  const sorted=rows.filter(x=>x.p<=c.cutoff&&x.d>0).sort((a,b)=>b.d-a.d)
  const tiers=[]
  for(const row of sorted){
    const prev=tiers.at(-1)
    if(!prev||round(prev.at(-1).d-row.d)>=c.step||round(prev[0].d-row.d)>c.span||
       row.d<round(prev[0].d*c.retain))tiers.push([row])
    else prev.push(row)
  }
  return tiers
}
function decide(j,energyResult,c=cfg){
  const {rows,H}=energyResult,s=j.special,p=j.preferences
  const finish=(path,ids,extra={},state='通过')=>{
    const link=ids.length===1&&mutations[ids]
    const mutate=!!link&&j.facts.natal.some(x=>x.branch===link[0])
    return {path,ids,roots:mutate?link[1]:ids,state,...extra}
  }
  const wait=(reason,extra={})=>finish('待核','',{reason,...extra},'待核')
  if(s.status==='established'){
    const lead=specialLead(j)
    return lead?finish('特殊',lead,{pattern:s.name}):wait('特殊格证据不齐或冲突')
  }
  const dispute=s.status!=='ordinary'||j.strength.uncertain||p.criticalConflict
  const state=dispute?'暂拟':'通过'
  const b=balance(rows,H,c)
  if(b)return finish(b.path,b.ids,b,state)
  const tiers=groups(rows,c),detail={tiers:tiers.map(label)}
  let backup
  for(let i=0;i<tiers.length;i++){
    const tier=tiers[i]
    const ok=tier.filter(x=>['favorable','neutral'].includes(x.status))
    if(ok.length>3)return wait('同梯超过三项',detail)
    if(ok.length)return finish('缺口',label(ok),{...detail,tier:i+1},state)
    const pending=tier.filter(x=>['conditional','unresolved'].includes(x.status))
    if(!backup&&pending.length)backup={tier:i+1,items:pending}
  }
  if(backup){
    if(backup.items.length>3)return wait('同梯超过三项',detail)
    return finish('缺口',label(backup.items),{...detail,tier:backup.tier,
      fallback:backup.items.some(x=>x.status==='unresolved')?'未决':'有条件'},'暂拟')
  }
  return wait(tiers.length?'候选全忌':'未达缺口',detail)
}
module.exports={elements,cfg,energy,decide,groups,balance,specialLead,mutations}
