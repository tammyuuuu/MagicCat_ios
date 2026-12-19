/* The white-tiger app keeps ownership of the player schema and gameplay transitions. */
const MagicArchive = (() => {
  const {check, object, known, equal, validateLocal, validateTree, mergeLocal} = MagicArchiveData;
  const fields = Object.keys(LingRules.blank());
  const journalKey = 'magic-archive:pending-v1';
  const registered = new Map();
  const domainKey = name => 'magic-archive:domain:' + name;
  const sizeLimit = 24 * 1024 * 1024;
  const snapshot = () => Object.fromEntries(Object.keys(localStorage).filter(known).sort()
    .map(key => [key, localStorage.getItem(key)]));
  const pack = (local, player, extensions = {}) => ({
    format: 'magiccat', version: 1, local, player,
    ...(Object.keys(extensions).length ? {extensions} : {})
  });

  function register(name, adapter) {
    check(/^[a-z][a-z0-9-]+$/.test(name) && !registered.has(name));
    check(Number.isSafeInteger(adapter.version) && adapter.version > 0 &&
      typeof adapter.validate === 'function' && typeof adapter.merge === 'function');
    registered.set(name, adapter);
  }

  function validatePlayer(player) {
    const result = MagicStore.validate(player);
    const clean = value => typeof value === 'string' && !/[<>]/.test(value);
    for (const version of result.natal) {
      check([version.path, version.pattern, version.strength, version.climate].every(clean));
      for (const list of [version.favorable, version.conditional, version.reasons, version.conflicts, version.directions]) {
        check(Array.isArray(list) && list.every(clean));
      }
      check(version.columns.every(column => object(column) && [column.name, column.god, column.hidden].every(clean)));
      check(version.scores.every(score => object(score) && Object.hasOwn(LingRules.catalog, score.id) &&
        Number.isFinite(score.weight) && Number.isFinite(score.value)));
      if (version.mutation != null) check(Array.isArray(version.mutation) && version.mutation.every(clean));
      if (version.basis?.used != null) check(clean(version.basis.used));
    }
    return result;
  }

  function parse(text) {
    check(typeof text === 'string' && text.length <= sizeLimit, '档案文件过大。');
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('文件无法解析为 JSON。'); }
    validateTree(data);
    check(object(data));
    if (data.format === 'magiccat' && data.version === 0 && Object.keys(data).every(k => ['format', 'version', 'local'].includes(k))) {
      return pack(validateLocal(data.local), null);
    }
    if (Object.keys(data).length && Object.keys(data).every(known)) return pack(validateLocal(data), null);
    check(data.format === 'magiccat' && data.version === 1, '此文件的档案类型或版本暂不支持。');
    check(Object.keys(data).every(k => ['format', 'version', 'local', 'player', 'extensions', 'sha256'].includes(k)));
    const extensions = Object.hasOwn(data, 'extensions') ? data.extensions : {};
    check(object(extensions));
    for (const [name, entry] of Object.entries(extensions)) {
      const adapter = registered.get(name);
      check(adapter && object(entry) && entry.version === adapter.version && Object.hasOwn(entry, 'data'),
        '请先更新应用，再导入此档案的扩展数据。');
      adapter.validate(entry.data);
    }
    return pack(validateLocal(data.local), validatePlayer(data.player), extensions);
  }

  // Reuse the existing DB version and object stores to serialize with MagicStore.apply.
  function open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('magicbird_cultivation', 1);
      request.onupgradeneeded = () => {
        for (const field of fields) request.result.createObjectStore(field);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('请关闭其他魔法猫页面，再试一次。'));
    });
  }

  function transaction(db, mode, work, rollback) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(fields, mode);
      const meta = tx.objectStore('meta');
      const playerReads = fields.map(field => tx.objectStore(field).get('player'));
      const extensionReads = [...registered.keys()].map(name => [name, meta.get(domainKey(name))]);
      const pending = meta.get(journalKey);
      let output, error;
      tx.oncomplete = () => resolve(output);
      tx.onabort = () => {
        try { rollback?.(); } catch {
          reject(new Error('即时回滚受阻，原数据已留在本机恢复日志中。解除存储限制后重新打开魔法设置。'));
          return;
        }
        reject(error || tx.error || new Error('写入失败，原数据已保留。'));
      };
      pending.onsuccess = () => {
        try {
          const storedPlayer = playerReads.every(read => read.result === undefined) ? LingRules.blank() :
            Object.fromEntries(fields.map((field, i) => [field, playerReads[i].result]));
          const player = LingRules.migrate(MagicStore.validate(storedPlayer));
          const extensions = Object.fromEntries(extensionReads.filter(([, read]) => read.result !== undefined)
            .map(([name, read]) => [name, read.result]));
          output = work({tx, meta, player, extensions, pending: pending.result});
        } catch (cause) {
          error = cause;
          tx.abort();
        }
      };
    });
  }

  async function exclusive(work) {
    const run = async () => {
      const db = await open();
      try { return await work(db); } finally { db.close(); }
    };
    if (navigator.locks) return navigator.locks.request('magiccat-archive-v1', run);
    return run();
  }

  function changes(current, next) {
    return [...new Set([...Object.keys(current), ...Object.keys(next)])].sort()
      .filter(key => current[key] !== next[key]).map(key => [key, current[key] ?? null, next[key] ?? null]);
  }

  function writeLocal(rows, target) {
    const entries = rows.map(row => [row[0], row[target], localStorage.getItem(row[0])])
      .filter(([, next, current]) => next !== current);
    for (const [key, next, current] of entries) {
      if (next === null || (current !== null && next.length < current.length)) {
        if (next === null) localStorage.removeItem(key);
        else localStorage.setItem(key, next);
      }
    }
    for (const [key, next, current] of entries) {
      if (next !== null && (current === null || next.length >= current.length)) localStorage.setItem(key, next);
    }
  }

  async function recover(db) {
    return transaction(db, 'readwrite', ({meta, pending}) => {
      if (!pending) return false;
      // A different value may be a newer write from an older window. Preserve it.
      const recoverable = pending.rows.filter(([key, before, after]) => {
        const actual = localStorage.getItem(key);
        return actual === before || actual === after;
      });
      check(recoverable.length === pending.rows.length, '有其他页面修改了待恢复的数据。恢复日志仍在本机，请先保存目前可见的记录。');
      writeLocal(recoverable, 1);
      meta.delete(journalKey);
      return true;
    });
  }

  async function backup() {
    const archive = await exclusive(async db => {
      if (navigator.locks) await recover(db);
      return transaction(db, 'readonly', ({player, extensions, pending}) => {
        check(!pending, '请在支持档案恢复的浏览器中完成上次操作。');
        return pack(snapshot(), validatePlayer(player), extensions);
      });
    });
    return {...archive, sha256: await MagicStore.checksum(archive)};
  }

  function nextExtensions(current, incoming, mode) {
    const result = {...current};
    for (const [name, entry] of Object.entries(incoming)) {
      const adapter = registered.get(name);
      const data = mode === 'merge' && current[name] ? adapter.merge(current[name].data, entry.data) : entry.data;
      adapter.validate(data);
      result[name] = {version: adapter.version, data};
    }
    return result;
  }

  // Prepared journal commits before any legacy writes. Its deletion commits with the player update.
  async function restore(file, mode, expected) {
    check(mode === 'merge' || mode === 'replace');
    const {sha256, ...snapshotBefore} = expected;
    expected = snapshotBefore;
    check(file.player !== null || mode === 'merge', '旧版零散档案仅支持合并。');
    check(navigator.locks, '当前浏览器无法安全锁定档案。请用支持档案恢复的新版浏览器。');
    const parsed = file.player === null ? parse(JSON.stringify({format: 'magiccat', version: 0, local: file.local})) :
      parse(JSON.stringify(file));
    return exclusive(async db => {
      await recover(db);
      const prepared = await transaction(db, 'readwrite', ({meta, player, extensions}) => {
        const local = snapshot();
        check(equal(expected, pack(local, player, extensions)), '预览后本机档案已有变化，请重新选择文件。');
        const nextLocal = mode === 'merge' ? mergeLocal(local, parsed.local) : parsed.local;
        const rows = changes(local, validateLocal(nextLocal));
        const nextPlayer = parsed.player === null ? player :
          mode === 'merge' ? MagicStore.mergePlayer(player, parsed.player) : LingRules.migrate(parsed.player);
        const nextDomains = nextExtensions(extensions, parsed.extensions || {}, mode);
        const playerChanged = !equal({...nextPlayer, meta: {...nextPlayer.meta, revision: player.meta.revision}}, player);
        if (!rows.length && !playerChanged && equal(nextDomains, extensions)) return null;
        if (playerChanged) {
          nextPlayer.meta.revision = Math.max(player.meta.revision, nextPlayer.meta.revision) + 1;
          validatePlayer(nextPlayer);
        }
        meta.put({rows}, journalKey);
        return {rows, nextPlayer, playerChanged, nextDomains};
      });
      if (!prepared) return false;
      let touched = false;
      try {
        await transaction(db, 'readwrite', ({tx, meta, player, extensions, pending}) => {
          check(pending && equal(expected, pack(snapshot(), player, extensions)),
            '应用档案前，本机数据已有变化，请重新预览。');
          if (prepared.playerChanged) {
            for (const field of fields) tx.objectStore(field).put(prepared.nextPlayer[field], 'player');
          }
          for (const [name, entry] of Object.entries(prepared.nextDomains)) {
            if (!equal(entry, extensions[name])) meta.put(entry, domainKey(name));
          }
          touched = true;
          writeLocal(prepared.rows, 2);
          meta.delete(journalKey);
        }, () => { if (touched) writeLocal(prepared.rows, 1); });
      } catch (error) {
        // If a concurrent write prevented any change, discard only our unused journal.
        if (!touched) await transaction(db, 'readwrite', ({meta}) => { meta.delete(journalKey); });
        else await recover(db);
        throw error;
      }
      return true;
    });
  }

  return {backup, parse, restore, register, sizeLimit};
})();
