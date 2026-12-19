// Layout coordinates also serve as the portable format for saved spreads.
const SPREADS = {
  tableau: { name: '全景大牌阵', slots: Array.from({ length: 36 }, (_, i) => [
    String(i + 1), (i % 9 + .5) / 9, (Math.floor(i / 9) + .5) / 4
  ]) },
  three: { name: '三张牌', slots: [['过去', .18, .48], ['现在', .5, .48], ['未来', .82, .48]] },
  choice: { name: '二选一', slots: [['当前处境', .5, .79], ['A 的发展', .25, .47], ['A 的结果', .25, .15], ['B 的发展', .75, .47], ['B 的结果', .75, .15]] },
  inspiration: { name: '灵感对应', slots: [['我对对方的看法', .18, .28], ['我眼中的关系现状', .5, .28], ['我期待的未来', .82, .28], ['对方对我的看法', .18, .7], ['对方眼中的关系现状', .5, .7], ['对方期待的未来', .82, .7]] },
  seasons: { name: '四季牌阵', slots: [['本季主题 大牌', .5, .47], ['行动 权杖', .5, .12], ['情感 圣杯', .82, .47], ['思考 宝剑', .5, .82], ['物质 星币', .18, .47]] },
  'stock-monthly': { name: '股市月度趋势', slots: [['交易决策', .5, .20], ['上月', .17, .66], ['当月', .5, .66], ['下月', .83, .66]] },
  pyramid: { name: '恋爱金字塔', slots: [['你', .18, .7], ['对方', .82, .7], ['感情现状', .5, .7], ['未来发展', .5, .25]] },
  hexagram: { name: '六芒星', slots: [['过去', .5, .12], ['现在', .18, .69], ['未来', .82, .69], ['对策建议', .5, .88], ['外部影响', .18, .31], ['态度与愿望', .82, .31], ['综合结果', .5, .5]] },
  venus: { name: '维纳斯', slots: [['我的心态', .18, .28], ['对方的心态', .82, .28], ['我对对方的影响', .5, .1], ['对方对我的影响', .5, .46], ['关系障碍', .5, .64], ['发展结果', .5, .84], ['我之后的感受', .18, .84], ['对方之后的感受', .82, .84]] }
};
const SEASON_GROUPS = ['major', 'wands', 'cups', 'swords', 'pentacles'];
let seasonSource = null;
let seasonSlot = 0;
let spreadNoticeTimer;
function showSpreadNotice(message) {
  let notice = document.getElementById('spreadNotice');
  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'spreadNotice';
    notice.setAttribute('role', 'status');
    notice.setAttribute('aria-live', 'polite');
    document.body.append(notice);
  }
  notice.textContent = message;
  notice.classList.add('visible');
  clearTimeout(spreadNoticeTimer);
  spreadNoticeTimer = setTimeout(() => notice.classList.remove('visible'), 4500);
}
function tarotGroup(card) {
  if (!card?._waite && !card?._themeTarot) return null;
  const name = card.name || '';
  for (const [label, group] of [['权杖', 'wands'], ['圣杯', 'cups'], ['宝剑', 'swords'], ['星币', 'pentacles']]) if (name.includes(label)) return group;
  return 'major';
}
function seasonDeckChosen() {
  seasonSource = currentDeck;
  seasonSlot = 0;
  filterSeasonDeck();
}
function filterSeasonDeck() {
  const cards = seasonSource.filter(c => tarotGroup(c) === SEASON_GROUPS[seasonSlot]);
  cards._images = seasonSource._images;
  cards._themeTarot = seasonSource._themeTarot;
  cards._aspectRatio = seasonSource._aspectRatio;
  currentDeck = cards;
}
function selectSeasonSlot(index) {
  seasonSlot = index;
  filterSeasonDeck();
  openFan();
  renderSpread();
}
let activeSpread = null;
let inspirationSwapped = false;
let pendingSpread = null;
let pendingDice = null;
let lastDiceResult = null;
let recordCategory = 'tarot';
const STOCK_MATCH_OPTIONS = ['大体吻合', '部分吻合', '不吻合'];

function stockCardLabel(card) {
  return card.stockRole === 'trend'
    ? `${card.name}，振幅 ${card.amplitude}，收盘 ${card.closingReturn}`
    : card.name;
}

