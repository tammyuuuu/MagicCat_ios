// Run from ios, with the audited sibling MagicLore checkout and its locked dependencies.
const {buildSync}=require('../../lore/node_modules/esbuild')
const fs=require('node:fs')
buildSync({entryPoints:['tools/lingjing/engine.mjs'],minify:true,bundle:true,globalName:'LingCalendar',format:'iife',target:'safari15',outfile:'ling_calendar.js',legalComments:'inline'})
fs.copyFileSync('../lore/china_places.js','ling_places.js')
const notes=['MagicLore cf4cdcf · src/bazi','地点来源说明',fs.readFileSync('../lore/tools/l15/NOTICE-extra.txt','utf8').split('Place coordinates')[1].split('Ephemerides')[0]]
for(const name of ['@js-joda/core','@js-joda/timezone','astronomy-engine']){
 const dir='../lore/node_modules/'+name+'/'
 const pkg=JSON.parse(fs.readFileSync(dir+'package.json'))
 notes.push(name+' '+pkg.version+' '+pkg.license)
 if(name==='astronomy-engine')notes.push(fs.readFileSync(dir+'astronomy.js','utf8').split('*/')[0]+'*/')
 for(const f of fs.readdirSync(dir).filter(n=>/^(LICENSE|NOTICE)/i.test(n)))notes.push(fs.readFileSync(dir+f,'utf8'))
}
fs.writeFileSync('ling_credits.txt',notes.join('\n'))
