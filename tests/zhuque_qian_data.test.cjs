const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')

const ctx = {window: {}}
vm.createContext(ctx)
for (const f of ['zhuque_qian_data_guanyin.js', 'zhuque_qian_data_guandi.js', 'zhuque_qian_data_zhouyi.js']) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, {filename: f})
}
const D = ctx.window.ZHUQUE_QIAN_DATA

test('三套签谱数量固定且彼此独立', () => {
  assert.equal(D.guanyin.length, 100)
  assert.equal(D.guandi.length, 100)
  assert.equal(D.zhouyi.length, 64)
  assert.deepEqual(Array.from(D.guanyin, x => x.no), Array.from({length: 100}, (_, i) => i + 1))
  assert.deepEqual(Array.from(D.guandi, x => x.no), Array.from({length: 100}, (_, i) => i + 1))
  assert.deepEqual(Array.from(D.zhouyi, x => x.seq), Array.from({length: 64}, (_, i) => i + 1))
  // 三套首条签文不同，不是同一套文本改名复用
  assert.notEqual(D.guanyin[0].original.poem[0], D.guandi[0].original.poem[0])
  assert.equal(D.zhouyi[0].name, '乾')
  assert.equal(D.zhouyi[0].symbol, '䷀')
  assert.equal(D.zhouyi[63].name, '未济')
  assert.equal(D.zhouyi[63].symbol, '䷿')
})

test('观音灵签 100 签字段完整（传统原文 / 现代白话 / AI 辅助分层）', () => {
  for (const e of D.guanyin) {
    assert.equal(e.original.poem.length, 4)
    for (const p of e.original.poem) assert.ok(p.length >= 4)
    assert.ok(e.title && e.grade && e.original.note)
    assert.ok(e.modern.text && e.modern.lines.length === 4 && e.modern.lines.every(Boolean))
    assert.equal(Object.keys(e.modern.topics).length, 5)
    assert.ok(e.ai.advice.length >= 2)
    assert.ok(e.source.page >= 1)
  }
  assert.equal(D.guanyin[0].title, '宋太祖黄袍加身')
  assert.equal(D.guanyin[0].grade, '上上')
  assert.equal(D.guanyin[0].original.poem[0], '天開地闢結良緣')
})

test('关帝灵签 100 签含圣意/东坡解/碧仙注/典故；缺录如实留空', () => {
  for (const e of D.guandi) {
    assert.equal(e.original.poem.length, 4)
    assert.ok(e.grade && e.allusions.length)
    for (const f of ['shengyi', 'dongpo', 'bixian']) assert.ok(e.original[f])
    assert.ok(e.modern.overall && e.modern.lines.length === 4)
    assert.ok(e.ai.advice.length >= 2)
  }
  assert.equal(D.guandi[0].grade, '大吉')
  assert.equal(D.guandi[0].allusions.includes('漢高祖入關'), true)
  // 维基文库底本第 10 签的解曰、释义标为「待录」，构建时留空，不以他本补字
  assert.equal(D.guandi[9].original.jieyue, '')
  assert.equal(D.guandi[9].original.shiyi, '')
})

test('周易签 64 卦含卦名、卦象、卦辞、彖传、象传、六爻爻辞（且无吉凶等级）', () => {
  for (const e of D.zhouyi) {
    assert.ok(e.name && e.full && e.symbol && e.upper && e.lower)
    assert.ok(e.original.guaCi && e.original.tuan && e.original.xiang)
    assert.equal(e.original.yao.length, 6)
    assert.equal(e.modern.yao.length, 6)
    assert.ok(e.modern.guaCi && e.modern.tuan && e.modern.xiang)
    assert.ok(e.ai.meaning && e.ai.advice.length >= 2)
    assert.equal(Object.hasOwn(e, 'grade'), false)
  }
  assert.ok(D.zhouyi.every(e => e.original.tuan.length >= 20))
})
