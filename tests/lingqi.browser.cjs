// Local-only browser check for 玄鸟占卜桌 · 白虎 · 灵棋.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')

const root=path.resolve(__dirname,'..')
const out=path.join(root,'output','lingqi-ui')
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
 const page=await context.newPage()
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept())
  page.setDefaultTimeout(8000)

  await page.goto(base+'lingqi_ios.html?aspect=paper')
  await page.waitForSelector('#lingqiBtn')
  await page.waitForFunction(()=>document.querySelector('.lq-hero-art')?.complete)
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'paper')

  const text=(await page.locator('body').innerText()).replace(/\s+/g,'')
  for(const part of ['白虎·灵棋','运筹帷幄·决断吉凶','占卜方式','灵棋占卜','棋盘推演','以灵棋布局，推演吉凶，洞察先机。','所占之事','起卦','静心凝神，方得良卦。']) assert.ok(text.includes(part),part)
  assert.equal(await page.locator('.lq-title').innerText(),'白虎 · 灵棋')
  assert.equal(await page.locator('.lq-verse').innerText(),'运筹帷幄 · 决断吉凶')
  assert.equal(await page.locator('#lingqiQuestion').getAttribute('placeholder'),'请输入您想占卜的事情...')
  assert.equal(await page.locator('.lq-hero-art').evaluate(img=>img.naturalWidth>0),true)
  assert.equal(await page.locator('.lq-method input[value="lingqi"]').isChecked(),true)
  assert.equal(await page.locator('.lq-method input[value="board"]').isChecked(),false)
  assert.equal(await page.locator('#birdThemeToggle').isVisible(),true)
  assert.equal(await page.locator('.east-nav-link').innerText(),'玄鸟占卜桌')
  assert.equal(await page.locator('.world-switch--east').isVisible(),true)

  const deskBg=await page.locator('.desk').evaluate(el=>getComputedStyle(el).backgroundImage)
  assert.ok(deskBg.includes('lingqi-bg.webp'),'整页背景板')
  assert.ok(!deskBg.includes('gradient'),'背景板不被渐变遮住')
  assert.deepEqual(await page.locator('.desk').boundingBox(),{x:0,y:0,width:393,height:852})
  assert.equal(await page.evaluate(()=>document.querySelector('.aux').scrollHeight),852)
  await page.screenshot({path:path.join(out,'lingqi-393.png')})
  console.log('PASS 393 白虎·灵棋 hero, copy, aria, 整页背景')

  for(const [width,height] of [[375,667],[390,844],[430,932],[320,568]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(200)
   await page.evaluate(()=>document.querySelector('.aux').scrollTo(0,0))
   await page.screenshot({path:path.join(out,'lingqi-'+width+'.png')})
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflow')
   assert.ok(await page.evaluate(()=>document.querySelector('.lq-title').getBoundingClientRect().bottom<=innerHeight),width+' title below fold')
  }
  await page.setViewportSize({width:393,height:852})
  console.log('PASS 375/390/430/320 viewport fit')

  await page.locator('.lq-method:has(input[value="board"])').click();await page.waitForTimeout(80)
  assert.equal(await page.locator('.lq-method input[value="board"]').isChecked(),true)
  assert.equal(await page.locator('.lq-method input[value="lingqi"]').isChecked(),false)
  await page.locator('.lq-method:has(input[value="lingqi"])').click();await page.waitForTimeout(80)
  const before=page.url()
  await page.locator('#lingqiBtn').click();await page.waitForTimeout(200)
  assert.equal(page.url(),before,'起卦按钮占位，不跳转')
  console.log('PASS 占卜方式可切换；起卦按钮占位不跳转')

  await page.locator('#birdThemeToggle').click();await page.waitForTimeout(150)
  assert.equal(await page.locator('#birdPalette').isVisible(),true)
  await page.screenshot({path:path.join(out,'lingqi-palette.png')})
  assert.equal(await page.locator('#birdPalette [data-palette="paper"]').getAttribute('aria-pressed'),'true')
  await page.locator('#birdPalette [data-palette="apricot"]').click();await page.waitForTimeout(300)
  assert.ok(page.url().includes('bird_ios.html?aspect=apricot'),'四色羽翼面板可切回青龙六爻')
  await page.waitForSelector('.ql-hero')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'apricot')
  await page.goto(base+'lingqi_ios.html')
  await page.waitForSelector('#lingqiBtn')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'paper')
  await page.locator('#birdThemeToggle').click();await page.waitForTimeout(150)
  await page.locator('#birdPalette [data-palette="rouge"]').click();await page.waitForTimeout(300)
  await page.waitForSelector('#yaoqianBtn')
  assert.ok(page.url().includes('yaoqian_ios.html?aspect=rouge'),'四色羽翼面板可切回朱雀·摇签')
  console.log('PASS 四色羽翼面板：白虎当前，其余回对应页面')

  assert.deepEqual(errors,[])
  console.log('PASS 白虎·灵棋 local browser check')
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
