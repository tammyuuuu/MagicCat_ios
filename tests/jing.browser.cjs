// Exercise the original phone shell. Only the test context's Date is virtualized.
const {chromium,webkit}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict'),fs=require('node:fs')
const base=process.env.JING_URL||require('node:url').pathToFileURL(process.cwd()+'/').href
const entry=base+'phone.html?page=reading_ios.html'
const out='output/jing/'
;(async()=>{
 const safari=process.env.JING_ENGINE==='webkit'
 const browser=safari?await webkit.launch():await chromium.launch({channel:'msedge'})
 try{
  const ctx=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  ctx.setDefaultTimeout(safari?14000:6500)
  await ctx.addInitScript(()=>{
   const real=Date.now
   Date.now=()=>real()+Number(localStorage.getItem('testOffset')||0)
  })
  fs.mkdirSync(out,{recursive:true})
  const errors=[]
  ctx.on('page',page=>{
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   page.on('dialog',d=>d.accept())
  })
  let p=await ctx.newPage()
  const frame=()=>p.frames()[1]
  const el=s=>p.frameLocator('#phone').locator(s).first()
  const click=s=>el(s).click(),act=(key,value)=>click('[data-action="'+key+'"]'+(value?'[data-value="'+value+'"]':''))
  const wait=s=>el(s).waitFor()
  const skip=ms=>frame().evaluate(ms=>localStorage.setItem('testOffset',Number(localStorage.getItem('testOffset')||0)+ms),ms)
  const state=()=>frame().evaluate(()=>MagicStore.read())
  async function shot(name){
   await p.waitForTimeout(310)
   assert(await frame().evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow')
   if(!process.env.JING_URL)await p.screenshot({path:out+name+'.png',animations:'disabled'})
  }
  await p.goto(entry)
  if(process.env.JING_URL&&!safari){
   await frame().waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:55000})
   await ctx.setOffline(true)
   await p.reload()
   await wait('.world-switch')
   console.log('offline launch')
  }
  await click('.world-switch');await click('#birdThemeToggle');await click('[data-palette=jade]');await click('.east-nav-link')
  await wait('.quiet-home');await shot('empty')
  await click('#wishThemeToggle');await click('[data-wish-palette=paper]')
  await act('direct')
  await el('[name=pillars]').fill('庚辰 戊寅 丁酉 甲辰')
  await click('form button[type=submit]');await act('commit');await wait('.home')
  await click('#wishThemeToggle');await click('[data-wish-palette=jade]')
  await wait('.quiet-home')
  await shot('start')
  assert.match(await el('.quiet-stats').innerText(),/2.34/)
  await act('go','practice');await shot('practice')
  await act('mode','mind');await act('begin-practice');await wait('#quietTime')
  await act('audio')
  await p.waitForTimeout(800)
  const audioState=await frame().evaluate(()=>[typeof AudioContext,new Audio().canPlayType('audio/wav'),document.querySelector('#quietNotice').textContent,document.querySelector('[data-action=audio]').textContent])
  console.log('Web Audio',audioState)
  if(audioState[3]==='关闭')await act('audio')
  else assert(safari&&audioState[0]==='undefined'&&/环境音/.test(audioState[2]))
  if(!safari){
   await frame().evaluate(()=>{window.savedCtx=window.AudioContext;window.AudioContext=undefined})
   await act('audio')
   await el('[data-action=audio]').filter({hasText:'关闭'}).waitFor()
   await act('audio')
   await frame().evaluate(()=>{window.AudioContext=window.savedCtx})
   console.log('PASS native audio and PCM fallback')
  }
  await act('immersive');assert(!await el('.east-nav').isVisible());await shot('immersive');await act('immersive')
  await skip(310000);await act('pause');await wait('[data-action=resume]')
  const paused=await el('#quietTime').innerText()
  await skip(300000);await p.reload();await wait('#quietTime')
  assert.equal(await el('#quietTime').innerText(),paused)
  await act('resume');await wait('[data-action=pause]');await shot('timer')
  await skip(910000)
  await p.close();p=await ctx.newPage();await p.goto(entry)
  await wait('#quietTime')
  assert.equal(await el('#quietTime').innerText(),'00:00')
  await act('review');await click('dialog [value=settle]');await wait('.quiet-journal')
  let s=await state()
  assert.equal(s.cultivation.xp,46);assert.equal(s.collection['冰'].purity,61)
  await act('back');await wait('.quiet-home');await shot('home')
  await act('go','realm');await shot('realm');await act('advance');await shot('ritual');await click('dialog [value=advance]')
  await wait('[data-action=advance]');await p.waitForTimeout(200)
  assert.equal((await state()).cultivation.realm,'炼气二层')
  await act('back');await act('go','practice');await act('go','retreat');await shot('retreat')
  await act('hours','6');await act('begin-retreat');await wait('#quietTime')
  await skip(3600000);await act('exit-retreat');await wait('.quiet-journal')
  assert.equal((await state()).cultivation.records[1].early,true)
  await act('back');await act('go','retreat');await act('hours','3');await act('begin-retreat');await wait('#quietTime')
  await p.close();p=await ctx.newPage();await p.goto(entry);await wait('#quietTime')
  await skip(4*3600000);await p.reload();await wait('[data-action=begin-retreat]')
  await p.reload();await wait('[data-action=begin-retreat]')
  s=await state()
  assert.equal(s.cultivation.records.length,3)
  assert.equal(s.cultivation.records[2].duration,10800000)
  await act('back');await act('go','journal');await shot('calendar')
  await act('journal','records');await shot('records');await act('journal','levels')
  assert.match(await el('.quiet-journal').innerText(),/炼气二层/)
  await act('back');await click('#wishThemeToggle');await click('[data-wish-palette=paper]');await wait('.home')
  assert.equal((await state()).collection['冰'].purity,61)
  console.log('PASS shell, root, pause, reload, reopen, ritual, retreat, journal, nurture')
  // Real IndexedDB writes run concurrently, including manual versus lazy completion.
  const race=await frame().evaluate(async()=>{
    const before=await MagicStore.read(),baseXp=QuietRules.xp(before.cultivation)
    const move=ms=>localStorage.setItem('testOffset',Number(localStorage.getItem('testOffset')||0)+ms)
    await MagicStore.cultivate({type:'begin-retreat',id:'race-test',hours:12})
    move(13*3600000)
    const finish={type:'finish-retreat',id:'race-test'}
    await Promise.all([MagicStore.read(),MagicStore.cultivate(finish),MagicStore.cultivate(finish)])
    const after=await MagicStore.read()
    return [after.cultivation.records.length,after.collection.冰.purity,Math.round((QuietRules.xp(after.cultivation)-baseXp)*1000)]
  })
  assert.deepEqual(race,[4,62,56376])
  await click('.world-switch');await wait('#themeToggle')
  await frame().waitForFunction(()=>typeof MagicArchive!=='undefined')
  const restored=await frame().evaluate(async()=>{
    const original=await MagicArchive.backup()
    const merge=await MagicArchive.restore(original,'merge',original)
    await MagicStore.cultivate({type:'begin-practice',mode:'stand',timing:'up',id:'stand-up'})
    const pending=await MagicArchive.backup()
    await MagicArchive.restore(original,'replace',pending)
    const reverted=await MagicArchive.backup()
    await MagicArchive.restore(pending,'replace',reverted)
    const saved=(await MagicStore.read()).cultivation
    return [merge,reverted.player.cultivation.quiet.practice,saved.quiet.practice.id,saved.records.length]
  })
  assert.deepEqual(restored,[false,null,'stand-up',4])
  await click('.world-switch');await click('#birdThemeToggle');await click('[data-palette=jade]');await click('.east-nav-link')
  await act('go','timer');await skip(4*60000);await act('review')
  await el('dialog input').fill('120');await click('dialog [value=settle]');await wait('.quiet-journal')
  const result=await state()
  assert.equal(result.cultivation.records[4].duration,120000)
  assert.equal(result.cultivation.records[4].mode,'stand')
  console.log('PASS simultaneous manual/automatic settlement, archive merge+restore, count-up time correction')
  if(process.env.JING_URL){
   await frame().evaluate(async()=>{
    for(const image of ['vessels','gate','moon-court','pavilion']){
     const el=new Image();el.src='图片/静室/'+image+'.webp';await el.decode()
    }
   })
   assert.deepEqual(errors,[])
   return
  }
  const nav=async name=>{
   await wait('.world-switch');await wait('#themeToggle,#birdThemeToggle,#wishThemeToggle')
   await p.waitForTimeout(340)
   const boxes=await frame().evaluate(()=>['.world-switch','.ui-nav-link,.east-nav-link','#themeToggle,#birdThemeToggle,#wishThemeToggle'].map(selector=>{
    const n=document.querySelector(selector),b=n.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2
    return [Math.round(x),Math.round(y),Math.round(b.width),Math.round(b.height),n.contains(document.elementFromPoint(x,y))]
   }))
   console.log(name,JSON.stringify(boxes))
   await shot("nav-"+name.replace(" ","-"))
   assert(boxes.every(([x,y,w,h,hit],i)=>hit&&Math.abs(y-35)<2&&Math.abs(x-[37,196.5,356][i])<=1&&h>=38&&(i===1||w===46&&h===46)),name)
  }
  for(const page of ['reading','manifest']){
   await p.goto(entry+'&fromPage=1')
   if(page==='manifest')await click('.ui-nav-link')
   for(const theme of ['mystic','noir','parchment','dopamine']){
    await click('#themeToggle');await click('.ts-card[data-theme='+theme+']');if(page==='reading')await p.keyboard.press('Escape');else await click('#themeSheet .ts-close')
    await nav(page+theme)
   }
  }
  for(const aspect of ['rouge','paper','apricot','jade']){
   await p.goto(base+'phone.html?page='+encodeURIComponent('bird_ios.html?aspect='+aspect))
   await nav('bird '+aspect);await click('.east-nav-link')
   await wait('html[data-wish-theme='+aspect+'] body')
   await nav('wish '+aspect)
   await click('#wishThemeToggle');await wait('#wishPalette')
   await click('#wishThemeToggle')
  }
  for(const [width,height] of [[320,568],[375,667],[430,932]]){
   await p.setViewportSize({width,height});await shot('home-'+width)
   assert(await el('.quiet-doors').evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight+1))
  }
  assert.deepEqual(errors,[])
  console.log('PASS all 16 navigation variants')
  await click('#wishThemeToggle');await click('#wishPalette a[href*="legacy=jade"]')
  await wait('html[data-wish-theme=jade] #wishThemeToggle')
  assert.match(frame().url(),/legacy=jade/)
  await click('#wishThemeToggle');await click('[data-wish-palette=jade]');await wait('.quiet-home')
  await act('go','practice');await act('mode','breath')
  await el('#quietMinutes').fill('7');await act('begin-practice');await wait('#quietTime')
  assert.equal((await state()).cultivation.quiet.practice.limit,420000)
  await act('back');await wait('.quiet-active');await act('go','retreat');await act('hours','1');await act('begin-retreat')
  await wait('#quietTime')
  await click('#wishThemeToggle');await click('[data-wish-palette=paper]');await wait('.home')
  await skip(3600100)
  if(!process.env.JING_URL)assert.match(p.url(),/phone.html[?]page=bird_ios/)
  await p.reload()
  await wait('.home').catch(async error=>{
    console.log('reload failed',p.url(),frame().url(),await frame().locator('body').innerText())
    throw error
  })
  assert.equal((await state()).cultivation.quiet.retreat,null)
  assert.equal((await state()).cultivation.quiet.practice.mode,'breath')
  assert.deepEqual(errors,[])
  console.log('PASS legacy pool, custom duration, concurrent timers, settlement through 白虎')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
