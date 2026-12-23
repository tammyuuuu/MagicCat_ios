// Local-only browser check for 玄鸟占卜桌 · 青龙（apricot）六爻首页 UI.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')

const root=path.resolve(__dirname,'..')
const out=path.join(root,'output','qinglong-ui')
fs.mkdirSync(out,{recursive:true})
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'}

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
 const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 await context.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#pwaUpdateButton{display:none!important}';document.head.appendChild(s)},{once:true})})
 await context.addInitScript(()=>{if(!navigator.audioSession)Object.defineProperty(navigator,'audioSession',{value:{type:'auto'},configurable:true})})
 const page=await context.newPage()
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept())
  page.setDefaultTimeout(8000)

  await page.goto(base+'bird_ios.html?aspect=apricot')
  await page.waitForSelector('#castBtn')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'apricot')

  const text=await page.locator('body').innerText()
  for(const part of ['青龙 · 六爻','观天地之变 · 知未来之机','起卦方式','三钱','蓍草','所占之事','起卦','默念所问之事，可留空...']) assert.ok(text.includes(part),part)
  assert.equal(await page.locator('.ql-title').innerText(),'青龙 · 六爻')
  assert.equal(await page.locator('.ql-verse').innerText(),'观天地之变 · 知未来之机')
  assert.equal(await page.locator('#question').getAttribute('placeholder'),'请输入您想占卜的事情...')
  assert.equal(await page.locator('.ql-label-apricot').isVisible(),true)
  assert.equal(await page.locator('.ql-label-default').isVisible(),false)
  assert.equal(await page.locator('.ql-method-label').isVisible(),false)
  const deskBg=await page.locator('.desk').evaluate(el=>getComputedStyle(el).backgroundImage)
  assert.ok(decodeURIComponent(deskBg).includes('四象纯背景/青龙.webp'),'整页纯背景')
  assert.ok(!deskBg.includes('gradient'),'背景板不被渐变遮住')
  assert.deepEqual(await page.locator('.desk').boundingBox(),{x:0,y:0,width:393,height:852})

  await page.screenshot({path:path.join(out,'qinglong-393.png')})
  console.log('PASS 393 青龙 hero, copy, aria')

  // 音效小钮：静音状态下也要看得见、读得出「静音」
  assert.equal(await page.locator('#soundBtn').isVisible(),true)
  assert.equal(await page.locator('#soundBtn').getAttribute('aria-pressed'),'true')
  assert.equal(await page.evaluate(()=>navigator.audioSession.type),'playback','静音/勿扰下也能出声：开声时用 playback 音频会话')
  await page.locator('#soundBtn').click();await page.waitForTimeout(80)
  assert.ok((await page.locator('#soundBtn').innerText()).includes('静音'),'静音状态要显示')
  assert.equal(await page.locator('#soundBtn').getAttribute('aria-pressed'),'false')
  assert.equal(await page.evaluate(()=>localStorage.getItem('xuanniao_sound')),'0')
  assert.equal(await page.evaluate(()=>navigator.audioSession.type),'auto','静音时恢复原音频会话')
  await page.reload();await page.waitForSelector('#castBtn')
  assert.ok((await page.locator('#soundBtn').innerText()).includes('静音'),'刷新后静音状态也要显示')
  assert.equal(await page.locator('#soundBtn').isVisible(),true)
  await page.locator('#soundBtn').click();await page.waitForTimeout(80)
  assert.ok((await page.locator('#soundBtn').innerText()).includes('开'))
  assert.equal(await page.evaluate(()=>localStorage.getItem('xuanniao_sound')),'1')
  assert.equal(await page.evaluate(()=>navigator.audioSession.type),'playback')
  console.log('PASS 六爻音效：静音状态可见、可切换、刷新保留')

  for(const [width,height] of [[375,667],[390,844],[430,932],[320,568]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(200)
   await page.evaluate(()=>document.querySelector('.aux').scrollTo(0,0))
   await page.screenshot({path:path.join(out,'qinglong-'+width+'.png')})
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflow')
   assert.ok(await page.evaluate(()=>document.querySelector('.ql-title').getBoundingClientRect().bottom<=innerHeight),width+' title below fold')
  }
  await page.setViewportSize({width:393,height:852})
  console.log('PASS 375/390/430/320 viewport fit')

  await page.locator('#sjYarrow').click();await page.waitForTimeout(150)
  assert.equal(await page.locator('#yarrowMode').isVisible(),true)
  assert.equal(await page.locator('#coinsMode').isVisible(),false)
  await page.screenshot({path:path.join(out,'qinglong-yarrow.png')})
  await page.locator('#sjCoins').click();await page.waitForTimeout(100)

  await page.locator('input[name=method][value=time]').check();await page.waitForTimeout(200)
  assert.equal(await page.locator('#timeFields').isVisible(),true)
  await page.screenshot({path:path.join(out,'qinglong-time.png')})
  await page.locator('input[name=method][value=coins]').check();await page.waitForTimeout(100)

  await page.locator('#recProp').click();await page.waitForTimeout(200)
  assert.equal(await page.locator('#recDrawer').evaluate(e=>e.classList.contains('open')),true)
  await page.screenshot({path:path.join(out,'qinglong-records.png')})
  await page.locator('#recClose').click();await page.waitForTimeout(100)

  for(let i=0;i<6;i++){await page.locator('#castBtn').click();await page.waitForTimeout(700)}
  await page.waitForTimeout(200)
  assert.equal(await page.locator('body').getAttribute('class'),'chart-mode')
  await page.screenshot({path:path.join(out,'qinglong-chart.png')})
  await page.locator('#resetBtn').click();await page.waitForTimeout(200)
  assert.equal(await page.locator('body').getAttribute('class'),'')
  console.log('PASS 蓍草 / 时间起卦 / 卦录 / 起卦 / 重新起卦')

  await page.locator('#birdThemeToggle').click();await page.waitForTimeout(150)
  await page.screenshot({path:path.join(out,'qinglong-palette.png')})
  await page.locator('[data-palette="rouge"]').click();await page.waitForURL(/yaoqian_ios\.html/);await page.waitForSelector('#yaoqianBtn')
  assert.equal(new URL(page.url()).searchParams.get('aspect'),'rouge')
  assert.match(await page.locator('body').innerText(),/朱雀 · 摇签/)
  await page.locator('#birdThemeToggle').click();await page.waitForTimeout(100)
  await page.locator('[data-palette="apricot"]').click();await page.waitForURL(/bird_ios\.html\?aspect=apricot/);await page.waitForSelector('.ql-hero')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'apricot')
  assert.equal(await page.locator('.ql-hero').isVisible(),true)
  console.log('PASS 四象切换：朱雀入口接朱雀·摇签，青龙回六爻')

  assert.deepEqual(errors,[])
  console.log('PASS 青龙 · 六爻 local browser check')
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
