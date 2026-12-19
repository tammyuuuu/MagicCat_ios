(()=>{
  'use strict'
  const R=LingRules, C=R.catalog, scene=document.querySelector('#scene')
  const escape=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
  const img=(id,cls='')=>`<img alt="" class="${cls}" src="图片/灵境/${id}.webp">`
  const phaseNames=['metal','wood','water','fire','earth','ice','thunder','wind','blaze','moon','sun','light','dark','space','time','chaos']
  const phase=(id)=>`<img alt="" class="phase-art" src="图片/灵境/灵相/${phaseNames[C[id].i]}.webp">`
  const phases=(roots,variant='compact')=>roots.length?
    `<div class="phase-line phase-${variant} count-${roots.length}" aria-hidden="true">${roots.map(phase).join('')}</div>`:''

  const num=x=>Number(x.toFixed(3))
  const time=t=>new Date(t).toLocaleString('zh-CN',{hour12:false})
  const btn=(key,text,cls='')=>`<button type="button" class="${cls}" data-action="${key}">${text}</button>`
  const back=(name='灵境')=>btn('back','‹ '+name,'back')
  const name=a=>R.title(a)
  let state,preview,draft={},dirty=false,busy=false,timer,selected=[]
  const natal=()=>R.current(state)
  const active=()=>state.equipped
  const tell=msg=>{
    const el=document.querySelector('#notice')
    el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3200)
  }
  const route=()=>location.hash.slice(1)||'home'
  const go=to=>{
    history.replaceState({...history.state,scroll:scrollY},'')
    history.pushState({ling:true,depth:(history.state?.depth||0)+1},'','#'+to)
    draw()
    MagicVisit.record()
  }
  const home=()=>{
    const depth=history.state?.depth||0
    if(depth>0){
      history.go(-depth)
      return
    }
    history.replaceState({},'',location.pathname)
    draw()
    MagicVisit.record()
  }
  function header(title,art,returnTo='灵境',element){
    return `<header>${returnTo?back(returnTo):''}${element?phase(element):img(art)}<h1>${title}</h1></header>`
  }
  function stage(a){
    return `<div class="stage">
      <div class="halo"><i></i></div>${a.length?'<div class="mist"></div>':''}
      ${phases(a,'hero')}
      ${img('lotus','lotus')}${a.length?'<div class="orbit"></div>':''}
      ${Array.from({length:a.length?10:0},(_,i)=>`<i class="spark" style="--i:${i}">${a[0]==='冰'&&i%3===0?'❄':'✦'}</i>`).join('')}
    </div>`
  }
  function verse(a){
    if(!a.length)return '莲台静候 · 可至洗灵池换灵'
    const v=natal()
    if(!R.same(v.roots,a))return a.every(x=>state.collection[x].earned)?'灵植蕴养 · 后天凝成':'本命相引 · 众灵同修'
    if(v.mutation)return ({冰:'水藏于辰 · 凝息化冰',雷:'金藏于丑 · 振气生雷',风:'木藏于未 · 清气成风',炎:'火藏于戌 · 聚焰成炎'})[a[0]]
    return (v.path.includes('成立')?v.pattern+'顺势':v.path.includes('分歧')?'五气相衡':v.columns[2].name[0]+'日生于'+v.columns[1].name[1]+'月')+' · '+(a.length===5?'五行周流':a.length===1?a[0]+'气凝晶':R.stats(a).talent+'相济')
  }
  function dashboard(){
    const a=active(),m=R.stats(a,state.collection)
    return `<section class="home">
      ${stage(a)}<h1>${name(a)}</h1><p class="verse">${verse(a)}</p>
      <div class="panel summary"><div class="bar"><span>灵根纯度</span><meter min="0" max="100" value="${m.purity}"></meter><b>${a.length?num(m.purity)+'%':'—'}</b></div>
      <div class="metrics"><div>资质<strong>${m.talent}</strong></div>${btn('pool','修炼倍率<strong>'+(a.length?m.total.toFixed(2)+'×':'—')+'</strong>')}${btn('book','灵根收藏<strong>'+Object.keys(state.collection).length+' / 16</strong>')}</div></div>
      <div class="doors">${[['report','oracle','测灵台','先天灵根 · 命盘'],['pool','pool','洗灵池','觉醒 · 洗炼 · 融合'],['book','book','万灵录','图鉴 · 收藏']].map(([key,art,t,s])=>btn(key,img(art)+'<b>'+t+'</b><small>'+s+'</small>')).join('')}</div>
    </section>`
  }
  function form(){
    const direct=draft.mode==='direct'
    return header('测灵台','oracle',natal()?'本命':'')+`<form class="panel" autocomplete="off">
      <div class="tabs">${btn('civil','生辰排盘',direct?'':'on')}${btn('direct','直录四柱',direct?'on':'')}</div>
      ${direct?`<label>四柱八字<input name="pillars" required maxlength="32" placeholder="年柱　月柱　日柱　时柱" value="${escape(draft.pillars)}"></label><p>依次输入八个干支，可用空格分隔。直录不再校正时间。</p>`:
      `<div class="pair"><label>出生日期<input name="date" required type="date" min="1901-01-01" max="2100-12-31" value="${escape(draft.date)}"></label>
      <label>当地时间<input name="time" required type="time" value="${escape(draft.time)}"></label></div>
      <label>出生地点<input name="place" required maxlength="80" placeholder="输入市、区县或自填地点" value="${escape(draft.place)}"></label>
      <div id="places"></div><div class="pair"><label>经度（东为正）<input name="longitude" required type="number" min="-180" max="180" step="any" placeholder="经度" value="${escape(draft.longitude)}"></label>
      <label>时区<input name="timezoneId" required placeholder="Asia/Shanghai" value="${escape(draft.timezoneId)}" list="zones"></label></div>
      <datalist id="zones">${(Intl.supportedValuesOf?.('timeZone')||['Asia/Shanghai','Asia/Tokyo','Europe/London','America/New_York']).map(z=>'<option>'+z+'</option>').join('')}</datalist>
      <div class="options"><label><input name="solar" type="checkbox" ${draft.solar!==false?'checked':''}> 真太阳时</label>
      <select name="day" aria-label="换日规则"><option value="midnight">00:00 换日</option><option value="zi_hour" ${draft.day==='zi_hour'?'selected':''}>23:00 换日</option></select></div>
      <p>按出生地历史时区排盘。开启后，经度与均时差校正参与全部四柱，立春换年、十二节换月。</p>
      <div id="offsets"></div>`}
      <div id="error" role="alert"></div>
      <button class="primary" type="submit">查看命盘</button>
      <p class="fine">仅在本机计算。确认后保存四柱与判定依据，不保存原始日期和地点。灵根属于虚拟养成。</p>
      </form>`
  }
  function capture(f){
    const data=Object.fromEntries(new FormData(f))
    Object.assign(draft,data)
    if(f.elements.solar)draft.solar=f.elements.solar.checked
    return data
  }
  scene.oninput=e=>{
    const field=e.target,f=field.form
    if(!f)return
    dirty=true
    if(field.name!=='offset'&&f.querySelector('#offsets'))f.querySelector('#offsets').replaceChildren()
    if(field.name==='place'){
      f.elements.longitude.value='';f.elements.timezoneId.value=''
      const q=field.value.trim().replace(/\s/g,'')
      const places=window.CHINA_BIRTHPLACES||[]
      f.querySelector('#places').innerHTML=q?places.filter(x=>x.path.replace(/\s/g,'').includes(q)).slice(0,7).map(x=>btn('place:'+x.id,escape(x.path))).join('')||'请自填经度与时区':''
    }
    capture(f)
  }
  scene.onsubmit=e=>{
    e.preventDefault()
    const f=e.target,data=capture(f)
    try{
      if(draft.mode==='direct')preview=R.measure(data.pillars)
      else{
        if(!data.place.trim())throw Error('请填写出生地点')
        const result=LingCalendar.civil({...data,trueSolarTime:draft.solar,dayBoundaryRule:data.day,offset:data.offset!==undefined?+data.offset:undefined})
        if(result.offsets){
          f.querySelector('#offsets').innerHTML='本时刻有两种偏移，请选择'+result.offsets.map(v=>`<label><input type="radio" name="offset" required value="${v}"> UTC ${v/3600} 小时</label>`).join('')
          return
        }
        preview=R.measure(result.pillars,result.basis)
      }
      dirty=false;go('preview')
    }catch(err){f.querySelector('#error').textContent=err.message}
  }
  function explain(v){
    if(v.version===1)return '<p>可按当前规则重新推演本命。</p>'+btn('recast','按原四柱重新推演','row')
    const d=v.decision,rows=v.scores.slice().sort((a,b)=>a.p-b.p)
    const labels={favorable:'喜',neutral:'中性',avoid:'忌',conditional:'有条件',unresolved:'未决'}
    const balance=d.path==='特殊'?'真格顺势，跳过平衡与缺失筛选':d.path==='五行'?'五行均衡，全取五行':d.path==='四行'?d.outlier+'偏离，取其余四项':'未满足四根或五行协调条件'
    const stages=d.tiers?.length?d.tiers.join(' ｜ '):'无'
    const screen=d.tiers?'缺失梯队 · '+stages+'。'+(d.tier?'第 '+d.tier+' 梯筛选后取'+v.directions.join('、')+'，不追加其他梯。':'未取得可靠方向。'):'不按普通喜忌删项。'
    const vault=v.mutation?'单'+v.directions[0]+'遇'+v.mutation[0]+'库，化为'+v.mutation[1]+'。':v.roots.length>1?'多根不变异。':v.roots.length?'原支未触发相应库变。':'暂不查库。'
    return `<p>${d.state} · ${v.path}。<br>平衡判定 · ${balance}。<br>${screen}${vault}</p>
    <details><summary>查看判定依据</summary>
    <p>原局占比 · 缺口（百分点） · 喜用筛选</p>
    <p>${rows.map(x=>{
      const i=d.tiers?.findIndex(t=>t.includes(x.id))
      const tag=!d.tiers?'':i<0?'未入围':d.tier&&i+1>d.tier?'后梯未用':x.status==='avoid'?'剔除':v.directions.includes(x.id)?'保留':'未取'
      return x.id+' '+x.p.toFixed(2)+'% · '+x.d.toFixed(2)+' · '+labels[x.status]+' '+tag
    }).join('<br>')}</p>
    <p>最高占比 ${rows[4].p.toFixed(2)}%，次高 ${rows[3].p.toFixed(2)}%，集中度 ${v.concentration.toFixed(4)}。平衡结构要求最高不超过 35% 和次高的 1.6 倍。五项在 12% 至 32% 且集中度 ≤ 0.230 取五行。仅一项偏离且占比至少 5%，与最近项相差至少 4 点，余四项各距其均值不超过 10 点，集中度 ≤ 0.245 取四根。</p>
    <p>普通局以 20% 为基准，占比 ≤ 15% 才入围。相邻差 ≥ 3 点、梯内跨度超过 5 点或缺口不足梯首六成则分梯。喜与中性可留，忌剔除，条件与未决仅暂拟。喜用不能增补属性。</p></details>`
  }
  function report(v,confirming){
    const b=v.basis,mut=v.mutation
    const evidence=v.scores.map(x=>`<div class="weight"><b>${x.id}</b><i style="width:${100*x.weight/Math.max(...v.scores.map(s=>s.weight))}%;background:${C[x.id].color}"></i><span>${x.weight.toFixed(2)}</span></div>`).join('')
    return header('测灵台','oracle',confirming?'修改':'灵境')+`<article class="panel">
      <h2>原局命盘</h2><div class="columns">${v.columns.map((x,i)=>`<div>${'年月日时'[i]}柱<strong>${x.name}</strong>${x.god}<small>藏 ${x.hidden}</small></div>`).join('')}</div>
      <p>${b?escape(b.timezoneId)+' · UTC '+b.offset/3600+' 时 · '+(b.trueSolarTime?'真太阳时':'当地时间')+' '+b.used+'<br>经度差 '+b.correction.toFixed(2)+' 分 · 均时差 '+b.eot.toFixed(2)+' 分 · '+(b.dayBoundaryRule==='zi_hour'?'23':'00')+' 点换日':confirming?'直录四柱，不作时间校正':'仅留存四柱，原始时间地点未保存'}</p>
      <h2>五行与格局</h2>${evidence}
      <p>${v.pattern} · 日主${v.strength}。${v.climate}。<br>有利方向：${v.favorable.join('、')||'未定'}。${v.conditional.length?'有条件：'+v.conditional.join('、')+'。':''}${[...new Set([...v.reasons,...v.conflicts])].join('。')}</p>
      <p class="fine">星藏原局分析 · 按四柱统一计算，权重不等于个数，节气边界待人工核验。</p>
      <h2>灵根推演 · 虚拟养成</h2>
      ${explain(v)}
      <div class="result">${phases(v.roots)}${v.roots.length?name(v.roots)+' · '+R.stats(v.roots).talent+'<small>先天纯度 '+R.config.first+'% · '+R.stats(v.roots).total.toFixed(2)+'×</small>':'待核定'}</div>
      ${confirming?(v.decision.state==='通过'?btn('commit',natal()?'确认变更本命':'开始测灵','primary'):'<p>本次仅供参考，暂不写入本命。</p>'):btn('edit','修改生辰','primary')}
    </article>`
  }

  function recipe(id){
    const item=C[id],c=state.collection[id]
    const choices=item.i<5?['direct']:item.i<9?['direct','fusion']:['fusion']
    if(c&&R.available(state).includes(id))choices.push('nurture')
    return `<p>对应灵植 · ${item.herb}（持有 ${state.inventory[item.herb]||0}）</p>`+choices.map(mode=>{
      const q=R.quote(state,id,mode)
      const label=mode==='nurture'?'蕴养 +'+Math.min(R.config.nurture,R.config.cap-c.purity)+'%':mode==='direct'?'后天觉醒':'融合 '+item.requires.join('、')
      return q.reason?`<p>${label} · ${q.cost} 株<br><small>${q.reason}</small></p>`:btn((mode==='direct'?'directAcquire':mode)+':'+id,label+' · '+q.cost+' 株','row')
    }).join('')
  }
  function pool(){
    const a=active(),v=R.stats(a,state.collection),allowed=R.ids.filter(x=>state.collection[x]?.earned)
    const basic=allowed.filter(R.base)
    const groups=[natal().roots,...allowed.map(x=>[x])]
    const unique=groups.filter((a,i)=>groups.findIndex(b=>R.same(a,b))===i)
    return header('洗灵池','pool')+`<article class="panel">
      <h2>${name(a)}</h2>${phases(a)}
      ${a.length?`<p>${v.talent} · 平均纯度 ${num(v.purity)}%<br>基础 ${v.rate} × 纯度增益 ${num(v.gain)} = <b>${v.total.toFixed(2)}×</b></p>
      <p class="fine">纯度增益 = 1 + 平均纯度 × ${R.config.gain}</p>
      ${a.map(x=>`<p>${x}灵根 · ${state.collection[x].purity}%　历史最高 ${state.collection[x].peak}%</p>`).join('')}
      ${btn('clear','洗去当前装备','row')}`:'<p>选择下方灵根即可换回，修为和境界保留。</p>'}
      <h2>可换灵根</h2>
      ${unique.map(g=>R.same(a,g)?`<p>${name(g)} · 当前修行</p>`:btn('equip:'+g.join(','),name(g)+'　换上 ›','row')).join('')}
      ${basic.length>1?`<details><summary>自由组合基础灵根</summary><div class="flex">${basic.map(x=>btn('pick:'+x,x,'chip')).join('')}</div><div id="pick"></div></details>`:''}
      <p class="fine">本命整组换回，后天觉醒的基础属性可自由组合。本次本命的每种属性都能参与融合，无需拆分。</p>
      <h2>觉醒、融合与蕴养</h2>
      <p>融合保留原根。装备匹配前置时每项少用一株，五行周流再少一株，最低一株。灵植由后续灵圃产出，旧花篮不折算。</p>
      ${R.ids.map(x=>`<details><summary class="phase-recipe">${phase(x)}${x}灵根 · ${C[x].herb}</summary>${recipe(x)}</details>`).join('')}
    </article>`
  }
  function status(id){
    if(!state.collection[id])return '未觉醒'
    return [active().includes(id)&&'当前修行',natal().roots.includes(id)&&'本命',state.collection[id].earned&&'后天觉醒'].filter(Boolean).join(' · ')||'已获得'
  }
  function book(){
    return header('万灵录','book')+`<article class="panel"><p class="center">已收藏 ${Object.keys(state.collection).length} / 16 · 点选灵相查看来历</p>
    ${['五行','变异','阴阳','特殊','至高'].map(type=>`<h2>${type}</h2><div class="gallery">${R.ids.filter(x=>C[x].type===type).map(x=>btn('detail:'+x,phase(x)+'<b>'+x+'</b><small>'+status(x).replaceAll(' · ','<br>')+'</small>',state.collection[x]?'':'locked')).join('')}</div>`).join('')}</article>`
  }
  function detail(x){
    const c=state.collection[x],item=C[x],m=R.stats([x],state.collection)
    return header(name([x]),null,'万灵录',x)+`<article class="panel">
    <h2>${item.type} · ${item.rarity} · ${m.talent}</h2>
    <p>${status(x)} · ${natal().roots.includes(x)?'当前本命':'非当前本命'}<br>${c?'首次觉醒 '+time(c.first)+'<br>纯度 '+c.purity+'% · 历史最高 '+c.peak+'%':'首次觉醒与最高纯度尚无记录'}</p>
    <p>单根基础倍率 ${m.rate}× · ${c?'当前':'初始'}实效 ${m.total.toFixed(2)}×</p>
    <h2>先天条件</h2><p>${item.condition}</p>
    <h2>后天途径</h2>${recipe(x)}
    <p class="fine">灵圃开放后可培育对应灵植。融合不会消耗已有灵根。</p>
    </article>`
  }
  function draw(){
    document.querySelector('#notice').hidden=true
    selected=[]
    let view,x
    try{[view,x]=decodeURIComponent(route()).split(':')}catch{view='home'}
    scene.className=''
    const a=active()
    document.body.style.setProperty('--aura',a.length>1?'#68a2ae':C[a[0]]?.color||'#669cc9')
    let html
    if(view==='preview'&&preview)html=report(preview,true)
    else if(!natal()||view==='edit')html=form()
    else if(view==='report')html=report(natal())
    else if(view==='pool')html=pool()
    else if(view==='book')html=book()
    else if(view==='detail'&&R.ids.includes(x))html=detail(x)
    else {html=dashboard();scene.className='on-home'}
    scene.innerHTML=html
    scrollTo(0,history.state?.scroll||0)
  }
  async function commit(cmd){
    if(busy)return
    busy=true
    try{
      state=await MagicStore.apply(cmd,state.meta.revision)
      if(cmd.mode==='measure'){
        dirty=false;draft={};preview=null
        const ritual=()=>{
          scene.classList.add('awakening')
        }
        if(history.state?.depth)window.addEventListener('popstate',ritual,{once:true})
        home()
        if(!history.state?.depth)ritual()
      }else home()
    }catch(e){tell(e.message)}
    finally{busy=false}
  }
  function equip(roots){
    if(R.same(roots,active()))return tell('已经装备此组合')
    const text=roots.length?'换为'+name(roots)+'，实效 '+R.stats(roots,state.collection).total.toFixed(2)+'×':'洗去当前装备，保留空位'
    if(confirm(text+'？不消耗材料，收藏、纯度、境界和修为保留。'))commit({mode:'equip',roots})
  }
  window.lingLeave=()=>!dirty||confirm('离开会放弃本次尚未保存的资料，继续？')
  document.addEventListener('click',e=>{
    if(e.target.closest('a')&&!window.lingLeave())e.preventDefault()
  })
  scene.onclick=e=>{
    const el=e.target.closest('[data-action]')
    if(!el||busy)return
    const [key,id]=el.dataset.action.split(':')
    if(key==='back'){
      if(!window.lingLeave())return
      dirty=false
      if(history.state?.ling)history.back()
      else home()
    }else if(key==='place'){
      const p=CHINA_BIRTHPLACES.find(x=>x.id===id),f=scene.querySelector('form')
      f.elements.place.value=p.path;f.elements.longitude.value=p.lng
      f.elements.timezoneId.value=({'71':'Asia/Taipei','81':'Asia/Hong_Kong','82':'Asia/Macau'})[id.slice(0,2)]||'Asia/Shanghai'
      f.querySelector('#places').replaceChildren();capture(f)
    }else if(['civil','direct'].includes(key)){draft.mode=key;draw()}
    else if(key==='recast'){
      preview=R.measure(natal().pillars)
      go('preview')
    }else if(key==='commit'){
      if(natal()&&!confirm('将本命和当前灵根设为'+name(preview.roots)+'？此前只通过测灵获得的属性将退出图鉴，后天成果与修为保留。'))return
      commit({mode:'measure',pillars:preview.pillars})
    }else if(key==='pick'){
      if(el.classList.toggle('on'))selected.push(id)
      else selected=selected.filter(x=>x!==id)
      document.querySelector('#pick').innerHTML=selected.length?btn('equip:'+selected.join(','),'换为'+name(selected),'row'):''
    }else if(key==='clear')equip([])
    else if(key==='equip')equip(id.split(','))
    else if(['directAcquire','fusion','nurture'].includes(key)){
      const mode=key==='directAcquire'?'direct':key,q=R.quote(state,id,mode)
      if(q.reason)return tell(q.reason)
      if(confirm('消耗 '+q.cost+' 株'+C[id].herb+'，'+(mode==='nurture'?'提升纯度':'永久解锁'+name([id]))+'？' + (mode==='nurture'?'':'成功后立即换上新灵根。')))commit({mode,id})
    }else go(el.dataset.action)
  }
  async function init(){
    try{state=await MagicStore.read();draw()}
    catch(e){scene.innerHTML='<article class="panel">暂时无法读取本地档案，未覆盖任何记录。请检查存储后重试。<p>'+escape(e.message)+'</p></article>'}
  }
  window.onpopstate=()=>{dirty=false;if(state)draw()}
  window.addEventListener('pageshow',e=>{if(e.persisted)init()})
  document.addEventListener('visibilitychange',async()=>{
    if(!document.hidden&&state&&!busy){
      const fresh=await MagicStore.read()
      if(fresh.meta.revision!==state.meta.revision){state=fresh;draw();tell('已同步本机最新档案')}
    }
  })
  init()
})()
