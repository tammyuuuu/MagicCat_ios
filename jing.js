(() => {
  'use strict';
  const Q=QuietRules, R=LingRules, scene=document.getElementById('quietScene');
  const notice=document.getElementById('quietNotice');
  const phaseFiles=['metal','wood','water','fire','earth','ice','thunder','wind','blaze','moon','sun','light','dark','space','time','chaos'];
  const views=['home','practice','timer','retreat','realm','journal'];
  const icons={practice:0,realm:1,journal:2,sit:3,mind:4,stand:5,breath:6,retreat:7,incense:8};
  const vessel=key=>`<span aria-hidden="true" class="vessel" style="background-position:${icons[key]%3*50}% ${Math.floor(icons[key]/3)*50}%"></span>`;
  function orbit(){
    const spokes=Array.from({length:48},(_,i)=>`<path transform="rotate(${7.5*i} 150 150)" d="M150 13v${i%4?4:10}"/>`).join('');
    const stars=Array.from({length:12},(_,i)=>`<path transform="rotate(${30*i} 150 150)" d="M150 3l3 6-3 6-3-6Z" fill="currentColor"/>`).join('');
    return `<svg aria-hidden="true" class="orbit" viewBox="0 0 300 300" fill="none" stroke="currentColor" stroke-width=".8">
      <circle cx="150" cy="150" r="141"/><circle cx="150" cy="150" r="130" opacity=".75"/>
      <circle cx="150" cy="150" r="126" stroke-dasharray="1.6 5"/>${spokes}${stars}</svg>`;
  }
  const format=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
  const f=n=>format.format(n);
  const exact=n=>Number(n.toFixed(3));
  const route=()=>views.includes(location.hash.slice(1))?location.hash.slice(1):'home';
  const q=()=>Q.view(player.cultivation);
  const total=()=>Q.xp(player.cultivation);
  const stage=()=>Q.levels[q().level];
  const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const audio={context:null,source:null,gain:null,media:null};
  let player,busy=false,timer,noticeTimer,immersive=false,review=null;
  let mode='sit',timing='down',minutes=20,hours=3,track='wind';
  let month=new Date(Date.now()),selectedDate=Q.dayKey(Date.now()),journalTab='calendar';
  const icon=file=>`<img alt="" src="图片/灵境/灵相/${file}.webp">`;
  function button(action,text,css='',value=''){
    return `<button type="button" class="${css}" data-action="${action}" data-value="${value}">${text}</button>`;
  }
  function notify(message){
    notice.textContent=message;notice.hidden=false;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.hidden=true,4500);
  }
  function go(view){
    if(route()===view)return;
    notice.hidden=true;
    if(route()==='home'||route()==='practice'&&['retreat','timer'].includes(view))history.pushState({quiet:true},'',view==='home'?location.pathname:'#'+view);
    else history.replaceState(history.state,'',view==='home'?location.pathname:'#'+view);
    render(true);
  }
  function back(){
    if(history.state?.quiet&&route()!=='home')history.back();
    else go('home');
  }
  function section(title){
    return `<header class="quiet-heading">${button('back','‹ 返回','quiet-back')}<h1>${title}</h1></header>`;
  }
  const ratio=(a,b)=>b>0?Math.max(0,Math.min(1,a/b)):1;
  function progress(){
    const next=Q.levels[q().level+1];
    return `<div class="quiet-progress"><div><span>累计修为</span><strong>${f(total())}${next?total()>=next.xp?' · 可突破':' / '+f(next.xp):''}</strong></div>
      <progress aria-label="距离下一次突破" max="1" value="${ratio(total(),next?.xp||0)}"></progress></div>`;
  }
  function rootArt(){
    return `<div class="quiet-auras${player.equipped.length?'':' empty'}" aria-hidden="true">${player.equipped.length?player.equipped.map(root=>icon(phaseFiles[R.catalog[root].i])).join(''):vessel('incense')}</div>`;
  }
  function home(){
    const stats=Q.summary(Q.records(player.cultivation));
    const links=[['practice','修行台','practice'],['realm','问道台','realm'],['journal','修行录','journal']];
    const running=q().practice||q().retreat;
    return `<section class="quiet-home"><div class="quiet-hero" aria-hidden="true">${orbit()}${rootArt()}</div>
      <h1>${stage().name}</h1>
      <div class="quiet-card quiet-home-stats">${progress()}<dl class="quiet-stats">
      <div><dt>灵根</dt><dd>${player.equipped.length?R.title(player.equipped):'尚未装备'}</dd></div>
      <div><dt>综合倍率</dt><dd>${Q.shownRate(player).toFixed(2)}×</dd></div>
      <div><dt>累计修行</dt><dd>${stats.days} 天</dd></div></dl></div>
      ${running?button('go',q().practice?'继续真实练习　›':'查看闭关进度　›','quiet-running',q().practice?'timer':'retreat'):''}
      <div class="quiet-doors">${links.map(([view,label,img])=>button('go',vessel(img)+label,'quiet-door',view)).join('')}</div></section>`;
  }
  function choice(action,value,label,active,img=''){
    return `<button type="button" class="quiet-choice" data-action="${action}" data-value="${value}"
      aria-pressed="${active}">${img?vessel(img):''}${label}</button>`;
  }
  function retreatLink(){
    const label=q().retreat?'查看闭关进度':'闭关修炼';
    return button('go',vessel('retreat')+'<span>'+label+'<small>按真实时间推进 · 独立结算</small></span>','quiet-retreat-link','retreat');
  }
  function practice(){
    if(q().practice)return section('修行台')+`<div class="quiet-active">${vessel(q().practice.mode)}
      <h2>${Q.modes[q().practice.mode]} · ${Q.elapsed(q().practice,Date.now())>=q().practice.limit?'待结算':q().practice.since===null?'已暂停':'进行中'}</h2>
      ${button('go','返回计时','quiet-primary','timer')}</div>${retreatLink()}`;
    const labels={sit:'安住身心',mind:'专注当下',stand:'稳身定息',breath:'舒缓呼吸'};
    return section('修行台')+`<div class="quiet-mode-grid">
      ${Object.entries(Q.modes).map(([key,label])=>choice('mode',key,label+'<small>'+labels[key]+'</small>',key===mode,key)).join('')}
      </div><div class="quiet-card quiet-form">
      <div class="quiet-options" aria-label="计时方式">${choice('timing','down','倒计时',timing==='down')}${choice('timing','up','正计时',timing==='up')}</div>
      ${timing==='down'?'<label class="quiet-field">练习时长（分钟）<input id="quietMinutes" type="number" inputmode="numeric" min="1" max="1440" value="'+minutes+'"></label>':'<p>正计时最长 24 小时，可随时结束。</p>'}
      ${button('begin-practice','开始'+Q.modes[mode],'quiet-primary')}
      </div>${retreatLink()}
      <details class="quiet-guide"><summary>修为与蕴养规则</summary>
        <p>练习每分钟获得 1 点基础修为，闭关每小时获得 2 点，均乘以开始时的倍率。未装备灵根时按 1 倍计算。</p>
        <p>每练习 20 分钟或闭关 10 小时积累 1 点纯度，由开始时的灵根平分。零头自动累计，满 1 点后同步到白虎。</p>
      </details>`;
  }
  function clock(ms,ceil=false){
    const t=Math.max(0,(ceil?Math.ceil:Math.floor)(ms/1000));
    const hours=Math.floor(t/3600), mins=Math.floor(t/60)%60, seconds=t%60;
    return (hours?String(hours).padStart(2,'0')+':':'')+String(mins).padStart(2,'0')+':'+String(seconds).padStart(2,'0');
  }
  function soundOptions(){
    return Q.sounds.filter(s=>s.stage<=stage().stage).map(s=>`<option value="${s.id}" ${s.id===track?'selected':''}>${s.name}</option>`).join('');
  }
  function timerView(){
    const run=q().practice;
    if(!run)return practice();
    return section(Q.modes[run.mode]+'修行')+`<section class="quiet-clock-area">
      <div class="quiet-clock-ring">${orbit()}<strong id="quietTime" role="timer"></strong><span id="quietTimeState"></span></div>
      <div class="quiet-timer-controls">${button('review','结束','quiet-secondary')}
      ${button(run.since===null?'resume':'pause',run.since===null?'继续':'暂停','quiet-primary','')}
      ${button('immersive',immersive?'退出沉浸':'沉浸','quiet-secondary')}</div>
      <div class="quiet-card quiet-sound">
        <label for="quietTrack">环境音</label><select id="quietTrack">${soundOptions()}</select>
        ${button('audio',audio.source?'关闭':'开启','quiet-secondary')}
      </div>
      <p class="quiet-quiet-text">按时钟恢复进度，结束时可核对实际练习时长。</p>
    </section>`;
  }
  function retreat(){
    const run=q().retreat,rate=Q.snapshot(player).rate;
    return section('闭关修炼')+`<div class="quiet-retreat-art" aria-hidden="true"><i></i></div>
      <section class="quiet-card quiet-retreat">
        ${run?`<p class="quiet-eyebrow">${run.limit/Q.hour} 小时闭关 · ${exact(run.rate)}×</p>
         <strong id="quietTime" role="timer"></strong><p id="quietTimeState"></p>
         ${button('exit-retreat','提前出关','quiet-primary')}`:
        `<h2>选择闭关时长</h2><div class="quiet-options quiet-hours">${Q.hours.map(h=>choice('hours',h,h+' 时',h===hours)).join('')}</div>
        <p class="quiet-projection">预计修为 <strong>+${exact(Q.reward("retreat",hours*Q.hour,rate)/Q.units)}</strong></p>
        <p>${player.equipped.length?'灵根蕴养上限　+'+f(hours/10)+' 点 · 装备灵根均分':'当前未装备灵根，仍可积累修为。'}</p>
        ${button('begin-retreat','开始闭关','quiet-primary')}`}
        <p class="quiet-quiet-text">退出应用后仍按时钟推进，最长结算所选时长。虚拟闭关单独统计。</p></section>`;
  }
  function realm(){
    const level=q().level,next=Q.levels[level+1];
    const hints=['松风环境音','解锁细雨环境音','鎏金法环','解锁夜潮环境音','紫微光环','青光法环','双仪月轮','解锁星息环境音','金雷法环','晨星法环'];
    return section('问道台')+`<section class="quiet-card quiet-realm">
      <div class="quiet-pulse" aria-hidden="true">${orbit()}${vessel('realm')}</div><p class="quiet-eyebrow">当前境界</p><h2>${stage().name}</h2>${progress()}
      ${next?`<p>下一境界　${next.name}</p><p>累计修为达到 ${f(next.xp)} 即可突破。</p>
      ${total()>=next.xp?button('advance','开启突破仪式','quiet-primary'):'<p class="quiet-quiet-text">当前修为未达到门槛</p>'}`:'<p>已圆满飞升，修行仍可继续。</p>'}</section>
      <div class="quiet-steps">${Q.stages.map((name,i)=>`<details class="quiet-card" ${i===stage().stage?'open':''}>
        <summary><span>${name}</span><small>${f(Q.gates[i])} 修为 · ${i<=stage().stage?'已解锁':'待达成'}</small></summary>
        <p>${hints[i]}</p><ol>${Q.levels.filter(item=>item.stage===i).map(item=>'<li>'+item.name+' <span>'+f(item.xp)+'</span></li>').join('')}</ol></details>`).join('')}</div>`;
  }
  function calendar(rows){
    const year=month.getFullYear(),m=month.getMonth(),first=new Date(year,m,1);
    const days=new Date(year,m+1,0).getDate(),offset=(first.getDay()+6)%7;
    const now=new Date(Date.now()), day=now.getDay()||7, monday=new Date(now.getFullYear(),now.getMonth(),now.getDate()-day+1);
    const sunday=new Date(monday.getFullYear(),monday.getMonth(),monday.getDate()+6);
    const monthRows=rows.filter(r=>r.date.startsWith(Q.dayKey(first).slice(0,7)));
    const weekRows=rows.filter(r=>r.date>=Q.dayKey(monday)&&r.date<=Q.dayKey(sunday));
    const monthly=Q.summary(monthRows),weekly=Q.summary(weekRows);
    return `<div class="quiet-month">${button('month','‹','quiet-secondary','-1')}<strong>${year} 年 ${m+1} 月</strong>${button('month','›','quiet-secondary','1')}</div>
      <div class="quiet-calendar">${[...'一二三四五六日'].map(value=>'<span>'+value+'</span>').join('')}${'<i></i>'.repeat(offset)}
      ${Array.from({length:days},(_,i)=>{
        const date=Q.dayKey(new Date(year,m,i+1));
        const practiced=monthRows.some(r=>r.date===date&&r.kind==='practice');
        const secluded=monthRows.some(r=>r.date===date&&r.kind==='retreat');
        return `<button type="button" data-action="date" data-value="${date}" aria-pressed="${date===selectedDate}" aria-label="${date}${practiced?' 有练习':''}${secluded?' 有闭关':''}">${i+1}<small>${practiced?'●':''}${secluded?'◇':''}</small></button>`;
      }).join('')}</div><p class="quiet-quiet-text">● 真实练习　◇ 虚拟闭关</p>
      <p>本周练习率　${weekly.days} / 7 · ${Math.round(100*weekly.days/7)}%</p>
      <p>本月练习率　${monthly.days} / ${days} · ${Math.round(100*monthly.days/days)}%</p>
      ${recordList(monthRows.filter(r=>r.date===selectedDate),selectedDate)}`;
  }
  function recordList(rows,title){
    return `<h2>${title}</h2>${rows.length?rows.slice().sort((a,b)=>b.end-a.end).map(r=>
      `<div class="quiet-record"><strong>${r.kind==='retreat'?'虚拟闭关':Q.modes[r.mode]+'练习'}${r.early?' · 提前出关':''}</strong>
      <span>${r.date} · ${new Date(r.start).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}–${new Date(r.end).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</span>
      <span>${f(r.duration/(r.kind==='retreat'?Q.hour:Q.minute))}${r.kind==='retreat'?' 小时':' 分钟'} · ${exact(r.rate)}× · 修为 +${exact(r.gain/Q.units)}</span>
      ${r.nurture.length?'<span>蕴养 '+r.nurture.map(x=>x.id+' +'+exact(x.points)).join('、')+'</span>':''}</div>`).join(''):'<p class="quiet-quiet-text">暂无记录</p>'}`;
  }
  function journal(){
    const rows=Q.records(player.cultivation),stats=Q.summary(rows);
    return section('修行录')+`<div class="quiet-card quiet-journal">
      <dl class="quiet-stats"><div><dt>实际练习</dt><dd>${stats.days} 天</dd></div>
      <div><dt>真实时长</dt><dd>${f(stats.actual/Q.minute)} 分</dd></div><div><dt>虚拟闭关</dt><dd>${f(stats.virtual/Q.hour)} 时</dd></div></dl>
      <div class="quiet-options">${[['calendar','日历'],['records','记录'],['levels','历程']].map(([id,label])=>choice('journal',id,label,journalTab===id)).join('')}</div>
      ${journalTab==='calendar'?calendar(rows):journalTab==='records'?recordList(rows,'全部修行记录'):
      q().milestones.length?q().milestones.slice().reverse().map(m=>'<p class="quiet-record">'+Q.levels[m.level].name+' · '+Q.dayKey(m.at)+'</p>').join(''):'<p class="quiet-quiet-text">完成首次突破后，境界历程将在此显示。</p>'}</div>`;
  }
  function render(scroll=false){
    if(!player)return;
    const view=route();
    if(view!=='timer'||!q().practice){
      immersive=false;
      if(audio.source)stopSound();
    }
    document.body.classList.toggle('quiet-immersed',view==='timer'&&immersive);
    document.body.dataset.room=view;
    document.body.dataset.realm=String(stage().stage);
    const pages={home,practice,timer:timerView,retreat,realm,journal};
    scene.innerHTML=pages[view]();
    if(scroll)scrollTo(0,0);
    MagicVisit.record();
    tick();
  }
  async function commit(cmd,next,breakthrough=false){
    if(busy)return;
    busy=true;
    try{
      player=await MagicStore.cultivate(cmd);
      if(next==='journal'){
        const latest=Q.records(player.cultivation).at(-1);
        if(latest){
          selectedDate=latest.date;month=new Date(selectedDate+'T12:00:00');journalTab='calendar';
        }
      }
      if(next&&route()!==next)go(next);
      else render();
      if(breakthrough){
        scene.classList.remove('quiet-breakthrough');
        requestAnimationFrame(()=>scene.classList.add('quiet-breakthrough'));
        notify('已突破至'+stage().name);
      }
    }catch(error){notify(error.message)}
    finally{busy=false}
  }
  function tick(){
    if(!player||document.hidden)return;
    const now=Date.now(),r=q().retreat;
    if(r&&Q.elapsed(r,now)>=r.limit&&!busy){
      commit({type:'finish-retreat',id:r.id}).then(()=>{if(!q().retreat)notify('闭关已结算 · 见修行录')});
      return;
    }
    const run=route()==='timer'?q().practice:route()==='retreat'?r:null;
    const display=document.getElementById('quietTime');
    if(!run||!display)return;
    const passed=Q.elapsed(run,now),finished=passed>=run.limit;
    if(finished&&run.mode!=='retreat'){
      const pause=scene.querySelector('[data-action=pause],[data-action=resume]');
      if(pause){
        pause.remove();
        const finish=scene.querySelector('[data-action=review]');
        finish.textContent='确认结算';finish.className='quiet-primary';
      }
      if(audio.source)stopSound();
    }
    const text=clock(run.timing==='up'?passed:run.limit-passed,run.timing==='down');
    if(display.textContent!==text)display.textContent=text;
    const label=finished?'计时完成 · 请核对后结束':run.since===null?'已暂停':run.mode==='retreat'?'闭关中':'修行中';
    const status=document.getElementById('quietTimeState');
    if(status.textContent!==label)status.textContent=label;
  }
  async function refresh(){
    if(!player||busy)return;
    try{
      const before=player,updated=await MagicStore.read();
      if(!busy&&before===player&&updated.meta.revision!==player.meta.revision){player=updated;render()}
      tick();
    }catch(error){notify(error.message)}
  }
  function stopSound(){
    if(audio.media){
      audio.media.pause();
      URL.revokeObjectURL(audio.media.src);
      audio.media=null;audio.source=null;
    }else if(audio.source){
      audio.source.stop();audio.source.disconnect();audio.gain.disconnect();audio.source=null;
    }
    const switcher=scene.querySelector('[data-action=audio]');if(switcher)switcher.textContent='开启';
    audio.context?.suspend().catch(()=>{});
  }
  function soundSamples(samples,rate){
    const n=samples.length;
    let filtered=0;
    for(let i=0;i<n;i++){
      const white=Math.random()*2-1;
      filtered=filtered*.974+white*.026;
      const wave=(1-Math.cos(2*Math.PI*i/n))/2;
      samples[i]=track==='rain'?white*.085:track==='tide'?filtered*(.35+.52*wave):track==='sky'?filtered*.38+Math.sin(i/rate*Math.PI*2*110)*.015:filtered*.55;
    }
  }
  // Media-only browsers can play the same generated loop as a local PCM WAV.
  function waveFile(){
    const hz=22050,n=hz*4,bytes=new ArrayBuffer(44+n*2),view=new DataView(bytes);
    const tag=(p,t)=>[...t].forEach((v,i)=>view.setUint8(p+i,v.charCodeAt(0)));
    tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data');
    for(const [pos,val] of [[4,36+2*n],[16,16],[24,hz],[28,hz*2],[40,2*n]])view.setUint32(pos,val,true);
    for(const [pos,val] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(pos,val,true);
    const samples=new Float32Array(n);
    soundSamples(samples,hz);
    samples.forEach((v,i)=>view.setInt16(44+i*2,Math.round(v*15400),true));
    return new Blob([bytes],{type:'audio/wav'});
  }
  async function startSound(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context){
      const media=new Audio();
      if(!media.canPlayType('audio/wav'))throw Error('当前浏览器不支持环境音');
      media.src=URL.createObjectURL(waveFile());media.loop=true;
      audio.source=audio.media=media;
      try{await media.play()}catch{throw Error('当前浏览器无法播放环境音')}
      return;
    }
    audio.context??=new Context();
    const ctx=audio.context,buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
    soundSamples(buffer.getChannelData(0),ctx.sampleRate);
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=true;gain.gain.value=.47;
    source.connect(gain).connect(ctx.destination);source.start();
    audio.source=source;audio.gain=gain;
    await ctx.resume();
  }
  function ritual(next,level){
    const dialog=document.createElement('dialog');
    dialog.className='quiet-dialog quiet-ritual';
    dialog.innerHTML=`<form method="dialog"><div class="quiet-pulse">${orbit()}${vessel('practice')}</div>
      <h2>${stage().name} → ${next.name}</h2><p>修为 ${f(total())} / ${f(next.xp)} · 突破后保留全部修为</p>
      <div class="quiet-options"><button value="cancel">稍后</button><button value="advance">凝神突破</button></div></form>`;
    document.body.append(dialog);
    dialog.addEventListener('close',()=>{
      dialog.remove();
      if(dialog.returnValue==='advance')commit({type:'advance',level},undefined,true);
    },{once:true});
    dialog.showModal();
  }
  function reviewPractice(){
    const run=q().practice;
    if(!run||review)return;
    const duration=Q.elapsed(run,Date.now());
    const dialog=document.createElement('dialog');
    dialog.className='quiet-dialog';
    dialog.innerHTML=`<form method="dialog"><h2>确认练习时长</h2><p>已计时 ${clock(duration)}。请按实际练习时间结算。</p>
      <label>计入秒数 <input type="number" min="0" max="${Math.floor(duration/1000)}" step="1" value="${Math.floor(duration/1000)}" required></label>
      <div class="quiet-options"><button value="cancel" formnovalidate>继续练习</button><button value="settle">确认结束</button></div></form>`;
    document.body.append(dialog);review=dialog;
    dialog.addEventListener('close',()=>{
      const field=dialog.querySelector('input');
      const counted=Number(field.value)*1000;
      const accepted=dialog.returnValue==='settle'&&field.checkValidity();
      dialog.remove();review=null;
      if(accepted){stopSound();commit({type:'finish-practice',id:run.id,duration:counted},'journal')}
    },{once:true});
    dialog.showModal();
  }
  scene.addEventListener('input',event=>{
    if(event.target.id==='quietMinutes')minutes=Number(event.target.value);
  });
  scene.addEventListener('change',async event=>{
    if(event.target.id==='quietTrack'){
      track=event.target.value;
      if(audio.source)try{stopSound();await startSound();render()}catch(error){stopSound();notify(error.message)}
    }

  });
  scene.addEventListener('click',async event=>{
    const control=event.target.closest('[data-action]');
    if(!control||busy||!player)return;
    const {action,value}=control.dataset;
    switch(action){
      case 'back': back();break;
      case 'go': go(value);break;
      case 'mode': mode=value;render();break;
      case 'timing': timing=value;render();break;
      case 'hours': hours=Number(value);render();break;
      case 'begin-practice':
        if(timing==='down')minutes=Number(document.getElementById('quietMinutes').value);
        await commit({type:'begin-practice',id:id(),mode,timing,minutes},'timer');break;
      case 'begin-retreat':
        await commit({type:'begin-retreat',id:id(),hours},'retreat');break;
      case 'pause': case 'resume':
        if(q().practice)await commit({type:action,id:q().practice.id});
        break;
      case 'review': reviewPractice();break;
      case 'exit-retreat':
        if(q().retreat&&confirm('确定提前出关并按有效时间结算？'))await commit({type:'finish-retreat',id:q().retreat.id},'journal');
        break;
      case 'advance': {
        const next=Q.levels[q().level+1];
        if(next)ritual(next,q().level);
        break;
      }
      case 'immersive': immersive=!immersive;render();break;
      case 'audio':
        if(audio.source)stopSound();
        else try{await startSound()}catch(error){stopSound();notify(error.message)}
        render();break;
      case 'journal': journalTab=value;render();break;
      case 'date': selectedDate=value;render();break;
      case 'month': month=new Date(month.getFullYear(),month.getMonth()+Number(value),1);selectedDate=Q.dayKey(month.getTime());render();break;
    }
    if(route()!=='timer'&&audio.source)stopSound();
  });
  window.addEventListener('popstate',()=>{if(route()!=='timer')stopSound();render(true)});
  window.addEventListener('pagehide',stopSound);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound();else refresh()});
  async function init(){
    try{
      player=await MagicStore.read();render();
      timer=setInterval(tick,500);
      window.addEventListener('pagehide',event=>{if(!event.persisted)clearInterval(timer)});
    }catch(error){scene.textContent=error.message}
  }
  init();
})();
