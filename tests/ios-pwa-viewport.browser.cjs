// Unified regression: 玄鸟占卜桌四页 (青龙/朱雀/白虎/玄武) iOS PWA viewport + safe area.
// Covers: 100vh containers, cover/center wallpaper, internal bottom safe-area, viewport meta,
// theme-color, and the phone.html shell + iframe height on desktop.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')

const root=path.resolve(__dirname,'..')
const out=path.join(root,'output','ios-pwa-viewport')
fs.mkdirSync(out,{recursive:true})
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'}

const PAGES=[
 {name:'朱雀·摇签',url:'yaoqian_ios.html?aspect=rouge',mark:'#yaoqianBtn',hint:'.yq-hint',bottom:'.yq-hint',theme:'#f7e8d4'},
 {name:'白虎·灵棋',url:'lingqi_ios.html?aspect=paper',mark:'#lingqiBtn',hint:'.lq-hint',bottom:'.lq-hint',theme:'#eef1ec'},
 {name:'玄武·小六壬',url:'xiaoliuren_ios.html?aspect=jade',mark:'#xiaoliurenBtn',hint:'.xl-hint',bottom:'.xl-hint',theme:'#0d1b29'},
 {name:'青龙·六爻',url:'bird_ios.html?aspect=apricot',mark:'#castBtn',hint:'.ql-hint',bottom:'.sound-row',theme:'#f1f7ef'}
]

