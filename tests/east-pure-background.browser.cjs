// 玄鸟占卜桌四页 · ios_design 纯背景接入回归。
// 背景只能来自 图片/四象纯背景（ios_design 原图转 WebP），整页 cover、无渐变遮罩、无旧 hero 图。
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const crypto=require('node:crypto'),fs=require('node:fs'),http=require('node:http'),path=require('node:path')

const root=path.resolve(__dirname,'..')
const out=path.join(root,'output','east-pure-background')
fs.mkdirSync(out,{recursive:true})
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'}

const PAGES=[
 {name:'朱雀·摇签',url:'yaoqian_ios.html?aspect=rouge',mark:'#yaoqianBtn',bg:'朱雀.webp',title:'.yq-title',bottom:'.yq-hint',w:941,h:1672},
 {name:'白虎·灵棋',url:'lingqi_ios.html?aspect=paper',mark:'#lingqiBtn',bg:'白虎.webp',title:'.lq-title',bottom:'.lq-hint',w:941,h:1671},
 {name:'玄武·小六壬',url:'xiaoliuren_ios.html?aspect=jade',mark:'#xiaoliurenBtn',bg:'玄武.webp',title:'.xl-title',bottom:'.xl-hint',w:941,h:1672},
 {name:'青龙·六爻',url:'bird_ios.html?aspect=apricot',mark:'#castBtn',bg:'青龙.webp',title:'.ql-title',bottom:'.sound-row',w:941,h:1671}
]
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')

