// Local browser acceptance for 玄鸟占卜桌 · 白虎 · 灵棋（两入口 → 掷棋 → 结果 → 竹册）.
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')

const root=path.resolve(__dirname,'..')
const out=path.join(root,'output','lingqi-qian')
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
  const setBits=async bits=>page.evaluate(bits=>{
    window.__lingqiBits=bits
    if(!window.__lingqiPatched){
      window.__lingqiPatched=true
      const orig=window.crypto.getRandomValues.bind(window.crypto)
      window.crypto.getRandomValues=function(arr){
        if(window.__lingqiBits && arr.length===12){ for(let i=0;i<12;i++) arr[i]=window.__lingqiBits[i]||0; return arr }
        return orig(arr)
      }
    }
  },bits)

  await page.goto(base+'lingqi_ios.html?aspect=paper')
  await page.waitForSelector('#lingqiBtn')
  assert.equal(await page.locator('html').getAttribute('data-bird-theme'),'paper')

  const text=(await page.locator('body').innerText()).replace(/\s+/g,'')
  for(const part of ['白虎·灵棋','运筹帷幄·决断吉凶','灵棋问卜','灵棋占卜','查看记录','静心凝神，方得良卦。']) assert.ok(text.includes(part),part)
  for(const gone of ['棋盘推演','占卜方式','以灵棋布局，推演吉凶，洞察先机。']) assert.ok(!text.includes(gone),'旧入口/旧文案应删除：'+gone)
  assert.equal(await page.locator('.lqg-home-entry').count(),2)
  assert.equal(await page.locator('.lqg-method').count(),0)
  assert.ok((await page.locator('#lingqiBtn').innerText()).includes('灵棋占卜'))
  assert.ok((await page.locator('#lingqiRecordsBtn').innerText()).includes('查看记录'))
  assert.equal(await page.locator('.lq-title').innerText(),'白虎 · 灵棋')
  assert.equal(await page.locator('.lq-verse').innerText(),'运筹帷幄 · 决断吉凶')
  assert.equal(await page.locator('#lingqiQuestion').count(),0,'首页不再有输入框：只留两个入口')
  assert.equal(await page.locator('#birdThemeToggle').isVisible(),true)
  assert.equal(await page.locator('.east-nav-link').innerText(),'玄鸟占卜桌')
  assert.equal(await page.locator('.world-switch--east').isVisible(),true)
  const deskBg=await page.locator('.desk').evaluate(el=>getComputedStyle(el).backgroundImage)
  assert.ok(decodeURIComponent(deskBg).includes('四象纯背景/白虎.webp'),'整页纯背景')
  assert.ok(!deskBg.includes('gradient'),'背景板不被渐变遮住')
  assert.deepEqual(await page.locator('.desk').boundingBox(),{x:0,y:0,width:393,height:852})
  assert.equal(await page.evaluate(()=>document.querySelector('.aux').scrollHeight),852)
  const dataCheck=await page.evaluate(()=>{
    const d=window.LINGQI_QIAN_DATA; const keys=new Set(d.map(x=>x.counts.join(','))); let missing=0
    for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++)if(!keys.has([a,b,c].join(',')))missing++
    return {len:d.length,unique:keys.size,missing,first:d[0],last:d[124],cf:window.LingqiQian.countsFromBits([1,0,0,0,1,0,0,0,1,0,0,0])}
  })
  assert.equal(dataCheck.len,125); assert.equal(dataCheck.unique,125); assert.equal(dataCheck.missing,0)
  assert.deepEqual(dataCheck.cf,[1,1,1])
  assert.deepEqual(dataCheck.last.counts,[0,0,0]); assert.equal(dataCheck.last.name,'隂鏝卦')
  await shot('home-393')
  console.log('PASS 首页只有「灵棋占卜」「查看记录」两入口；125 课数据完整；整页白虎背景')

  for(const [width,height] of [[375,667],[390,844],[430,932],[320,568]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(150)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflow')
    assert.ok(await page.evaluate(()=>document.querySelector('.lq-title').getBoundingClientRect().bottom<=innerHeight),width+' title below fold')
    assert.ok(await page.evaluate(()=>document.querySelector('.lqg-home-entry:last-of-type').getBoundingClientRect().bottom<=innerHeight),width+' entry below fold')
  }
  await page.setViewportSize({width:393,height:852});await page.waitForTimeout(100)
  console.log('PASS 375/390/430/320 首页视口适配')

  await page.locator('#lingqiBtn').click()
  await page.waitForSelector('#lingqiDrawBtn')
  assert.match(page.url(),/lingqi_ios\.html.*#draw$/)
  assert.equal(await page.locator('#lingqiQuestion').getAttribute('placeholder'),'请输入您想占卜的事情...')
  assert.equal(await page.locator('.lqg-coin').count(),12,'十二枚棋子')
  const coinCounts=await page.evaluate(()=>{const c={上:0,中:0,下:0};document.querySelectorAll('.lqg-coin').forEach(x=>c[x.textContent]++);return JSON.stringify(c)})
  assert.equal(coinCounts,JSON.stringify({上:4,中:4,下:4}),'上四枚、中四枚、下四枚')
  assert.ok((await page.locator('#lingqiDrawBtn').innerText()).replace(/\s+/g,'').includes('掷棋'))
  assert.deepEqual(await page.evaluate(()=>window.LingqiQian.countsFromBits([0,0,0,0,1,1,1,1,1,1,1,1])),[0,4,4])
  assert.equal(await page.evaluate(()=>window.LingqiQian.isWuDay(new Date(2000,0,1))),true,'2000-01-01 戊午日')
  assert.equal(await page.evaluate(()=>window.LingqiQian.isWuDay(new Date(2000,0,2))),false)
  await shot('draw-393')

  await setBits([1,0,0,0,1,0,0,0,1,0,0,0])
  await page.fill('#lingqiQuestion','最近的工作能否顺利？')
  await page.locator('#lingqiDrawBtn').click()
  assert.equal(await page.evaluate(()=>document.querySelector('#lingqiDrawBtn').disabled),true,'掷棋后按钮禁用')
  assert.equal(await page.evaluate(()=>document.querySelector('#lqgCoins').classList.contains('is-rolling')),true,'掷棋动画 class')
  await page.waitForFunction(()=>location.hash.startsWith('#result/'))
  await page.waitForSelector('.lqg-result')
  const resText=await page.locator('body').innerText()
  for(const part of ['灵棋经','第 1 课','大通卦','昇騰之象','棋子排列','一上一中一下','象曰','诗曰','四家注','颜注','何注','陈注','刘注','AI 解读','非古籍原文','最近的工作能否顺利？']) assert.ok(resText.includes(part),part)
  assert.equal(await page.locator('#lqgResultTitle').innerText(),'大通卦 · 昇騰之象')
  assert.equal(await page.locator('.lqg-arrange-code').innerText(),'一上一中一下')
  assert.equal(await page.locator('.lqg-arrange-dots i.is-on').count(),3)
  assert.equal(await page.locator('.lqg-note').count(),4,'颜何陈刘四家注')
  assert.ok((await page.locator('.lqg-notes').innerText()).includes('小慕大'),'颜注原文')
  assert.ok((await page.locator('.lqg-panel-original').innerText()).includes('從小至大'),'象曰原文')
  assert.ok((await page.locator('.lqg-ai-panel').innerText()).includes('AI 解读'))
  const recs1=await page.evaluate(()=>JSON.parse(localStorage.getItem('lingqi_records')))
  assert.equal(recs1.length,1);assert.equal(recs1[0].no,1);assert.equal(recs1[0].name,'大通卦');assert.deepEqual(recs1[0].counts,[1,1,1]);assert.equal(recs1[0].question,'最近的工作能否顺利？');assert.ok(recs1[0].time>0);assert.ok(recs1[0].entry.xiang.includes('從小至大'))
  const bk=await page.evaluate(async()=>{const b=await MagicArchive.backup();return Object.prototype.hasOwnProperty.call(b.local||{},'lingqi_records')})
  assert.equal(bk,true,'MagicArchive backup includes 白虎竹册')
  await shot('result-393')
  console.log('PASS 灵棋占卜：掷棋动画、计数成卦（大通卦）、象曰/诗曰/四家注/AI解读、写入竹册')

  await page.locator('.lqg-result-actions [data-go="records"]').click()
  await page.waitForSelector('.lqg-records')
  assert.equal(await page.locator('.lqg-recit').count(),1)
  assert.ok((await page.locator('.lqg-records').innerText()).includes('大通卦'))
  await shot('records-393')
  await page.locator('.lqg-recit-main').first().click()
  await page.waitForFunction(()=>location.hash.startsWith('#record/'))
  await page.waitForSelector('.lqg-result')
  assert.equal(await page.locator('#lqgResultTitle').innerText(),'大通卦 · 昇騰之象')
  await shot('record-detail-393')
  await page.goto(base+'lingqi_ios.html?aspect=paper#records');await page.waitForSelector('.lqg-records')
  await page.locator('.lqg-recit-del').first().click();await page.waitForTimeout(100)
  assert.equal(await page.locator('.lqg-recit').count(),0)
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('lingqi_records')).length),0)
  await shot('records-empty-393')
  console.log('PASS 竹册：列表、重看完整结果、删除')

  // 阴漫课（十二棋皆覆 ○○○）与「只投一次」：第二次新的占卜用全 0 bits。
  await page.goto(base+'lingqi_ios.html?aspect=paper#draw');await page.waitForSelector('#lingqiDrawBtn')
  await setBits(new Array(12).fill(0))
  await page.locator('#lingqiDrawBtn').click();await page.waitForFunction(()=>location.hash.startsWith('#result/'));await page.waitForSelector('.lqg-result')
  assert.ok((await page.locator('#lqgResultTitle').innerText()).includes('隂鏝卦'));assert.ok((await page.locator('body').innerText()).includes('阴漫课'));assert.equal(await page.locator('.lqg-arrange-code').innerText(),'○○○')
  assert.equal(await page.locator('.lqg-arrange-dots i.is-on').count(),0)
  await shot('result-yinman-393')
  console.log('PASS 阴漫课：○○○（十二棋皆覆）')

  // 六戊日：2000-01-01 为戊午日，模拟系统日期后首页与掷棋页提示并禁用
  const wuCtx=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  await wuCtx.addInitScript(()=>{const Real=Date; const t=new Real(2000,0,1,12).getTime(); class D extends Real { constructor(...a){ if(a.length===0) super(t); else super(...a) } static now(){ return t } } window.Date=D})
  const wu=await wuCtx.newPage();await wu.goto(base+'lingqi_ios.html?aspect=paper');await wu.waitForSelector('#lingqiBtn')
  assert.ok((await wu.locator('body').innerText()).includes('六戊日不占'),'首页六戊日提示')
  await wu.locator('#lingqiBtn').click();await wu.waitForSelector('#lingqiDrawBtn')
  assert.ok((await wu.locator('body').innerText()).includes('六戊日不占'))
  assert.equal(await wu.locator('#lingqiDrawBtn').isDisabled(),true,'六戊日禁用掷棋')
  await wuCtx.close()
  console.log('PASS 六戊日提示不占')

  await page.goto(base+'lingqi_ios.html?aspect=paper#records');await page.waitForSelector('.lqg-records')
  await page.locator('.lqg-recit-del').first().click();await page.waitForTimeout(100)

  assert.deepEqual(errors,[])
  console.log('PASS 白虎 · 灵棋 browser acceptance')
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
