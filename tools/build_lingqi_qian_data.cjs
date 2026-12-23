/* Build window.LINGQI_QIAN_DATA from tools/lingqi_qian_source/ciallo_lingqi_data.js.
 * The source file is a structured extraction of 《四庫全書》本《靈棋經》(SK1596);
 * its record fields are: n 卦名, p [上,中,下] 仰面枚數, zhi 象題, qi/gua/fang 卦氣小注,
 * xiang 象曰, yan/he/chen/liu 四家注, shi 詩曰.
 * Five gaps in the Siku transcription are filled from 清劉晚榮輯本 (marked with `filled`).
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const SOURCE = path.join(__dirname, 'lingqi_qian_source', 'ciallo_lingqi_data.js');
const OUT = path.join(ROOT, 'lingqi_qian_data.js');

const c = {};
c.window = c;
c.globalThis = c;
c.self = c;
vm.createContext(c);
vm.runInContext(fs.readFileSync(SOURCE, 'utf8'), c);
const raw = c.LINGQI.gua;
if (!Array.isArray(raw) || raw.length !== 125) throw new Error('source must have 125 entries, got ' + (raw && raw.length));

// 清劉晚榮輯本所補五條（四庫全書本電子轉錄闕此五家注：15陳、40顏、70何、83陳、116劉）
const fill = {
  15: { chen: '四陰在中，盗賊縱橫之時也。然三陽在下，足以安衆，有師出討罪之象，故曰云云。' },
  40: { yan: '陰道浸長，陽不能遏，以是乖越，故曰亂敗。此卦百事凶。' },
  70: { he: '欲有分離，不審善惡，所求難得，宜謹慎。家人之事，恐有陰謀，軍行不勝，官事未解，百事不吉。' },
  83: { chen: '人位孤弱，地位反盛，群雄並興，而不相應，莫知所從，故曰云云。' },
  116: { liu: '重陰冥𡨋，在上窮也；陽氣蔽塞，人道終也。沉蔽不顯，何其凶也。此課占病必死，凡事皆凶。' }
};

const stripPrefix = (n) => n.replace(/^零[一二三四五六七八九十]+/, '');
const data = raw.map((x, i) => {
  const id = i + 1;
  const name = stripPrefix(x.n) + '卦';
  const out = {
    id,
    name,
    zhi: x.zhi,
    counts: x.p,
    qi: x.qi === undefined ? '' : x.qi,
    gua: x.gua === undefined ? '' : x.gua,
    fang: x.fang === undefined ? '' : x.fang,
    xiang: x.xiang ? x.xiang[0] : '',
    shi: x.shi ? x.shi[0] : '',
    yan: x.yan ? x.yan[0] : '',
    he: x.he ? x.he[0] : '',
    chen: x.chen ? x.chen[0] : '',
    liu: x.liu ? x.liu[0] : ''
  };
  if (fill[id]) {
    out.filled = Object.keys(fill[id]);
    for (const k of out.filled) out[k] = fill[id][k];
  }
  for (const k of ['name', 'zhi', 'xiang', 'shi', 'yan', 'he', 'chen', 'liu']) {
    if (!out[k]) throw new Error(`missing ${k} at ${id}`);
  }
  if (!Array.isArray(out.counts) || out.counts.length !== 3 || out.counts.some(v => !Number.isInteger(v) || v < 0 || v > 4)) throw new Error('bad counts at ' + id);
  return out;
});

const seen = new Set(data.map(d => d.counts.join(',')));
if (seen.size !== 125) throw new Error('counts not unique: ' + seen.size);

const header = `/* 玄鳥占卜桌 · 白虎 · 灵棋 — 《灵棋经》一百二十五课数据（四库全书本为主）\n`
  + `   数据来源：《四库全书》本《灵棋经》（维基文库 SK1596 同书）；卦名、象题、象曰、诗曰、\n`
  + `   颜/何/陈/刘四家注。五处四库电子转录阙文据清刘晚荣辑本补（见对应条 filled 字段）。\n`
  + `   每一条：id 课序 1–125；name 卦名；zhi 象题；counts [上,中,下] 各 0–4；\n`
  + `   qi/gua/fang 卦气小注；xiang 象曰；shi 诗曰；yan/he/chen/liu 四家注。\n`
  + `   counts 三位各 0–4，5×5×5=125，一一对应（含 125 阴漫课 ○○○）。*/\n`;
fs.writeFileSync(OUT, header + 'window.LINGQI_QIAN_DATA = ' + JSON.stringify(data) + ';\n', 'utf8');
console.log('wrote', OUT, data.length, 'entries', fs.statSync(OUT).size, 'bytes');
