/* 星夜紫晶独立保存当前布置，完整仪式写入共用的记录库。 */
(() => {
  'use strict';
  const KEY = 'manifest_mystic_v1';
  const scene = document.querySelector('#mysticScene');
  const circle = scene.querySelector('#mysticCircle');
  const letter = scene.querySelector('#mysticLetter');
  const message = letter.querySelector('span');
  const sheet = document.querySelector('#mysticSheet');
  const tools = document.querySelector('#msTools');
  // 在主题间移动同一组控件，保留原有事件与旧主题的 DOM 顺序。
  const controls = [activateBtn,altarClearBtn,recTab].map(el => {
    const anchor = document.createComment(el.id);
    el.before(anchor);
    return {el,anchor};
  });
  const active = () => !document.body.hasAttribute('data-theme');
  const art = name => `图片/星夜紫晶/${name}.webp`;
  const uid = () => `wish_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const bottles = [
    ['heart','心恋瓶','爱情 · 亲密 · 自爱'], ['gold','丰盛瓶','财富 · 机遇 · 丰盛'],
    ['luna','觉醒瓶','自我 · 成长 · 探索'], ['cat','陪伴瓶','陪伴 · 守护 · 萌宠'],
    ['lotus','宁静瓶','平静 · 休息 · 放松'], ['wing','自由瓶','自由 · 探索 · 梦想']
  ];
  const kinds = {affirmations:'心念', sats:'心境', crystals:'圣物', bottle:'许愿瓶'};
  const aliases = {white:'crystal8', amethyst:'crystal1', rose:'crystal5', citrine:'crystal4', emerald:'crystal3', sapphire:'crystal2'};
  const isCrystal = id => DIVINATION_ITEMS.some(item => item.id === id);
  const list = value => Array.isArray(value) ? value : value ? [value] : [];
  function decode(layout) {
    const mind = layout.mind || {};
    const items = list(layout.items).filter(x=>x && typeof x === 'object');
    const legacy = items.find(x => x.type === 'bottle');
    const text = mind.wish?.text || legacy?.wish || '';
    // 老瓶没有类型。只在确实有旧瓶时用觉醒瓶表示，空心愿不补瓶。
    const bottle = bottles.some(([id]) => id === mind.bottle) ? mind.bottle
      : !layout.mysticVersion && (legacy || (text && mind.wish?.appearance === 'bottle')) ? 'luna' : null;
    const crystals = [...new Set(list(mind.crystals || items.map(x => aliases[x.id] || x.id)).filter(isCrystal))];
    return {topic:'',selected:{},...mind, wish:text ? {...mind.wish, id:mind.wish?.id || layout.id || uid(), text:String(text)} : null,
      bottle, crystals, affirmations:list(mind.affirmations), sats:list(mind.sats),
      extraItems:items.filter(x => x.type !== 'bottle' && !isCrystal(aliases[x.id] || x.id))};
  }
  function initial() {
    const prior = AltarMind.snapshot();
    if (!prior.wish?.text && savedIntention) prior.wish = {text:savedIntention};
    return {mind:decode({mind:prior}), wishes:[], hidden:[]};
  }
  let data, state, endRitual, replacing, unreadable = false;
  function commit(patch, other = {}) {
    if (unreadable) return false;
    const next = {...data, ...other, mind:{...state, ...patch}};
    try { localStorage.setItem(KEY, JSON.stringify(next)); }
    catch { ask('未能保存','本机存储空间不足，请先备份文字。'); return false; }
    data = next;
    state = data.mind;
    render();
    return true;
  }
  function layout(name) {
    const ts = Date.now();
    return {id:'layout_' + ts, name, ts, activated:!!endRitual, mysticVersion:1,
      mind:JSON.parse(JSON.stringify(state)), items:[...state.extraItems, ...state.crystals.map((id,i) => ({
        id,type:'crystal',left:0.18 + i%4 * 0.18,top:i < 4 ? 0.23 : 0.64
      }))]};
  }
  function forLegacy(record) {
    const {crystals,bottle,extraItems,...mind} = record.mind;
    const items = record.items.slice();
    if (mind.wish?.text) items.unshift({id:'wish',type:'bottle',wish:mind.wish.text,left:.4,top:.35});
    return {...record,items,mind:{...mind,wish:mind.wish && {...mind.wish,appearance:'bottle'}}};
  }
  function restore(record) {
    stop();
    if (!commit(decode(record))) return;
    sheet.close();
    recDrawer.classList.remove('open');
    recDrawer.classList.add('closed');
    showToast('已恢复到魔法阵');
  }
  function main(kind) {
    return state[kind].find(x => x.id === state.selected?.[kind]) || state[kind][0];
  }
  function charm(kind,x) {
    const theme = x?.theme || LovePresets[kind].find(item => item.id === x?.id)?.theme || '';
    if (kind === 'sats') return 'moon-' + (/亲密|爱情/.test(theme) ? 'pink' : /理解|尊重/.test(theme) ? 'blue' : /自在|自我/.test(theme) ? 'purple' : 'gold');
    return 'star-' + (!x ? 'gold' : /萌宠/.test(theme) ? 'mint' : /爱|亲密/.test(theme) ? 'pink' : /财富|丰盛|事业|幸运/.test(theme) ? 'gold' : 'purple');
  }
  // 以纸面实际可写高度排版。只在文字或纸面尺寸改变时测量，完整原文留在编辑器中。
  function fitLetter() {
    if (!letter.offsetHeight) return;
    const height = letter.clientHeight * .55;
    message.style.removeProperty('font-size');
    message.style.setProperty('--wish-lines','none');
    const max = Math.round(parseFloat(getComputedStyle(message).fontSize));
    const min = Math.min(max,15);
    for (let size = max; size >= min; size--) {
      message.style.fontSize = size + 'px';
      if (message.scrollHeight <= height) return;
    }
    const lines = Math.max(1,Math.floor(height / parseFloat(getComputedStyle(message).lineHeight)));
    message.style.setProperty('--wish-lines',lines);
  }
  new ResizeObserver(fitLetter).observe(letter);
  function render() {
    if (!active()) return;
    const text = state.wish?.text?.trim().replace(/\n\s*\n/g,'\n') || '写下你的愿望…';
    if (message.textContent !== text) {
      message.textContent = text;
      fitLetter();
    }
    letter.setAttribute('aria-label',state.wish ? '编辑愿望' : '写下你的愿望');
    for (const [kind, name] of Object.entries(kinds)) {
      const slot = circle.querySelector('.ms-' + kind);
      const practice = kind === 'sats' || kind === 'affirmations';
      const count = kind === 'bottle' ? Number(!!state.bottle) : state[kind].length;
      const item = practice ? charm(kind,main(kind)) : kind === 'crystals' ? state.crystals.at(-1) || 'crystal1' : state.bottle || 'empty';
      const label = kind === 'bottle' ? bottles.find(([id]) => id === state.bottle)?.[1] || name : name;
      slot.classList.toggle('ms-empty',!count);
      const img = slot.querySelector('img');
      if (img.getAttribute('src') !== art(item)) img.src = art(item);
      const edit = practice && count > 0;
      slot.querySelector('.ms-object').setAttribute('aria-label',(edit ? '体验' : '选择') + name);
      const tag = slot.querySelector('.ms-name');
      tag.textContent = label + (count > 1 ? ' ' + count : '');
      tag.classList.toggle('ms-edit',edit);
      tag.setAttribute('aria-label',(edit ? '管理' : '选择') + name + (count > 1 ? '，已选' + count : ''));
    }
  }
  for (const [kind,name] of Object.entries(kinds)) {
    const slot = document.createElement('div');
    slot.className = 'ms-slot ms-' + kind;
    slot.innerHTML = '<button class="ms-object"><img alt="" draggable="false"></button><button class="ms-name"></button>';
    circle.append(slot);
    slot.onclick = event => {
      stop();
      if (kind === 'bottle' || kind === 'crystals') return pickObject(kind);
      if (!state[kind].length) return browse(kind);
      if (event.target.closest('.ms-name')) return manage(kind);
      LoveV01.playSelected(kind, state[kind], main(kind));
    };
  }

  function ask(title,text,action,icon='records') {
    const dialog = document.createElement('dialog');
    dialog.className = 'ms-question';
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML = '<img alt=""><h2></h2><p></p><footer></footer>';
    dialog.querySelector('img').src = art(icon);
    dialog.querySelector('h2').textContent = title;
    dialog.querySelector('p').textContent = text;
    document.body.append(dialog);
    return new Promise(resolve => {
      const footer = dialog.querySelector('footer');
      if (action) button(footer,'取消',()=>dialog.close());
      button(footer,action || '知道了',()=>dialog.close('ok'),'ms-primary');
      dialog.onclose = () => {
        dialog.remove();
        resolve(dialog.returnValue === 'ok');
      };
      dialog.showModal();
    });
  }
  function records() {
    const root = open('记录库','records');
    const entries = [];
    for (const [key,draft] of [[RECORDS_KEY,false],['manifest_wish_practices_v1',true]]) {
      try {
        const source = JSON.parse(localStorage.getItem(key) || '[]');
        if (!Array.isArray(source)) throw Error();
        for (const record of source) {
          const layout = draft ? {mind:record.data,id:record.id} : record;
          const mind = decode(layout);
          const date = record.ts || record.savedAt;
          entries.push({key,record,layout,mind,ts:Number(date)||0,
            date:date?new Date(date).toLocaleString('zh-CN',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'早期记录'});
        }
      } catch {
        const p = document.createElement('p');
        p.textContent = '部分旧记录暂时无法读取，原始数据已保留。';
        root.append(p);
      }
    }
    if (!entries.length && !root.childElementCount) {
      root.innerHTML = '<div class="ms-blank"><img alt="" src="'+art('book')+'"><strong>这里还没有记录</strong><p>回到魔法阵，点右下角的魔法书，<br>就能保存当下的愿望与布置。</p></div>';
      return;
    }
    for (const entry of entries.sort((a,b)=>b.ts-a.ts)) {
      const {record,mind,date} = entry;
      const row = document.createElement('article');
      row.className='ms-history';
      const view = button(row,'',()=>showEntry(entry),'ms-view');
      view.innerHTML = '<img alt=""><span><strong></strong><small></small></span>';
      view.querySelector('img').src = art(mind.bottle || 'empty');
      view.querySelector('strong').textContent = mind.wish?.text || record.question || record.name || '未写下愿望';
      view.querySelector('small').textContent = date;
      button(row,'删除',()=>erase(entry),'ms-delete');
      root.append(row);
    }
  }
  async function erase({key,record}) {
    if (!await ask('删除这条记录？','删除后无法恢复。当前魔法阵和收藏馆会保留。','删除','book')) return;
    try {
      const rows = JSON.parse(localStorage.getItem(key));
      const index = rows.findIndex(x=>x.id===record.id && JSON.stringify(x)===JSON.stringify(record));
      if (index<0) throw Error();
      rows.splice(index,1);
      localStorage.setItem(key,JSON.stringify(rows));
      if (key!==RECORDS_KEY) AltarMind.refreshRecords();
      records();
    } catch { ask('未能删除','记录可能已更新，请重新打开记录库。'); }
  }
  function showEntry(entry) {
    const {record,layout,mind,date} = entry;
    const root = open('记录详情','records');
    const line = (tag,text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      root.append(el);
    };
    const bottle = bottles.find(([id])=>id===mind.bottle);
    const pic = document.createElement('img');
    pic.src = art(mind.bottle || 'empty');pic.alt = bottle?.[1] || '空瓶';
    root.append(pic);
    line('h3',record.name || mind.topic || '我的愿望');
    line('small',date);
    line('p',mind.wish?.text || record.question || '没有填写愿望');
    if(record.interp) line('p',record.interp);
    if(record.img && /^data:image\/(webp|png|gif|jpe?g);base64,/i.test(record.img)) {
      const photo = document.createElement('img');
      photo.className = 'ms-photo';photo.src=record.img;photo.alt='旧版截图';root.append(photo);
    }
    if(bottle) line('h3',bottle[1]);
    if(mind.crystals.length) line('p',mind.crystals.map(id=>DIVINATION_ITEMS.find(x=>x.id===id).name).join(' · '));
    for(const kind of ['affirmations','sats']){
      if(mind[kind].length) line('h3',kinds[kind]+' · '+mind[kind].length);
      for(const item of mind[kind]) line('p',item.text || item.title);
    }
    foot('返回记录库',records);
    if(layout.items || layout.mind) foot('恢复到魔法阵',()=>restore(layout),'ms-primary');
    else if(record.img) foot('查看日记',()=>{sheet.close();openRecordPage(record);},'ms-primary');
  }
  function open(title,kind='pick') {
    sheet.dataset.panel=kind;
    sheet.innerHTML = '<header><h2 id="msTitle"></h2><button aria-label="关闭">×</button></header><div class="ms-content"></div><footer></footer>';
    sheet.querySelector('h2').textContent = title;
    sheet.querySelector('button').onclick = () => sheet.close();
    if (!sheet.open) sheet.showModal();
    return sheet.querySelector('.ms-content');
  }
  sheet.addEventListener('click', e => {
    if (e.target === sheet && (e.clientY < sheet.offsetTop || e.clientY > sheet.offsetTop+sheet.offsetHeight ||
        e.clientX < sheet.offsetLeft || e.clientX > sheet.offsetLeft+sheet.offsetWidth)) sheet.close();
  });
  function button(parent,text,action,cls='') {
    const b = document.createElement('button');
    b.textContent = text;
    b.className = cls;
    b.onclick = action;
    parent.append(b);
    return b;
  }
  const foot = (...args) => button(sheet.querySelector('footer'),...args);
  function pickObject(kind) {
    const single = kind === 'bottle';
    const root = open(single ? '选择许愿瓶' : '圣物库 · 可多选');
    root.classList.add(single ? 'ms-potions' : 'ms-gems');
    const choices = single ? bottles : DIVINATION_ITEMS.map(x => [x.id,x.name]);
    let selected = [...state.crystals];
    for (const [id,name,hint] of choices) {
      const b = button(root,'',() => {
        if (single) {
          if (commit({bottle:id})) sheet.close();
        } else {
          selected = selected.includes(id) ? selected.filter(x => x !== id) : [...selected,id];
          b.setAttribute('aria-pressed',selected.includes(id));
        }
      });
      b.innerHTML = `<img src="${art(id)}" alt=""><strong>${name}</strong>${hint ? '<small>'+hint+'</small>' : ''}`;
      b.setAttribute('aria-pressed',single ? state.bottle === id : selected.includes(id));
    }
    if (single && state.bottle) foot('移除许愿瓶',() => { if (commit({bottle:null})) sheet.close(); });
    if (!single) {
      foot('清空选择',() => { selected=[]; root.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed','false')); });
      foot('完成',() => { if (commit({crystals:selected})) sheet.close(); },'ms-primary');
    }
  }
  function browse(kind,previous = null) {
    sheet.close();
    replacing = previous;
    setRitualMode(kind === 'sats' ? 'love' : 'abundance');
  }
  function add(kind,item) {
    const items = state[kind].filter(x => x !== replacing && x.id !== item.id);
    return commit({[kind]:[...items,item],selected:{...state.selected,[kind]:item.id}});
  }
  function manage(kind) {
    const root = open('已选' + kinds[kind]);
    for (const x of state[kind]) {
      const row = document.createElement('div');
      row.className = 'ms-row';
      const b = button(row,kind === 'sats' ? x.title || x.text : x.text,() => {
        if (commit({selected:{...state.selected,[kind]:x.id}})) sheet.close();
      });
      b.setAttribute('aria-pressed',main(kind) === x);
      button(row,'更换',() => browse(kind,x));
      button(row,'移除',() => {
        if (commit({[kind]:state[kind].filter(v => v !== x)})) {
          if (state[kind].length) manage(kind); else sheet.close();
        }
      });
      root.append(row);
    }
    foot('添加' + kinds[kind],()=>browse(kind),'ms-primary');
  }
  function pastWishes() {
    const result = new Map();
    const include = wish => {
      if (wish?.text && !data.hidden.includes(wish.id) && !result.has(wish.id)) result.set(wish.id,wish);
    };
    let hidden = [], drafts = [];
    try {
      hidden = JSON.parse(localStorage.getItem('manifest_hidden_wishes_v1') || '[]');
      drafts = JSON.parse(localStorage.getItem('manifest_wish_practices_v1') || '[]');
    } catch {}
    include(state.wish);
    data.wishes.forEach(include);
    for (const record of [...loadRecords(),...list(drafts).reverse(),{mind:AltarMind.get()}]) {
      if (!record) continue;
      const wish = decode({...record,mind:record.mind || record.data}).wish;
      if (wish && !list(hidden).includes(wish.id)) include(wish);
    }
    return [...result.values()];
  }
  function writeWish() {
    stop();
    const root = open('星愿笺');
    const wishes = pastWishes().map(w => ({...w}));
    let current = wishes.find(w => w.id === state.wish?.id) || {id:uid()};
    let hidden = data.hidden.slice();
    const input = document.createElement('textarea');
    input.placeholder = '写下你的愿望…';
    input.setAttribute('aria-label','愿望文字');
    input.value = current.text || '';
    root.append(input);
    const rows = document.createElement('div');
    function remember() {
      current.text = input.value.trim();
      if (current.text && !wishes.includes(current)) wishes.unshift(current);
    }
    function select(wish) {
      remember();
      current = wish;
      input.value = current.text || '';
      display();
      root.scrollTop = 0;
      input.focus();
    }
    function display() {
      rows.replaceChildren();
      for (const wish of wishes.filter(w => w.text)) {
        const row = document.createElement('div');
        row.className = 'ms-row';
        button(row,wish.text,() => select(wish)).setAttribute('aria-pressed',current === wish);
        button(row,'删除',async () => {
          if (!await ask('删除愿望？','从星夜紫晶的愿望列表中移除？已保存的记录会保留。','删除','quill')) return;
          hidden.push(wish.id);
          wishes.splice(wishes.indexOf(wish),1);
          if (current === wish) { current = {id:uid()}; input.value = ''; }
          display();
        });
        rows.append(row);
      }
    }
    button(root,'新建愿望',() => select({id:uid()}));
    if (wishes.length) {
      const heading = document.createElement('h3');
      heading.textContent = '已有愿望';
      root.append(heading);
    }
    root.append(rows);
    display();
    foot('保存愿望',() => {
      remember();
      if (commit({wish:current.text ? current : null},{wishes:wishes.filter(w => w.text),hidden})) sheet.close();
    },'ms-primary');
    input.focus();
  }
  letter.onclick = writeWish;
  function stop() {
    endRitual?.();
    endRitual = null;
    if (active() && currentRitualMode === 'free') activateBtn.querySelector('.btn-text').textContent = '开始显化';
  }
  function toggle() {
    if (endRitual) return stop();
    if (!active() || document.hidden || currentRitualMode !== 'free') return;
    try {
      const entry = layout('我的愿望 · ' + (state.topic?.trim() || '自我实现'));
      const id = crypto.randomUUID?.() || crypto.getRandomValues(new Uint32Array(4)).join('-');
      entry.id = 'layout_' + id;
      entry.activated = true;
      const cleanup = MysticRitual.start({scene,circle,letter,tools,state,finish(completed) {
        if (endRitual !== cleanup) return;
        stop();
        if (!completed || !active() || document.hidden || currentRitualMode !== 'free') return;
        entry.ts = Date.now();
        persistRecords([entry, ...loadRecords()]);
      }});
      endRitual = cleanup;
      activateBtn.querySelector('.btn-text').textContent = '跳过仪式';
    } catch (error) {
      stop();
      showToast('暂时无法播放，当前布置已保留');
    }
  }
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',e=>{if(e.persisted)stop();});
  window.addEventListener('orientationchange',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden && endRitual)stop();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && endRitual)stop();});
  async function clear() {
    stop();
    if (!state.wish && !state.bottle && !state.sats.length && !state.affirmations.length && !state.crystals.length && !state.extraItems.length) return showToast('魔法阵已经是空的了');
    if (!await ask('清理魔法阵？','移除本次布置。愿望仍可在星愿笺里找到，已保存的记录和收藏不会改变。','清理','broom')) return;
    const wishes = state.wish ? [state.wish,...data.wishes.filter(w => w.id !== state.wish.id)] : data.wishes;
    if (commit({wish:null,crystals:[],bottle:null,affirmations:[],sats:[],extraItems:[],selected:{},topic:''},{wishes})) showToast('已清空魔法阵，愿望仍可在星愿笺中找到');
  }
  function sync() {
    for (const {el,anchor} of controls) {
      if (!active()) anchor.after(el);
      else if (el === activateBtn) tools.before(el);
      else tools.append(el);
    }
    if (active()) {
      recTab.setAttribute('role','button');
      recTab.tabIndex = 0;
      recTab.title = '记录';
      recTab.setAttribute('aria-controls','mysticSheet');
    } else {
      for (const attr of ['role','tabindex','title','aria-controls']) recTab.removeAttribute(attr);
    }
    if (active()) {
      if (!data) {
        try {
          data = JSON.parse(localStorage.getItem(KEY) || 'null') || initial();
          if (!data.mind || ![data.wishes,data.hidden,data.mind.affirmations,data.mind.sats,data.mind.crystals].every(Array.isArray)) throw Error();
        } catch {
          unreadable = true;
          data = initial();
          ask('无法读取布置','星夜紫晶布置无法读取，已保留原始数据并暂停写入。请先备份。');
        }
        state = data.mind;
      }
      setIntentionPanel(false);
      divDrawer.classList.remove('open');
      divDrawer.classList.add('closed');
      activateBtn.classList.remove('active');
      stop();
      render();
    } else {
      sheet.close();
      stop();
      AltarMind.initBottle();
      activateBtn.classList.toggle('active',isActivated);
      if (currentRitualMode === 'free') activateBtn.querySelector('.btn-text').textContent = isActivated ? '显 化 中' : '显 化';
    }
  }
  recTab.addEventListener('keydown',e => {
    if (active() && ['Enter',' '].includes(e.key)) {
      e.preventDefault();
      recTab.click();
    }
  });
  window.MysticAltar = {get active(){return active();},
    get label(){return endRitual ? '跳过仪式' : '开始显化';},
    get replacing(){return !!replacing;}, cancelEdit(){replacing = null;},
    ask,records,add,clear,toggle,restore,forLegacy};
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-theme']});
  sync();
})();
