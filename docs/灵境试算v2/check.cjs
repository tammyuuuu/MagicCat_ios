// node --test --test-isolation=none docs/灵境试算v2/check.cjs
const test=require('node:test'),assert=require('node:assert/strict')
const M=require('./model.cjs'),{point,check,P}=require('./run.cjs')
function sample(t){
  const p=point(t)
  check(p)
  return p.v
}
function make(a,status={},special={status:'ordinary'},branches=[]){
  const j={strength:{weights:Object.fromEntries(M.elements.map((id,i)=>[id,a[i]]))},special,
    facts:{natal:branches.map(branch=>({branch}))},
    preferences:{ready:true,evaluations:M.elements.map(element=>({element,status:status[element]||'neutral'}))}}
  return M.decide(j,M.energy(j))
}
test('P1 先取单水，再查辰，不重复变异',()=>{
  const r=sample(P[0])
  assert.deepEqual(r.tiers,['水','火','土'])
  assert.equal(r.ids,'水');assert.equal(r.roots,'冰')
})
test('P2 只核验木被排除、输出为候选且不含明确忌项',()=>{
  const p=point(P[1]);check(p)
  assert(p.e.rows.some(x=>x.id==='木'&&x.p>50&&x.status==='favorable'))
  assert(p.v.ids.length&&!p.v.ids.includes('木'))
  assert(!p.v.tiers.join('').includes('木'))
  const before=p.v.tiers[0]
  const e={...p.e,rows:p.e.rows.map(x=>before.includes(x.id)?{...x,status:'neutral'}:x)}
  assert.equal(M.decide(p.j,e).ids,before)
  console.log('P2 实测',p.v.roots,'首梯改为全中性后',M.decide(p.j,e).roots)
})
test('真从、专旺、真化独立，化气后可变异',()=>{
  for(const [t,x] of [['辛酉 丁酉 丙申 戊戌','金'],['丁未 乙巳 丙寅 甲午','火'],['癸亥 乙卯 壬寅 丁未','风']]){
    const r=sample(t);assert.equal(r.path,'特殊');assert.equal(r.roots,x)
  }
})
test('疑从、伪造成立标签和已知冲突不得直接顺势',()=>{
  const r=sample('己亥 丁丑 壬寅 乙巳')
  assert.equal(r.state,'暂拟');assert.equal(r.path,'缺口')
  for(const diff of [{name:'假从财格'},{blockers:['未达条件']},{name:'未知格'}]){
    const {j,e}=point('辛酉 丁酉 丙申 戊戌')
    assert.equal(M.decide({...j,special:{...j.special,...diff}},e).state,'待核')
  }
})
test('同梯多库不变异，四种单根库变均有正反例',()=>{
  for(const [id,link] of Object.entries(M.mutations)){
    const w=M.elements.map(x=>x===id?0:25)
    assert.equal(make(w).roots,id)
    assert.equal(make(w,{},undefined,[link[0]]).roots,link[1])
  }
  assert.equal(make([40,25,25,5,5],{},undefined,['辰','丑']).roots,'金水')
})
test('五行不套喜忌，四行可排除单高或单低，独旺永不补四',()=>{
  assert.equal(make([20,20,20,20,20],{木:'avoid'}).roots,'木火土金水')
  assert.equal(make([34,24,16,13,13]).ids,'火土金水')
  assert.equal(make([8,23,23,23,23]).ids,'火土金水')
  for(const a of [[52,12,12,12,12],[36,16,16,16,16],[34,17,17,16,16],[80,5,5,5,5]]){
    const r=make(a,{木:'favorable'})
    assert(r.ids.length<=3&&!r.ids.includes('木'))
  }
})
test('不足门槛含 15，恰差 3 断开，累计跨度防止链式并组',()=>{
  const g=a=>M.groups(a.map((p,id)=>({p,d:20-p,id})),M.cfg).map(x=>x.length)
  assert.deepEqual(g([15,15.000001]),[1])
  assert.deepEqual(g([1,4]),[1,1]);assert.deepEqual(g([1,3.999999]),[2])
  assert.deepEqual(g([0,2,4,6]),[3,1])
  assert.deepEqual(g([12,14.5]),[2])
  assert.deepEqual(g([13,15.9]),[1])
  assert.deepEqual(g([10,12.5,14]),[3])
  assert.deepEqual(g([10,12.5,14.01]),[2,1])
  assert.deepEqual(g([1,3.5,6]),[3])
  assert.deepEqual(g([15,15,15,15]),[4])
})
test('有条件限暂拟，同梯稳定者优先，全忌时不补喜用',()=>{
  assert.equal(sample('己亥 丁丑 壬寅 庚子').fallback,'有条件')
  assert.equal(sample('己亥 丁丑 壬寅 辛丑').ids,'水')
  assert.equal(sample('庚子 癸未 甲辰 乙亥').reason,'候选全忌')
  assert.equal(sample('庚子 戊寅 癸酉 甲寅').tier,2)
  assert.equal(sample('辛卯 癸巳 壬戌 辛亥').reason,'未达缺口')
  assert.equal(sample('庚子 己卯 壬寅 丁未').reason,'同梯超过三项')
})
test('总量缩放不改变口径，无效输入停止',()=>{
  const a=[5,5,40,40,10]
  assert.deepEqual(make(a),make(a.map(x=>x*17)))
  assert.throws(()=>make([0,0,0,0,0]));assert.throws(()=>make([1,1,1,-1,1]))
})

test('P3 木独缺，喜金水不得扩根。基础单木，遇未才转风',()=>{
  const pt=point(P[2]),{j,e,v}=pt
  check(pt)
  assert.equal(j.special.status,'ordinary')
  assert.deepEqual(v.tiers,['木','金'])
  assert.equal(v.tier,1)
  assert.equal(v.ids,'木')
  assert.equal(v.roots,'风')
  assert.equal(v.state,'通过')
  assert.deepEqual(e.rows.filter(x=>x.status==='favorable').map(x=>x.id),['木','金','水'])
  // 仅隔离查库步骤，固定星藏证据，在测试夹具中移除未。不是另排一盘。
  const noVault={...j,facts:{...j.facts,natal:j.facts.natal.filter(x=>x.branch!=='未')}}
  assert.equal(M.decide(noVault,e).roots,v.ids)
  // 手工展示的两位小数权重也应给出同一梯队及方向。
  const rounded=Object.fromEntries(Object.entries(j.strength.weights).map(([k,x])=>[k,Number(x.toFixed(2))]))
  const copy={...j,strength:{...j.strength,weights:rounded}}
  assert.deepEqual(M.decide(copy,M.energy(copy)),v)
})
test('五种独缺方向轮换。其他四项无论怎样标喜、忌、中性、条件或未决，均不增加一根',()=>{
  const flags=['neutral','avoid','favorable','conditional','unresolved']
  for(let k=0;k<5;k++){
    const a=[2,13,16,21,48].map((_,i)=>[2,13,16,21,48][(i+5-k)%5])
    const id=M.elements[k]
    for(const main of ['neutral','favorable'])for(let code=0;code<625;code++){
      const status={[id]:main}
      M.elements.filter(x=>x!==id).forEach((x,i)=>{status[x]=flags[Math.floor(code/5**i)%5]})
      const r=make(a,status)
      assert.equal(r.ids,id)
      assert.equal(r.tier,1)
    }
  }
})
