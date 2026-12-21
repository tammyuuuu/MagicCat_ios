// Regression: 六爻四页入口中「玄武」席位已替换为 xiaoliuren_ios.html; 四象切换/切回/刷新都不回退。
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')

const root=path.resolve(__dirname,'..')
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
  const choose=async id=>{
   await page.locator('#birdThemeToggle').click();await page.waitForTimeout(120)
   await page.locator(`#birdPalette [data-palette="${id}"]`).click()
   await page.waitForTimeout(350)
  }
  const isYaoqian=async()=>{await page.waitForSelector('#yaoqianBtn');assert.match(page.url(),/yaoqian_ios\.html/);assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'rouge')}
  const isSix=async aspect=>{await page.waitForSelector('#castBtn');assert.ok(page.url().includes('bird_ios.html?aspect='+aspect));assert.equal(await page.locator('html').getAttribute('data-bird-theme'),aspect)}
  const isLingqi=async()=>{await page.waitForSelector('#lingqiBtn');assert.match(page.url(),/lingqi_ios\.html/);assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'paper')}
  const isXiaoliuren=async()=>{await page.waitForSelector('#xiaoliurenBtn');assert.match(page.url(),/xiaoliuren_ios\.html/);assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'jade')}

  await page.goto(base+'bird_ios.html?aspect=apricot');await page.waitForSelector('.ql-hero')
  await choose('jade');await isXiaoliuren();assert.match(await page.locator('body').innerText(),/玄武 · 小六壬/)
  console.log('PASS 青龙(apricot) → 四色羽翼 → 玄武 = 玄武·小六壬')

  // 四页切换：玄武 → 青龙 → 白虎 → 朱雀 → 玄武
  await choose('apricot');await isSix('apricot');assert.equal(await page.locator('.ql-hero').isVisible(),true)
  await choose('paper');await isLingqi()
  await choose('rouge');await isYaoqian()
  await choose('jade');await isXiaoliuren()
  console.log('PASS 四象四页切换（玄武·小六壬-青龙-白虎·灵棋-朱雀-玄武）')

  // 玄武切走再切回
  await choose('apricot');await isSix('apricot')
  await choose('jade');await isXiaoliuren();assert.match(await page.locator('body').innerText(),/静心凝神，方得良卦。/)
  console.log('PASS 玄武切走再切回仍为玄武·小六壬')

  // 刷新玄武页
  await page.reload();await isXiaoliuren();assert.match(await page.locator('body').innerText(),/玄武 · 小六壬/)
  console.log('PASS 刷新玄武页保持玄武·小六壬')

  // 旧入口（直接旧链接）会转去新页
  await page.goto(base+'bird_ios.html?aspect=jade');await isXiaoliuren()
  console.log('PASS 旧 bird_ios.html?aspect=jade 入口 → 玄武·小六壬')

  // 从太虚灵境·玄武 的「太虚灵境」链接回玄鸟占卜桌：入口也是新页
  await page.goto(base+'jing_ios.html');await page.waitForTimeout(600)
  await page.locator('.east-nav-link').click();await page.waitForTimeout(500)
  await isXiaoliuren()
  console.log('PASS 太虚灵境·玄武 → 玄鸟占卜桌 = 玄武·小六壬')

  // 从白虎·灵棋的四色羽翼面板点到玄武
  await page.goto(base+'lingqi_ios.html?aspect=paper');await page.waitForSelector('#lingqiBtn')
  await choose('jade');await isXiaoliuren()
  console.log('PASS 白虎·灵棋 → 四色羽翼 → 玄武·小六壬')

  // 保存入口迁移：旧 magiccat:last-visit 里的 bird_ios?aspect=jade → 新页
  await page.evaluate(()=>localStorage.setItem('magiccat:last-visit','bird_ios.html?aspect=jade'))
  await page.goto(base+'reading_ios.html');await page.waitForTimeout(700)
  assert.ok(page.url().includes('xiaoliuren_ios.html'),'old last-visit should map: '+page.url())
  await isXiaoliuren()
  console.log('PASS 旧 last-visit 保存入口迁移到新页')

  // phone.html 的 page= 入口：旧玄武参数应进入新页
  await page.goto(base+'phone.html?page='+encodeURIComponent('bird_ios.html?aspect=jade'))
  await page.waitForTimeout(700)
  const fr=page.frames().find(f=>f!==page.mainFrame()&&new URL(f.url()).pathname.endsWith('/xiaoliuren_ios.html'))
  assert.ok(fr,'phone.html old jade page param -> xiaoliuren')
  await fr.waitForSelector('#xiaoliurenBtn')
  console.log('PASS phone.html?page=旧玄武入口 → 玄武·小六壬')

  // phone.html?page=xiaoliuren_ios.html 可直接进
  await page.goto(base+'phone.html?page=xiaoliuren_ios.html');await page.waitForTimeout(700)
  const fr2=page.frames().find(f=>f!==page.mainFrame()&&new URL(f.url()).pathname.endsWith('/xiaoliuren_ios.html'))
  assert.ok(fr2,'phone.html new xiaoliuren entry')
  await fr2.waitForSelector('#xiaoliurenBtn')
  console.log('PASS phone.html?page=xiaoliuren_ios.html 直达')

  assert.deepEqual(errors,[])
  console.log('PASS 玄武入口替换回归')
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
