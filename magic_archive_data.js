/* Persistent application keys, including retired versions still on installed devices. */
const MagicArchiveData = (() => {
  const groups = {
    '占卜记录': ['magiccat_records', 'xuanniao_records', 'zhuque_qian_records', 'lingqi_records', 'xiaoliuren_records'],
    '显化与仪式': ['manifest_records', 'manifest_wish_practices_v1', 'manifest_hidden_wishes_v1',
      'manifest_intention', 'manifest_mystic_v1', 'manifest_altar_mind_v1', 'magiccat_candle_room_v1',
      'magiccat_noir_selection_v1'],
    '心念与旧版收藏': ['manifest_xinnian_v1', 'manifest_xinjing_v1', 'magiccatbird_love_v1',
      'manifest_love_space_v1', 'manifest_abundance_v1', 'manifest_abundance_longterm_v2',
      'manifest_layouts_v1', 'magiccat_sanctum'],
    '祝祷、守约与花篮': ['zhudao_ting_wishes_v1', 'qinglong_flower_harvests_v1',
      'qinglong_grass_watering_v1', 'qinglong_seed_variety_v1', 'qinglong_garden_empty_v1'],
    '配色、壁纸与偏好': ['magiccat_reading_theme', 'magiccat_reading_wallpapers',
      'magiccat_lenormand_mode', 'magicbird_theme', 'xuanniao_sound']
  };
  const strings = new Set(['manifest_intention', 'magiccat_reading_theme', 'magiccat_lenormand_mode',
    'magicbird_theme', 'xuanniao_sound', 'qinglong_grass_watering_v1', 'qinglong_seed_variety_v1',
    'qinglong_garden_empty_v1']);
  const lists = new Set(['magiccat_records', 'xuanniao_records', 'zhuque_qian_records', 'lingqi_records', 'xiaoliuren_records', 'manifest_records', 'manifest_wish_practices_v1',
    'manifest_hidden_wishes_v1', 'manifest_layouts_v1', 'magiccat_sanctum', 'zhudao_ting_wishes_v1',
    'qinglong_flower_harvests_v1']);
  const history = /^magiccat_(amber|noir)_history_v1:[\w:-]+$/;
  const keys = new Set(Object.values(groups).flat());
  const known = key => keys.has(key) || history.test(key);
  const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
  const token = value => typeof value === 'string' && /^[\w:-]+$/.test(value);
  const check = (pass, message = '档案内容不符合格式。') => { if (!pass) throw new Error(message); };
  const screenshot = value => typeof value === 'string' &&
    /^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value);

  function validateTree(value, depth = 0) {
    check(depth < 60, '档案嵌套层级过深。');
    if (typeof value === 'number') check(Number.isFinite(value));
    if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        check(!['__proto__', 'constructor', 'prototype'].includes(key));
        validateTree(child, depth + 1);
      }
    }
  }

  function validateLocal(local) {
    check(object(local));
    for (const [key, raw] of Object.entries(local)) {
      check(known(key) && typeof raw === 'string', '档案含有未知的数据项。');
      if (strings.has(key)) {
        if (key === 'qinglong_grass_watering_v1') check(/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)));
        continue;
      }
      try {
        const data = JSON.parse(raw);
        validateTree(data);
        if (lists.has(key)) {
          check(Array.isArray(data));
          if (key !== 'manifest_hidden_wishes_v1') check(data.every(object));
        } else check(object(data));
        if (key === 'magiccat_records') {
          for (const row of data) {
            if (row.id != null) check(token(String(row.id)));
            if (row.img) check(screenshot(row.img));
            if (row.spread) {
              check(object(row.spread) && Array.isArray(row.spread.cards));
              check(row.spread.cards.every(card => object(card) && object(card.data) && typeof card.html === 'string'));
              if (row.spread.slots != null) check(Array.isArray(row.spread.slots) && row.spread.slots.every(Array.isArray));
            }
          }
        }
        if (key === 'manifest_records') {
          for (const row of data) if (row.img) check(screenshot(row.img));
        }
        if (key === 'xuanniao_records') {
          for (const row of data) {
            if (row.hasMoving || row.moving != null) check(Array.isArray(row.moving));
            if (row.lines != null) check(Array.isArray(row.lines) && row.lines.every(n => [6, 7, 8, 9].includes(n)));
          }
        }
        if (key === 'zhuque_qian_records') {
          for (const row of data) {
            check(row.id == null || token(String(row.id)));
            check(row.system == null || ['guanyin', 'guandi', 'zhouyi'].includes(row.system));
          }
        }
        if (key === 'lingqi_records') {
          for (const row of data) {
            check(row.id == null || token(String(row.id)));
            check(row.counts == null || (Array.isArray(row.counts) && row.counts.length === 3 &&
              row.counts.every(n => Number.isInteger(n) && n >= 0 && n <= 4)));
          }
        }
        if (key === 'xiaoliuren_records') {
          for (const row of data) {
            check(row.id == null || token(String(row.id)));
            check(row.finalId == null || ['daan', 'liulian', 'suxi', 'chikou', 'xiaoji', 'kongwang'].includes(row.finalId));
            check(row.mode == null || ['now', 'set'].includes(row.mode));
          }
        }
        if (key === 'zhudao_ting_wishes_v1') {
          for (const row of data) {
            check(token(row.id) && (!row.status || token(row.status)) && (!row.carrier || token(row.carrier)));
            if (row.traces != null) check(Array.isArray(row.traces) && row.traces.every(object));
          }
        }
        if (key === 'magiccat_candle_room_v1') {
          check(Array.isArray(data.slots) && data.slots.length === 3 && Array.isArray(data.entries));
          for (const row of data.entries) check(object(row) && token(row.id) && Array.isArray(row.items));
        }
      } catch {
        throw new Error(`档案中的数据项 ${key} 格式无效。`);
      }
    }
    return local;
  }

  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (object(value)) {
      return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
    }
    return JSON.stringify(value);
  }

  const equal = (left, right) => canonical(left) === canonical(right);
  const identity = item => object(item) && item.id != null ? 'id:' + item.id : canonical(item);

  function union(current, incoming, mergeTraces = false) {
    const rows = new Map();
    for (const row of [...current, ...incoming]) {
      const id = identity(row);
      if (!rows.has(id)) rows.set(id, row);
      else if (mergeTraces && object(row) && Array.isArray(row.traces)) {
        const previous = rows.get(id);
        rows.set(id, {...previous, traces: union(previous.traces || [], row.traces)});
      }
    }
    return [...rows.values()];
  }

  const libraryKeys = new Set(['manifest_xinnian_v1', 'manifest_xinjing_v1', 'magiccatbird_love_v1', 'manifest_love_space_v1']);
  const libraryCollections = ['wishes', 'affirmations', 'sats', 'diary', 'occurrences', 'givings', 'visions',
    'favorites', 'themes', 'styles', 'personNames'];
  function mergeCollections(before, extra, collections) {
    const merged = {...extra, ...before};
    for (const field of collections) {
      if (Array.isArray(before[field]) && Array.isArray(extra[field])) merged[field] = union(before[field], extra[field]);
    }
    return merged;
  }

  function mergeLocal(current, incoming) {
    const result = {...incoming, ...current};
    for (const key of Object.keys(incoming)) {
      if (!Object.hasOwn(current, key) || current[key] === incoming[key] || strings.has(key) || history.test(key)) continue;
      const before = JSON.parse(current[key]);
      const extra = JSON.parse(incoming[key]);
      let merged = before;
      if (lists.has(key)) merged = union(before, extra, key === 'zhudao_ting_wishes_v1');
      else if (key === 'magiccat_reading_wallpapers') merged = {...extra, ...before};
      else if (key === 'magiccat_candle_room_v1') merged = {...before, entries: union(before.entries, extra.entries)};
      else if (libraryKeys.has(key)) {
        merged = mergeCollections(before, extra, libraryCollections);
        if (object(before.sections) && object(extra.sections)) {
          merged.sections = mergeCollections(before.sections, extra.sections, Object.keys(extra.sections));
        }
      } else if (key === 'manifest_abundance_longterm_v2' || key === 'manifest_abundance_v1') {
        merged = mergeCollections(before, extra, ['history', 'wishes', 'realAbundance', 'giving']);
        if (object(before.legacy) && object(extra.legacy)) merged.legacy = mergeCollections(before.legacy, extra.legacy, ['recordRefs']);
      }
      if (!equal(before, merged)) result[key] = JSON.stringify(merged);
    }
    return result;
  }

  function summarize(local) {
    const counts = Object.fromEntries(Object.keys(groups).map(label => [label, 0]));
    for (const [key, raw] of Object.entries(local)) {
      const label = history.test(key) ? '显化与仪式' : Object.keys(groups).find(name => groups[name].includes(key));
      if (!label) continue;
      let items = 1;
      if (lists.has(key)) {
        try {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) items = list.length;
        } catch {} // Export also preserves unreadable legacy strings verbatim.
      }
      counts[label] += items;
    }
    return counts;
  }

  return {known, object, check, validateTree, validateLocal, equal, mergeLocal, summarize};
})();
