// 星藏只提供原局证据。此文件的属性、门槛和数值均为虚拟养成规则。
var LingRules = (() => {
  'use strict'
  const config = {
    version:2, first:60, cap:100, gain:.5, nurture:5,
    bands:[.27,.30,.36,.39], tie:.80, points:[60,25,15],
    rates:[0,1.50,1.35,1.20,1.10,1], mutant:1.80, rare:2,
    fusion:4, direct:4, minimum:1, match:1, cycle:1
  }
  const ids='金 木 水 火 土 冰 雷 风 炎 太阴 太阳 光 暗 空间 时间 混沌'.split(' ')
  const herbs='金铃草 青藤心 凝露莲 赤焰花 黄精芝 寒魄莲 引雷竹 扶风兰 焰心莲 月华昙 日照葵 明辉花 夜影芝 空明藤 岁轮花 混元莲'.split(' ')
  const hues='c58d18 228961 1765bb ca3626 ab6e23 319dda 7943ca 369e89 eb4d1a 8183d6 e8a125 b377a7 433561 7049c2 24887a 984598'.split(' ')
  const mutations={水:['辰','冰'],金:['丑','雷'],木:['未','风'],火:['戌','炎']}
  const requirements=[[],[],[],[],[],['水'],['金'],['木'],['火'],['水','金'],['火','木'],['太阳','雷'],['太阴','冰'],['风','暗'],['冰','光'],['空间','时间',...ids.slice(0,5)]]
  const catalog=Object.fromEntries(ids.map((id,i)=>[id,{
    id,i,herb:herbs[i],color:'#'+hues[i],requires:requirements[i],
    type:i<5?'五行':i<9?'变异':i<11?'阴阳':i<15?'特殊':'至高',
    rarity:i<5?'常见':i<9?'稀有':i<11?'罕见':i<15?'传说':'至臻',
    condition:i<5?'依命局配平或顺势入选，单根未触发变异':i<9?'单'+requirements[i][0]+'遇'+mutations[requirements[i][0]][0]+'库':'仅后天融合'
  }]))
  const base=x=>ids.slice(0,5).includes(x)
  const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x))
  const validGroup=a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(x=>ids.includes(x)&&(a.length===1||base(x)))
  const title=a=>a.length===0?'待选灵根':a.length===5?'五行灵根':(a.length===1&&catalog[a[0]].type==='变异'?'变异':'')+a.join('')+'灵根'
  function stats(a,book={}){
    const purity=a.reduce((v,x)=>v+(book[x]?.purity??config.first),0)/(a.length||1)
    const kind=a.length===1?catalog[a[0]].type:''
    const rate=kind==='变异'?config.mutant:kind&&kind!=='五行'?config.rare:config.rates[a.length]
    const talent=['待选',kind==='五行'?'灵品':kind==='变异'?'极品':'天品','双生','三才','四象','五行周流'][a.length]
    const gain=1+purity/config.cap*config.gain
    return {purity,rate,gain,total:rate*gain,talent}
  }
  function legacy(j){
    if(!j?.facts) throw Error('原局信息不足')
    const {special:s,preferences:p,strength:u}=j
    const w=u.weights,sum=Object.values(w).reduce((a,b)=>a+b,0)
    if(!(sum>0)||Object.values(w).some(x=>!Number.isFinite(x)||x<0))throw Error('五行权重异常')
    const concentration=Object.values(w).reduce((v,n)=>v+(n/sum)**2,0)
    const disputed=s.status==='uncertain'||u.uncertain||p.criticalConflict
    const [gap,support,help]=config.points
    const scores=p.evaluations.map(({element:id,status,evidence})=>{
      const has=axis=>evidence.some(x=>x.axis===axis&&x.value>0)
      const value=gap*Math.max(0,1-5*w[id]/sum)+(disputed?0:
        (has('support')?support:0)+(has('structure')||has('climate')?help:0))
      return {id,status,value,weight:w[id],rank:disputed?0:({favorable:3,neutral:2,conditional:1,avoid:0})[status]}
    }).sort((a,b)=>b.rank-a.rank||b.value-a.value)
    const [first,second]=scores
    let size=5-config.bands.filter(v=>concentration>=v).length
    if(size===1&&first.rank===second.rank&&second.value>=first.value*config.tie)size=2
    let directions=scores.slice(0,size).map(x=>x.id)
    let path=disputed?'格局或取用有分歧，按五行配平':'按喜用方向与五行配平'
    if(s.status==='established'){
      const order='木火土金水',i=order.indexOf(j.element)
      const off=({'从儿格':1,'从财格':2,'从官格':3,'从杀格':3,'从官杀格':3})[s.name]
      const lead=s.level==='化气'?s.name[1]:off?order[(i+off)%5]:j.element
      if(!base(lead)||!s.favorable.includes(lead))throw Error('特殊格方向待核定')
      directions=[lead];path=s.name+'成立，顺主导五行'
    }
    const link=directions.length===1&&mutations[directions[0]]
    const mutation=link&&j.facts.natal.some(x=>x.branch===link[0])?link:null
    return {directions,roots:mutation?[mutation[1]]:directions,mutation,concentration,path,scores}
  }
  // Approved v2. Legacy scoring is only for checking previously saved charts.
  const model=(()=>{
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
    return {energy,decide,cfg}
  })()
  config.v2=model.cfg
  function derive(j){
    const e=model.energy(j),v=model.decide(j,e)
    const directions=[...v.ids],roots=[...v.roots]
    const mutation=v.ids===v.roots?null:mutations[v.ids]
    const path=v.pattern?v.pattern+'成立，顺主导五行':v.path==='缺口'?
      (v.state==='暂拟'?'判定有分歧，暂拟':'按缺失梯队筛选'):v.path==='待核'?v.reason:v.path+'协调'
    return {directions,roots,mutation,concentration:e.H,path,
      scores:e.rows.map(x=>({...x,weight:j.strength.weights[x.id],value:x.d})),decision:v}
  }
  function calculate(text,basis,version){
    const j=LingCalendar.natal(text),result=version===1?legacy(j):derive(j)
    const columns=j.facts.natal.map(x=>({name:x.stem+x.branch,hidden:x.hidden.map(h=>h.stem).join(''),god:x.id==='day'?'日主':x.god}))
    return {...result,columns,pillars:columns.map(x=>x.name).join(' '),basis,version,
      engine:j.version,strength:j.strength.level||'待定',pattern:j.patternAnalysis.patterns.map(x=>x.name).join('、')||'格局待定',
      reasons:j.preferences.reasons,favorable:j.preferences.favorable,conditional:j.preferences.conditional,
      climate:j.climate.explanation,conflicts:j.interactions.unresolved.map(x=>x.detail)}
  }
  const measure=(text,basis=null)=>calculate(text,basis,2)
  const verifyRecord=v=>calculate(v.pillars,v.basis,v.version)
  const key=v=>v.version===1?v.pillars:'v2:'+v.pillars
  function blank(){
    return {meta:{revision:0,current:null,rootState:1},natal:[],equipped:[],collection:{},inventory:{},effects:{garden:{plots:[],harvests:[]},talismans:{stock:{},active:[]}},cultivation:{realm:null,xp:0,breath:0,records:[]},operations:[]}
  }
  const current=s=>s.natal.find(x=>key(x)===s.meta.current)
  const available=s=>ids.filter(x=>s.collection[x]?.earned||current(s)?.roots.includes(x))
  // Multi-root birth groups confer recipe access, not free single-root equipment.
  const canEquip=(s,roots)=>validGroup(roots)&&(
    roots.every(x=>s.collection[x]?.earned)||same(current(s)?.roots||[],roots))
  function pruneCollection(s){
    const birth=current(s)?.roots||[]
    for(const id of Object.keys(s.collection)){
      if(!birth.includes(id)&&!s.collection[id].earned)delete s.collection[id]
    }
  }
  function migrate(s){
    if(s.meta.rootState===1)return s
    const n=structuredClone(s),birth=current(n)
    // Old operations recorded the equipment even when measurement or awakening left it stale.
    const latest=n.operations.findLast(op=>['measure','equip','direct','fusion'].includes(op.mode)&&same(op.roots,n.equipped))
    n.natal=birth?[birth]:[]
    pruneCollection(n)
    if(latest?.mode==='measure')n.equipped=birth?.roots.slice()||[]
    if(['direct','fusion'].includes(latest?.mode)&&n.collection[latest.id]?.earned)n.equipped=[latest.id]
    if(!canEquip(n,n.equipped))n.equipped=birth?.roots.slice()||[]
    n.operations=n.operations.filter(op=>op.mode!=='measure')
    n.meta.rootState=1
    n.meta.revision++
    return n
  }
  function quote(s,id,mode){
    const item=catalog[id],having=available(s),active=s.equipped
    if(!item||!['fusion','direct','nurture'].includes(mode))throw Error('操作无效')
    const missing=item.requires.filter(x=>!having.includes(x))
    let cost=config.minimum,reason=''
    if(mode==='nurture'){
      if(!having.includes(id))reason='尚未取得'
      else if(s.collection[id].purity>=config.cap)reason='纯度已满'
    }else if(s.collection[id]?.earned)reason='已经后天觉醒'
    else if(mode==='direct'){
      if(item.i>=9)reason='仅可融合'
      else if(!base(id))cost=config.direct
    }else{
      if(!item.requires.length)reason='基础属性直接觉醒'
      else if(missing.length)reason='尚需'+missing.join('、')
      const matches=item.requires.filter(x=>active.includes(x)&&having.includes(x)).length
      const cycle=active.length===5&&active.every(x=>having.includes(x))
      cost=Math.max(config.minimum,config.fusion-matches*config.match-(cycle?config.cycle:0))
    }
    const stock=s.inventory[item.herb]||0
    if(!reason&&stock<cost)reason='灵植不足'
    return {cost,stock,reason}
  }
  // Pure transition. No rewards or starting inventory are created by measurement.
  function transition(s,cmd,at=Date.now()){
    const n=structuredClone(s),{mode,id,roots}=cmd
    function acquire(x,earned){
      const c=n.collection[x]??={first:at,purity:config.first,peak:config.first,earned:false}
      if(earned)c.earned=true
    }
    if(mode==='measure'){
      const result=measure(cmd.pillars,cmd.basis)
      if(result.decision.state!=='通过')throw Error('此局尚需核定，未变更本命')
      const birth=current(n)
      if(birth?.version===result.version&&birth.pillars===result.pillars&&same(n.equipped,result.roots))return s
      n.natal=[{...result,at}]
      n.meta.current=key(result)
      n.equipped=result.roots.slice()
      result.roots.forEach(x=>acquire(x,false))
      pruneCollection(n)
      n.operations=n.operations.filter(op=>op.mode!=='measure')
    }else if(mode==='equip'){
      if(!canEquip(n,roots))throw Error('只能使用本命整组或已解锁的属性')
      if(same(n.equipped,roots))return s
      n.equipped=roots.slice()
    }else{
      const {cost,reason}=quote(n,id,mode)
      if(reason)throw Error(reason)
      n.inventory[catalog[id].herb]-=cost
      if(mode==='nurture'){
        const c=n.collection[id]
        c.purity=Math.min(config.cap,c.purity+config.nurture)
        c.peak=Math.max(c.peak,c.purity)
      }else {
        acquire(id,true)
        n.equipped=[id]
      }
    }
    n.meta.revision++
    const herb=id&&catalog[id]?.herb
    const cost=herb?(s.inventory[herb]||0)-(n.inventory[herb]||0):0
    n.operations.push({mode,id:id||null,at,rev:n.meta.revision,roots:n.equipped.slice(),
      version:config.version,spent:cost?{herb,cost}:null})
    return n
  }
  return {config,ids,herbs,catalog,stats,title,derive,measure,verifyRecord,key,blank,current,available,canEquip,migrate,pruneCollection,quote,transition,validGroup,same,base}
})()
