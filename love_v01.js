(() => {
  'use strict';
  const LEGACY_KEY='magiccatbird_love_v1', P=window.LovePresets;
  const storageKeys={affirmations:'manifest_xinnian_v1',sats:'manifest_xinjing_v1'};
  let KEY=LEGACY_KEY, entryKind=null;
  const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid=()=>`private_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  let current='affirmations', editor=null, query='', theme='', style='', favoritesOnly=false, session=null, returnFocus=null;
  let category='', filtersOpen=false;
  const categoryThemes={爱情:['爱与被爱','主动与偏爱'],丰盛:['财富与丰盛','事业与成长','幸运与美好生活'],自我:['自我价值','平静与安全感','自由与边界'],萌宠:['甜蜜偏爱：萌宠系列']};
  const satsCategories={日常:['日常'],亲密:['亲密'],尊重:['理解','尊重'],自我:['自在','自我']};
  const categoryMap=()=>current==='sats'?satsCategories:categoryThemes;
  const moon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3A7 7 0 0 0 21 12.8Z"/><path d="M18.5 2 19.5 4.5 22 5.5 19.5 6.5 18.5 9 17.5 6.5 15 5.5 17.5 4.5Z"/></svg>';
  const countLabel=d=>current==='sats'?`${filtered(d).length} 个场景${favoritesOnly?' · 已收藏':''}`:`${category||'全部'}心念 · ${filtered(d).length} 条${favoritesOnly?' · 已收藏':''}`;
  const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3 14.5 3 8.5C3 3.5 9 2.5 12 7c3-4.5 9-3.5 9 1.5C21 14.5 12 20 12 20Z"/></svg>';
  const names={affirmations:'心念',sats:'心境',diary:'爱的日记'};
  function normalize(raw={}) {
    const d={...raw,version:2};
    d.personNames=Array.isArray(raw.personNames)?[...new Set(raw.personNames.filter(x=>typeof x==='string'&&x.trim()&&x.length<=24))]:[];
    d.personName=['Ta','他','她',...d.personNames].includes(raw.personName)?raw.personName:'Ta';
    for(const k of ['wishes','affirmations','sats','diary','occurrences','givings','visions','favorites','themes','styles']) d[k]=Array.isArray(raw[k])?raw[k]:[];
    if(!raw.loveLibraryMigrated){
      for(const [key,label] of [['occurrences','爱的发生'],['givings','爱的给予']]) d.diary.push(...d[key].map((x,i)=>({...x,id:`legacy_${key}_${x.id||i}`,text:x.text||[x.source,...(x.tags||[])].filter(Boolean).join(' · '),legacyKind:label})));
      d.sats.push(...d.visions.map((x,i)=>({...x,id:`legacy_vision_${x.id||i}`,title:x.title||x.loveType||x.type||'往日图景',text:x.finalVision||x.text||JSON.stringify(x),theme:'往日图景'})));
      d.loveLibraryMigrated=true;
    }
    return d;
  }
  function load(){const value=localStorage.getItem(KEY);if(value){try{return normalize(JSON.parse(value));}catch(e){throw Error('本地数据无法读取，请先导出原始备份。');}}if(entryKind)return normalize({loveLibraryMigrated:true});let old={};try{old=JSON.parse(localStorage.getItem('manifest_love_space_v1'))||{};}catch(_){}return normalize(old.sections?{occurrences:old.sections.occurrence,visions:old.sections.vision,givings:old.sections.giving,wishes:old.sections.wishes}:{});}
  function save(d){localStorage.setItem(KEY,JSON.stringify(d));}
  const ask=(text,action)=>window.MysticAltar?.active ? MysticAltar.ask(action,text,action,"book") : confirm(action==='删除这条内容'?'删除这条内容？':text);
  const notify=t=>{if(window.MysticAltar?.active){showToast(t);return;}const el=$('#loveNotice');if(el)el.textContent=t;};
  const btn=(action,text,id='')=>`<button type="button" class="love-secondary" data-l-action="${action}" data-id="${esc(id)}">${text}</button>`;
  function all(d,kind=current){return [...(P[kind]||[]),...(d[kind]||[])];}
  function personalize(text,d=load()){return String(text||'').replace(/\bTa\b/g,()=>d.personName);}
  function personPicker(d){return `<div class="mind-person-picker"><p>对象称呼</p><div class="mind-person-choices">${['Ta','他','她',...d.personNames.filter(x=>!['Ta','他','她'].includes(x))].map(name=>`<button type="button" data-l-action="person" data-person="${esc(name)}" aria-pressed="${d.personName===name}">${esc(name)}</button>`).join('')}${btn('person-toggle','＋ 添加对象')}</div><div id="mindPersonAdd" class="mind-person-add" hidden><label for="mindPersonName">名字或昵称（仅当前设备）</label><div><input id="mindPersonName" type="text" maxlength="24" autocomplete="off" placeholder="输入名字或昵称">${btn('person-add','添加并使用')}</div></div><small>用于替换文字中的 Ta，不改动预设原文。心念与心境分别保存选择。</small></div>`;}
  function options(values,value,empty='全部'){return `<option value="">${empty}</option>`+[...new Set(values.filter(Boolean))].map(x=>`<option ${value===x?'selected':''} value="${esc(x)}">${esc(x)}</option>`).join('');}
  function open(name){end(false);if(!['affirmations','sats','diary'].includes(name))return;current=name;editor=null;query=theme=style=category='';filtersOpen=false;favoritesOnly=false;render();}
  function enter(kind){if(!storageKeys[kind])return;end(false);entryKind=kind;KEY=storageKeys[kind];open(kind);}
  function leave(){end(false);}
  function render(){
    const root=$('#lovePreview');if(!root)return;
    let d;try{d=load();}catch(e){root.innerHTML=`<p>${esc(e.message)}</p>${btn('export','导出原始备份')}`;return;}
    root.innerHTML=`<div class="love-library"><header class="love-library-head">${btn('home','← 返回圆阵')}<h1>${names[current]||'爱的图景'}</h1><p>${entryKind==='affirmations'?'把心底的信念，轻轻说给自己听。':entryKind==='sats'?'走进想象，体验愿望实现的瞬间。':current==='diary'?'记录真实经历、情绪与感受。愿望和想象有各自的空间。':'浪漫、自由，按自己的心意停留。'}</p></header><div id="loveNotice" role="status" aria-live="polite"></div>${library(d)+(entryKind?dataTools():'')}</div>`;
    root.classList.toggle('xinnian-view',current==='affirmations');
    root.classList.toggle('xinjing-view',current==='sats');
    if(current==='sats')$('.love-library-head').insertAdjacentHTML('beforeend',`<span class="xj-head-moon" aria-hidden="true">${moon}</span>`);
    if(editor){for(const child of root.querySelector('.love-library').children)if(child.id!=='loveEditor')child.inert=true;$('#loveEditText')?.focus();}
  }
  function dataTools(){return `<div class="love-action-row">${btn('privacy','隐私与数据')}</div><section id="lovePrivacy" hidden><p>私人内容仅保存在当前设备的浏览器中，不自动上传，localStorage 不是加密存储。这里的导入、导出和清除仅针对${names[entryKind]}；原丰盛、爱的数据完整保留。导出文件可能包含敏感内容，请妥善保管。</p><div class="love-action-row">${btn('export','导出当前收藏馆')}${btn('import','导入备份')}${btn('clear','清除当前收藏馆')}</div><input type="file" id="loveImport" accept="application/json,.json" hidden></section>`;}
  function affirmationEntry(d){const count=filtered(d).filter(x=>String(x.text||'').trim()).length;return `<section class="affirmation-entry" aria-label="主题沉浸体验"><label for="affirmationTheme">体验主题<select id="affirmationTheme">${options(all(d).map(x=>x.theme).concat(d.themes),theme,'全部心念')}</select></label><button type="button" class="love-primary" data-l-action="affirmation-session" ${count?'':'disabled'}>沉浸体验</button><small id="affirmationScope">按当前筛选循环 · ${count} 条心念</small></section>`;}
  function library(d){const list=all(d), themes=list.map(x=>x.theme).concat(d.themes), styles=list.map(x=>x.style).concat(d.styles);
    if(['affirmations','sats'].includes(current))return `<div class="xn-search-row"><label class="xn-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input id="loveSearch" type="search" aria-label="${current==='sats'?'搜索场景':'搜索心念'}" placeholder="${current==='sats'?'搜索场景…':'搜索心念…'}" value="${esc(query)}"></label><button class="xn-filter-toggle" type="button" data-l-action="filters" aria-label="筛选${names[current]}" aria-expanded="${filtersOpen}" aria-controls="xnFilters"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h8m4 0h6M3 12h3m4 0h11M3 19h12m4 0h2M11 2v6M6 9v6m9 1v6"/></svg></button></div><nav class="xn-categories" aria-label="${names[current]}主题">${['全部',...Object.keys(categoryMap())].map(c=>`<button type="button" data-l-action="category" data-category="${c==='全部'?'':c}" aria-pressed="${category===(c==='全部'?'':c)}">${c}</button>`).join('')}</nav><div id="xnFilters" class="love-filters" ${filtersOpen?'':'hidden'}><label>主题<select id="loveTheme">${options(themes,theme)}</select></label>${current==='affirmations'?`<label>风格<select id="loveStyle">${options(styles,style)}</select></label>`:''}${btn('favorites',favoritesOnly?'♥ 只看收藏':'♡ 只看收藏')}${personPicker(d)}</div>${current==='affirmations'?affirmationEntry(d):''}<div class="xn-summary"><span id="xnCount" role="status">${countLabel(d)}</span>${btn('new','＋ 自由创作')}</div>${editor?form(d):''}<div id="loveResults">${cards(d)}</div>`;
    return `<div class="love-action-row">${btn('new','＋ 自由创作')}${current==='diary'?'':btn('favorites',favoritesOnly?'显示全部':'只看收藏')}</div>${editor?form(d):''}<div class="love-filters"><label>搜索<input id="loveSearch" type="search" placeholder="搜索文字或分类" value="${esc(query)}"></label><label>主题<select id="loveTheme">${options(themes,theme)}</select></label>${current==='affirmations'?`<label>风格<select id="loveStyle">${options(styles,style)}</select></label>`:''}</div><div id="loveResults">${cards(d)}</div>`;
  }
  function filtered(d){return all(d).filter(x=>(!query||[x.text,personalize(x.text,d),x.title,x.theme,x.style].join(' ').toLowerCase().includes(query.toLowerCase()))&&(!theme||x.theme===theme)&&(!style||x.style===style)&&(!category||categoryMap()[category]?.includes(x.theme))&&(!favoritesOnly||d.favorites.includes(x.id)));}
  function updateResults(){const d=load();$('#loveResults').innerHTML=cards(d);if($('#xnCount'))$('#xnCount').textContent=countLabel(d);if(current==='affirmations'){const count=filtered(d).filter(x=>String(x.text||'').trim()).length;$('[data-l-action=affirmation-session]').disabled=!count;$('#affirmationScope').textContent=`按当前筛选循环 · ${count} 条心念`;}}
  function cards(d){const list=filtered(d);
    if(current==='sats')return list.map(x=>`<article class="love-library-card xn-card xj-card"><div class="xn-card-top"><span>${esc([x.theme,...(x.public?[['联系','见面','俏皮','安心','倾听','相伴','日常','自在'][Number(x.id.split('_').pop())]]:[])].filter(Boolean).join(' · '))}</span><button type="button" class="xn-heart ${d.favorites.includes(x.id)?'is-favorite':''}" data-l-action="favorite" data-id="${esc(x.id)}" aria-label="${d.favorites.includes(x.id)?'取消收藏':'收藏'}" aria-pressed="${d.favorites.includes(x.id)}">${heart}</button></div><button type="button" class="xj-card-preview" data-l-action="preview" data-id="${esc(x.id)}"><strong>${esc(x.title||'我的场景')}</strong><span class="xj-excerpt">${esc(personalize(x.text,d).split(/\n\s*\n|\n/).map(p=>p.trim()).find(Boolean)||'')}</span></button><div class="xj-card-footer"><button type="button" class="xn-inline-add" data-l-action="altar" data-id="${esc(x.id)}">${window.MysticAltar?.active && MysticAltar.replacing ? "换成此心境" : "添加到圆阵 · 点击月亮体验"}</button><button type="button" class="xj-enter" data-l-action="immerse" data-id="${esc(x.id)}" aria-label="进入心境" title="进入心境">${moon}</button><button type="button" class="xn-edit-icon" data-l-action="edit" data-id="${esc(x.id)}" aria-label="${x.public?'使用并编辑':'编辑'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z"/></svg></button></div><div class="xj-inline-actions">${x.public?'':btn('delete','删除',x.id)}</div></article>`).join('')||'<p class="love-empty">还没有找到场景，可以换个分类或写下自己的想象。</p>';
    if(current==='affirmations')return list.map(x=>`<article class="love-library-card xn-card"><div class="xn-card-top"><span>${esc([x.theme||'自由创作',x.style].filter(Boolean).join(' · '))}</span><button type="button" class="xn-heart ${d.favorites.includes(x.id)?'is-favorite':''}" data-l-action="favorite" data-id="${esc(x.id)}" aria-label="${d.favorites.includes(x.id)?'取消收藏':'收藏'}" aria-pressed="${d.favorites.includes(x.id)}">${heart}</button></div><div class="xn-card-read"><span class="love-card-text">${esc(personalize(x.text))}</span></div><div class="xn-inline-tools"><button type="button" class="xn-card-hint xn-inline-add" data-l-action="altar" data-id="${esc(x.id)}">${window.MysticAltar?.active ? MysticAltar.replacing ? "换成此心念" : "添加到圆阵 · 点击星星体验" : "添加到圆阵 · 点击星星展开"}</button><button type="button" class="xn-edit-icon" data-l-action="edit" data-id="${esc(x.id)}" aria-label="${x.public?'使用并编辑':'编辑'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z"/></svg></button>${x.public?'':btn('delete','删除',x.id)}</div></article>`).join('')||'<p class="love-empty">没有找到心念，试试其他主题或写下一句自己的话。</p>';
    return list.map(x=>`<article class="love-library-card"><div class="love-entry-meta">${esc(x.legacyKind||'真实记录')} · ${esc([x.date,x.theme,x.style,...(x.tags||[]),...(x.feelings||[])].filter(Boolean).join(' · '))}</div>${x.title?`<h2>${esc(x.title)}</h2>`:''}<p class="love-card-text">${esc(personalize(x.text))}</p>${x.detail?`<p>${esc(x.detail)}</p>`:''}${x.affirmation?`<p>原有肯定语：${esc(x.affirmation)}</p>`:''}<div class="love-card-actions">${btn('edit','编辑',x.id)}${btn('delete','删除',x.id)}</div></article>`).join('')||'<p class="love-empty">这里还没有内容，随时写下一句话。</p>';}
  function categoryField(name,label,values,value=''){const list=[...new Set([...values,value].filter(Boolean))];return `<label class="mind-category-field">${label}<select name="${name}" data-custom-category="${name}">${options(list,value,'请选择')}<option value="__custom__">＋ 自定义</option></select></label><label id="${name}CustomField" class="mind-category-custom" hidden>自定义${label}<input type="text" name="${name}Custom" maxlength="50" placeholder="输入分类名称"></label>`;}
  function form(d){const x=editor;return `<form class="love-editor" id="loveEditor" aria-label="编辑${names[current]}"><div class="mind-editor-head">${btn('cancel','← 返回')}<h2>${x.id?'编辑':'自由创作'} · ${names[current]}</h2></div><label>标题（选填）<input type="text" name="title" maxlength="120" value="${esc(x.title)}"></label><label>${current==='diary'?'真实经历与感受':'自由文字'}<textarea id="loveEditText" name="text" required maxlength="20000">${esc(personalize(x.text))}</textarea></label>${current==='diary'?`<label>日期<input type="date" name="date" required value="${esc(x.date||today())}"></label><label>情绪（选填，用逗号分隔）<input name="tags" type="text" value="${esc((x.tags||[]).join('，'))}"></label>`:`${categoryField('theme','主题',all(d).map(x=>x.theme).concat(d.themes),x.theme)}${current==='affirmations'?`${categoryField('style','风格',all(d).map(x=>x.style).concat(d.styles),x.style)}`:''}`}<div class="love-action-row">${btn('cancel','取消')}<button class="love-primary">保存</button></div></form>`;}
  function end(message=true){if(!session)return;clearInterval(session.timer);session=null;$('#loveImmersion')?.remove();document.body.classList.remove('love-session-active');returnFocus?.focus();if(message)notify('这一刻已经足够。带着轻松，回到自己的生活。');}
  function focusStep(delta=0){if(!session||session.preview)return;session.index=session.kind==='affirmations'?(session.index+delta+session.parts.length)%session.parts.length:Math.max(0,Math.min(session.parts.length-1,session.index+delta));const text=$('#satsFocusText');text.textContent=session.parts[session.index];text.classList.remove('sats-fade');void text.offsetWidth;text.classList.add('sats-fade');if(session.kind==='affirmations'){$('#affirmationPosition').textContent=`${session.index+1} / ${session.parts.length} · 循环`;$('#affirmationProgress').value=session.index+1;}else if(session.index===session.parts.length-1)clearInterval(session.timer);}
  function startPlayback(){if(!session||session.preview)return;clearInterval(session.timer);if(session.kind==='affirmations'){if(!session.paused&&!document.hidden)session.timer=setInterval(()=>focusStep(1),6000/session.speed);return;}if(session.index<session.parts.length-1)session.timer=setInterval(()=>{if(session)focusStep(1);},4000/session.speed);}
  function toggleAffirmationPlayback(){if(session?.kind!=='affirmations')return;session.paused=!session.paused;const button=$('[data-l-action=affirmation-pause]');button.textContent=session.paused?'继续播放':'暂停播放';button.setAttribute('aria-pressed',String(session.paused));startPlayback();}
  function beginAffirmations(selection){
    if(current!=='affirmations')return;
    const d=selection ? null : load(),items=(selection || filtered(d)).filter(x=>String(x.text||'').trim());
    if(!items.length){notify('当前筛选下没有可播放的心念。');return;}
    end(false);returnFocus=document.activeElement;
    const title=selection ? '我的心念' : theme||category||(favoritesOnly?'收藏的心念':'全部心念');
    const modal=document.createElement('dialog');modal.id='loveImmersion';modal.className='sats-focus-mode affirmation-focus-mode';modal.setAttribute('aria-labelledby','affirmationSessionTitle');
    modal.innerHTML=`<div class="love-session-stars"></div><div class="sats-session-shell"><header class="sats-session-top">${btn('end','退出体验')}<label class="sats-speed-label"><span class="sats-sr-only">播放速度</span><select id="satsSpeed" aria-label="播放速度"><option value="0.5">0.5x</option><option value="0.75">0.75x</option><option value="1" selected>1x</option><option value="2">2x</option></select></label></header><main class="sats-focus-stage"><div class="sats-focus-block"><h2 id="affirmationSessionTitle">${esc(title)}</h2><div id="satsFocusText" class="love-session-text sats-focus-text" aria-live="polite" aria-atomic="true"></div></div></main><footer class="affirmation-controls"><div class="affirmation-progress"><span id="affirmationPosition" role="status"></span><progress id="affirmationProgress" max="${items.length}" value="1" aria-label="当前心念进度"></progress></div><div class="affirmation-control-buttons">${btn('affirmation-prev','上一句')}<button type="button" class="love-primary" data-l-action="affirmation-pause" aria-pressed="false">暂停播放</button>${btn('affirmation-next','下一句')}</div><p>轻轻读给自己听，按自己的节奏停留。</p></footer></div>`;
    document.body.append(modal);document.body.classList.add('love-session-active');
    session={kind:'affirmations',parts:items.map(x=>selection ? x.text : personalize(x.text,d)),index:0,speed:1,paused:false,timer:null};
    modal.addEventListener('cancel',e=>{e.preventDefault();end();});
    modal.addEventListener('keydown',e=>{if(e.target.closest('select,input,textarea'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();focusStep(e.key==='ArrowRight'?1:-1);startPlayback();}else if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();toggleAffirmationPlayback();}});
    modal.showModal();focusStep();startPlayback();modal.querySelector('button').focus();
  }
  document.addEventListener('visibilitychange',()=>{if(session?.kind==='affirmations')startPlayback();});
  window.addEventListener('pagehide',()=>{if(session?.kind==='affirmations')clearInterval(session.timer);});
  function immerse(x,preview=false,snapshot=false){end(false);returnFocus=document.activeElement;const text=snapshot ? x.text : personalize(x.text),parts=text.split(/\n\s*\n|\n/).map(p=>p.trim()).filter(Boolean);const modal=document.createElement('dialog');modal.id='loveImmersion';modal.className=preview?'sats-preview-mode':'sats-focus-mode';modal.innerHTML=`<div class="love-session-stars"></div><div class="sats-session-shell"><header class="sats-session-top">${btn('end',preview?'← 返回':'退出想象')}${preview?'<details class="sats-help"><summary>帮助</summary><p>这些场景是虚构想象。不必闭眼，也不必形成清晰画面，可以通过文字、声音、触感或整体感受体验。想象不保证改变他人的意愿。随时可以退出。</p></details>':'<label class="sats-speed-label"><span class="sats-sr-only">播放速度</span><select id="satsSpeed" aria-label="播放速度"><option value="0.5">0.5x</option><option value="0.75">0.75x</option><option value="1" selected>1x</option><option value="2">2x</option></select></label>'}</header>${preview?`<main class="sats-preview-reading"><article><h2>${esc(x.title||'我的场景')}</h2><p class="sats-classification">${esc(x.theme||'自由创作')} · 虚构想象</p><div class="love-session-text sats-preview-text">${parts.map(p=>`<p>${esc(p)}</p>`).join('')}</div></article></main><footer class="sats-session-footer">${btn('preview-edit','使用并编辑')}${btn('begin-preview','开始想象')}</footer>`:`<main class="sats-focus-stage"><div class="sats-focus-block"><div id="satsFocusText" class="love-session-text sats-focus-text" aria-live="polite"></div></div></main>`}</div>`;document.body.append(modal);document.body.classList.add('love-session-active');session={item:x,preview,parts:parts.length?parts:[''],index:0,speed:1,timer:null};modal.addEventListener('cancel',e=>{e.preventDefault();end();});modal.addEventListener('keydown',e=>{if(session&&!session.preview&&!e.target.closest('details,select,input')){if(e.key==='ArrowRight'){e.preventDefault();focusStep(1);startPlayback();}if(e.key==='ArrowLeft'){e.preventDefault();focusStep(-1);startPlayback();}}});modal.showModal();if(!preview){focusStep();startPlayback();}modal.querySelector('button')?.focus();}
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-l-action]');if(!b)return;const action=b.dataset.lAction;
    try{
      if(action==='person-toggle'){const el=$('#mindPersonAdd');el.hidden=!el.hidden;if(!el.hidden)$('#mindPersonName').focus();return;}
      if(action==='person'||action==='person-add'){const d=load(),name=action==='person'?b.dataset.person:$('#mindPersonName').value.trim();if(!name||name.length>24){notify('请填写 1–24 个字的名字或昵称。');return;}if(!['Ta','他','她',...d.personNames].includes(name))d.personNames.push(name);d.personName=name;save(d);render();notify(`已使用「${name}」作为称呼。`);return;}
      if(action==='filters'){filtersOpen=!filtersOpen;$('#xnFilters').hidden=!filtersOpen;b.setAttribute('aria-expanded',String(filtersOpen));return;}
      if(action==='category'){category=b.dataset.category;theme=style='';render();return;}
      if(action==='affirmation-session'){beginAffirmations();return;}
      if(action==='affirmation-pause'){toggleAffirmationPlayback();return;}
      if(action==='affirmation-prev'||action==='affirmation-next'){if(session?.kind==='affirmations'){focusStep(action==='affirmation-next'?1:-1);startPlayback();}return;}
      if(action==='end'){end();return;}
      if(action==='preview-edit'){const x=session.item;end(false);editor={...x,text:personalize(x.text),id:x.public?undefined:x.id,public:false};render();return;}
      if(action==='begin-preview'){const x=session.item;immerse(x);return;}
      if(action==='home'){leave();setRitualMode('free');return;}
      if(action==='privacy'){$('#lovePrivacy').hidden=!$('#lovePrivacy').hidden;return;}
      if(action==='export'){const blob=new Blob([JSON.stringify({format:'love-library',module:entryKind||'legacy',exportedAt:new Date().toISOString(),data:JSON.parse(localStorage.getItem(KEY)||JSON.stringify(load())),legacyBackup:entryKind?undefined:localStorage.getItem('manifest_love_space_v1')},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${names[entryKind]||'爱'}-含私人内容-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
      if(action==='import'){$('#loveImport').click();return;}
      if(action==='clear'){if(await ask(entryKind?'清除当前收藏馆的数据？原丰盛和爱的数据不受影响。请先导出备份。':'清除当前设备的全部爱的数据及旧版爱的备份？此操作无法撤销，请先导出。','清空收藏馆')){localStorage.removeItem(KEY);if(!entryKind)localStorage.removeItem('manifest_love_space_v1');render();}return;}
      const d=load(),x=all(d).find(x=>x.id===b.dataset.id);
      if(action==='favorites'){favoritesOnly=!favoritesOnly;render();return;}
      if(action==='new'){editor={};render();return;}if(action==='cancel'){editor=null;render();return;}
      if(!x)return;
      if(action==='altar' && window.MysticAltar?.active){
        if(MysticAltar.add(current,{id:x.id,title:x.title,theme:x.theme,text:personalize(x.text,d)})) setRitualMode('free');
        return;
      }
      if(action==='altar'){window.AltarMind.set(current,{id:x.id,title:x.title||'我的心境',text:personalize(x.text,d)});setRitualMode('free');showToast('已关联到当前愿望，可继续添加更多练习。');return;}
      if(action==='preview'){immerse(x,true);return;}if(action==='immerse'){if(current==='sats')immerse(x);return;}
      if(action==='edit'){editor={...x,text:personalize(x.text,d),id:x.public?undefined:x.id,public:false};render();return;}
      if(action==='favorite'){d.favorites=d.favorites.includes(x.id)?d.favorites.filter(id=>id!==x.id):d.favorites.concat(x.id);save(d);updateResults();return;}
      if(action==='delete'&&!x.public&&await ask('删除后无法恢复。已保存的圆阵记录会保留。','删除这条内容')){d[current]=d[current].filter(a=>a.id!==x.id);d.favorites=d.favorites.filter(id=>id!==x.id);save(d);render();}
    }catch(error){notify(`未完成操作：${error.message}。请保留当前页面并备份数据。`);}
  });
  document.addEventListener('input',e=>{if(e.target.id!=='loveSearch')return;query=e.target.value;updateResults();});
  document.addEventListener('change',async e=>{try{if(e.target.id==='satsSpeed'&&session&&!session.preview){session.speed=Number(e.target.value);startPlayback();return;}if(e.target.dataset.customCategory){const name=e.target.dataset.customCategory,field=document.getElementById(name+'CustomField');field.hidden=e.target.value!=='__custom__';field.querySelector('input').required=!field.hidden;if(!field.hidden)field.querySelector('input').focus();}
    if(e.target.id==='affirmationTheme'){theme=e.target.value;category=style='';render();$('#affirmationTheme').focus();return;}
    if(['loveTheme','loveStyle'].includes(e.target.id)){theme=$('#loveTheme').value;style=$('#loveStyle')?.value||'';updateResults();}
    if(e.target.id==='loveImport'){const file=e.target.files[0];if(!file)return;if(file.size>10*1024*1024)throw Error('文件超过 10 MB');const parsed=JSON.parse(await file.text()),raw=parsed.format==='love-library'?parsed.data:parsed;
      if(entryKind&&parsed.module!==entryKind)throw Error('请选择当前收藏馆导出的备份，旧历史数据不在此导入');
      if(!raw||![1,2].includes(raw.version)||!Array.isArray(raw.wishes))throw Error('不是有效的爱的数据备份');
      for(const k of ['wishes','affirmations','sats','diary','occurrences','givings','visions'])if(raw[k]!==undefined&&(!Array.isArray(raw[k])||raw[k].some(x=>!x||typeof x!=='object'||(x.text!==undefined&&typeof x.text!=='string'))))throw Error('备份内容格式错误');
      if(await ask('导入将替换当前收藏馆的数据，请确认已导出备份。原丰盛、爱的数据不会受影响。','导入备份')){save(normalize(raw));render();notify('导入完成。');}}
    }catch(error){notify(`未导入或更新：${error.message}`);}});
  document.addEventListener('submit',e=>{if(e.target.id!=='loveEditor')return;e.preventDefault();try{const f=new FormData(e.target),text=String(f.get('text')||'').trim();if(!text)return;const d=load(),x={...editor,id:editor.id||uid(),text,title:String(f.get('title')||'').trim(),theme:String(f.get('theme')==='__custom__'?f.get('themeCustom'):f.get('theme')||'').trim(),style:String(f.get('style')==='__custom__'?f.get('styleCustom'):f.get('style')||'').trim(),date:String(f.get('date')||today()),tags:String(f.get('tags')||'').split(/[,，]/).map(t=>t.trim()).filter(Boolean),updatedAt:Date.now(),public:false};const i=d[current].findIndex(a=>a.id===x.id);if(i<0)d[current].push(x);else d[current][i]=x;if(x.theme&&!d.themes.includes(x.theme))d.themes.push(x.theme);if(x.style&&!d.styles.includes(x.style))d.styles.push(x.style);save(d);editor=null;render();notify('已保存在当前设备。');}catch(error){notify(`未保存：${error.message}。请复制文字备份。`);}});
  function playSelected(kind,items,primary) {
    end(false);
    entryKind = current = kind;
    KEY = storageKeys[kind];
    if (kind === 'sats') immerse(primary,false,true);
    else {
      const start = items.indexOf(primary);
      beginAffirmations([...items.slice(start),...items.slice(0,start)]);
    }
  }
  window.LoveV01={playSelected,load,save,open,enter,leave,experience(kind,item){if(kind!=='sats')return;enter(kind);immerse(item);},get key(){return KEY;},storageKeys,presets:P};
})();
