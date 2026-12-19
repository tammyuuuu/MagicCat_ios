// One database, separate records per domain. Only the keys below belong to the archive.
var MagicStore=(()=>{
  'use strict'
  const R=LingRules, fields=Object.keys(R.blank())
  const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
  const num=v=>Number.isSafeInteger(v)&&v>=0
  const assert=(b,m='档案数据无效，未导入')=>{if(!b)throw Error(m)}
  const copy=structuredClone
  function safe(x,depth=0){
    assert(depth<60)
    if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){
      assert(!['__proto__','constructor','prototype'].includes(k))
      safe(v,depth+1)
    }
  }
  function validate(s){
    safe(s)
    assert(obj(s)&&fields.every(k=>Object.hasOwn(s,k))&&Object.keys(s).length===fields.length)
    assert(obj(s.meta)&&num(s.meta.revision)&&Array.isArray(s.natal)&&Array.isArray(s.operations)&&obj(s.collection))
    assert(obj(s.cultivation)&&num(s.cultivation.xp)&&num(s.cultivation.breath)&&Array.isArray(s.cultivation.records))
    if(typeof QuietRules!=='undefined')QuietRules.validate(s.cultivation)
    assert(obj(s.effects)&&obj(s.inventory))
    if(s.effects.garden)assert(Array.isArray(s.effects.garden.plots)&&Array.isArray(s.effects.garden.harvests))
    if(s.effects.talismans)assert(obj(s.effects.talismans.stock)&&Object.values(s.effects.talismans.stock).every(num)&&Array.isArray(s.effects.talismans.active))
    for(const [key,value] of Object.entries(s.inventory))assert(R.herbs.includes(key)&&num(value))
    for(const [x,c] of Object.entries(s.collection)){
      assert(R.ids.includes(x)&&obj(c)&&num(c.first)&&num(c.purity)&&num(c.peak)&&c.purity<=c.peak&&c.peak<=R.config.cap&&typeof c.earned==='boolean')
    }
    const owned=a=>R.validGroup(a)&&a.every(x=>s.collection[x])
    assert(owned(s.equipped))
    assert(Object.keys(s.collection).every(id=>s.collection[id].earned||s.natal.some(v=>v.roots.includes(id))))
    assert(new Set(s.natal.map(R.key)).size===s.natal.length)
    for(const v of s.natal){
      assert([1,2].includes(v.version)&&num(v.at)&&owned(v.roots)&&v.roots.length&&v.roots.every(x=>R.catalog[x].i<9))
      assert(typeof v.pillars==='string'&&/^([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥] ){3}[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(v.pillars))
      assert(v.columns?.length===4&&v.scores?.length===5&&Number.isFinite(v.concentration))
      if(v.basis)assert(obj(v.basis)&&typeof v.basis.timezoneId==='string'&&Number.isFinite(v.basis.eot)&&Number.isFinite(v.basis.correction))
    }
    assert(s.natal.length?R.current(s):s.meta.current===null&&!s.equipped.length&&!Object.keys(s.collection).length)
    assert(s.operations.every(op=>obj(op)&&num(op.rev)&&num(op.at)&&R.validGroup(op.roots)))
    if(s.meta.rootState===1){
      assert(s.natal.length<=1&&R.canEquip(s,s.equipped))
    }
    return s
  }
  let pending
  function open(){
    if(!pending)pending=new Promise((resolve,reject)=>{
      const req=indexedDB.open('magicbird_cultivation',1)
      req.onupgradeneeded=()=>fields.forEach(k=>req.result.createObjectStore(k))
      req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();pending=null};resolve(req.result)}
      req.onerror=()=>{pending=null;reject(req.error)}
    })
    return pending
  }
  async function transact(write,run){
    const db=await open()
    return new Promise((resolve,reject)=>{
      let out,error
      const tx=db.transaction(fields,write?'readwrite':'readonly')
      tx.oncomplete=()=>resolve(out)
      tx.onabort=()=>{
        reject(error||tx.error||Error('写入失败，已回滚'))
      }
      const reads=fields.map(k=>tx.objectStore(k).get('player'))
      reads.at(-1).onsuccess=()=>{
        try{
          const state=reads.every(r=>r.result===undefined)?R.blank():validate(Object.fromEntries(fields.map((k,i)=>[k,reads[i].result])))
          const normalized=R.migrate(state)
          const result=run(normalized,state.meta.revision)
          if(!result.state&&state!==normalized)result.state=normalized
          out=result.out
          if(result.state){
            validate(result.state)
            fields.forEach(k=>tx.objectStore(k).put(result.state[k],'player'))
          }
        }catch(e){error=e;tx.abort()}
      }
    })
  }
  // Settle overdue retreats even if the next visit is to 白虎. IndexedDB
  // serializes this with both manual early exits and another tab's timer.
  const read=()=>transact(true,s=>{
    const retreat=s.cultivation.quiet?.retreat,now=Date.now()
    if(retreat&&QuietRules.elapsed(retreat,now)>=retreat.limit){
      const state=QuietRules.transition(s,{type:'finish-retreat',id:retreat.id},now)
      return {state,out:state}
    }
    return {out:s}
  })
  function apply(cmd,expected){
    return transact(true,(s,revision)=>{
      assert(expected===revision,'档案已在别处更新，请刷新后重试')
      const state=R.transition(s,cmd)
      return {state,out:state}
    })
  }
  function cultivate(cmd){
    return transact(true,s=>{
      const state=QuietRules.transition(s,cmd);
      return state===s?{out:s}:{state,out:state};
    });
  }
  function combine(a,b){
    if(Array.isArray(a)&&Array.isArray(b)){
      const identity=x=>x?.id!=null&&x.rev==null?'id:'+x.id:JSON.stringify(x)
      const items=new Map(a.map((x,i)=>[identity(x),i]))
      const out=a.slice()
      for(const x of b){
        const k=identity(x)
        if(!items.has(k)){items.set(k,out.length);out.push(x)}
        else if(obj(x)&&x.id!=null)out[items.get(k)]=combine(out[items.get(k)],x)
      }
      return out
    }
    if(obj(a)&&obj(b)){
      const out={...a}
      for(const [k,v] of Object.entries(b)){
        if(!Object.hasOwn(a,k))out[k]=v
        else if(!['slots','drafts','session','mind','spread','lines','cards','items','position','options','layout'].includes(k))out[k]=combine(a[k],v)
      }
      return out
    }
    return a
  }
  function mergePlayer(a,b){
    a=R.migrate(a)
    b=R.migrate(b)
    if(MagicArchiveData.equal(a,R.blank()))return copy(b)
    const out=copy(a)
    if(!R.current(out)&&R.current(b)){
      out.natal=copy(b.natal)
      out.meta.current=b.meta.current
      out.equipped=copy(b.equipped)
    }
    for(const [id,c] of Object.entries(b.collection)){
      const prev=out.collection[id]
      out.collection[id]=!prev?c:{first:Math.min(c.first,prev.first),peak:Math.max(c.peak,prev.peak),
        purity:Math.max(c.purity,prev.purity),earned:c.earned||prev.earned}
    }
    R.pruneCollection(out)
    out.operations=combine(a.operations,b.operations.filter(op=>op.mode!=='measure'))
    if(b.effects.garden){
      if(!out.effects.garden)out.effects.garden=copy(b.effects.garden)
      else out.effects.garden.harvests=combine(a.effects.garden.harvests,b.effects.garden.harvests)
    }
    out.cultivation.records=combine(a.cultivation.records,b.cultivation.records)
    if(b.cultivation.xp>a.cultivation.xp){
      out.cultivation.xp=b.cultivation.xp
      out.cultivation.realm=b.cultivation.realm
    }
    if(typeof QuietRules!=='undefined')QuietRules.merge(a.cultivation,b.cultivation,out.cultivation);
    return out
  }
  async function checksum(payload){
    const bytes=new TextEncoder().encode(JSON.stringify(payload))
    const value=await crypto.subtle.digest('SHA-256',bytes)
    return Array.from(new Uint8Array(value),v=>v.toString(16).padStart(2,'0')).join('')
  }
  return {read,apply,cultivate,mergePlayer,validate,checksum}
})()
