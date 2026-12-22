// 玄鸟占卜桌四页 + phone.html 外壳：固定单屏、禁止整页滚动回归。
// 校验：scrollHeight <= clientHeight、overflow/overscroll 锁、滚轮/滚动 API 无位移；
// 只有内容确实超出（is-scrollable）或输入框聚焦时才允许 .aux 局部滚动。
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const out=path.join(root,'output','east-no-scroll')
fs.mkdirSync(out,{recursive:true})
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'}
const PAGES=[
 {name:'朱雀·摇签',url:'yaoqian_ios.html?aspect=rouge',mark:'#yaoqianBtn',input:'#yaoqianQuestion'},
 {name:'白虎·灵棋',url:'lingqi_ios.html?aspect=paper',mark:'#lingqiBtn',input:'#lingqiQuestion'},
 {name:'玄武·小六壬',url:'xiaoliuren_ios.html?aspect=jade',mark:'#xiaoliurenBtn',input:'#xiaoliurenQuestion'},
 {name:'青龙·六爻',url:'bird_ios.html?aspect=apricot',mark:'#castBtn',input:'#question'}
]
const SIZES=[[393,852],[375,667],[390,844],[430,932],[320,568],[360,800],[414,896]]
const metric=()=>({
 htmlSh:document.documentElement.scrollHeight,htmlCh:document.documentElement.clientHeight,
 bodySh:document.body.scrollHeight,bodyCh:document.body.clientHeight,
 auxSh:document.querySelector('.aux').scrollHeight,auxCh:document.querySelector('.aux').clientHeight,
 winY:window.scrollY,docTop:document.documentElement.scrollTop,auxTop:document.querySelector('.aux').scrollTop,
 auxClass:document.querySelector('.aux').className
})

