/* Shared cultivation rules. Operations are committed by the player store. */
var QuietRules = (() => {
  'use strict';
  const modes = {sit:'打坐', mind:'冥想', stand:'站桩', breath:'调息'};
  const hours = [1,3,6,12,24];
  const stages = ['炼气','筑基','金丹','元婴','化神','炼虚','合体','大乘','渡劫','飞升'];
  const gates = [0,1500,4000,7500,12000,18000,25000,32000,36000,40000];
  const minute = 60000, hour = 60 * minute, day = 24 * hour;
  const units = 1000;
  const levels = [0,12,28,52,84,125,180,255,350,470,625,820,1100]
    .map((xp,i)=>({stage:0,name:'炼气'+['一','二','三','四','五','六','七','八','九','十','十一','十二','十三'][i]+'层',xp}));
  for(let stage=1;stage<stages.length;stage++){
    const phases=stage<=7?['初期','中期','后期','圆满']:[''];
    phases.forEach((phase,i)=>levels.push({
      stage,name:stages[stage]+phase,xp:gates[stage]+Math.round(i*((gates[stage+1]||gates[stage])-gates[stage])/4)
    }));
  }
  const sounds = [
    {id:'wind',name:'松风',stage:0},
    {id:'rain',name:'细雨',stage:1},
    {id:'tide',name:'夜潮',stage:3},
    {id:'sky',name:'星息',stage:7}
  ];
  const fail = (ok,message) => {if(!ok)throw Error(message||'静室档案数据无效')};
  const integer = (v, min=0, max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v)&&v>=min&&v<=max;
  const keyOf = v => typeof v==='string'&&/^[a-zA-Z0-9_-]{8,96}$/.test(v);
  function fresh(){
    return {version:1,level:0,remainder:0,practice:null,retreat:null,nurture:{},milestones:[]};
  }
  function view(c){
    if(c.quiet)return c.quiet;
    const q=fresh();
    const known=levels.findIndex(level=>level.name===c.realm);
    if(known>=0)q.level=known;
    return q;
  }
  const xp = c => c.xp + view(c).remainder / units;
  const dayKey = time => {
    const date=new Date(time);
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  };
  const shownRate = s => s.equipped.length?LingRules.stats(s.equipped,s.collection).total:1;
  function modifiers(_effects){
    // Future talisman and garden modifiers can extend this snapshot without rewriting past sessions.
    return {xp:1,nurture:1};
  }
  function snapshot(s){
    const bonus=modifiers(s.effects);
    return {
      roots:s.equipped.map(id=>({id,first:s.collection[id].first})),
      rate:Math.round(shownRate(s)*bonus.xp*1000000)/1000000,
      nurture:bonus.nurture
    };
  }
  function elapsed(run,now){
    if(!run)return 0;
    const live=run.since===null?0:Math.max(0,now-run.since);
    return Math.min(run.limit,run.elapsed+live);
  }
  const done = (c,id) => c.records.some(row=>row?.system==='quiet'&&row.id===id);
  function start(s,q,cmd,now,kind){
    fail(!q[kind],'已有进行中的'+(kind==='practice'?'练习':'闭关'));
    fail(keyOf(cmd.id)&&!done(s.cultivation,cmd.id)&&q.practice?.id!==cmd.id&&q.retreat?.id!==cmd.id,'请重新开始计时');
    const timing=kind==='retreat'?'down':cmd.timing;
    const target=kind==='retreat'?cmd.hours*hour:timing==='up'?day:cmd.minutes*minute;
    fail(kind==='retreat'?hours.includes(cmd.hours):Object.hasOwn(modes,cmd.mode)&&
      (timing==='up'||timing==='down'&&integer(cmd.minutes,1,1440)),'请选择有效的修行时长');
    q[kind]={id:cmd.id,mode:kind==='practice'?cmd.mode:'retreat',timing,start:now,since:now,
      elapsed:0,limit:target,...snapshot(s)};
  }
  const reward=(kind,duration,rate)=>Math.round((kind==='practice'?duration/minute:duration/hour*2)*rate*units);
  function settle(s,q,cmd,now,kind){
    const c=s.cultivation,run=q[kind];
    if(!run||run.id!==cmd.id||done(c,cmd.id))return false;
    const available=elapsed(run,now);
    const duration=kind==='practice'&&cmd.duration!==undefined?cmd.duration:available;
    fail(integer(duration,0,available),'结算时长超出有效计时');
    if(duration===0){
      q[kind]=null;
      return true;
    }
    // Preserve the scheduled finish even when the app next opens much later.
    const end=run.since===null?run.stopped:Math.max(run.start,run.since,Math.min(now,run.since+(run.limit-run.elapsed)));
    const gain=reward(kind,duration,run.rate);
    const balance=q.remainder+gain;
    c.xp+=Math.floor(balance/units);
    q.remainder=balance%units;
    const progress=Math.round(duration/(kind==='practice'?20*minute:10*hour)*run.nurture*units);
    const additions=[];
    if(run.roots.length){
      for(const {id,first} of run.roots){
        const root=s.collection[id];
        if(!root||root.first!==first||root.purity>=100)continue;
        const prior=q.nurture[id]?.first===first?q.nurture[id].carry:0;
        const contribution=Math.round(progress/run.roots.length);
        const filled=prior+contribution;
        const increase=Math.min(100-root.purity,Math.floor(filled/units));
        const credited=Math.min(contribution,Math.max(0,(100-root.purity)*units-prior));
        root.purity+=increase;
        root.peak=Math.max(root.peak,root.purity);
        q.nurture[id]={first,carry:root.purity===100?0:filled%units};
        if(credited)additions.push({id,points:credited/units});
      }
    }
    c.records.push({system:'quiet',id:run.id,kind,mode:run.mode,start:run.start,end,
      date:dayKey(end),duration,rate:run.rate,gain,early:kind==='retreat'&&duration<run.limit,
      roots:run.roots.map(root=>root.id),nurture:additions});
    q[kind]=null;
    return true;
  }
  function transition(s,cmd,now=Date.now()){
    fail(integer(now,1,8640000000000000),'系统时间无效');
    const n=structuredClone(s),c=n.cultivation,q=c.quiet=view(c);
    const run=q.practice;
    switch(cmd.type){
      case 'begin-practice': start(n,q,cmd,now,'practice');break;
      case 'begin-retreat': start(n,q,cmd,now,'retreat');break;
      case 'pause':
        if(!run||run.id!==cmd.id||run.since===null)return s;
        run.elapsed=elapsed(run,now);run.since=null;run.stopped=Math.max(run.start,now);break;
      case 'resume':
        if(!run||run.id!==cmd.id||run.since!==null||run.elapsed>=run.limit)return s;
        run.since=Math.max(run.stopped,now);delete run.stopped;break;
      case 'finish-practice':
        if(!settle(n,q,cmd,now,'practice'))return s;
        break;
      case 'finish-retreat':
        if(!settle(n,q,cmd,now,'retreat'))return s;
        break;
      case 'advance': {
        const next=levels[q.level+1];
        if(!next||cmd.level!==q.level)return s;
        fail(xp(c)>=next.xp,'累计修为尚未达到突破条件');
        q.level++;
        c.realm=next.name;
        q.milestones.push({level:q.level,at:now});
        break;
      }
      default: throw Error('未知修行操作');
    }
    for(const [id,entry] of Object.entries(q.nurture))
      if(n.collection[id]?.first!==entry.first)delete q.nurture[id];
    n.meta.revision++;
    return n;
  }
  function validate(c){
    const q=c.quiet;
    const rows=c.records.filter(row=>row?.system==='quiet');
    const dateOK=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value);
    const modeOK=mode=>typeof mode==='string'&&Object.hasOwn(modes,mode);
    const rateOK=value=>Number.isFinite(value)&&value>0&&value<=100;
    fail(new Set(rows.map(r=>r.id)).size===rows.length);
    for(const r of rows){
      fail(keyOf(r.id)&&integer(r.start)&&integer(r.end,r.start)&&dateOK(r.date)&&integer(r.duration,1,day)&&
        rateOK(r.rate)&&integer(r.gain)&&r.gain===reward(r.kind,r.duration,r.rate)&&
        typeof r.early==='boolean'&&LingRules.validGroup(r.roots)&&Array.isArray(r.nurture)&&r.nurture.every(x=>
          x&&LingRules.ids.includes(x.id)&&Number.isFinite(x.points)&&x.points>=0&&x.points<=100)&&
        (r.kind==='practice'&&modeOK(r.mode)||r.kind==='retreat'&&r.mode==='retreat'));
    }
    if(q===undefined){fail(!rows.length);return}
    fail(q&&q.version===1&&integer(q.level,0,levels.length-1)&&integer(q.remainder,0,units-1)&&
      Array.isArray(q.milestones)&&q.nurture&&typeof q.nurture==='object'&&!Array.isArray(q.nurture));
    fail(new Set(q.milestones.map(x=>x?.level)).size===q.milestones.length);
    for(const x of q.milestones)fail(x&&integer(x.level,1,q.level)&&integer(x.at,1));
    for(const [id,x] of Object.entries(q.nurture))
      fail(LingRules.ids.includes(id)&&x&&integer(x.first)&&integer(x.carry,0,units-1));
    for(const kind of ['practice','retreat']){
      const run=q[kind];
      if(run===null)continue;
      fail(run&&keyOf(run.id)&&!done(c,run.id)&&integer(run.start,1)&&integer(run.limit,minute,day)&&
        integer(run.elapsed,0,run.limit)&&(integer(run.since,run.start)||run.since===null&&integer(run.stopped,run.start))&&
        rateOK(run.rate)&&rateOK(run.nurture)&&Array.isArray(run.roots)&&run.roots.every(x=>x&&integer(x.first))&&
        LingRules.validGroup(run.roots.map(x=>x.id)));
      if(kind==='retreat')fail(run.mode==='retreat'&&run.timing==='down'&&hours.includes(run.limit/hour)&&run.since===run.start&&run.elapsed===0);
      else fail(modeOK(run.mode)&&(run.timing==='up'&&run.limit===day||run.timing==='down'&&run.limit%minute===0));
    }
    fail(!q.practice||!q.retreat||q.practice.id!==q.retreat.id);
  }
  const records=c=>c.records.filter(row=>row?.system==='quiet');
  function summary(rows){
    const practice=rows.filter(r=>r.kind==='practice');
    return {days:new Set(practice.map(r=>r.date)).size,actual:practice.reduce((n,r)=>n+r.duration,0),
      virtual:rows.filter(r=>r.kind==='retreat').reduce((n,r)=>n+r.duration,0),
      gain:rows.reduce((n,r)=>n+r.gain,0)/units};
  }
  function merge(a,b,out){
    if(!a.quiet&&!b.quiet)return;
    const first=view(a),second=view(b);
    const q=out.quiet=structuredClone(a.quiet||b.quiet);
    const highest=Math.max(first.level,second.level);
    q.level=highest;
    if(highest>0)out.realm=levels[highest].name;
    // Legacy points survive. Count each settled session once when archives diverge.
    const total=c=>records(c).reduce((sum,row)=>sum+row.gain,0);
    const legacy=Math.max(0,Math.round(xp(a)*units)-total(a),Math.round(xp(b)*units)-total(b));
    const points=legacy+total(out);
    out.xp=Math.floor(points/units);
    q.remainder=points%units;
    q.milestones=[...new Map([...second.milestones,...first.milestones].map(m=>[m.level,m])).values()].sort((x,y)=>x.level-y.level);
    // A full restore can resume a foreign timer. A merge keeps local clocks.
    q.practice=first.practice;
    q.retreat=first.retreat;
    for(const [id,n] of Object.entries(second.nurture)){
      const old=q.nurture[id];
      if(!old||old.first===n.first&&old.carry<n.carry)q.nurture[id]=structuredClone(n);
    }
    for(const kind of ['practice','retreat'])if(q[kind]&&done(out,q[kind].id))q[kind]=null;
  }
  return {modes,hours,stages,gates,levels,sounds,minute,hour,day,units,view,xp,dayKey,shownRate,snapshot,reward,
    elapsed,transition,validate,records,summary,merge};
})();
