/* Files is a view over the shared device store, never an OS filesystem browser. */
(() => {
  let root;
  let revision = 0;
  let sourceId = '';
  let sourcePickerOpen = false;
  const esc = value => window.IFMessagesView.escapeText(value ?? '');
  const store = () => window.IFFileStore;
  const accept = '.txt,.md,.html,.htm';
  function row(item, action = 'open-file') {
    const description = item.description?.trim();
    return `<article class="files-row" data-file-row="${item.id}"><button type="button" class="files-row-open" data-${action}="${item.id}"><span class="files-kind">${item.type.startsWith('image/') ? '▧' : '≡'}</span><strong>${esc(item.name)}</strong><span class="files-open-arrow" aria-hidden="true">›</span></button>
      <button type="button" class="files-description" data-edit-file-description="${item.id}" data-empty="${!description}">${esc(description || 'Add a description…')}</button>
      <small class="files-row-meta">${esc(store().sourceLabel(item.source))}<br>${esc(item.type)} · ${Math.ceil(item.size / 1024)} KB</small>${action === 'open-file' ? `<button type="button" class="files-delete" data-delete-file="${item.id}" aria-label="Delete ${esc(item.name)}">Delete</button>` : ''}</article>`;
  }
  function unmount() {
    revision++;
    root?.querySelectorAll('audio').forEach(audio => audio.pause());
    window.IFFilePreview?.close();
    root = undefined;
    sourceId = '';
    sourcePickerOpen = false;
  }
  async function refresh() {
    if (!root) return;
    const current = ++revision;
    const container = root;
    try {
      const query = container.querySelector('[name=fileSearch]').value;
      const type = container.querySelector('[name=fileType]').value;
      const all = (await store().list({query})).filter(item => !item.type.startsWith('image/'));
      const shares = await store().read('shares');
      if (current !== revision) return;
      const sources = new Map([['device', 'On this device'], ...window.IFContactsStore.list().map(item => [item.id, item.name]),
        ...window.IFContactsStore.groups().map(item => [item.id, item.name]),
        ...all.map(item => [item.source?.conversationId || 'device', item.source?.chatName || 'On this device']),
        ...shares.map(item => [item.conversationId, item.chatName || item.conversationId])]);
      if (sourceId && !sources.has(sourceId)) sourceId = '';
      const selectedName = sourceId ? sources.get(sourceId) : 'ALL';
      const sourcePicker = container.querySelector('.files-source-picker');
      sourcePicker.innerHTML = `<button type="button" class="files-source-select" data-files-source-picker>${esc(selectedName)} ⌄</button><div class="companion-orbit files-source-orbit" ${sourcePickerOpen ? '' : 'hidden'}><button type="button" data-file-source="" aria-pressed="${!sourceId}" aria-label="All sources"><span class="companion-face source-all">ALL</span><span>All</span></button>${[...sources].map(([id, name]) => {
        const profile = window.IFContactsStore.get(id) || window.IFContactsStore.getGroup(id) || {name};
        return `<button type="button" data-file-source="${esc(id)}" aria-pressed="${id === sourceId}" aria-label="${esc(name)}">${window.IFCompanionOrder.portrait(profile)}</button>`;
      }).join('')}</div>`;
      const visible = all.filter(item => (!type || (type === 'image' ? item.type.startsWith('image/') : type === 'text' ? item.type === 'text/plain' : type === 'html' ? item.type === 'text/html' : item.type.startsWith('audio/')))
        && (!sourceId || ((item.source?.conversationId || 'device') === sourceId || shares.some(share => share.fileId === item.id && share.conversationId === sourceId))));
      container.querySelector('.files-list').innerHTML = visible.map(item => row(item)).join('') || '<p class="files-empty">No files here yet.</p>';
    } catch (error) { if (current === revision) container.querySelector('.files-status').textContent = error.message; }
  }
  async function editDescription(id, button) {
    const container = root;
    try {
      const item = await store().get(id);
      if (root !== container || !button.isConnected) return;
      const form = document.createElement('form');
      form.className = 'files-description-editor';
      form.dataset.fileDescriptionForm = item.id;
      form.innerHTML = `<textarea name="description" rows="2" maxlength="500" aria-label="Description for ${esc(item.name)}">${esc(item.description)}</textarea><div><button type="submit">Save</button><button type="button" data-cancel-file-description>Cancel</button></div><small role="status"></small>`;
      button.replaceWith(form);
      const textarea = form.elements.description;
      textarea.focus({preventScroll:true});
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    } catch (error) { if (root === container) container.querySelector('.files-status').textContent = error.message; }
  }
  async function collect(item, name, description) {
    if (!description.trim()) throw Error('Add a description of the expression before collecting it.');
    return window.IFStickers.collect(item.id, name.slice(0, 80), description);
  }
  function mount(host, fileId) {
    unmount();
    const container = document.createElement('div');
    host.replaceChildren(container);
    root = container;
    container.innerHTML = `<section class="files-shell"><header><span class="contacts-kicker">ON THIS DEVICE</span><h2>Files</h2><p>Little things, kept together.</p></header>
      <div class="files-controls"><label class="files-import">＋ Import files<input type="file" accept="${accept}" multiple aria-label="Import files"></label>
      <input name="fileSearch" type="search" placeholder="Search names, descriptions or sources" aria-label="Search files">
      <select name="fileType" aria-label="File type"><option value="">All files</option><option value="text">TXT & MD</option><option value="html">HTML components</option><option value="audio">Voice messages</option></select>
      <div class="files-source-picker" aria-label="File source"></div></div>
      <p class="files-status" role="status"></p><div class="files-list"></div></section>`;
    container.querySelector('[name=fileSearch]').addEventListener('input', refresh);
    container.querySelectorAll('select').forEach(select => select.addEventListener('change', refresh));
    container.querySelector('[type=file]').addEventListener('change', async event => {
      const files = [...event.target.files];
      event.target.value = '';
      const status = container.querySelector('.files-status');
      let saved = 0;
      try {
        for (const file of files) {
          if (!/\.(txt|md|html?)$/i.test(file.name)) throw Error('Choose TXT, MD or HTML text files. Images belong in Photo.');
          await store().add(file); saved++;
        }
        status.textContent = `Saved ${saved} file(s) on this device.`;
      } catch (error) { status.textContent = `${saved} saved. ${error.message}`; }
      if (root === container) refresh();
    });
    container.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || root !== container) return;
      if (button.hasAttribute('data-files-source-picker')) {
        sourcePickerOpen = !sourcePickerOpen;
        container.querySelector('.files-source-orbit').hidden = !sourcePickerOpen;
      }
      if (button.hasAttribute('data-file-source')) {
        sourceId = button.dataset.fileSource;
        sourcePickerOpen = false;
        refresh();
      }
      if (button.dataset.deleteFile) {
        const status = container.querySelector('.files-status');
        try {
          const item = await store().get(button.dataset.deleteFile);
          if (root !== container || !button.isConnected) return;
          if (!window.confirm('Delete "' + item.name + '" from this device? Chat references remain, but this file and any linked sticker will be unavailable.')) return;
          button.disabled = true;
          await store().remove(item.id);
          if (root === container) {
            window.IFFilePreview.close();
            await refresh();
            status.textContent = 'File deleted from this device.';
          }
        } catch (error) {
          if (root === container) status.textContent = error.message;
        } finally { if (button.isConnected) button.disabled = false; }
      }
      if (button.dataset.openFile) window.IFFilePreview.open(container.querySelector('.files-shell'), button.dataset.openFile, {onSaved:refresh});
      if (button.dataset.editFileDescription) editDescription(button.dataset.editFileDescription, button);
      if (button.hasAttribute('data-cancel-file-description')) refresh();
    });
    container.addEventListener('submit', async event => {
      if (!event.target.matches('[data-file-description-form]')) return;
      event.preventDefault();
      const form = event.target;
      try {
        const item = await store().get(form.dataset.fileDescriptionForm);
        await store().edit(item.id, item.name, form.elements.description.value);
        if (root === container) refresh();
      } catch (error) {
        if (root === container && form.isConnected) form.querySelector('[role=status]').textContent = error.message;
      }
    });
    refresh();
    if (fileId) window.IFFilePreview.open(container.querySelector('.files-shell'), fileId, {onSaved:refresh});
  }
  window.IFFiles = {mount, unmount, row, accept, collect};
})();
