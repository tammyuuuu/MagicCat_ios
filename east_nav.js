// Shared original four-feather seal.
var EastNav=(()=>{
 const seal='<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.5"/><g stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M29 72Q16 45 31 19Q48 33 49 57Q44 66 29 72Z" fill="#a54e42"/><path d="M32 73Q29 44 47 16Q61 39 57 59Q48 68 32 73Z" fill="#fff6df"/><path d="M35 75Q45 40 65 22Q76 43 66 62Q54 74 35 75Z" fill="#23465f"/><path d="M38 77Q65 48 83 42Q83 68 61 77Q49 83 38 77Z" fill="#719b78"/></g><path d="M28 82Q49 63 67 42" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
 const names={rouge:'朱雀',paper:'白虎',jade:'玄武',apricot:'青龙'}
  const labels={rouge:'灵境',paper:'灵境',jade:'静室',apricot:'灵圃'}
 // 四象神兽徽记：朱雀、白虎、玄武、青龙同规格，玄鸟占卜桌与太虚灵境共用。
 const beasts={
   rouge:`<path fill="currentColor" stroke="none" d="M155 135q-19-11-42 4l25 8-29 15 35-3q38 20 16 62c-37 60-18 121 49 134 65 13 104-32 111-70 8-47-43-73-18-114 10-17 32-12 39 2-8-39-64-45-80-11-21 44 19 72-8 97-27 26-70 26-87 9-19-19 5-53 15-78 13-30 0-49-11-59l17-28-31 15-3-28-14 28Z"/><path stroke-width="10" d="M290 287c75-39 112-5 86 34-18 27-39 12-33-8M275 321c73 2 80 66 24 73m-58-40c27 42 6 64-17 54M195 337l-12 27 40 13m-13-35 24 27-3 16M164 128q18-38 38-42"/><path stroke="var(--cut)" stroke-width="6" d="m193 294 43-42m-33 50 45-40m-30 48 43-37"/>`,
   paper:`<path fill="currentColor" stroke="none" d="M145 175l-20-29-18 24-32 9 12 35 33 11 13 38c11 29 31 39 66 34l49-10 38 20 10 38 36 21 34-5-22-18-24-8-1-30c28-16 37-47 15-74-28-36-63-19-90-24-33-6-57-26-65-39l-8-23-21 5Z"/><path stroke-width="14" d="M301 223c34 3 60-27 61-61 1-38-23-54-45-42-22 12-11 40 7 32M146 276l-17 44-27 14 33 5 26-17 21-41m52 5 3 46 31 24 32-3-29-12-11-42M125 170l-16-23m45 21-3-31"/><path stroke="var(--cut)" stroke-width="7" d="m166 218 3 20m18-10 4 25m22-16 3 28m24-28 6 27m23-21 9 23m-144-53 14 3m-31-29 10 2"/>`,
   jade:`<path fill="currentColor" stroke="none" d="M147 260c0-58 42-93 109-86 64 7 99 50 82 103-13 45-56 69-110 58-54-10-81-36-81-75Zm-3-19-26-22-29 9 23 25 32 5Zm31 69-30 22-3 28 32-14 18-25Zm108 16 10 31 26 8-3-27-18-22Zm50-72 37-12 19 13-18 17-33-1Z"/><path stroke-width="14" d="M168 198c-35-51-8-94 31-86 32 6 21 40 5 40m-49 123c-69 7-72 88-10 106 62 18 177-7 219-64 53-73-31-137-107-139-25-1-42-17-43-30"/><path stroke="var(--cut)" stroke-width="6" d="m238 201 36 21 1 38-35 25-34-25v-39l32-20Zm-31 21-41 13m41 25-34 20m67 5v38m35-63 39 22m-40-60 38 14"/>`,
   apricot:`<path fill="currentColor" stroke="none" d="m146 145-22-24-13 31-36 17 23 18 39-4c19 25 25 43 8 72-33 55-9 90 47 99 79 13 154-37 148-94-4-38-45-61-75-40-25 18-9 44 10 43-20-30 25-41 30-8 7 44-60 74-108 58-45-16-20-45-1-78 17-30-1-68-21-87l-5-32-23 29Z"/><path stroke-width="12" d="M309 230c57-13 75-44 54-70-16-19-44-15-48 5-4 17 14 24 26 15M320 307c28 48 4 80-32 70m-89-46-18 44-41 7 26 13 35-8 19-40M163 245l-28-25-21 5m12-2-12-25M146 140l20-46 23 3m-53 43-1-48"/><path stroke="var(--cut)" stroke-width="6" d="m181 277 22 11m-15 3 23 12m6-4 22 6m12-4 18-7"/>`
 }
 const beastBadge=id=>'<span class="beast-badge beast-'+id+'" aria-hidden="true"><svg viewBox="42 42 415 415"><circle cx="250" cy="250" r="191"/><circle cx="250" cy="250" r="169" stroke-dasharray="2 9"/><g transform="translate(-20 -20) scale(1.08)">'+beasts[id]+'</g></svg></span>'
  const query=new URLSearchParams(location.search),legacy=['rouge','paper','jade','apricot'].includes(query.get('legacy'))?query.get('legacy'):null
 const remember=id=>{try{localStorage.setItem('magicbird_theme',id)}catch{}}
  const courtyard=id=>({rouge:'zhuque_ios.html',paper:'lingjing_ios.html',jade:'jing_ios.html',apricot:'lingpu_ios.html'})[id]||'wish_ios.html?aspect='+id
  // 四象占卜入口：朱雀 → 朱雀·摇签，白虎 → 白虎·灵棋，玄武 → 玄武·小六壬；青龙仍是玄鸟占卜桌六爻。
  const aspectPage=id=>id==='rouge'?'yaoqian_ios.html?aspect=rouge':id==='paper'?'lingqi_ios.html?aspect=paper':id==='jade'?'xiaoliuren_ios.html?aspect=jade':'bird_ios.html?aspect='+id
 const resolve=prior=>legacy?legacy:Object.hasOwn(names,query.get('aspect'))?query.get('aspect'):prior
 document.addEventListener('DOMContentLoaded',()=>{
   // Wait for the theme-specific initializer and world switch.
   setTimeout(mount,0)
 })
 function mount(){
   const bird=!!document.documentElement.dataset.birdTheme
   const fixedAspect=document.body.dataset.fixedAspect||(document.body.classList.contains('ling')?'paper':null)
   const cat=document.querySelector('.world-switch--east'),right=document.querySelector('.east-nav-link')
   cat?.setAttribute('aria-label','返回魔法猫')
   const toggle=document.createElement('button')
   toggle.id=bird?'birdThemeToggle':'wishThemeToggle'
   const menu=document.querySelector(bird?'.bird-palette':'.wish-palette')
   menu.id=bird?'birdPalette':'wishPalette'
   menu.setAttribute('aria-label','四象功能')
   toggle.type='button'
   toggle.setAttribute('aria-label','切换四象功能')
   toggle.setAttribute('aria-controls',menu.id)
   toggle.innerHTML=seal
   document.body.append(toggle)
   function show(v){menu.hidden=!v;toggle.setAttribute('aria-expanded',String(v))}
   show(false)
   toggle.onclick=()=>show(menu.hidden)
   document.addEventListener('click',e=>{if(!menu.contains(e.target)&&!toggle.contains(e.target))show(false)})
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){show(false);toggle.focus()}})
   function sync(){
     const id=fixedAspect||document.documentElement.dataset[bird?'birdTheme':'wishTheme']
     if(fixedAspect||query.has('aspect')||legacy)remember(id)
     right.href=bird?courtyard(id):aspectPage(id)
     menu.querySelectorAll('button[data-palette],button[data-wish-palette]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.palette||b.dataset.wishPalette)===id&&!legacy)))
   }
   if(fixedAspect)for(const id in names){
     const b=document.createElement('button')
     b.type='button';b.dataset.wishPalette=id;menu.append(b)
   }
   for(const b of menu.querySelectorAll('button[data-palette],button[data-wish-palette]')){
     const id=b.dataset.palette||b.dataset.wishPalette
     b.removeAttribute('style')
     if(bird){
       b.setAttribute('aria-label',names[id])
       continue
     }
     b.innerHTML=beastBadge(id)+'<span>'+names[id]+'</span>'
     b.setAttribute('aria-label',names[id]+' · '+labels[id])
   }
   if(!bird){
     const link=document.createElement('a')
     link.href='wish_ios.html?legacy=paper';link.textContent='旧日守约 · 立约与成约'
     menu.append(link)
      if(fixedAspect==='jade'){
        const pool=document.createElement('a')
        pool.href='wish_ios.html?legacy=jade';pool.textContent='承愿池 · 投币许愿'
        menu.append(pool)
      }
      if(fixedAspect==='apricot'){
        const garden=document.createElement('a')
        garden.href='wish_ios.html?legacy=apricot';garden.textContent='旧日生长庭 · 浇水种花'
        menu.append(garden)
      }
      if(fixedAspect==='rouge'){
        const hearth=document.createElement('a')
        hearth.href='wish_ios.html?legacy=rouge';hearth.textContent='旧日焚笺炉 · 写笺放下'
        menu.append(hearth)
      }
   }
   menu.addEventListener('click',e=>{
     const b=e.target.closest('button[data-palette],button[data-wish-palette]')
     if(!b)return
     const id=b.dataset.palette||b.dataset.wishPalette
     show(false)
      if(!bird&&(fixedAspect||id==='rouge'||id==='paper'||id==='jade'||id==='apricot'||legacy)){
       e.stopImmediatePropagation()
       if(fixedAspect===id)return
       if(window.lingLeave&&!window.lingLeave())return
       location.href=courtyard(id)
     }else{
       const u=new URL(location.href)
       u.searchParams.set('aspect',id)
       history.replaceState(history.state,'',u)
       setTimeout(sync,0)
     }
   },true)
   sync()
   window.addEventListener('pageshow',sync)
 }
  return {resolve,legacy,beastBadge,beasts,aspectPage}
})()
