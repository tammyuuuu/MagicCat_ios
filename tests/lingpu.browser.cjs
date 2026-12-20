// Local-only browser check for the 青龙灵圃 reference-led home.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')

const root=path.resolve(__dirname,'..')
const out=path.join(root,'output','lingpu')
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
  const page=await context.newPage()
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept())
  page.setDefaultTimeout(8000)

  await page.goto(base+'lingpu_ios.html')
  await page.waitForSelector('.lp-home')
  const text=await page.locator('body').innerText()
  for(const part of ['青木灵根','青龙守木 · 灵植生息','灵植灵性','60%','灵植品阶','灵芽','灵气契合','1.76×','灵植收藏','2 / 16','灵植园','培育 · 照料','灵露池','滋养 · 进阶','万木录','图鉴 · 收藏']) assert.ok(text.includes(part),part)
  assert.equal(await page.title(),'灵圃 · 魔法猫')
  assert.equal(await page.locator('.lp-name').innerText(),'青木灵根')
  assert.equal(await page.locator('.lp-meter').getAttribute('aria-valuenow'),'60')
  assert.equal(await page.locator('#wishThemeToggle .beast-badge, #wishThemeToggle svg').count()>0,true)
  assert.equal(await page.locator('#wishThemeToggle').getAttribute('aria-expanded'),'false')

  async function shot(name,fullPage=false){
   await page.waitForTimeout(250)
   await page.evaluate(()=>document.querySelector('#pwaUpdateButton')?.remove())
   await page.screenshot({path:path.join(out,name+'.png'),fullPage})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow')
  }
  await shot('home-393')
  console.log('PASS 393 home copy, aria and screenshot')

  for(const [width,height] of [[375,667],[390,844],[430,932],[320,568]]){
   await page.setViewportSize({width,height})
   await shot('home-'+width)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflow')
   assert(await page.evaluate(()=>document.querySelector('.lp-doors').getBoundingClientRect().bottom<=innerHeight+1),width+' doors below fold')
  }
  await page.setViewportSize({width:393,height:852})
  console.log('PASS 375/390/430/320 viewport fit')

  await page.locator('[data-door=garden]').click()
  await page.waitForSelector('#lpSubTitle')
  assert.equal(await page.locator('#lpSubTitle').innerText(),'灵植园')
  assert.equal(new URL(page.url()).hash,'#garden')
  await shot('sub-garden')
  await page.locator('[data-action=home]').click()
  await page.waitForSelector('.lp-home')
  assert.equal(new URL(page.url()).hash,'')
  await page.locator('[data-door=dew]').click(); await page.waitForSelector('#lpSubTitle')
  assert.equal(await page.locator('#lpSubTitle').innerText(),'灵露池')
  await page.locator('[data-action=home]').click(); await page.waitForSelector('.lp-home')
  await page.locator('[data-door=codex]').click(); await page.waitForSelector('#lpSubTitle')
  assert.equal(await page.locator('#lpSubTitle').innerText(),'万木录')
  await page.locator('[data-action=home]').click(); await page.waitForSelector('.lp-home')
  console.log('PASS three door routes and back')

  await page.locator('#wishThemeToggle').click()
  await page.waitForSelector('#wishPalette:not([hidden])')
  assert.equal(await page.locator('#wishPalette .beast-badge').count(),4)
  assert.equal(await page.locator('[data-wish-palette=apricot]').getAttribute('aria-pressed'),'true')
  assert.equal(await page.locator('#wishPalette').getByText('旧日生长庭 · 浇水种花').count(),1)
  await shot('palette')
  await page.locator('[data-wish-palette=paper]').click()
  await page.waitForURL(/lingjing_ios\.html$/)
  console.log('PASS palette, switch to 白虎灵境')

  await page.goto(base+'bird_ios.html?aspect=apricot')
  await page.waitForSelector('.east-nav-link')
  await page.locator('.east-nav-link').click()
  await page.waitForURL(/lingpu_ios\.html$/)
  await page.waitForSelector('.lp-home')
  console.log('PASS 玄鸟桌 aspect=apricot 的「太虚灵境」回到灵圃')

  await page.goto(base+'wish_ios.html?aspect=apricot')
  await page.waitForURL(/lingpu_ios\.html$/)
  await page.waitForSelector('.lp-home')
  console.log('PASS wish aspect=apricot 重定向新页')

  await page.goto(base+'wish_ios.html?legacy=apricot')
  await page.waitForSelector('.ritual-garden')
  assert.match((await page.locator('body').innerText()).replace(/\s+/g,''),/生长庭/)
  console.log('PASS 旧日生长庭 legacy 保留')

  await page.goto(base+'lingpu_ios.html')
  await page.waitForSelector('.lp-home')
  await page.locator('[data-door=garden]').click()
  await page.waitForSelector('#lpSubTitle')
  assert.equal(await page.evaluate(()=>localStorage.getItem('magiccat:last-visit')),'lingpu_ios.html#garden')
  console.log('PASS last visit 记录 lingpu 子页')

  assert.deepEqual(errors,[])
  console.log('PASS 青龙灵圃 local browser check')
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
