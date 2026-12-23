// Local browser acceptance for 玄鸟占卜桌 · 朱雀 · 摇签（主页两个入口 → 签谱选择 → 摇签 → 结果 → 竹册）.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')

const root=path.resolve(__dirname,'..')
const out=path.join(root,'output','yaoqian-qian')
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
  const shot=async name=>{await page.waitForTimeout(120);await page.evaluate(()=>document.querySelector('#pwaUpdateButton')?.remove());await page.screenshot({path:path.join(out,name+'.png'),fullPage:true})}
  const assertTitlePlate=async(sel,label)=>{
   const st=await page.locator(sel).first().evaluate(el=>{const s=getComputedStyle(el);return {bg:s.backgroundColor,bgImg:s.backgroundImage,border:s.borderTopWidth}})
   assert.equal(st.bg,'rgb(255, 248, 231)',label+' 标题名匾底色')
   assert.ok(st.bgImg.includes('linear-gradient'),label+' 标题名匾渐变')
   assert.notEqual(st.border,'0px',label+' 标题名匾金边')
  }

  // ---- 玄鸟占卜桌 · 朱雀主页：保留原视觉，两个主要入口 ----
  await page.goto(base+'yaoqian_ios.html?aspect=rouge')
  await page.waitForSelector('#yaoqianBtn')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'rouge')
  const homeText=(await page.locator('body').innerText()).replace(/\s+/g,'')
  for(const part of ['朱雀·摇签','摇签问卜·心诚则灵','选择签筒','查看记录','摇动签筒，静待天意']) assert.ok(homeText.includes(part),part)
  assert.equal(await page.locator('.yq-title').innerText(),'朱雀 · 摇签')
  assert.equal(await page.locator('.yq-verse').innerText(),'摇签问卜 · 心诚则灵')
  assert.equal(await page.locator('.zq-home-entry').count(),2)
  assert.ok((await page.locator('#yaoqianBtn').innerText()).includes('选择签筒'))
  const deskBg=await page.locator('.desk').evaluate(el=>getComputedStyle(el).backgroundImage)
  assert.ok(decodeURIComponent(deskBg).includes('四象纯背景/朱雀.webp'),'整页纯背景')
  assert.equal(await page.locator('.east-nav-link').innerText(),'玄鸟占卜桌')
  assert.equal(await page.locator('#birdThemeToggle').isVisible(),true)
  await shot('home-393')

  // ---- 主页 → 签谱选择 ----
  await page.locator('#yaoqianBtn').click()
  await page.waitForSelector('.zq-charts')
  assert.match(page.url(),/yaoqian_ios\.html.*#pool$/)
  const poolText=await page.locator('body').innerText()
  for(const part of ['选择签筒','观音灵签','关帝灵签','周易签','100 签','64 卦']) assert.ok(poolText.includes(part),part)
  assert.equal(await page.locator('.zq-chart').count(),3)
  await assertTitlePlate('.zq-qtitle','选择签筒')
  await shot('pool-393')
  for(const [w,h] of [[375,667],[390,844],[430,932],[320,568]]){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(100);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'pool overflow '+w)}
  await page.setViewportSize({width:393,height:852})
  // 返回主页，再从主页“查看记录”
  await page.locator('.zq-qtop .zq-back').click()
  await page.waitForSelector('#yaoqianBtn')
  await page.locator('.zq-home-entry').nth(1).click()
  await page.waitForSelector('.zq-qrecords')
  assert.ok((await page.locator('body').innerText()).includes('竹册空空'))
  await shot('records-empty-393')
  console.log('PASS 主页（原视觉+两入口）→ 签谱选择 → 查看记录')

  // ---- 观音灵签：填问题 → 摇签动画 → 结果 → 记录 ----
  await page.goto(base+'yaoqian_ios.html?aspect=rouge#draw/guanyin')
  await page.waitForSelector('#zqDrawBtn')
  await assertTitlePlate('.zq-qtitle','观音灵签')
  assert.ok((await page.locator('body').innerText()).includes('所占之事'))
  await shot('draw-guanyin-393')
  await page.fill('#zqQuestion','最近的工作能否顺利？')
  await page.locator('#zqDrawBtn').click()
  assert.equal(await page.evaluate(()=>document.querySelector('#zqShaker').classList.contains('shaking')),true,'shake animation class')
  await page.waitForFunction(()=>location.hash.startsWith('#result/'))
  await page.waitForSelector('.zq-qresult')
  await assertTitlePlate('.zq-rname','结果标题')
  const gText=await page.locator('body').innerText()
  for(const part of ['观音灵签','签诗原文','典故及出处','逐句白话解释','整体寓意','所占之事的针对性分析','实际行动建议','最近的工作能否顺利？']) assert.ok(gText.includes(part),part)
  assert.ok(await page.locator('.zq-grade').count()>0,'观音 has grade')
  const gyNo=Number((await page.locator('.zq-reyebrow').innerText()).match(/第\s*(\d+)\s*签/)[1])
  const gy=await page.evaluate(n=>{const e=ZHUQUE_QIAN_DATA.guanyin.find(x=>x.no===n);return {p:e.original.poem[0],l:e.modern.lines[0],t:e.title}},gyNo)
  assert.ok(gText.includes(gy.p)); assert.ok(gText.includes(gy.l)); assert.ok(gText.includes(gy.t))
  const recs1=await page.evaluate(()=>JSON.parse(localStorage.getItem('zhuque_qian_records')))
  assert.equal(recs1.length,1); assert.equal(recs1[0].system,'guanyin'); assert.equal(recs1[0].no,gyNo); assert.equal(recs1[0].question,'最近的工作能否顺利？'); assert.ok(recs1[0].reading.focused.includes('最近的工作能否顺利？')); assert.ok(recs1[0].time>0); assert.ok(recs1[0].entry.original.poem.length===4)
  const bk=await page.evaluate(async()=>{const b=await MagicArchive.backup();return Object.prototype.hasOwnProperty.call(b.local||{},'zhuque_qian_records')})
  assert.equal(bk,true,'MagicArchive backup includes 朱雀竹册')
  await shot('result-guanyin-393')
  console.log('PASS 观音灵签：摇签动画、结果分层、记录写入')

  // ---- 关帝灵签：留空 ----
  await page.goto(base+'yaoqian_ios.html?aspect=rouge#draw/guandi')
  await page.waitForSelector('#zqDrawBtn')
  await page.locator('#zqDrawBtn').click()
  await page.waitForFunction(()=>location.hash.startsWith('#result/'))
  await page.waitForSelector('.zq-qresult')
  const gdText=await page.locator('body').innerText()
  for(const part of ['关帝灵签','圣意','东坡解','碧仙注','解曰','签诗原文','逐句白话解释','整体寓意','实际行动建议']) assert.ok(gdText.includes(part),part)
  assert.ok(gdText.includes('未填写（泛问）'))
  assert.ok(await page.locator('.zq-grade').count()>0)
  await shot('result-guandi-393')
  console.log('PASS 关帝灵签：留空、圣意东坡解碧仙注')

  // ---- 周易签：无吉凶分级 ----
  await page.goto(base+'yaoqian_ios.html?aspect=rouge#draw/zhouyi')
  await page.waitForSelector('#zqDrawBtn')
  await page.fill('#zqQuestion','这次考试能否通过？')
  await page.locator('#zqDrawBtn').click()
  await page.waitForFunction(()=>location.hash.startsWith('#result/'))
  await page.waitForSelector('.zq-qresult')
  const zyText=await page.locator('body').innerText()
  for(const part of ['周易签','卦辞原文','彖传','象传','六爻爻辞','逐句白话解释','整体寓意','所占之事的针对性分析','实际行动建议','这次考试能否通过？']) assert.ok(zyText.includes(part),part)
  assert.equal(await page.locator('.zq-grade').count(),0,'周易不得展示吉凶等级')
  await shot('result-zhouyi-393')
  console.log('PASS 周易签：卦辞/彖传/象传/六爻，无吉凶分级')

  // ---- 竹册：列表、详情、删除 ----
  await page.goto(base+'yaoqian_ios.html?aspect=rouge#records')
  await page.waitForSelector('.zq-qrecords')
  await assertTitlePlate('.zq-qtitle','查看记录')
  assert.equal(await page.locator('.zq-recit').count(),3)
  await shot('records-393')
  await page.locator('.zq-recit-main').first().click()
  await page.waitForFunction(()=>location.hash.startsWith('#record/'))
  await page.waitForSelector('.zq-qresult')
  await shot('record-detail-393')
  await page.goto(base+'yaoqian_ios.html?aspect=rouge#records')
  await page.waitForSelector('.zq-qrecords')
  await page.locator('.zq-recit-del').first().click()
  await page.waitForTimeout(100)
  assert.equal(await page.locator('.zq-recit').count(),2)
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('zhuque_qian_records')).length),2)
  console.log('PASS 竹册：列表、重看完整结果、删除')

  // ---- 移动端无横向溢出 ----
  for(const view of ['', '#pool', '#draw/guanyin', '#records']){
   await page.goto(base+'yaoqian_ios.html?aspect=rouge'+view)
   await page.waitForTimeout(150)
   for(const [w,h] of [[375,667],[390,844],[430,932],[320,568]]){
    await page.setViewportSize({width:w,height:h});await page.waitForTimeout(80)
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+view+' '+w)
   }
   await page.setViewportSize({width:393,height:852})
  }
  console.log('PASS 多档移动端无横向溢出')

  // ---- 四色羽翼面板仍可用 ----
  await page.goto(base+'yaoqian_ios.html?aspect=rouge')
  await page.waitForSelector('#yaoqianBtn')
  await page.locator('#birdThemeToggle').click();await page.waitForTimeout(150)
  assert.equal(await page.locator('#birdPalette').isVisible(),true)
  await page.locator('#birdPalette [data-palette="apricot"]').click();await page.waitForTimeout(300)
  assert.ok(page.url().includes('bird_ios.html?aspect=apricot'),'四色羽翼面板可切回青龙六爻')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'apricot')
  await page.goto(base+'yaoqian_ios.html')
  await page.waitForSelector('#yaoqianBtn')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'rouge')
  console.log('PASS 四色羽翼面板：朱雀当前，其余回对应页面')

  assert.deepEqual(errors,[])
  console.log('PASS 玄鸟占卜桌 · 朱雀 · 摇签 browser acceptance')
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
