// Source adapter for MagicLore cf4cdcf. Only the natal calculation is bundled.
import {parseCivilTime,applyTrueSolarTime,formatParts,localParts} from '../../../lore/src/bazi/core/time.js'
import {getYearPillar,getMonthPillar,getDayPillar,getHourPillar} from '../../../lore/src/bazi/rules/pillars.js'
import {analyzeBaziJudgment} from '../../../lore/src/bazi/rules/judgmentEngine.js'
import {SEXAGENARY_BY_NAME as cycle,SEXAGENARY_CYCLE as G} from '../../../lore/src/bazi/data/sexagenary.js'
export function civil({date,time,timezoneId,longitude,trueSolarTime=true,dayBoundaryRule='midnight',offset}){
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||+date.slice(0,4)<1901||+date.slice(0,4)>2100||!/^\d\d:\d\d$/.test(time)||!timezoneId||!String(longitude??'').trim()||!Number.isFinite(+longitude)||Math.abs(longitude)>180)throw Error('请核对 1901–2100 年间的日期、时间、时区和经度')
 let parsed
 try{parsed=parseCivilTime(date,time,timezoneId)}catch{throw Error('日期或时区无效，请核对当地时间和 IANA 时区')}
 const local=parsed.zoned.toLocalDateTime()
 if(formatParts(localParts(parsed)).slice(0,16)!==date+' '+time)throw Error('该时刻处于夏令时跳时区间，请核对钟表时间')
 const offsets=parsed.zoned.zone().rules().validOffsets(local).map(o=>o.totalSeconds())
 if(offsets.length>1){
   if(!offsets.includes(offset))return {offsets}
   parsed.instant=new Date(parsed.instant.getTime()+(parsed.offsetSeconds-offset)*1000)
   parsed.offsetSeconds=offset
 }
 const solar=applyTrueSolarTime(parsed,+longitude)
 const instant=new Date(+parsed.instant+(trueSolarTime?solar.correctionMinutes*60000:0))
 const parts=trueSolarTime?solar.corrected:localParts(parsed)
 const y=getYearPillar(instant),m=getMonthPillar(instant,y),d=getDayPillar(parts,dayBoundaryRule),h=getHourPillar(parts,d)
 return {pillars:[y,m,d,h].map(p=>p.name).join(' '),basis:{date,time,timezoneId,longitude:+longitude,offset:parsed.offsetSeconds,trueSolarTime,dayBoundaryRule,used:formatParts(parts),correction:solar.longitudeCorrectionMinutes,eot:solar.equationOfTimeMinutes}}
}
export function natal(text){
 const parts=text.replace(/\s/g,'').match(/.{1,2}/gu)||[]
 if(parts.length!==4||parts.some(x=>!cycle[x]))throw Error('请按年、月、日、时填写四组有效干支')
 const [y,m,d,h]=parts.map(n=>cycle[n])
 if(G[(y.index%5*12+2+(m.index%12+10)%12)%60].name!==m.name)throw Error('年干与月干不符，请核对月柱')
 if(getHourPillar({hour:h.index%12*2},d).name!==h.name)throw Error('日干与时干不符，请核对时柱')
 return analyzeBaziJudgment({year:y,month:m,day:d,hour:h})
}
export function grid(year,month,day,hour){
 const a=(year-(month===1?1:0)-4)%60,d=getDayPillar({year,month,day,hour})
 return [G[a],G[((a%5)*12+2+(month+10)%12)%60],d,getHourPillar({hour},d)].map(x=>x.name).join(' ')
}
