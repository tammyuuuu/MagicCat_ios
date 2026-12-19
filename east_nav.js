// Shared original four-feather seal.
var EastNav=(()=>{
 const seal='<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.5"/><g stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M29 72Q16 45 31 19Q48 33 49 57Q44 66 29 72Z" fill="#a54e42"/><path d="M32 73Q29 44 47 16Q61 39 57 59Q48 68 32 73Z" fill="#fff6df"/><path d="M35 75Q45 40 65 22Q76 43 66 62Q54 74 35 75Z" fill="#23465f"/><path d="M38 77Q65 48 83 42Q83 68 61 77Q49 83 38 77Z" fill="#719b78"/></g><path d="M28 82Q49 63 67 42" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
 const names={rouge:'朱雀',paper:'白虎',apricot:'青龙',jade:'玄武'}
 const labels={rouge:'焚笺炉',paper:'灵境',apricot:'生长庭',jade:'静室'}
 const query=new URLSearchParams(location.search),legacy=['paper','jade'].includes(query.get('legacy'))?query.get('legacy'):null
 const remember=id=>{try{localStorage.setItem('magicbird_theme',id)}catch{}}
 const courtyard=id=>({paper:'lingjing_ios.html',jade:'jing_ios.html'})[id]||'wish_ios.html?aspect='+id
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
     right.href=bird?courtyard(id):'bird_ios.html?aspect='+id
     menu.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.palette||b.dataset.wishPalette)===id&&!legacy)))
   }
   if(fixedAspect)for(const id in names){
     const b=document.createElement('button')
     b.type='button';b.dataset.wishPalette=id;menu.append(b)
   }
   for(const b of menu.querySelectorAll('button')){
     const id=b.dataset.palette||b.dataset.wishPalette
     b.removeAttribute('style')
     if(bird){
       b.setAttribute('aria-label',names[id])
       continue
     }
     b.textContent=names[id]
     b.setAttribute('aria-label',names[id]+' · '+labels[id])
     const small=document.createElement('small')
     small.textContent=labels[id]
     b.prepend(Object.assign(document.createElement('i'),{className:'aspect-'+id}))
     b.append(small)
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
   }
   menu.addEventListener('click',e=>{
     const b=e.target.closest('button[data-palette],button[data-wish-palette]')
     if(!b)return
     const id=b.dataset.palette||b.dataset.wishPalette
     show(false)
     if(!bird&&(fixedAspect||id==='paper'||id==='jade'||legacy)){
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
 return {resolve,legacy}
})()
