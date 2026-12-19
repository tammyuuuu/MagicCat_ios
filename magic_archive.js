const MagicArchive = (() => {
  const {check, object, known, equal, validateLocal, validateTree, mergeLocal} = MagicArchiveData;
  const fields = ['meta'];
  const journalKey = 'magic-archive:pending-v1';
  const registered = new Map();
  const domainKey = name => 'magic-archive:domain:' + name;
  const sizeLimit = 24 * 1024 * 1024;
  const snapshot = () => Object.fromEntries(Object.keys(localStorage).filter(known).sort()
    .map(key => [key, localStorage.getItem(key)]));
  const pack = (local, extensions = {}) => ({
    format: 'magiccat', version: 1, local,
    ...(Object.keys(extensions).length ? {extensions} : {})
  });

  function register(name, adapter) {
    check(/^[a-z][a-z0-9-]+$/.test(name) && !registered.has(name));
    check(Number.isSafeInteger(adapter.version) && adapter.version > 0 &&
      typeof adapter.validate === 'function' && typeof adapter.merge === 'function');
    registered.set(name, adapter);
  }

  async function checksum(archive) {
    const bytes = new TextEncoder().encode(JSON.stringify(archive));
    const result = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(result), value => value.toString(16).padStart(2, '0')).join('');
  }

  async function decode(text) {
    const archive = parse(text);
    const raw = JSON.parse(text);
    if (Object.hasOwn(raw, 'sha256')) {
      const {sha256, ...body} = raw;
      check(await checksum(body) === sha256, '完整性校验失败，请重新选择原始档案。');
    }
    return archive;
  }

  function parse(text) {
    check(typeof text === 'string' && text.length <= sizeLimit, '档案文件过大。');
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('文件无法解析为 JSON。'); }
    validateTree(data);
    check(object(data));
    if (data.format === 'magiccat' && data.version === 0 && Object.keys(data).every(k => ['format', 'version', 'local'].includes(k))) {
      return {...pack(validateLocal(data.local)), version: 0};
    }
    if (Object.keys(data).length && Object.keys(data).every(known)) return {...pack(validateLocal(data)), version: 0};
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
    check(data.player == null, '请使用支持该数据域的版本导入这份档案。');
    return pack(validateLocal(data.local), extensions);
  }

  // Journal and extension data have their own database. Existing application keys remain in localStorage.
  function open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('magiccat_archive', 1);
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
          const extensions = Object.fromEntries(extensionReads.filter(([, read]) => read.result !== undefined)
            .map(([name, read]) => [name, read.result]));
          output = work({meta, extensions, pending: pending.result});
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
      return transaction(db, 'readonly', ({extensions, pending}) => {
        check(!pending, '请在支持档案恢复的浏览器中完成上次操作。');
        return pack(snapshot(), extensions);
      });
    });
    return {...archive, sha256: await checksum(archive)};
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

  // Prepared journal commits before any legacy writes. Its deletion commits with the extension writes.
  async function restore(file, mode, expected) {
    check(mode === 'merge' || mode === 'replace');
    const {sha256, ...snapshotBefore} = expected;
    expected = snapshotBefore;
    check(file.version !== 0 || mode === 'merge', '旧版零散档案仅支持合并。');
    check(navigator.locks, '当前浏览器无法安全锁定档案。请用支持档案恢复的新版浏览器。');
    const parsed = parse(JSON.stringify(file));
    return exclusive(async db => {
      await recover(db);
      const prepared = await transaction(db, 'readwrite', ({meta, extensions}) => {
        const local = snapshot();
        check(equal(expected, pack(local, extensions)), '预览后本机档案已有变化，请重新选择文件。');
        const nextLocal = mode === 'merge' ? mergeLocal(local, parsed.local) : parsed.local;
        const rows = changes(local, validateLocal(nextLocal));
        const nextDomains = nextExtensions(extensions, parsed.extensions || {}, mode);
        if (!rows.length && equal(nextDomains, extensions)) return null;
        meta.put({rows}, journalKey);
        return {rows, nextDomains};
      });
      if (!prepared) return false;
      let touched = false;
      try {
        await transaction(db, 'readwrite', ({meta, extensions, pending}) => {
          check(pending && equal(expected, pack(snapshot(), extensions)),
            '应用档案前，本机数据已有变化，请重新预览。');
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

  return {backup, decode, parse, restore, register, sizeLimit};
})();
