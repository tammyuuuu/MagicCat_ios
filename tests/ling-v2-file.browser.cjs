const {chromium}=require(require.resolve('playwright',{paths:[__dirname,'C:/Users/tammy/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('phone.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage({viewport:{width:1200,height:920}})
 p.setDefaultTimeout(6000)
 p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.error(e.message))
 await p.goto(url+'?page=reading_ios.html')
 const f=p.frameLocator('#phone')
 const click=s=>f.locator(s).first().click()
 await click('.world-switch');await click('#birdThemeToggle');await click('[data-palette=paper]');await click('.east-nav-link')
 await f.locator('form').waitFor()
 const frame=p.frames()[1]
 console.log(frame.url(),await frame.evaluate(()=>LingRules.config.version))
 await click('[data-action=direct]')
 await f.locator('[name=pillars]').fill('丙午 庚子 戊午 己未')
 await click('form button[type=submit]')
 await f.locator('.result').waitFor()
 assert.match(await f.locator('.result').innerText(),/风灵根/)
 await click('summary')
 await f.locator('.result').evaluate(el=>el.scrollIntoView({block:'center'}))
 await p.locator('#phone').screenshot({path:'output/lingjing/v2-P3.png'})
 await click('[data-action=commit]');await f.locator('.home').waitFor()
 await p.goto(new URL('lingjing_ios.html',url).href)
 await f.locator('.home').waitFor()
 assert.match(await f.locator('h1').innerText(),/风灵根/)
 console.log('PASS file shell, v2, persistence')
 const old=await b.newPage({viewport:{width:390,height:844}})
 old.setDefaultTimeout(6000)
 const direct=new URL('lingjing_ios.html',url).href
 await old.goto(direct)
 await old.locator('form').waitFor()
 await old.evaluate(async()=>{
   const pillars='丙午 庚子 戊午 己未',s=LingRules.blank()
   delete s.meta.rootState
   const v=LingRules.verifyRecord({pillars,version:1})
   s.meta.current=pillars;s.natal=[{...v,at:100}];s.equipped=v.roots;s.cultivation.xp=123
   for(const x of [...v.roots,'冰'])s.collection[x]={first:1,peak:95,purity:85,earned:x==='冰'}
   await new Promise((ok,no)=>{
    const req=indexedDB.open('magicbird_cultivation',1)
    req.onsuccess=()=>{
     const tx=req.result.transaction(Object.keys(s),'readwrite')
     tx.oncomplete=()=>{req.result.close();ok()};tx.onabort=no
     for(const [k,v] of Object.entries(s))tx.objectStore(k).put(v,'player')
    }
   })
 })
 await old.reload()
 const action=k=>old.locator('[data-action="'+k+'"]').click()
 await action('report');await action('recast')
 assert.match(await old.innerText('.result'),/风灵根/)
 old.once('dialog',d=>d.dismiss());await action('commit')
 assert.equal(await old.evaluate(async()=>(await MagicStore.read()).natal.length),1)
 old.once('dialog',d=>d.accept());await action('commit');await old.locator('.home').waitFor()
 await old.reload();await action('report')
 const s=await old.evaluate(()=>MagicStore.read())
 assert.deepEqual(s.natal.map(x=>x.version),[2])
 assert(!s.collection.木);assert(s.collection.冰.earned);assert.equal(s.collection.冰.purity,85)
 assert.equal(s.equipped.join(''),'风');assert.equal(s.cultivation.xp,123)
 await old.goto(new URL('reading_ios.html?entry=cat',url).href)
 await old.evaluate(async()=>MagicFile.decode(JSON.stringify(await MagicArchive.backup())))
 console.log('PASS v1 cancel, v2 confirm, replaced equipment and natal chart, preserved earned roots, archive verified')
 }finally{await b.close()}
})()
