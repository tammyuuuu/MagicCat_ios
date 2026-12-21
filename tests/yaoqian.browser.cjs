// Local-only browser check for 玄鸟占卜桌 · 朱雀 · 摇签.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')

const root=path.resolve(__dirname,'..')
const out=path.join(root,'output','yaoqian-ui')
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

  await page.goto(base+'yaoqian_ios.html?aspect=rouge')
  await page.waitForSelector('#yaoqianBtn')
  await page.waitForFunction(()=>document.querySelector('.yq-hero-art')?.complete)
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'rouge')

  const text=(await page.locator('body').innerText()).replace(/\s+/g,'')
  for(const part of ['朱雀·摇签','摇签问卜·心诚则灵','选择签法','大衍签法','简签','大衍之数五十，其用四十有九。以五十枝签，推演天地之数，问吉凶之事。','所占之事','摇签','摇动签筒，静待天意']) assert.ok(text.includes(part),part)
  assert.equal(await page.locator('.yq-title').innerText(),'朱雀 · 摇签')
  assert.equal(await page.locator('.yq-verse').innerText(),'摇签问卜 · 心诚则灵')
  assert.equal(await page.locator('#yaoqianQuestion').getAttribute('placeholder'),'请输入您想占卜的事情...')
  assert.equal(await page.locator('.yq-hero-art').evaluate(img=>img.naturalWidth>0),true)
  assert.equal(await page.locator('.yq-method input[value="dayan"]').isChecked(),true)
  assert.equal(await page.locator('.yq-method input[value="jian"]').isChecked(),false)
  assert.equal(await page.locator('#birdThemeToggle').isVisible(),true)
  assert.equal(await page.locator('.east-nav-link').innerText(),'玄鸟占卜桌')
  assert.equal(await page.locator('.world-switch--east').isVisible(),true)

  const deskBg=await page.locator('.desk').evaluate(el=>getComputedStyle(el).backgroundImage)
  assert.ok(deskBg.includes('yaoqian-bg.webp'),'整页背景板')
  assert.ok(!deskBg.includes('gradient'),'背景板不被渐变遮住')
  assert.deepEqual(await page.locator('.desk').boundingBox(),{x:0,y:0,width:393,height:852})
  assert.equal(await page.evaluate(()=>document.querySelector('.aux').scrollHeight),852)
  await page.screenshot({path:path.join(out,'yaoqian-393.png')})
  console.log('PASS 393 朱雀·摇签 hero, copy, aria, 整页背景')

  for(const [width,height] of [[375,667],[390,844],[430,932],[320,568]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(200)
   await page.evaluate(()=>document.querySelector('.aux').scrollTo(0,0))
   await page.screenshot({path:path.join(out,'yaoqian-'+width+'.png')})
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflow')
   assert.ok(await page.evaluate(()=>document.querySelector('.yq-title').getBoundingClientRect().bottom<=innerHeight),width+' title below fold')
  }
  await page.setViewportSize({width:393,height:852})
  console.log('PASS 375/390/430/320 viewport fit')

  await page.locator('.yq-method:has(input[value="jian"])').click();await page.waitForTimeout(80)
  assert.equal(await page.locator('.yq-method input[value="jian"]').isChecked(),true)
  assert.equal(await page.locator('.yq-method input[value="dayan"]').isChecked(),false)
  await page.locator('.yq-method:has(input[value="dayan"])').click();await page.waitForTimeout(80)
  const before=page.url()
  await page.locator('#yaoqianBtn').click();await page.waitForTimeout(200)
  assert.equal(page.url(),before,'摇签按钮占位，不跳转')
  console.log('PASS 选择签法可切换；摇签按钮占位不跳转')

  await page.locator('#birdThemeToggle').click();await page.waitForTimeout(150)
  assert.equal(await page.locator('#birdPalette').isVisible(),true)
  await page.screenshot({path:path.join(out,'yaoqian-palette.png')})
  await page.locator('#birdPalette [data-palette="apricot"]').click();await page.waitForTimeout(300)
  assert.ok(page.url().includes('bird_ios.html?aspect=apricot'),'四色羽翼面板可切回青龙六爻')
  await page.waitForSelector('.ql-hero')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'apricot')
  await page.goto(base+'yaoqian_ios.html')
  await page.waitForSelector('#yaoqianBtn')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'rouge')
  console.log('PASS 四色羽翼面板：朱雀当前，其余回对应页面')

  assert.deepEqual(errors,[])
  console.log('PASS 朱雀·摇签 local browser check')
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