function stockPlacedCards() {
  return placedCards.filter(card => card.isConnected && card._cardData?.stockRole);
}

function stockReadingComplete() {
  const cards = stockPlacedCards();
  return cards.length === SPREADS['stock-monthly'].slots.length &&
    cards.every(card => card.classList.contains('revealed'));
}

function openStockFan(resetScale = true) {
  const placed = stockPlacedCards();
  const decision = placed[0];
  if (decision && (!decision.classList.contains('revealed') || placed.length === SPREADS['stock-monthly'].slots.length)) {
    closeFan();
    fanControls.classList.add('active');
    return;
  }
  const role = decision ? 'trend' : 'decision';
  const deck = deckList.find(deck => deck.exclusiveSpread === currentDeck._exclusiveSpread);
  const cards = deck._cards.filter(card => card.stockRole === role);
  currentDeck = Object.assign(cards, {
    _images: currentDeck._images,
    _aspectRatio: currentDeck._aspectRatio,
    _exclusiveSpread: currentDeck._exclusiveSpread,
  });
  openFan(resetScale);
}
const recordTabs = document.createElement('div');
recordTabs.className = 'record-category-tabs';
recordTabs.setAttribute('role', 'tablist');
for (const [category, label] of [['tarot', '塔罗'], ['dice', '骰子']]) {
  const tab = document.createElement('button');
  tab.type = 'button'; tab.textContent = label; tab.dataset.category = category;
  tab.setAttribute('role', 'tab');
  tab.onclick = () => { recordCategory = category; renderRecords(); };
  recordTabs.append(tab);
}
document.getElementById('recGrid').before(recordTabs);
function updateRecordTabs() {
  recordTabs.querySelectorAll('button').forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.category === recordCategory)));
}
updateRecordTabs();
function beginDiceRecord() {
  if (astroDiceRolling) { showSpreadNotice('请等骰子停稳后再记录。'); return; }
  if (!lastDiceResult) { showSpreadNotice('请先投掷一次骰子。'); return; }
  pendingDice = lastDiceResult.map(value => ({ ...value }));
  pendingSpread = null; _captureDataUrl = null;
  openRecordPage(null);
}
function chooseRecordKind() {
  if (!astroDicePanel.classList.contains('open')) { beginTarotRecord(); return; }
  if (!placedCards.length) { beginDiceRecord(); return; }
  const overlay = document.createElement('div'); overlay.className = 'record-kind-overlay';
  const panel = document.createElement('div'); panel.className = 'record-kind-panel';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', '选择记录内容');
  const title = document.createElement('p'); title.textContent = '记录哪一项？'; panel.append(title);
  for (const [label, action] of [['塔罗', beginTarotRecord], ['骰子', beginDiceRecord], ['取消', () => {}]]) {
    const button = document.createElement('button'); button.textContent = label;
    button.onclick = () => { overlay.remove(); recordBtn.focus(); action(); }; panel.append(button);
  }
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  overlay.onkeydown = e => { if (e.key === 'Escape') { overlay.remove(); recordBtn.focus(); } };
  overlay.append(panel); document.body.append(overlay); panel.querySelector('button').focus();
}
function showDiceRecord(values) {
  rpPhoto.replaceChildren();
  const title = document.createElement('div'); title.className = 'spread-record-tip'; title.textContent = '占星骰子';
  const row = document.createElement('div'); row.className = 'dice-record-row';
  values.forEach((value, index) => {
    const tile = document.createElement('div'); tile.className = 'dice-record-tile';
    const symbol = document.createElement('div'); symbol.className = 'dice-record-symbol';
    if (value.icon && ASTRO_ICON_PATHS[value.icon]) symbol.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${ASTRO_ICON_PATHS[value.icon]}</svg>`;
    else symbol.textContent = value.symbol;
    const label = document.createElement('span'); label.textContent = value.name;
    const kind = document.createElement('small'); kind.textContent = ['行星', '星座', '宫位'][index];
    tile.append(kind, symbol, label); row.append(tile);
  });
  const chart = buildDiceFlying(values, true); chart.open = true;
  rpPhoto.append(title, row, chart);
}
function spreadSlots(type = activeSpread) {
  return SPREADS[type].slots.map(([label, x, y]) => [label, x, type === 'inspiration' && inspirationSwapped ? (y === .28 ? .7 : .28) : y]);
}
const spreadLayer = document.createElement('div');
spreadLayer.id = 'spreadLayer';
document.body.append(spreadLayer);
const spreadTab = document.createElement('button');
spreadTab.id = 'tabSpread';
spreadTab.className = 'side-tab drawer-bookmark';
spreadTab.innerHTML = '<span class="tab-text">牌阵</span>';
document.body.append(spreadTab);
const spreadDrawer = document.createElement('div');
spreadDrawer.id = 'drawerSpread';
spreadDrawer.className = 'drawer drawer-left';
spreadDrawer.innerHTML = '<div class="drawer-title">✦ 牌 阵 ✦</div><div class="spread-options"></div><p class="spread-help">选择牌阵后，将卡牌拖入虚线框。<br>点击底部「记录」保存本次解读。</p>';
document.body.append(spreadDrawer);
// Retain the Venus and tableau definitions only for previously saved records.
for (const [key, name] of [['', '自由摆牌'], ...Object.entries(SPREADS).filter(([key]) => key !== 'venus' && key !== 'tableau').sort(([, a], [, b]) => a.slots.length - b.slots.length).map(([key, spread]) => [key, spread.name])]) {
  const button = document.createElement('button');
  const description = {
    '': '自由拖动、排列卡牌，适合随心探索。',
    three: '从过去、现在与未来，观察事情的发展。',
    choice: '从当前处境出发，观察两个选择的发展与结果。',
    inspiration: '对照双方的看法、关系现状与未来期待。',
    seasons: '在季节更替时，观察接下来一个季度的整体主题，以及行动、情感、思考和物质生活的状态。',
    'stock-monthly': '从扇形牌堆拖出决策牌，翻开后依次抽取上月、当月、下月的趋势。',
    pyramid: '了解双方的状态、目前的感情关系与未来发展趋势。',
    hexagram: '梳理事情的过去、现在与未来，结合外部影响、自身态度和建议，探索整体走向。',
    venus: '深入了解双方的心态与彼此影响，探索关系障碍、发展走向及之后的感受。'
  }[key];
  const preview = document.createElement('span');
  preview.className = `spread-mini spread-mini-${key || 'free'}`;
  preview.setAttribute('aria-hidden', 'true');
  const positions = key ? SPREADS[key].slots.map(([, x, y]) => [x, y]) : [[.25, .5], [.5, .35], [.75, .55]];
  positions.forEach(([x, y], index) => {
    const tile = document.createElement('i');
    tile.style.left = `${x * 100}%`; tile.style.top = `${y * 100}%`;
    if (!key) tile.style.transform = `translate(-50%, -50%) rotate(${(index - 1) * 13}deg)`;
    preview.append(tile);
  });
  const text = document.createElement('span'); text.className = 'spread-option-copy';
  const title = document.createElement('span'); title.className = 'spread-option-name'; title.textContent = name;
  const desc = document.createElement('span'); desc.className = 'spread-option-description'; desc.textContent = description;
  const note = document.createElement('span'); note.className = 'spread-option-note';
  note.textContent = key ? `${SPREADS[key].slots.length} 个牌位 · 保存牌阵` : '不限牌位 · 自动保存';
  text.append(title, desc, note);
  button.append(preview, text);
  button.dataset.spread = key;
  button.onclick = () => {
    if ((currentDeck._exclusiveSpread && currentDeck._exclusiveSpread !== key) ||
        (key === 'stock-monthly' && currentDeck._exclusiveSpread !== key)) return;
    if (currentDeck._exclusiveSpread) {
      spreadDrawer.classList.remove('open');
      return;
    }
    if (key === 'seasons' && !SEASON_GROUPS.every(group => (seasonSource || currentDeck).some(c => tarotGroup(c) === group))) {
      alert('四季牌阵需要完整塔罗牌组，请先在牌盒选择维特塔罗或主题塔罗。');
      return;
    }
    const wasSeasons = activeSpread === 'seasons';
    if (activeSpread !== (key || null)) clearDesktop();
    activeSpread = key || null;
    if (activeSpread === 'seasons') {
      if (!wasSeasons) seasonDeckChosen();
      openFan();
    } else if (wasSeasons && seasonSource) {
      currentDeck = seasonSource; seasonSource = null; openFan();
    }
    placedCards.filter(card => !card._cardData?.stockRole).forEach(card => delete card.dataset.spreadSlot);
    spreadDrawer.classList.remove('open');
    renderSpread();
    if (activeSpread) placedCards.forEach(card => snapToSpread(card, true));
  };
  spreadDrawer.querySelector('.spread-options').append(button);
}
spreadTab.onclick = () => {
  drawerDeck.classList.remove('open'); drawerRec.classList.remove('open');
  spreadDrawer.classList.toggle('open');
};
[tabDeck, tabRec].forEach(tab => tab.addEventListener('click', () => spreadDrawer.classList.remove('open')));
desktop.addEventListener('click', () => spreadDrawer.classList.remove('open'));

function spreadGeometry() {
  const safeTop = 76;
  const bottom = fanArea.classList.contains('active') ? fanArea.getBoundingClientRect().top - 28 : innerHeight - 105;
  const width = Math.max(220, innerWidth - 90);
  const availableHeight = Math.max(200, bottom - safeTop);
  let height = Math.min(availableHeight, width * 1.35);
  const ratio = currentDeck._aspectRatio || currentDeck._images?.aspectRatio || (currentDeck._themeTarot ? .618034 : 2 / 3);
  if (activeSpread === 'stock-monthly') {
    const width = Math.min(560, innerWidth - 32);
    const fanReserve = innerWidth <= 768 ? Math.min(innerHeight * .38, 340) : 390;
    const height = Math.min(470, Math.max(154, innerHeight - safeTop - fanReserve - 26));
    const cardWidth = Math.min(126, width * .27, height * .245);
    return { left: (innerWidth - width) / 2, top: safeTop,
      width, height, cardWidth, cardHeight: cardWidth / ratio };
  }
  const cardWidth = Math.min(112, width * .22, height / (activeSpread === 'venus' ? 10 : ['inspiration', 'pyramid'].includes(activeSpread) ? 3.8 : SPREADS[activeSpread]?.slots.length > 3 ? 5.6 : 2.1));
  const cardHeight = cardWidth / ratio;
  const slots = SPREADS[activeSpread]?.slots || [];
  slots.forEach(([, x, y], i) => slots.slice(i + 1).forEach(([, otherX, otherY]) => {
    if (x === otherX && y !== otherY) {
      height = Math.max(height, (cardHeight + 30) / Math.abs(y - otherY));
    }
  }));
  // Shift phone layouts down together with their snapped cards.
  const mobileOffset = innerWidth <= 600 ? Math.min(42, innerHeight * .05) : 0;
  const top = safeTop + Math.max(0, (availableHeight - height) / 2) + mobileOffset
    + (activeSpread === 'hexagram' ? Math.min(44, availableHeight * .08)
      : activeSpread === 'seasons' ? 20 : 0);
  return { left: (innerWidth - width) / 2, top, width, height, cardWidth, cardHeight };
}
function renderSpread() {
  spreadLayer.replaceChildren();
  const exclusive = currentDeck._exclusiveSpread;
  spreadDrawer.querySelectorAll('button').forEach(b => {
    b.hidden = exclusive ? b.dataset.spread !== exclusive : b.dataset.spread === 'stock-monthly';
    b.setAttribute('aria-pressed', String((b.dataset.spread || null) === activeSpread));
  });
  spreadDrawer.querySelector('.spread-help').hidden = !!exclusive;
  if (!activeSpread) return;
  const spreadCards = placedCards.filter(card => card.isConnected && cardFitsActiveSpread(card));
  const g = spreadGeometry();
  spreadSlots().forEach(([label, x, y], index) => {
    const slot = document.createElement('div');
    slot.className = 'spread-slot';
    slot.dataset.slot = index;
    Object.assign(slot.style, { left: `${g.left + x * g.width - g.cardWidth / 2}px`, top: `${g.top + y * g.height - g.cardHeight / 2}px`, width: `${g.cardWidth}px`, height: `${g.cardHeight}px` });
    const caption = document.createElement('span'); caption.textContent = label; slot.append(caption);
    if (activeSpread === 'seasons') {
      slot.classList.add('season-slot');
      slot.setAttribute('role', 'button'); slot.tabIndex = 0;
      slot.setAttribute('aria-label', `抽取${label}`);
      slot.setAttribute('aria-pressed', String(index === seasonSlot));
      if (index === seasonSlot) slot.classList.add('selected');
      slot.onclick = () => selectSeasonSlot(index);
      slot.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectSeasonSlot(index); } };
    }
    if (spreadCards.some(c => c.dataset.spreadSlot === String(index))) slot.classList.add('occupied');
    spreadLayer.append(slot);
  });
  if (activeSpread === 'stock-monthly') {
    const controls = document.createElement('div');
    controls.className = 'stock-draw-status';
    controls.style.top = `${g.top + g.height * .66 + g.cardHeight / 2 + 29}px`;
    const decision = spreadCards[0];
    controls.setAttribute('role', 'status');
    controls.textContent = !decision ? '从扇形牌堆拖出决策牌'
      : !decision.classList.contains('revealed') ? '点击翻开决策牌'
      : spreadCards.length < SPREADS['stock-monthly'].slots.length
        ? `从扇形牌堆拖出${SPREADS['stock-monthly'].slots[spreadCards.length][0]}趋势牌`
        : stockReadingComplete() ? '点击「记录」保存本次牌阵' : '点击翻开趋势牌';
    spreadLayer.append(controls);
  }
  if (activeSpread === 'inspiration') {
    const swap = document.createElement('button');
    swap.className = 'spread-swap'; swap.type = 'button';
    swap.textContent = '⇅';
    const swapLabel = `${inspirationSwapped ? '自己在下排' : '自己在上排'}，点击上下互换`;
    swap.setAttribute('aria-label', swapLabel);
    swap.title = swapLabel;
    swap.setAttribute('aria-pressed', String(inspirationSwapped));
    swap.style.left = `${g.left + g.width + 12}px`;
    swap.style.top = `${g.top + g.height * .51}px`;
    swap.onclick = () => {
      inspirationSwapped = !inspirationSwapped;
      renderSpread();
      placedCards.filter(c => c.dataset.spreadSlot !== undefined).forEach(c => snapToSpread(c, true, c.dataset.spreadSlot));
    };
    spreadLayer.append(swap);
  }
}
function cardFitsActiveSpread(card) {
  return Boolean(card._cardData?.stockRole) === (activeSpread === 'stock-monthly');
}
function snapToSpread(card, force = false, desiredSlot) {
  if (!activeSpread || !card?.isConnected || !cardFitsActiveSpread(card)) return;
  if (activeSpread === 'stock-monthly' && (!force || desiredSlot === undefined)) return;
  const rect = card.getBoundingClientRect();
  const slots = [...spreadLayer.querySelectorAll('.spread-slot')].map(el => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ el }) => activeSpread !== 'seasons' || SEASON_GROUPS[Number(el.dataset.slot)] === tarotGroup(card._cardData))
    .filter(({ el }) => !placedCards.some(c => c !== card && c.isConnected &&
      cardFitsActiveSpread(c) && c.dataset.spreadSlot === el.dataset.slot));
  slots.sort((a, b) => Math.hypot(a.r.x + a.r.width / 2 - rect.x - rect.width / 2, a.r.y + a.r.height / 2 - rect.y - rect.height / 2) - Math.hypot(b.r.x + b.r.width / 2 - rect.x - rect.width / 2, b.r.y + b.r.height / 2 - rect.y - rect.height / 2));
  const target = desiredSlot !== undefined ? slots.find(s => s.el.dataset.slot === String(desiredSlot)) : slots[0];
  if (!target) { delete card.dataset.spreadSlot; renderSpread(); return; }
  const distance = Math.hypot(target.r.x + target.r.width / 2 - rect.x - rect.width / 2, target.r.y + target.r.height / 2 - rect.y - rect.height / 2);
  if (!force && distance > Math.max(target.r.width, target.r.height) * .85) { delete card.dataset.spreadSlot; renderSpread(); return; }
  card.dataset.spreadSlot = target.el.dataset.slot;
  const ratio = Number(card.style.getPropertyValue('--card-image-ratio')) || 2 / 3;
  const w = Math.min(target.r.width, target.r.height * ratio);
  card.style.width = `${w / fanScale}px`;
  card.style.left = `${target.r.x + (target.r.width - w) / 2 - (1 - fanScale) * (w / fanScale) / 2}px`;
  card.style.top = `${target.r.y + (target.r.height - w / ratio) / 2 - (1 - fanScale) * (w / fanScale / ratio) / 2}px`;
  renderSpread();
}
for (const event of ['pointerup', 'mouseup']) document.addEventListener(event, e => {
  const card = e.target.closest?.('.placed-card');
  if (card) setTimeout(() => snapToSpread(card), 0);
});
window.addEventListener('resize', () => {
  renderSpread();
  placedCards.filter(c => c.dataset.spreadSlot !== undefined).forEach(c => snapToSpread(c, true, c.dataset.spreadSlot));
});

function captureSpread() {
  const g = spreadGeometry();
  const slots = activeSpread ? spreadSlots() : [];
  const cards = activeSpread === 'stock-monthly' ? stockPlacedCards() : placedCards.filter(c => c.isConnected);
  return { type: activeSpread, lenormandMode: currentDeck._lenormandMode || undefined, slots, slotWidth: g.cardWidth / g.width, slotHeight: g.cardHeight / g.height, swapped: activeSpread === 'inspiration' && inspirationSwapped, aspect: g.width / g.height, cards: cards.map(c => {
    const r = c.getBoundingClientRect();
    const ratio = Number(c.style.getPropertyValue('--card-image-ratio')) || 2 / 3;
    const slot = cardFitsActiveSpread(c) ? slots[Number(c.dataset.spreadSlot)] : undefined;
    const width = slot ? Math.min(g.cardWidth, g.cardHeight * ratio) : r.width / (fanScale || 1);
    const height = width / ratio;
    const centerX = slot ? g.left + slot[1] * g.width : r.x + r.width / 2;
    const centerY = slot ? g.top + slot[2] * g.height : r.y + r.height / 2;
    const copy = c.cloneNode(true);
    copy.querySelectorAll('.card-image-status').forEach(status => status.remove());
    return { data: c._cardData, reversed: c.dataset.reversed === 'true', revealed: c.classList.contains('revealed'), slot: slot ? c.dataset.spreadSlot : undefined, html: copy.innerHTML, className: c.className, ratio: c.style.getPropertyValue('--card-image-ratio'), x: (centerX - width / 2 - g.left) / g.width, y: (centerY - height / 2 - g.top) / g.height, w: width / g.width };
  }) };
}
function recordArtwork(value) {
  if (typeof value !== 'string') return '';
  if (/^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value)) return value;
  try {
    const url = new URL(value, location.href);
    const artwork = new URL('图片/', location.href);
    if (url.origin === artwork.origin && url.pathname.startsWith(artwork.pathname) &&
        /\.(?:png|jpe?g|webp|svg)$/i.test(url.pathname)) return url.origin + url.pathname;
  } catch {}
  return '';
}

function recordCardFace(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  for (const node of template.content.querySelectorAll('*')) {
    if (!['DIV', 'SPAN', 'IMG'].includes(node.tagName)) {
      node.remove();
      continue;
    }
    for (const {name, value} of [...node.attributes]) {
      if (name === 'src' && node.tagName === 'IMG') {
        const src = recordArtwork(value);
        if (src) { node.setAttribute('src', src); continue; }
      }
      if (['class', 'alt', 'aria-label', 'aria-hidden', 'draggable'].includes(name)) continue;
      if (name === 'style' && !/url|image-set|expression|attr\(|[\\@"'<>]|\/\*/i.test(value)) continue;
      node.removeAttribute(name);
    }
  }
  return template.content;
}

function recordCardText(value) {
  if (typeof value === 'string') return value.replace(/[&<>"']/g, ch => '&#' + ch.charCodeAt(0) + ';');
  if (Array.isArray(value)) return value.map(recordCardText);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, recordCardText(child)]));
  }
  return value;
}

function showSpreadRecord(spread) {
  rpPhoto.replaceChildren();
  const tip = document.createElement('div'); tip.className = 'spread-record-tip';
  const modeLabel = { classic: '经典36张', rana: 'Rana40张' }[spread.lenormandMode];
  tip.textContent = [SPREADS[spread.type]?.name || '自由抽牌', modeLabel, '点击卡牌放大查看'].filter(Boolean).join(' · ');
  const board = document.createElement('div'); board.className = 'spread-record-board';
  board.dataset.spread = spread.type;
  const aspect = spread.aspect || 1;
  const slotWidth = spread.slotWidth || Math.min(.22, (spread.cards.find(c => c.slot !== undefined)?.w || .2));
  const slotHeight = spread.slotHeight || slotWidth * 1.5 * (spread.aspect || 1);
  const slots = spread.slots || SPREADS[spread.type]?.slots || [];
  // Use width-based units for both axes so cropping preserves card proportions.
  const bounds = slots.map(([, x, y]) => ({
    left: x - slotWidth * .7, right: x + slotWidth * .7,
    top: (y - slotHeight / 2) / aspect,
    bottom: (y + slotHeight / 2) / aspect + .075
  }));
  spread.cards.forEach(c => bounds.push({ left:c.x, right:c.x + c.w,
    top:c.y / aspect, bottom:c.y / aspect + c.w / (Number(c.ratio) || 2 / 3) }));
  const left = Math.min(...bounds.map(b => b.left)) - .025;
  const top = Math.min(...bounds.map(b => b.top)) - .025;
  const width = Math.max(...bounds.map(b => b.right)) + .025 - left;
  const height = Math.max(...bounds.map(b => b.bottom)) + .025 - top;
  board.style.aspectRatio = String(width / height);
  slots.forEach(([label, x, y], index) => {
    const slot = document.createElement('div'); slot.className = 'spread-record-slot';
    Object.assign(slot.style, { left: `${(x - left) / width * 100}%`, top: `${(y / aspect - top) / height * 100}%`, width: `${slotWidth / width * 100}%`, height: `${slotHeight / aspect / height * 100}%` });
    if (spread.cards.some(c => String(c.slot) === String(index))) slot.classList.add('occupied');
    const caption = document.createElement('span'); caption.textContent = label; slot.append(caption);
    board.append(slot);
  });
  spread.cards.forEach(saved => {
    const card = document.createElement('div'); card.className = saved.className;
    card.append(recordCardFace(saved.html));
    const cardData = recordCardText(saved.data);
    cardData._imgUrl = recordArtwork(saved.data._imgUrl);
    if (!/^[\w-]+$/.test(cardData._themeArt)) delete cardData._themeArt;
    card._cardData = cardData;
    card.dataset.cardId = saved.data.id; card.dataset.reversed = String(saved.reversed);
    card.style.setProperty('--card-image-ratio', saved.ratio);
    Object.assign(card.style, { position: 'absolute', left: `${(saved.x - left) / width * 100}%`, top: `${(saved.y / aspect - top) / height * 100}%`, width: `${saved.w / width * 100}%`, transform: 'none', margin: '0' });
    card.onclick = () => openCardZoom(card, cardData.name);
    board.append(card);
  });
  rpPhoto.append(tip, board);
  if (spread.type === 'stock-monthly') {
    const field = document.createElement('div');
    field.className = 'rp-field stock-match-field';
    const label = document.createElement('label');
    label.htmlFor = 'rpStockMatch';
    label.textContent = '上月行情吻合度（选填）';
    const select = document.createElement('select');
    select.id = label.htmlFor;
    select.add(new Option('请选择', ''));
    STOCK_MATCH_OPTIONS.forEach(value => select.add(new Option(value, value)));
    select.value = STOCK_MATCH_OPTIONS.includes(spread.stockMatch) ? spread.stockMatch : '';
    field.append(label, select);
    rpPhoto.append(field);
  }
}
renderSpread();
new MutationObserver(() => {
  if (activeSpread) renderSpread();
}).observe(document.body, { childList: true });
new MutationObserver(() => {
  renderSpread();
  placedCards.filter(c => c.dataset.spreadSlot !== undefined).forEach(c => snapToSpread(c, true, c.dataset.spreadSlot));
}).observe(fanArea, { attributes: true, attributeFilter: ['class'] });
