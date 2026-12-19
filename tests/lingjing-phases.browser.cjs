const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require(require.resolve('playwright',{
  paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']
}))
const url=pathToFileURL(path.resolve('phone.html')).href+'?page=reading_ios.html'
const out='output/lingjing-phases'

;(async()=>{
  fs.mkdirSync(out,{recursive:true})
  const browser=await chromium.launch({channel:'msedge'})
  try{
    const page=await browser.newPage({viewport:{width:860,height:852},reducedMotion:'reduce'})
    page.setDefaultTimeout(9000)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('dialog',dialog=>dialog.accept())
    await page.goto(url)
    const phone=page.locator('#phone')
    const frame=page.frameLocator('#phone')
    const click=selector=>frame.locator(selector).first().click()
    const action=name=>click('[data-action="'+name+'"]')
    const shot=name=>phone.screenshot({path:out+'/'+name+'.png',animations:'disabled'})
    async function measure(pillars){
      await action('direct')
      await frame.locator('[name=pillars]').fill(pillars)
      await click('form button[type=submit]')
      await frame.locator('.result .phase-art').first().evaluate(img=>img.decode())
    }
    async function hero(count){
      await frame.locator('.home').waitFor()
      const items=frame.locator('.phase-hero .phase-art')
      assert.equal(await items.count(),count)
      await items.evaluateAll(async imgs=>{
        await Promise.all(imgs.map(img=>img.decode()))
        const rects=imgs.map(img=>img.getBoundingClientRect())
        const stage=imgs[0].closest('.stage').getBoundingClientRect()
        for(const [i,box] of rects.entries()){
          if(!box.width||!box.height||box.left<stage.left||box.right>stage.right||
             box.top<stage.top||box.bottom>stage.bottom)throw Error('灵相出界')
          if(i&&rects[i-1].right>box.left)throw Error('灵相重叠')
        }
      })
    }
    await click('.world-switch')
    await click('#birdThemeToggle')
    await click('[data-palette=paper]')
    await click('.east-nav-link')
    await measure('庚辰 戊寅 丁酉 甲辰')
    assert.match(await frame.locator('.result .phase-art').getAttribute('src'),/ice\.webp$/)
    await action('commit')
    await hero(1)
    await shot('01-single')
    for(const [pillars,count] of [
      ['己亥 丁丑 壬寅 甲辰',2],['庚子 庚辰 癸酉 丙辰',3],
      ['辛亥 癸巳 庚子 己卯',4],['庚申 戊寅 戊午 壬戌',5]
    ]){
      await action('report');await action('edit');await measure(pillars);await action('commit')
      await hero(count)
    }
    await shot('02-five')
    await action('pool')
    await frame.locator('.phase-compact .phase-art').first().evaluate(img=>img.decode())
    assert.equal(await frame.locator('.phase-compact .phase-art').count(),5)
    await shot('03-pool')
    await action('back');await action('book')
    const icons=frame.locator('.gallery .phase-art')
    assert.equal(await icons.count(),16)
    const distinct=await icons.evaluateAll(async imgs=>{
      await Promise.all(imgs.map(img=>img.decode()))
      return new Set(imgs.map(img=>img.src)).size
    })
    assert.equal(distinct,16)
    await page.setViewportSize({width:860,height:1460})
    await shot('04-catalog')
    assert.equal(await page.evaluate(()=>localStorage.getItem('magiccat:last-visit')),'lingjing_ios.html#book')
    await page.reload()
    await frame.locator('.gallery').first().waitFor()
    assert.equal(await frame.locator('.gallery .phase-art').count(),16)
    assert.deepEqual(errors,[])
    console.log('PASS original file preview; measurement art; 1 to 5 non-overlapping phases; pool; all 16 catalog assets; route restored after refresh')
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
