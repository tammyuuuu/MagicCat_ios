(() => {
  const create = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const button = (label, action) => {
    const node = create('button', label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  };

  function mount(panel) {
    const title = panel.querySelector('.ts-title') || create('h2', '', 'magic-archive-title');
    title.textContent = '魔法设置';
    if (!title.parentNode) panel.prepend(title);
    panel.setAttribute('aria-label', '魔法设置');
    document.querySelector('#themeToggle, #birdThemeToggle, #wishThemeToggle')?.setAttribute('aria-label', '魔法设置');

    // 显化之境的魔法设置只保留配色入口，不显示「完整备份」。
    if (panel.matches('dialog#themeSheet')) return;

    const section = create('section', '', 'magic-archive magic-archive-full');
    const heading = create('h3', '完整备份');
    const exportFull = button('导出完整备份', exportFullBackup);
    const picker = create('input');
    picker.type = 'file';
    picker.accept = '.zip';
    picker.hidden = true;
    const restoreFull = button('从备份恢复', () => { picker.value = ''; picker.click(); });
    const fullStatus = create('p', '', 'magic-archive-status');
    fullStatus.setAttribute('aria-live', 'polite');
    section.append(heading, exportFull, restoreFull, picker, fullStatus);
    const anchor = panel.querySelector(':scope > a');
    if (anchor) panel.insertBefore(section, anchor); else panel.append(section);

    const review = create('dialog', '', 'magic-review');
    review.setAttribute('aria-labelledby', 'magicReviewTitle');
    const reviewTitle = create('h2');
    reviewTitle.id = 'magicReviewTitle';
    const description = create('p');
    const overview = create('table', '', 'magic-archive-overview');
    const actions = create('div', '', 'magic-archive-actions');
    const close = button('关闭', () => review.close());
    review.append(reviewTitle, description, overview, actions, close);
    document.body.append(review);

    let busy = false;
    review.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
    function show(titleText, message, rows = [], buttons = []) {
      reviewTitle.textContent = titleText;
      description.textContent = message;
      overview.replaceChildren();
      overview.hidden = !rows.length;
      for (const [label, ...values] of rows) {
        const row = overview.insertRow();
        const labelCell = create('th', label);
        labelCell.scope = 'row';
        row.append(labelCell);
        for (const value of values) row.insertCell().textContent = value;
      }
      actions.replaceChildren(...buttons);
      if (!review.open) review.showModal();
    }
    function fail(error) {
      show('操作失败', error.name === 'QuotaExceededError' ?
        '本机存储空间不足，已停止导入。请腾出空间后重试。' :
        error.message || '请检查文件与本机存储后重试。');
    }
    async function task(work) {
      if (busy) return;
      busy = true;
      close.disabled = true;
      try { await work(); } catch (error) { fail(error); }
      finally { busy = false; close.disabled = false; }
    }
    function fullSaveActions(file) {
      const download = button('保存到文件', () => {
        const url = URL.createObjectURL(file);
        const anchor = create('a');
        anchor.href = url;
        anchor.download = file.name;
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        review.close();
      });
      let share = false;
      try { share = navigator.canShare?.({files: [file]}); } catch {}
      if (!share) return [download];
      return [
        button('分享或保存到「文件」', () => task(async () => {
          try { await navigator.share({files: [file]}); }
          catch (error) { if (error.name !== 'AbortError') download.focus(); }
        })),
        download
      ];
    }
    async function exportFullBackup() {
      if (busy) return;
      busy = true;
      exportFull.disabled = true;
      restoreFull.disabled = true;
      fullStatus.textContent = '正在准备完整备份…';
      try {
        const result = await MagicBackup.exportPackage();
        fullStatus.textContent = `已生成完整备份：${result.groups} 组 · ${result.files} 张图片 · ${(result.bytes / 1024 / 1024).toFixed(1)} MB`;
        show('导出完整备份', '备份包含已下载牌组的图片和魔法档案。请保存到「文件」或 iCloud Drive。',
          [['文件', result.file.name], ['牌组', result.groups + ' 组'], ['图片', result.files + ' 张'], ['大小', (result.bytes / 1024 / 1024).toFixed(1) + ' MB']],
          fullSaveActions(result.file));
      } catch (error) {
        fullStatus.textContent = error.message || '导出完整备份失败';
        show('导出完整备份失败', error.message || '请稍后重试');
      } finally {
        busy = false;
        exportFull.disabled = false;
        restoreFull.disabled = false;
      }
    }
    picker.addEventListener('change', async () => {
      const file = picker.files?.[0];
      if (!file || busy) return;
      busy = true;
      exportFull.disabled = true;
      restoreFull.disabled = true;
      fullStatus.textContent = '正在读取备份并验证图片…';
      try {
        const result = await MagicBackup.restorePackage(file);
        fullStatus.textContent = `恢复 ${result.restored}/${result.total}` + (result.skipped ? ` · 跳过 ${result.skipped}` : '');
        const actions = [];
        if (result.archive) actions.push(button('恢复备份中的魔法档案', () => task(async () => {
          if (!confirm('将用备份中的魔法档案恢复本机记录与设置，确认继续？')) return;
          const current = await MagicArchive.backup();
          await MagicArchive.restore(result.archive, 'replace', current);
          location.reload();
        })));
        show('恢复完整备份', '已按当前牌库清单的地址和 SHA-256 校验，写入已下载图片缓存；已有缓存不会清空。',
          [['恢复', result.restored + '/' + result.total], ['跳过', String(result.skipped)]], actions);
      } catch (error) {
        fullStatus.textContent = error.message || '从备份恢复失败';
        show('恢复完整备份失败', error.message || '请检查备份文件后重试。');
      } finally {
        busy = false;
        exportFull.disabled = false;
        restoreFull.disabled = false;
        picker.value = '';
      }
    });
  }

  const panel = document.getElementById('themeSheet') || document.getElementById('birdPalette') || document.getElementById('wishPalette');
  if (panel?.matches('section#themeSheet') && document.readyState === 'loading') {
    // The deferred offline library adds its wallpaper download button before this event.
    document.addEventListener('DOMContentLoaded', () => mount(panel), {once: true});
  } else if (panel) mount(panel);
  else {
    // EastNav creates the feather menu after the page's theme initializer.
    const observer = new MutationObserver(() => {
      const palette = document.getElementById('birdPalette') || document.getElementById('wishPalette');
      if (!palette) return;
      observer.disconnect();
      mount(palette);
    });
    observer.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['id']});
  }
})();