;(async()=>{
 // --- static: the shared backdrop stylesheet is the only background source ---
 const backdrop=fs.readFileSync(path.join(root,'east_backdrop.css'),'utf8')
 assert.ok(backdrop.includes('background-size: cover')&&backdrop.includes('background-position: center center'),'shared backdrop cover/center')
 for(const page of PAGES){
  const html=fs.readFileSync(path.join(root,page.url.split('?')[0]),'utf8')
  assert.ok(html.includes('href="east_backdrop.css"'),page.name+' includes east_backdrop.css')
  assert.ok(!/hero-art|qinglong_liuyao_hero|yaoqian-hero|lingqi-hero|xiaoliuren-hero/.test(html),page.name+' no old hero img')
  assert.ok(backdrop.includes('四象纯背景/'+page.bg),page.name+' backdrop maps its own clean image')
  assert.ok(fs.existsSync(path.join(root,'图片','四象纯背景',page.bg)),page.name+' clean image exists')
 }
 for(const gone of ['图片/朱雀摇签/yaoqian-hero.webp','图片/朱雀摇签/yaoqian-bg.webp','图片/白虎灵棋/lingqi-hero.webp','图片/白虎灵棋/lingqi-bg.webp','图片/玄武小六壬/xiaoliuren-hero.webp','图片/玄武小六壬/xiaoliuren-bg.webp','图片/玄鸟/qinglong_liuyao_hero.webp','图片/玄鸟/qinglong_liuyao_bg.webp','tools/build_yaoqian_art.py','tools/build_lingqi_art.py','tools/build_xiaoliuren_art.py','tools/build_qinglong_liuyao_art.py'])
  assert.ok(!fs.existsSync(path.join(root,gone)),'old generated background removed: '+gone)
 const srcHashes={'青龙.png':'b694048324ec5a3bcfeadc8c6b6cf890ccc6a6c5e0b6291480932129830fe99a','朱雀.png':'149f2aca478b84892935e991fef67d04b93677da899690d90341f80cf8e4fba9','白虎.png':'54102d84f91bab9c3dae5fd2a02cff158b71329e26413b933e18c019e1669a46','玄武.png':'a6399e86cacae4ac164dcb2d439294d6d94a04e8761201264942f416fa2d4030'}
 for(const [file,hash] of Object.entries(srcHashes)){
  const p='D:/file/fun/code/ios_design/'+file
  if(fs.existsSync(p)) assert.equal(sha(p),hash,'ios_design source intact '+file)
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
  for(const page of PAGES){
   const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
   await context.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#pwaUpdateButton{display:none!important}';document.head.appendChild(s)},{once:true})})
   const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(8000)
   await p.goto(base+page.url);await p.waitForSelector(page.mark);await p.waitForTimeout(300)

   const info=await p.evaluate(()=>{
    const d=document.querySelector('.desk'), cs=getComputedStyle(d)
    const bgEls=[...document.querySelectorAll('*')].filter(e=>{const b=getComputedStyle(e).backgroundImage;try{return decodeURIComponent(b).includes('四象纯背景')}catch{return b.includes('%E5%9B%9B%E8%B1%A1')}})
    return {bg:decodeURIComponent(cs.backgroundImage),size:cs.backgroundSize,pos:cs.backgroundPosition,repeat:cs.backgroundRepeat,
     bgCount:bgEls.length,bgTag:bgEls[0]&&bgEls[0].tagName,bgClass:bgEls[0]&&bgEls[0].className,
     desks:document.querySelectorAll('.desk').length,heroArts:document.querySelectorAll('[class*="hero-art"]').length,auxImgs:document.querySelectorAll('.aux img').length,
     topbar:{world:!!document.querySelector('.world-switch--east'),link:document.querySelector('.east-nav-link')?.textContent.trim(),toggle:!!document.querySelector('#birdThemeToggle')},
     textCount:[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&e.textContent.trim()==='玄鸟占卜桌').length}
   })
   assert.ok(info.bg.includes('四象纯背景/'+page.bg),page.name+' desk uses clean background')
   assert.ok(!info.bg.includes('gradient'),page.name+' no gradient overlay')
   assert.equal(info.size,'cover',page.name+' cover')
   assert.equal(info.pos,'50% 50%',page.name+' center')
   assert.equal(info.repeat,'no-repeat',page.name+' no-repeat')
   assert.equal(info.bgCount,1,page.name+' exactly one background layer')
   assert.equal(info.bgTag,'MAIN');assert.equal(info.bgClass,'desk')
   assert.equal(info.desks,1,page.name+' one shared .desk container')
   assert.equal(info.heroArts,0,page.name+' no old hero-art')
   assert.equal(info.auxImgs,0,page.name+' no image in content')
   assert.equal(info.topbar.world,true);assert.equal(info.topbar.link,'玄鸟占卜桌');assert.equal(info.topbar.toggle,true)
   assert.equal(info.textCount,1,page.name+' only one top-bar title text')

   // Verify natural source dims preserved (941-wide ios_design art, no crop).
   const nat=await p.evaluate(async src=>{const i=new Image();i.src=src;await i.decode();return [i.naturalWidth,i.naturalHeight]},'/图片/四象纯背景/'+page.bg)
   assert.deepEqual(nat,[page.w,page.h],page.name+' source dimensions preserved')

   for(const [w,h] of [[393,852],[375,667],[390,844],[430,932],[320,568]]){
    await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);await p.evaluate(()=>document.querySelector('.aux').scrollTo(0,0))
    const m=await p.evaluate(([titleSel,hintSel])=>{const hint=document.querySelector(hintSel).getBoundingClientRect(), title=document.querySelector(titleSel).getBoundingClientRect()
     return {sh:document.querySelector('.aux').scrollHeight,ih:innerHeight,hintBottom:hint.bottom,titleTop:title.top,docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight}},[page.title,page.bottom])
    assert.ok(m.sh<=m.ih+1,page.name+' '+w+'x'+h+' no unexpected scroll: '+m.sh)
    assert.ok(m.hintBottom<=m.ih,page.name+' '+w+'x'+h+' bottom hint visible: '+m.hintBottom)
    assert.ok(m.titleTop>58,page.name+' '+w+'x'+h+' title below top bar: '+m.titleTop)
    assert.ok(m.docW<=w+1,page.name+' '+w+'x'+h+' no horizontal overflow')
   }
   await p.setViewportSize({width:393,height:852});await p.waitForTimeout(150);await p.evaluate(()=>document.querySelector('.aux').scrollTo(0,0))
   await p.screenshot({path:path.join(out,page.name.replace(/[·]/g,'-')+'.png')})

   // Switching page keeps exactly one shared backdrop layer.
   await p.locator('#birdThemeToggle').click();await p.waitForTimeout(120)
   if(page.name==='青龙·六爻'){
    await p.locator('#birdPalette [data-palette="rouge"]').click();await p.waitForSelector('#yaoqianBtn')
   }else{
    const id=page.name==='朱雀·摇签'?'paper':page.name==='白虎·灵棋'?'jade':'apricot'
    await p.locator('#birdPalette [data-palette="'+id+'"]').click();await p.waitForTimeout(350)
   }
   const after=await p.evaluate(()=>({desks:document.querySelectorAll('.desk').length,bgCount:[...document.querySelectorAll('*')].filter(e=>{const b=getComputedStyle(e).backgroundImage;try{return decodeURIComponent(b).includes('四象纯背景')}catch{return b.includes('%E5%9B%9B%E8%B1%A1')}}).length}))
   assert.equal(after.desks,1,page.name+' after switch one .desk')
   assert.equal(after.bgCount,1,page.name+' after switch one background layer')
   assert.deepEqual(errors,[])
   await context.close()
   console.log('PASS 纯背景 '+page.name+'（含 5 档视口）')
  }
  console.log('PASS 玄鸟占卜桌四页 ios_design 纯背景统一回归')
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
