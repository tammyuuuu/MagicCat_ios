// Shared verification for the three settings panels. No user data goes into URLs.
const MagicFile = (() => {
  async function checkNatal(player){
    if(!player.natal.length)return
    if(!window.LingCalendar)await new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      script.onload=resolve;script.onerror=()=>reject(Error('离线排盘包未就绪'))
      script.src='ling_calendar.js';document.head.append(script)
    })
    for(const v of player.natal){
      const result=LingRules.verifyRecord(v)
      if(JSON.stringify({...result,at:v.at})!==JSON.stringify(v))throw Error('本命判定与档案不符，已停止导入')
      if(v.basis&&LingCalendar.civil(v.basis).pillars!==v.pillars)throw Error('生辰与四柱不符')
    }
  }
  async function decode(text){
    let payload
    try{payload=JSON.parse(text)}catch{throw Error('文件无法解析为 JSON。')}
    const signed=payload?.version===1||payload?.version===2
    if(signed&&('sha256' in payload||payload.version===2)){
      const {sha256,...body}=payload
      if(await MagicStore.checksum(body)!==sha256)throw Error('完整性校验失败，请重新选择原始档案。')
      text=JSON.stringify({...body,version:1})
    }
    const file=MagicArchive.parse(text)
    if(file.player)await checkNatal(file.player)
    return file
  }
  return {decode}
})()
