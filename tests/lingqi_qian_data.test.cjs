// 灵棋经一百二十五课数据：完整性 / 三数覆盖 / 原文与四家注齐全 / 无吉凶等级。
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const root=path.resolve(__dirname,'..')
const ctx={window:{}}
vm.createContext(ctx)
vm.runInContext(fs.readFileSync(path.join(root,'lingqi_qian_data.js'),'utf8'),ctx)
const data=ctx.window.LINGQI_QIAN_DATA

assert.equal(Array.isArray(data),true)
assert.equal(data.length,125,'必须正好 125 课')
assert.equal(new Set(data.map(x=>x.counts.join(','))).size,125,'上中下三数不重复')
for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++) assert.ok(data.some(x=>x.counts.join(',')===[a,b,c].join(',')),`缺 ${a},${b},${c}`)
for(const x of data){
  for(const k of ['name','zhi','xiang','shi','yan','he','chen','liu']) assert.ok(typeof x[k]==='string'&&x[k].length>0,`${x.id} 缺 ${k}`)
  assert.equal(x.counts.length,3)
  assert.ok(x.counts.every(n=>Number.isInteger(n)&&n>=0&&n<=4))
  assert.equal('grade' in x,false,'不得造吉凶等级')
}
const plain=v=>JSON.parse(JSON.stringify(v))
assert.equal(data[0].name,'大通卦'); assert.equal(data[0].zhi,'昇騰之象'); assert.deepEqual(plain(data[0].counts),[1,1,1])
assert.equal(data[124].name,'隂鏝卦'); assert.equal(data[124].zhi,'無形之象'); assert.deepEqual(plain(data[124].counts),[0,0,0])
assert.deepEqual(plain(data.filter(x=>x.filled).map(x=>[x.id,x.filled])),[[15,['chen']],[40,['yan']],[70,['he']],[83,['chen']],[116,['liu']]])
console.log('PASS 灵棋经 125 课数据完整性：5×5×5 全覆盖，原文/诗曰/四家注齐全，无吉凶等级')