;(async()=>{
 // Static guard: no viewport-relative dvh remains in the four-page layout stack.
 for(const file of ['phone.html','yaoqian.css','lingqi.css','xiaoliuren.css','xiaoliuren_qian.css','qinglong_liuyao.css','bird_themes.css','bird_materials.css','world_switch.css','east_nav.css','top_nav.css','magic_archive_panel.css','east_backdrop.css']){
  const text=fs.readFileSync(path.join(root,file),'utf8')
  assert.ok(!/\d+dvh\b/.test(text),`${file}: still uses dvh`)
 }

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
  // ---- iOS PWA-style mobile viewport (393x852), safe insets simulated via CDP ----
  for(const page of PAGES){
   const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
   await context.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#pwaUpdateButton{display:none!important}';document.head.appendChild(s)},{once:true})})
   const p=await context.newPage()
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept())
   p.setDefaultTimeout(8000)

   await p.goto(base+page.url);await p.waitForSelector(page.mark);await p.waitForTimeout(300)

   const meta=await p.evaluate(()=>({
    viewport:document.querySelector('meta[name="viewport"]')?.content||'',
    capable:document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content||'',
    theme:document.querySelector('meta[name="theme-color"]')?.content||''
   }))
   assert.ok(meta.viewport.includes('viewport-fit=cover'),page.name+' viewport-fit=cover')
   assert.equal(meta.capable,'yes',page.name+' apple-mobile-web-app-capable')
   assert.equal(meta.theme.toLowerCase(),page.theme,page.name+' theme-color')

   const layout=await p.evaluate(sel=>{
    const cs=e=>getComputedStyle(e), d=document.querySelector('.desk'), aux=document.querySelector('.aux')
    return {html:cs(document.documentElement).height,body:cs(document.body).height,desk:cs(d).height,
     stage:document.querySelector('.stage-wrap')?cs(document.querySelector('.stage-wrap')).height:null,
     aux:cs(aux).height,deskSize:cs(d).backgroundSize,deskPos:cs(d).backgroundPosition,
     deskPad:[cs(d).paddingTop,cs(d).paddingRight,cs(d).paddingBottom,cs(d).paddingLeft].join(' '),
     bodyBg:cs(document.body).backgroundColor,docScroll:document.documentElement.scrollHeight,docScrollW:document.documentElement.scrollWidth,
     innerH:innerHeight,innerW:innerWidth,deskBox:d.getBoundingClientRect().toJSON()}
   },page.hint)
   assert.equal(layout.html,'852px',page.name+' html 100vh')
   assert.equal(layout.body,'852px',page.name+' body 100vh')
   assert.equal(layout.desk,'852px',page.name+' .desk 100vh')
   if(layout.stage)assert.equal(layout.stage,'852px',page.name+' .stage-wrap 100vh')
   assert.equal(layout.aux,'852px',page.name+' .aux 100vh')
   assert.equal(layout.deskSize,'cover',page.name+' cover')
   assert.equal(layout.deskPos,'50% 50%',page.name+' center')
   assert.equal(layout.deskPad,'0px 0px 0px 0px',page.name+' no safe-area padding on background container')
   assert.ok(layout.docScroll<=layout.innerH+1,page.name+' no page scroll')
   assert.ok(layout.docScrollW<=layout.innerW+1,page.name+' no horizontal overflow')
   assert.equal(layout.deskBox.x,0);assert.equal(layout.deskBox.y,0)
   assert.equal(layout.deskBox.width,393);assert.equal(layout.deskBox.height,852)

   // iOS PWA: safe-area-inset-top 59 / bottom 34 (simulated through Chromium CDP)
   const cdp=await context.newCDPSession(p)
   await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:59,bottom:34,left:0,right:0}})
   await p.waitForTimeout(200)
   const safe=await p.evaluate(sel=>{
    const d=document.querySelector('.desk'), aux=document.querySelector('.aux')
    const top=document.elementFromPoint(196,1)
    aux.scrollTo(0,aux.scrollHeight)
    const b=document.querySelector(sel).getBoundingClientRect()
    const pad=parseFloat(getComputedStyle(document.querySelector(sel)).paddingBottom)||0
    return {deskBottom:d.getBoundingClientRect().bottom,deskTop:d.getBoundingClientRect().top,
     topInDesk:!!top&&!!top.closest('.desk'),docScroll:document.documentElement.scrollHeight,innerH:innerHeight,
     bottom:b.bottom-pad,bottomPad:pad,scrollTop:aux.scrollTop,scrollH:aux.scrollHeight,clientH:aux.clientHeight}
   },page.bottom)
   assert.equal(safe.deskTop,0,page.name+' safe-top wallpaper starts at top')
   assert.equal(safe.deskBottom,852,page.name+' safe-bottom wallpaper reaches bottom')
   assert.ok(safe.topInDesk,page.name+' safe-top covered by wallpaper')
   assert.ok(safe.docScroll<=safe.innerH+1,page.name+' safe mode no page scroll')
   assert.ok(safe.bottom<=safe.innerH-34+1,page.name+' bottom UI above home indicator: '+safe.bottom)
   assert.ok(safe.scrollH<=safe.clientH+1,page.name+' safe mode still fits 100vh')
   assert.equal(safe.scrollH-safe.scrollTop,safe.clientH,page.name+' scroll reaches bottom')
   await p.screenshot({path:path.join(out,page.name.replace(/[·]/g,'-')+'-safe.png')})

   assert.deepEqual(errors,[])
   await context.close()
   console.log('PASS iOS PWA safe-area '+page.name)
  }

  // ---- Desktop: phone.html shell still shows the 430px phone at full viewport height ----
  for(const page of PAGES){
   const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'})
   const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000)
   await p.goto(base+page.url)
   await p.waitForURL('**/phone.html?*')
   const frame=await p.locator('#phone').contentFrame()
   await frame.locator('body').waitFor()
   await p.waitForTimeout(300)
   const box=await p.locator('#phone').boundingBox()
   assert.deepEqual(box,{x:505,y:0,width:430,height:1000},page.name+' desktop phone box')
   assert.equal(await frame.locator('body').evaluate(()=>innerHeight),1000,page.name+' desktop iframe height')
   assert.equal(await p.locator('#phoneShell').evaluate(e=>e.getBoundingClientRect().height),1000,page.name+' phoneShell 100vh')
   assert.equal(await p.evaluate(()=>getComputedStyle(document.body).height),'1000px',page.name+' desktop body 100vh')
   assert.equal(await p.locator('meta[name="theme-color"]').getAttribute('content'),page.theme,page.name+' shell theme-color follows page')
   assert.deepEqual(errors,[])
   await p.screenshot({path:path.join(out,page.name.replace(/[·]/g,'-')+'-desktop.png')})
   await context.close()
   console.log('PASS desktop shell '+page.name)
  }
  console.log('PASS 玄鸟占卜桌四页 iOS PWA 视口统一回归')
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
