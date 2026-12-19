// 可选交叉核对。只读相邻星藏工作区，业务运行不依赖此文件。
import {natal} from '../../tools/lingjing/engine.mjs'
import {point,dates,P} from './run.cjs'
import {decide,cfg} from './model.cjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const focus=P
const rounds=[focus,dates(1960,15),dates(1930,22)]
const results=[]
const projection=({version,strength,special,preferences,element,facts})=>JSON.stringify({
  version,weights:strength.weights,level:strength.level,uncertain:strength.uncertain,
  special,preferences,element,branches:facts.natal.map(x=>x.branch)})
const seen=new Set()
for(const inputs of rounds){
  let n=0,hold=0,weakReserve=0,contested=0
  for(const t of inputs){
    const {j,e,v}=point(t)
    assert.equal(projection(j),projection(natal(t)),t)
    seen.add(t);n++
    if(v.state==='待核'){
      hold++
      if(v.reason==='同梯超过三项')continue
      // 仅观察：允许 15% 以上、仍低于 20% 的弱缺口作候补。绝不直接改写主方案。
      const r=decide(j,e,{...cfg,cutoff:20})
      if(r.state==='通过')weakReserve++
      if(r.state==='暂拟')contested++
    }
  }
  results.push({n,hold,weakReserve,contested,remaining:hold-weakReserve-contested})
}
const report={results,distinct:seen.size}
writeFileSync(new URL('交叉复核.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
console.log(report)