;(async()=>{
 const server=http.createServer((req,res)=>{
  let pathname
  try{pathname=decodeURIComponent(new URL(req.url,'http://x').pathname)}catch{res.writeHead(400);return res.end()}
  const file=path.join(root,pathname==='/'?'index.html':pathname.slice(1))
  if(!file.startsWith(root)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end('not found')}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'})
  fs.createReadStream(file).pipe(res)
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const base='http://127.0.0.1:'+server.address().port+'/'
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const page of PAGES){
   const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
   await context.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#pwaUpdateButton{display:none!important}';document.head.appendChild(s)},{once:true})})
   const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(8000)
   await p.goto(base+page.url);await p.waitForSelector(page.mark);await p.waitForTimeout(300)

   const style=await p.evaluate(()=>{const g=s=>getComputedStyle(document.querySelector(s));return {html:g('html').overflowY,body:g('body').overflowY,desk:g('.desk').overflowY,aux:g('.aux').overflowY,htmlOver:g('html').overscrollBehavior,bodyOver:g('body').overscrollBehavior,deskOver:g('.desk').overscrollBehavior,auxOver:g('.aux').overscrollBehavior,stage:document.querySelector('.stage-wrap')?g('.stage-wrap').overflowY:null,stageOver:document.querySelector('.stage-wrap')?g('.stage-wrap').overscrollBehavior:null}})
   assert.equal(style.html,'hidden');assert.equal(style.body,'hidden');assert.equal(style.desk,'hidden');assert.equal(style.aux,'hidden')
   assert.equal(style.htmlOver,'none');assert.equal(style.bodyOver,'none');assert.equal(style.deskOver,'none');assert.equal(style.auxOver,'none')
   if(style.stage!==null){assert.equal(style.stage,'hidden');assert.equal(style.stageOver,'none')}

   // 默认 100vh 单屏：scrollHeight <= clientHeight，且无 is-scrollable
   let m=await p.evaluate(metric)
   assert.ok(m.htmlSh<=m.htmlCh,page.name+' html scrollHeight<=clientHeight '+m.htmlSh)
   assert.ok(m.bodySh<=m.bodyCh,page.name+' body scrollHeight<=clientHeight '+m.bodySh)
   assert.ok(m.auxSh<=m.auxCh,page.name+' aux scrollHeight<=clientHeight '+m.auxSh+'/'+m.auxCh)
   assert.ok(!m.auxClass.includes('is-scrollable'),page.name+' not scrollable by default')
   assert.equal(m.auxTop,0)
   await p.evaluate(()=>{window.scrollTo(0,9999);document.documentElement.scrollTop=9999;document.body.scrollTop=9999;document.querySelector('.aux').scrollTo(0,9999)})
   await p.waitForTimeout(80)
   m=await p.evaluate(metric)
   assert.equal(m.winY,0,page.name+' window scroll unchanged')
   assert.equal(m.docTop,0,page.name+' document scrollTop stays 0')
   assert.equal(m.auxTop,0,page.name+' aux scrollTop stays 0')
   await p.mouse.wheel(0,600);await p.waitForTimeout(120)
   m=await p.evaluate(metric)
   assert.equal(m.winY,0,page.name+' wheel does not scroll window')
   assert.equal(m.auxTop,0,page.name+' wheel does not scroll aux')

   // 所有常规手机档：都是单屏，无局部溢出、底部提示可见
   for(const [w,h] of SIZES){
    await p.setViewportSize({width:w,height:h});await p.waitForTimeout(120)
    m=await p.evaluate(metric)
    assert.ok(m.htmlSh<=m.htmlCh,page.name+' '+w+' html fits '+m.htmlSh)
    assert.ok(m.auxSh<=m.auxCh,page.name+' '+w+' aux fits '+m.auxSh+'/'+m.auxCh)
    assert.ok(!m.auxClass.includes('is-scrollable'),page.name+' '+w+' no local scroller')
    const b=await p.evaluate(()=>{const el=document.querySelector('.yq-hint,.lq-hint,.xl-hint,.sound-row');return el.getBoundingClientRect().bottom<=innerHeight})
    assert.ok(b,page.name+' '+w+' bottom hint visible')
   }
   await p.setViewportSize({width:393,height:852});await p.waitForTimeout(120)

   // 只有 content 确实超出：极小高度时局部 .aux 才 is-scrollable 且可以滚动（不是整页）
   await p.setViewportSize({width:320,height:300});await p.waitForTimeout(300)
   let sc=await p.evaluate(()=>{const a=document.querySelector('.aux');return {cls:a.className,oy:getComputedStyle(a).overflowY,sh:a.scrollHeight,ch:a.clientHeight}})
   assert.ok(sc.sh>sc.ch,page.name+' tiny viewport actually overflows')
   assert.ok(sc.cls.includes('is-scrollable'),page.name+' tiny viewport local scroller enabled')
   assert.equal(sc.oy,'auto')
   await p.evaluate(()=>document.querySelector('.aux').scrollTo(0,9999));await p.waitForTimeout(80)
   assert.ok(await p.evaluate(()=>document.querySelector('.aux').scrollTop)>0,page.name+' local scroll works when overflowing')
   await p.setViewportSize({width:393,height:852});await p.waitForTimeout(300)
   m=await p.evaluate(metric);assert.ok(!m.auxClass.includes('is-scrollable'),page.name+' recovers non-scrollable')
   await p.evaluate(()=>document.querySelector('.aux').scrollTo(0,0))

   // 输入框聚焦：局部 .aux 的 :focus-within 才启用 overflow-y:auto
   await p.focus(page.input);await p.waitForTimeout(80)
   assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.aux')).overflowY),'auto',page.name+' input focus allows local scroll')
   await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(80)
   assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.aux')).overflowY),'hidden',page.name+' blur restores hidden')

   // iOS safe-area 模拟：仍单屏无滚动
   const cdp=await context.newCDPSession(p)
   await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:59,bottom:34,left:0,right:0}})
   await p.waitForTimeout(200)
   m=await p.evaluate(metric)
   assert.ok(m.htmlSh<=m.htmlCh,page.name+' safe html fits')
   assert.ok(m.auxSh<=m.auxCh,page.name+' safe aux fits '+m.auxSh+'/'+m.auxCh)
   await p.evaluate(()=>document.querySelector('.aux').scrollTo(0,9999));await p.waitForTimeout(50)
   assert.equal(await p.evaluate(()=>document.querySelector('.aux').scrollTop),0,page.name+' safe aux cannot scroll')
   await p.screenshot({path:path.join(out,page.name.replace(/[·]/g,'-')+'.png')})

   assert.deepEqual(errors,[])
   await context.close()
   console.log('PASS 不滚动 '+page.name)
  }

  // phone.html 桌面外壳：html/body/#phoneShell/iframe 也全部锁滚
  const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'})
  const p=await context.newPage();await p.setDefaultTimeout(8000)
  await p.goto(base+'yaoqian_ios.html?aspect=rouge');await p.waitForURL('**/phone.html?*');await p.waitForTimeout(400)
  const shell=await p.evaluate(()=>{const g=s=>getComputedStyle(document.querySelector(s));return {html:g('html').overflowY,body:g('body').overflowY,shell:g('#phoneShell').overflowY,iframe:g('#phone').overflowY,htmlOver:g('html').overscrollBehavior,bodyOver:g('body').overscrollBehavior,shellOver:g('#phoneShell').overscrollBehavior,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,scroll:document.querySelector('#phone').getAttribute('scrolling')}})
  assert.equal(shell.html,'hidden');assert.equal(shell.body,'hidden');assert.equal(shell.shell,'hidden');assert.ok(['hidden','clip'].includes(shell.iframe),'iframe '+shell.iframe)
  assert.equal(shell.htmlOver,'none');assert.equal(shell.bodyOver,'none');assert.equal(shell.shellOver,'none')
  assert.ok(shell.sh<=shell.ch,'phone shell no page scroll');assert.equal(shell.scroll,'no')
  await p.evaluate(()=>window.scrollTo(0,9999));await p.waitForTimeout(80);assert.equal(await p.evaluate(()=>window.scrollY),0,'phone shell window scroll locked')
  await context.close()
  console.log('PASS phone.html 外壳锁滚')
  console.log('PASS 四页不滚动统一回归')
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
