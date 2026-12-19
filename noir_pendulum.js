/* 霜白墨羽 · all lengths are in units of the original 941-wide plate.
   Angles are measured from the plumb line, positive to the right. */
(() => {
  // The chain takes the remaining length after the drop. All tips share the same radius.
  function jewel(id, name, meaning, width, drop, link, period, cycles, reach, loop, tip) {
    return {
      id,name,meaning,link,anchor:[470.5,393],image:'图片/霜白墨羽/'+id+'.webp',
      aspect:width/520, drop, chain:527-drop, loop, tip,
      motion:{period,duration:Math.round(period*cycles),reach}
    };
  }
  const pendulums = [
    {id:'quartz',name:'白水晶',meaning:'澄明与觉察',image:'图片/霜白墨羽/quartz.webp',
      anchor:[470.5,393],chain:212,drop:315,loop:.043,tip:.979,aspect:763/2061,
      motion:{period:1810,duration:10800,reach:1.09}},
    jewel('obsidian','黑曜石','守望与边界',204,322,'onyx',2100,5.8,1.02,.054,.981),
    jewel('moonstone','月光石','柔情与直觉',203,314,'pearl',1920,6.1,1.04,.054,.981),
    jewel('vine','银纹水晶','生长与交织',178,335,'twist',1740,6.3,1.08,.054,.982),
    jewel('crescent','月轮','盈亏与新生',239,302,'lunar',1870,6.2,1.06,.049,.980),
    jewel('star','星芒','方向与远行',234,310,'star',1650,6.5,1.09,.049,.983),
    jewel('eclipse','日蚀','隐秘与转折',246,300,'sun',2160,5.6,1.07,.049,.983),
    jewel('orbit','星轨','相遇与周期',258,316,'orbit',2010,6.1,1.05,.049,.982),
    jewel('feather','墨羽','自在与灵感',183,346,'leaf',1570,6.9,1.1,.052,.983),
    jewel('dew','银滴','流动与释怀',177,324,'tear',1790,6.2,1.07,.052,.982),
    jewel('key','秘钥','探寻与开启',211,340,'square',1960,5.9,1.03,.052,.982),
    jewel('frost','霜花','纯净与独特',267,307,'snow',1700,6.6,1.06,.052,.982)
  ];
  const letter = i => String.fromCharCode(65+i);
  function makeArc(id,name,labels,span,glyphs) {
    return {id,name,span,gap:54,ticks:labels.map((label,i)=>({
      label,position:2*i/(labels.length-1)-1,glyph:glyphs[i] || id
    }))};
  }
  const scales = [
    makeArc('ternary','是非弧',['否','未定','是'],278,['moon','star','sun']),
    makeArc('direction','方向弧',['停止','等待','转向','前进'],276,[]),
    makeArc('degree','程度弧',['很低','较低','中等','较高','很高'],292,[]),
    makeArc('time','时间弧',['近期','中期','远期','未定'],274,[]),
    makeArc('choice','选择弧',['A','B','C','D'],270,[]),
    makeArc('number','数字弧',Array.from('0123456789'),306,[])
  ];
  const customArc = labels => makeArc('custom','自定义弧',labels,labels.length===2?195:294,[]);
  const prefKey = 'magiccat_noir_selection_v1';
  function validOptions(values) {
    return Array.isArray(values) && values.length>=2 && values.length<=8 &&
      values.every(v=>typeof v==='string' && v.trim() && Array.from(v).length<=12) &&
      new Set(values.map(v=>v.trim())).size===values.length;
  }
  function preferences() {
    try {return JSON.parse(localStorage.getItem(prefKey)) || {}} catch {return {}}
  }
  const saved = preferences();
  let custom = validOptions(saved.options) ? customArc(saved.options) : null;
  let pendulum = null;
  let scale = null;
  const historyPrefix = 'magiccat_noir_history_v1:';
  const unsaved = new Map();
  const isNoir = () => document.body.dataset.theme === 'noir';
  const themes = document.getElementById('themeSheet');
  const room = document.createElement('main');
  room.id = 'noirPendulum';
  room.setAttribute('aria-label','霜白墨羽');
  room.innerHTML = `
    <svg class="np-sky" aria-hidden="true"></svg>
    <div class="np-question">
      <textarea rows="1" maxlength="120" aria-label="问题（选填）" placeholder="请输入你的问题……" enterkeyhint="done"></textarea>
      <span class="np-answer" role="status" aria-live="polite" hidden></span>
    </div>
    <div class="np-actions">
      <button type="button" class="np-choose" aria-label="选择灵摆" aria-haspopup="dialog"></button>
      <button type="button" class="np-start">启动灵摆</button>
      <button type="button" class="np-log" aria-label="历史记录" aria-haspopup="dialog"></button>
    </div>
    <dialog aria-labelledby="npHeading">
      <button type="button" class="np-close" aria-label="关闭">×</button>
      <h2 id="npHeading" tabindex="-1" autofocus></h2>
      <div class="np-tabs"></div><div class="np-pages"></div>
      <div class="np-foot"></div>
    </dialog>`;
  const find = s => room.querySelector(s);
  const sky = find('.np-sky'), question = find('.np-question'), start = find('.np-start');
  const questionInput = find('.np-question textarea'), answer = find('.np-answer');
  const panel = find('dialog'), pages = find('.np-pages');
  const W = 941, mid = W/2;
  let wand, maxAngle, angle = 0, frame, run, result = null;
  const rad = Math.PI / 180;
  const repeat = (count, fn) => Array.from({length: count}, (_, i) => fn(i)).join('');
  const star = (x, y, size) => `<use href="#npStar" transform="translate(${x} ${y}) scale(${size/20})"/>`;
  const defs = `<defs>
    <image id="npPaper" href="图片/霜白墨羽/observatory.webp" width="941" height="1672"/>
    <g id="npStar" stroke="#111" stroke-width="1.35" fill="#fff">
      <path d="M-12-12 0-4 12-12 4 0 12 12 0 4-12 12-4 0Z"/>
      <path d="M0-26 4-4 20 0 4 4 0 26-4 4-20 0-4-4Z"/>
      <path d="M0-26 0 0-4-4 M20 0H0L4-4 M0 26V0L4 4 M-20 0H0L-4 4" fill="#161616"/>
    </g>
    <linearGradient id="npSilver">
      <stop stop-color="#eee"/><stop offset=".23" stop-color="#aaa"/>
      <stop offset=".45" stop-color="white"/><stop offset=".84" stop-color="#fff"/>
      <stop offset="1" stop-color="#999"/>
    </linearGradient>
    <radialGradient id="npHalo">
      <stop stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".85"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <g id="npScroll" fill="none" stroke="#151515" stroke-width="1.7">
      <path d="M0 0 Q26 16 43-4 Q63-30 88-4 C109 16 96 24 91 15 M18 4 Q43 9 43-11 C43-22 34-21 36-15 M49-9 Q67-24 76-5"/>
      <path d="M28 5 Q49 2 46-16 Q39-1 28 5 M56-14 Q82-20 94 2 Q75-15 56-14" fill="#151515"/>
    </g>
  </defs>`;

  // Preserve the arch, moon phases and book illustrations at their native proportions.
  // Only blank paper, mist and the unobstructed part of the pillars grow with height.
  function background(h, head, mist) {
    const slice = (y, end, top, height) => `<svg x="0" y="${top}" width="941" height="${height+.6}"
      viewBox="0 ${y} 941 ${end-y}" preserveAspectRatio="none" overflow="hidden"><use href="#npPaper"/></svg>`;
    return slice(0,95,0,95) + slice(95,226,95,131+head) +
      slice(226,790,226+head,564) + slice(790,980,790+head,190+mist) +
      slice(980,1467,980+head+mist,487) + slice(1467,1540,1467+head+mist,h-1599-head-mist) +
      slice(1540,1672,h-132,132);
  }

  function ornaments(h, nav, plaque, actions, head) {
    const crown = (nav+plaque)*.5 - 7;
    return `<g transform="translate(${mid} 0)">
      ${repeat(2,i=>`<g transform="scale(${i?1:-1} 1)" fill="none" stroke="#191919">
        <path d="M156 ${nav}h73" stroke-width="1.2"/>${star(193,nav,16)}
        <g transform="translate(0 ${crown})">
          <use href="#npScroll"/>
          <path d="M26 2 C136 22 191-30 278 9 Q413 57 427 ${397+head-crown}" stroke-dasharray="34 4 2 6"/>
          <path d="M386 ${225+head-crown}v${138}l-8 53" stroke-dasharray="39 4 3 4"/>
          ${star(386,263+head-crown,19)}
        </g>
        <g transform="translate(0 ${plaque})" stroke-width="2.5">
          <path d="M0-39H259 Q264-27 276-26 Q280-1 308 0 Q280 1 276 26 Q264 27 259 39H0"/>
          <path d="M0-34H256 Q260-24 272-22 Q273-6 293 0 Q273 6 272 22 Q260 24 256 34H0" stroke-width="1.2"/>
          <path d="M302 0h23 M276-3l4 3-4 3-4-3Z" fill="#222"/>
          ${star(302,0,9)}
        </g>
        <g transform="translate(0 ${actions})">
          <path d="M98 0C130-1 152 35 208 0 M101 0C151 5 120-41 157-24 Q174-15 160-15 M115 6Q139 4 141 24" stroke-width="2"/>
          <path d="M110-1Q130-6 141-25Q135-1 110-1M134 5Q154 8 161 22Q150 14 134 5" fill="#191919"/>
          ${star(205,0,7)}${star(274,70,9)}
        </g>
      </g>`)}
      ${star(0,crown,17)}
      ${star(0,actions-115,11)}
      <path stroke="#222" d="M0 ${actions+100}v58"/>${star(0,actions+132,13)}
    </g>`;
  }

  function marker(glyph) {
    if (glyph === 'star') return star(0,0,29);
    const moon = glyph === 'moon';
    return `<g stroke="#161616" stroke-width="1.35">
      ${repeat(moon?12:24,i=>`<path transform="rotate(${i*(moon?30:15)})" d="M0 -17 L-1 -22 0 -${i%2?28:moon?36:49} 1 -22Z" fill="#222" stroke="none"/>`)}
      ${moon ? '<path d="M7-14A16 16 0 1 0 11 11Q-9 8 7-14" fill="#151515"/>' :
        '<circle r="12" fill="#fff"/><circle r="7" fill="#202020"/>'}
    </g>`;
  }

  // Dense or long custom labels use the same letter key as the editor and the journal.
  function indexed(arc) {
    return arc.id==='custom' && arc.ticks.some(t=>Array.from(t.label).length > (arc.ticks.length>5?2:4));
  }
  function escape(text) {
    return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  }
  function symbol(arc,i) {
    const id=arc.id;
    if (id==='direction') return `<g transform="rotate(${[-90,-35,35,90][i]})">
        <path d="M0-26 15 11 0 4-15 11Z" fill="#fff" stroke="#161616" stroke-width="2"/>
        <path d="M0-26 15 11 0 4Z"/></g>`;
    if (id==='degree') {
      const phase = [-14,-7,0,7,14][i];
      return `<circle r="14" fill="#fff" stroke="#222" stroke-width="2"/>
        <path d="M0-14A14 14 0 0 1 0 14 A${Math.abs(phase)} 14 0 0 ${phase>0?1:0} 0-14Z"/>`;
    }
    if (id==='time') return `<g stroke="#171717" stroke-width="2.4">
      <path fill="white" d="M-13-16Q-13-5 0 0Q13 5 13 16H-13Q-13 6 0 0Q13-6 13-16Z"/>
      <path d="M-17-17H17M-17 17H17M-9 14Q0 ${9-i*4} 9 14Z M-6 -9H6L0 -3Z"/></g>`;
    if (id==='choice') return star(0,0,16);
    if (id==='number') return `<path d="M0-17L7 0 0 10-7 0Z"/><circle cy="-23" r="2.8"/>`;
    return `<path d="M0-16 12 0 0 16-12 0Z" fill="#fff" stroke="#161616" stroke-width="2"/>
      <path d="M0-10 6 0 0 10-6 0Z"/>`;
  }
  function compactTick(arc,tick,i) {
    const label = indexed(arc)?letter(i):tick.label;
    const dense = arc.ticks.length>5;
    const chars = Array.from(label);
    const lines = chars.length>(dense?1:2) ? [chars.slice(0,-Math.floor(chars.length/2)).join(''),
      chars.slice(-Math.floor(chars.length/2)).join('')] : [label];
    const width = dense?50:chars.length>1?100:76;
    const height = lines.length>1?76:dense?52:65;
    const dy = 22+height/2;
    const fontSize = lines.length>1?32:chars.length>1?36:dense?38:42;
    const shape = (extra,attrs) => `<rect x="${-width/2-extra}" y="${22-extra}" width="${width+extra*2}"
      height="${height+extra*2}" rx="${dense?24:arc.id==='direction'?7:height/2}" ${attrs}/>`;
    return `<g class="np-bloom">
        <circle r="40" fill="url(#npHalo)"/>
        ${shape(4,'fill="none" stroke="#111" stroke-width="2"')}
        ${star(0,-26,10)}
      </g>
      <path d="M0 0V22" stroke="#222" stroke-width="2"/>
      ${shape(0,'class="np-disc" fill="#fafafa" stroke="#242424" stroke-width="1.7"')}
      ${symbol(arc,i)}
      ${lines.map((line,j)=>`<text y="${dy+fontSize*.35+(j-(lines.length-1)/2)*34}"
        text-anchor="middle" font-size="${fontSize}">${escape(line)}</text>`).join('')}
      ${dense?'':star(0,dy+height/2,6)}`;
  }
  function drawScale(radius,arcData=scale,active=result) {
    const limit = Math.asin(arcData.span/radius)/rad;
    const point = (a,r) => [Math.sin(a*rad)*r,Math.cos(a*rad)*r];
    const arc = r => `M${point(-limit,r)}A${r} ${r} 0 0 0 ${point(limit,r)}`;
    const classic = arcData.id==='ternary';
    const divisions = classic?8:(arcData.ticks.length-1)*2;
    return `<g fill="none" stroke="#191919">
      <path d="${arc(radius)}" stroke-width="2.5"/>
      <path d="${arc(radius-25)}" stroke-width="3" stroke-linecap="round" stroke-dasharray=".1 18"/>
      ${repeat(divisions,i=>{
        const a = limit*(2*i/divisions-1);
        if (arcData.ticks.some(t=>Math.abs(t.position*limit-a)<.1)) return '';
        return star(...point(a,radius),i%2?6:13);
      })}
    </g>${arcData.ticks.map((tick,i)=>{
      const [x,y] = point(tick.position*limit,radius);
      const group = `<g class="np-tick${active===i?' is-lit':''}" transform="translate(${x} ${y})">`;
      if (!classic) return group+compactTick(arcData,tick,i)+'</g>';
      const r = tick.label.length>1?54:41;
      const dy = r+(tick.glyph==='star'?43:29);
      return `${group}
        <g class="np-bloom">
          <circle r="90" fill="url(#npHalo)"/>
          ${repeat(4,k=>star((k%2?1:-1)*(r+7),k<2?dy-31:dy+28,k%3?7:11))}
          <circle cy="${dy}" r="${r+7}" stroke="#161616" fill="none" stroke-width="2"/>
        </g>
        <path d="M0 0V${dy+r+12}" stroke="#222" stroke-width="1.6"/>
        <circle class="np-disc" cy="${dy}" r="${r}" fill="#fcfcfc" fill-opacity=".92" stroke="#242424" stroke-width="1.6"/>
        <circle cy="${dy}" r="${r-5}" fill="none" stroke="#999" stroke-dasharray="1.5 6"/>
        ${marker(tick.glyph)}
        <text y="${dy+14}" text-anchor="middle" font-size="40" fill="#111">${tick.label}</text>
        ${star(0,dy+r,7)}
      </g>`;
    }).join('')}`;
  }


  function charm(kind) {
    const silver='url(#npSilver)';
    const bead=(r,ink=false)=>`<circle r="${r}" stroke="#161616" stroke-width="2.5" fill="${ink?'#151515':silver}"/>
      <circle cx="${-r*.32}" cy="${-r*.38}" r="${r*.2}" fill="white"/>`;
    switch(kind) {
      case 'onyx': return bead(12,true);
      case 'pearl': return bead(14);
      case 'twist': return '<path d="M-10-18Q-13-2 4 0T10 18 M10-18Q13-2-4 0T-10 18" stroke="#111" fill="none" stroke-width="3"/>';
      case 'lunar': return '<circle r="15" stroke="#171717" stroke-width="2" fill="white"/><path d="M5-14A15 15 0 1 0 5 14Q-11 0 5-14"/>';
      case 'star': return star(0,0,20);
      case 'sun': return `<circle r="17" fill="white" stroke="#111" stroke-width="3" stroke-dasharray="3 4"/>${bead(11,true)}`;
      case 'orbit': return `${bead(11)}<ellipse rx="21" ry="6" transform="rotate(-32)" fill="none" stroke="#111" stroke-width="2.6"/>`;
      case 'leaf': return '<path d="M0 17Q-20-5 0-22Q20-5 0 17" stroke="#111" stroke-width="2" fill="#fff"/><path d="M0 17Q-20-5 0-22Z"/>';
      case 'tear': return `<path d="M0-20 Q-25 12 0 16 Q25 12 0-20" stroke="#111" stroke-width="2" fill="${silver}"/>`;
      case 'square': return '<rect x="-11" y="-11" width="22" height="22" transform="rotate(45)" fill="#fff" stroke="#111" stroke-width="3"/>'+bead(6,true);
      case 'snow': return repeat(6,i=>`<path transform="rotate(${60*i})" d="M0 0V-20 M-6-15 0-9 6-15" fill="none" stroke="#111" stroke-width="2.5"/>`)+bead(5);
    }
  }
  function chainArt(item,length) {
    if (!item.link) return silverChain(length);
    const n=Math.round(length/24), pitch=length/n;
    const decorations={
      onyx:[.28,.72], pearl:[.48,.63,.78], twist:[.25,.5,.75], lunar:[.64], star:[.3,.76],
      sun:[.55], orbit:[.38,.78], leaf:[.22,.54,.84], tear:[.36,.74], square:[.35,.52,.69], snow:[.59]
    };
    return `<g>
      ${repeat(n,i=>`<g transform="translate(0 ${pitch*(i+.5)})" fill="none">
        <ellipse rx="${i%2?3:6}" ry="${pitch*.61}" stroke="#161616" stroke-width="5"/>
        <ellipse rx="${i%2?3:6}" ry="${pitch*.61}" stroke="url(#npSilver)" stroke-width="2.4"/>
      </g>`)}
      ${decorations[item.link].map(at=>`<g transform="translate(0 ${at*length})">${charm(item.link)}</g>`).join('')}
    </g>`;
  }
  function silverChain(length) {
    const links = Math.max(2,Math.round(length/32));
    const pitch = length/links;
    return `<g fill="none">
        ${repeat(links,i=>`<g transform="translate(0 ${(i+.5)*pitch})">
          <ellipse rx="7.4" ry="${pitch*.63}" stroke="#181818" stroke-width="5.6"/>
          <ellipse rx="7.4" ry="${pitch*.63}" stroke="url(#npSilver)" stroke-width="3"/>
          <path d="M0 -${pitch*.82}V-${pitch*.19}" stroke="#222" stroke-width="7" stroke-linecap="round"/>
          <path d="M-.8 -${pitch*.82}V-${pitch*.19}" stroke="#fafafa" stroke-width="3" stroke-linecap="round"/>
        </g>`)}
      </g>`;
  }
  function pendantArt(item,length) {
    const {drop,loop,tip,aspect,image} = item;
    const height = drop/(tip-loop), width = height*aspect;
    const top = length-height*loop;
    // Two fine silver suspension wires join the tips of the moon to its bail.
    const wires = item.id==='crescent' ? `<g transform="translate(0 ${top}) scale(${height/520})">
      <path d="M-54 104L0 42L54 104" fill="none" stroke="#121212" stroke-width="5"/>
      <path d="M-54 104L0 42L54 104" fill="none" stroke="white" stroke-width="1.7"/></g>` : '';
    return wires+`<image href="${image}" x="${-width/2}" y="${top}" width="${width}" height="${height}"/>`;
  }
  function drawWand(length) {
    return `<g class="np-wand">${chainArt(pendulum,length)}${pendantArt(pendulum,length)}</g>
      <circle r="8" fill="url(#npSilver)" stroke="#111" stroke-width="2"/>`;
  }
  function layout() {
    if (!room.isConnected) return;
    const rect = room.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const h = W*rect.height/rect.width, extra = h-1672;
    const head = extra*.19, mist = extra*.62;
    const plaque = 207 + head*.86, actions = 1490 + extra*.89;
    let instruments = '';
    if (pendulum && scale) {
      const length = pendulum.chain+mist*.88;
      const radius = length+pendulum.drop+scale.gap;
      maxAngle = Math.asin(scale.span/radius)/rad;
      instruments = `<g transform="translate(${pendulum.anchor[0]} ${pendulum.anchor[1]+head})">
        ${drawScale(radius)}${drawWand(length)}</g>`;
    }
    start.disabled = !instruments;
    sky.setAttribute('viewBox',`0 0 ${W} ${h}`);
    sky.innerHTML = defs + background(h,head,mist) + ornaments(h,h*.05,plaque,actions,head) + instruments;
    wand = find('.np-wand');
    rotate(angle);
    question.style.top = plaque/h*100+'%';
    fitQuestion();
    find('.np-actions').style.top = actions/h*100+'%';
  }

  // Motion is normalized to the outer ticks, so a viewport resize cannot change the answer.
  function rotate(offset) {
    angle = offset;
    if (wand) wand.style.transform = 'rotate('+(-offset*maxAngle)+'deg)';
  }
  function display(index) {
    result = index;
    question.toggleAttribute('data-answer',index !== null);
    answer.hidden = index === null;
    answer.textContent = index === null ? '' : scale.ticks[index].label;
    fitQuestion();
    if (index !== null) questionInput.scrollTop = 0;
    sky.querySelectorAll('.np-tick').forEach((el,i) => el.classList.toggle('is-lit',i===index));
  }
  function fitQuestion() {
    questionInput.hidden = result !== null && !questionInput.value.trim();
    questionInput.style.height = '0px';
    questionInput.style.height = questionInput.scrollHeight + 'px';
  }
  questionInput.addEventListener('input', () => {
    if (result !== null) reset();
    else fitQuestion();
  });
  questionInput.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      questionInput.blur();
    }
  });
  const ease = value => {
    const t = Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  };
  function reset() {
    cancelAnimationFrame(frame);
    run = null;
    questionInput.readOnly = false;
    delete room.dataset.swing;
    rotate(0);
    display(null);
    start.textContent = '启动灵摆';
  }
  function paused() {return themes.open || panel.open}
  function syncPause() {
    if (!run) return;
    cancelAnimationFrame(frame);
    run.last = null;
    if (!paused()) frame = requestAnimationFrame(step);
  }
  function step(now) {
    if (!run || paused()) return;
    if (!isNoir() || document.hidden) return reset();
    run.elapsed += now - (run.last ?? now);
    run.last = now;
    const {duration,period,reach} = pendulum.motion;
    const {elapsed,from,index} = run;
    const settle = Math.abs(from)*650;
    if (elapsed < settle) {
      rotate(from*(1-ease(elapsed/settle)));
    } else if (index === null) {
      return reset();
    } else {
      const target = scale.ticks[index].position;
      const t = (elapsed-settle)/duration;
      if (t >= 1) {
        const asked = run.question;
        reset();
        rotate(target);
        display(index);
        record(index, asked);
        return;
      }
      // Start softly, build momentum, then bias the equilibrium while damping the swing.
      const drift = ease((t-.38)/.37);
      const envelope = (.075 + (reach-.075)*ease(t/.34)) *
        (1-.92*drift) * (1-ease((t-.74)/.26));
      const phase = 2*Math.PI*(elapsed-settle)/period + (pendulum.link ? .24*Math.sin(t*2*Math.PI) : 0);
      rotate(target*drift + envelope*Math.sin(phase));
    }
    frame = requestAnimationFrame(step);
  }
  start.onclick = () => {
    if (!pendulum || !scale || !isNoir() || document.hidden || paused()) return;
    const index = run && run.index !== null ? null : Math.floor(Math.random()*scale.ticks.length);
    questionInput.blur();
    questionInput.readOnly = true;
    run = {index, from:angle, elapsed:0, last:null, question:questionInput.value.trim()};
    display(null);
    room.dataset.swing = '';
    start.textContent = index === null ? '启动灵摆' : '提前结束';
    syncPause();
  };


  const tabs=find('.np-tabs'), foot=find('.np-foot');
  let draft;
  function element(tag,cls,text) {
    const el=document.createElement(tag);
    el.className=cls;
    if (text!==undefined) el.textContent=text;
    return el;
  }
  function action(cls,label,handler) {
    const button=element('button',cls,label);
    button.type='button';
    button.onclick=handler;
    return button;
  }
  function section(mode,title) {
    panel.dataset.mode=mode;
    find('h2').textContent=title;
    tabs.replaceChildren();
    pages.replaceChildren();
    foot.replaceChildren();
    pages.scrollTop=0;
  }
  function plate(viewBox,contents) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('viewBox',viewBox);
    svg.innerHTML=contents;
    return svg;
  }
  function pendantPreview(item) {
    const length=96;
    return plate('-134 0 268 453',chainArt(item,length)+pendantArt(item,length));
  }
  function arcPreview(arc) {
    return plate('-360 450 720 300',drawScale(581,arc,null));
  }
  function selectState() {
    const current = panel.dataset.mode==='jewels'?draft.pendulum:draft.scale;
    for (const button of pages.querySelectorAll('[data-id]')) {
      button.setAttribute('aria-pressed',String(button.dataset.id===current?.id));
    }
    const apply = action('np-primary','使用组合',applySelection);
    apply.disabled = !draft.pendulum || !draft.scale;
    foot.replaceChildren(element('span','',(draft.pendulum?.name ?? '选择灵摆')+' · '+(draft.scale?.name ?? '选择问答弧')),apply);
  }
  function applySelection() {
    if (!draft.pendulum || !draft.scale) return;
    if (pendulum!==draft.pendulum || scale!==draft.scale) {
      reset();
      pendulum=draft.pendulum;
      scale=draft.scale;
      layout();
    }
    panel.close();
  }
  function catalogue(mode) {
    section(mode,'灵摆图鉴');
    for (const [id,label] of [['jewels','灵摆造型'],['arcs','问答弧']]) {
      const tab=action('np-tab',label,()=>catalogue(id));
      tab.dataset.tab=id;
      tab.setAttribute('aria-pressed',String(mode===id));
      tabs.append(tab);
    }
    if (mode==='jewels') {
      for (const item of pendulums) {
        const button=action('np-jewel','',()=>{draft.pendulum=item;selectState()});
        button.dataset.id=item.id;
        button.append(pendantPreview(item),element('b','',item.name),element('small','',item.meaning));
        pages.append(button);
      }
    } else {
      const personal=custom || customArc(['A','B']);
      for (const arc of [...scales,personal]) {
        const edit=arc.id==='custom';
        const button=action('np-arc','',()=>{
          if (edit) return editor();
          draft.scale=arc;
          selectState();
        });
        button.dataset.id=arc.id;
        const caption=element('span','np-caption');
        const range=edit?'编辑 2–8 个选项':arc.id==='number'?'0 至 9':arc.ticks.map(t=>t.label).join('·');
        caption.append(element('b','',arc.name),element('small','',range));
        button.append(arcPreview(arc),caption);
        pages.append(button);
      }
    }
    selectState();
  }

  function sizeEditor() {
    const view=window.visualViewport;
    if (!panel.open || panel.dataset.mode!=='edit' || !view) return;
    const typing=view.height<window.innerHeight-100;
    panel.classList.toggle('np-typing',typing);
    panel.style.setProperty('--np-keyboard',view.height-20+'px');
    panel.style.setProperty('--np-edit-top',view.offsetTop+10+'px');
    if (typing && pages.contains(document.activeElement)) {
      document.activeElement.scrollIntoView({block:'nearest'});
    }
  }
  function editor() {
    section('edit','自定义弧');
    sizeEditor();
    const message=element('small','np-feedback');
    message.setAttribute('role','status');
    const inputs=()=>Array.from(pages.querySelectorAll('input'));
    const values=()=>inputs().map(input=>input.value.trim());
    function refresh() {
      const items=inputs();
      items.forEach((input,i)=>{
        const line=input.parentElement;
        line.firstChild.textContent=letter(i);
        input.setAttribute('aria-label','选项 '+letter(i));
        line.lastChild.disabled=items.length<=2;
        line.lastChild.setAttribute('aria-label','移除选项 '+letter(i));
      });
      add.disabled=items.length>=8;
      add.textContent='＋  添加选项  '+items.length+' / 8';
      const arc=customArc(items.map((input,i)=>input.value.trim()||letter(i)));
      tabs.replaceChildren(arcPreview(arc));
      message.classList.remove('np-error');
      message.textContent=indexed(arc)?'刻度用字母标注，结果显示全文。':'每项最多 12 字，请勿重复。';
    }
    function insert(value) {
      const line=element('label','np-option');
      const input=element('input','');
      input.value=value;
      input.autocomplete='off';
      input.placeholder='填写答案';
      input.oninput=refresh;
      const remove=action('np-remove','−',()=>{line.remove();refresh()});
      line.append(element('b',''),input,remove);
      pages.insertBefore(line,add);
      return input;
    }
    const add=action('np-add','',()=>{
      const input=insert('');
      refresh();
      input.focus();
      pages.scrollTop=pages.scrollHeight;
    });
    pages.append(add);
    for (const value of custom?.ticks.map(t=>t.label) || ['','']) insert(value);
    foot.append(message,action('np-back','返回',()=>catalogue('arcs')),
      action('np-primary','应用此弧',()=>{
        const options=values();
        if (!validOptions(options)) {
          const bad=options.findIndex((v,i)=>!v || Array.from(v).length>12 || options.indexOf(v)!==i);
          const value=options[bad];
          message.textContent=!value?'请填完所有选项。':Array.from(value).length>12?'每项最多 12 字。':'请使用不同的答案。';
          message.classList.add('np-error');
          inputs()[bad].focus();
          return;
        }
        const editedArc = customArc(options);
        try {
          localStorage.setItem(prefKey,JSON.stringify({...preferences(),options}));
        } catch {
          message.textContent='暂时无法保存自定义选项。';
          message.classList.add('np-error');
          return;
        }
        custom = editedArc;
        draft.scale = editedArc;
        if (draft.pendulum) applySelection();
        else catalogue('jewels');
      }));
    refresh();
  }

  function record(index, asked) {
    const entry = {time:Date.now(),pendulum:pendulum.name,pendulumId:pendulum.id,
      scale:scale.name,scaleId:scale.id,answer:scale.ticks[index].label};
    if (asked) entry.question = asked;
    if (scale.id==='custom') entry.options=scale.ticks.map(t=>t.label);
    const key = historyPrefix + entry.time + ':' + crypto.getRandomValues(new Uint32Array(1))[0];
    try {localStorage.setItem(key,JSON.stringify(entry))}
    catch {unsaved.set(key,entry)}
  }
  function entryRow(item,key) {
    const jewel=pendulums.find(p=>p.id===item.pendulumId || p.name===item.pendulum) || pendulums[0];
    const row=element('article','np-row');
    const caption=element('div','np-caption');
    const time=new Date(item.time).toLocaleString('zh-CN',{hour12:false});
    caption.append(element('small','',time),element('span','',item.pendulum+' · '+item.scale),
      element('strong','',item.answer));
    if (typeof item.question === 'string' && item.question) {
      caption.insertBefore(element('div','np-asked',item.question),caption.lastChild);
    }
    if (validOptions(item.options)) {
      const list=element('details','');
      list.append(element('summary','','当时的选项'));
      item.options.forEach((option,i)=>list.append(element('div','',letter(i)+'　'+option)));
      caption.append(list);
    }
    const remove=action('np-delete','删除',()=>{
      const offset=pages.scrollTop;
      const restore=()=>{historyList();pages.scrollTop=offset};
      section('confirm','删除记录');
      const note=element('p','',item.pendulum+' · '+item.scale+'　'+item.answer);
      pages.append(pendantPreview(jewel),note,element('small','',time),element('p','','删除这条记录后无法恢复。'));
      const cancel=action('np-back','取消',restore);
      foot.append(cancel,action('np-primary','确认删除',()=>{
        try {
          if (!unsaved.delete(key)) localStorage.removeItem(key);
          restore();
        } catch {note.textContent='暂时无法删除，记录仍在。'}
      }));
      cancel.focus();
    });
    row.append(pendantPreview(jewel),caption,remove);
    return row;
  }
  function historyList() {
    section('history','灵摆手记');
    const rows=[...unsaved];
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(historyPrefix)) continue;
        let entry;
        try {entry=JSON.parse(localStorage.getItem(key))} catch {continue}
        if (Number.isFinite(entry?.time) && typeof entry.answer==='string') rows.push([key,entry]);
      }
    } catch {pages.append(element('p','','暂时无法读取本机记录。'))}
    if (unsaved.size) pages.append(element('p','','本机存储不可用，新记录暂存于本页。'));
    if (!rows.length && !pages.childElementCount) pages.append(element('p','','尚无灵摆记录'));
    rows.sort((a,b)=>b[1].time-a[1].time);
    let offset=0;
    function more() {
      for (const [key,item] of rows.slice(offset,offset+20)) {
        pages.append(entryRow(item,key));
        offset++;
      }
      if (offset<rows.length) {
        const next=action('np-more','翻阅更早记录',()=>{next.remove();more()});
        pages.append(next);
      }
    }
    more();
  }
  function openPanel(select) {
    draft={pendulum,scale};
    if (select) catalogue('jewels');
    else historyList();
    panel.showModal();
    window.visualViewport?.addEventListener('resize',sizeEditor);
    syncPause();
  }
  panel.addEventListener('close',()=>{
    if (panel.open) return;
    window.visualViewport?.removeEventListener('resize',sizeEditor);
    draft=null;
    pages.replaceChildren();
    tabs.replaceChildren();
    foot.replaceChildren();
  });
  find('.np-choose').onclick = () => openPanel(true);
  find('.np-log').onclick = () => openPanel(false);
  find('.np-close').onclick = () => panel.close();
  panel.onclick = e => {
    if (e.target !== panel) return;
    const box = panel.getBoundingClientRect();
    if (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) panel.close();
  };
  const dialogs = new MutationObserver(syncPause);
  for (const dialog of [themes,panel]) dialogs.observe(dialog,{attributeFilter:['open']});
  const resize = new ResizeObserver(layout);
  function leave() {
    if (!room.isConnected) return;
    reset();
    if (panel.open) panel.close();
  }
  function clearSelection() {
    questionInput.value = '';
    leave();
    pendulum = null;
    scale = null;
  }
  function syncTheme() {
    if (isNoir() && !room.isConnected) {
      document.body.append(room);
      reset();
      layout();
      resize.observe(room);
    } else if (!isNoir() && room.isConnected) {
      clearSelection();
      resize.disconnect();
      sky.replaceChildren();
      wand = null;
      room.remove();
    }
  }
  window.addEventListener('pagehide',()=>{
    clearSelection();
    layout();
  });
  document.addEventListener('visibilitychange',()=>{if (document.hidden) leave()});
  new MutationObserver(syncTheme).observe(document.body,{attributeFilter:['data-theme']});
  syncTheme();
})();
