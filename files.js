/* Files is a view over the shared device store, never an OS filesystem browser. */
(() => {
  let root;
  let revision = 0;
  let previewUrl;
  let selected;
  let sourceId = '';
  let sourcePickerOpen = false;
  const esc = value => window.IFMessagesView.escapeText(value ?? '');
  const store = () => window.IFFileStore;
  const accept = '.txt,.md,.html,.htm';
  function row(item, action = 'open-file') {
    return `<button type="button" class="files-row" data-${action}="${item.id}"><span class="files-kind">${item.type.startsWith('image/') ? '▧' : '≡'}</span><span><strong>${esc(item.name)}</strong><small>${esc(store().sourceLabel(item.source))}</small><small>${esc(item.type)} · ${Math.ceil(item.size / 1024)} KB</small></span><span aria-hidden="true">›</span></button>`;
  }
  function unmount() {
    revision++;
    root?.querySelectorAll('audio').forEach(audio => audio.pause());
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = undefined;
    root = undefined;
    selected = undefined;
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
  async function preview(id) {
    const container = root;
    const current = ++revision;
    try {
      const item = await store().get(id);
      const blob = await store().blob(id);
      const content = ['text/plain','text/html'].includes(item.type) ? await blob.text() : '';
      const shares = (await store().read('shares')).filter(share => share.fileId === id);
      if (current !== revision || root !== container) return;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      selected = item;
      previewUrl = !['text/plain','text/html'].includes(item.type) ? URL.createObjectURL(blob) : undefined;
      const panel = container.querySelector('.files-preview');
      panel.hidden = false;
      panel.innerHTML = `<button type="button" data-close-file>‹ Files</button><h3>${esc(item.name)}</h3>
        ${item.type === 'text/html' ? '<div class="chat-component-preview"></div>' : item.type.startsWith('audio/') ? `<audio controls src="${previewUrl}"></audio>` : previewUrl ? `<img src="${previewUrl}" alt="${esc(item.name)}">` : `<pre>${esc(content)}</pre>`}
        <p>${esc(store().sourceLabel(item.source))}</p>
        ${shares.length ? `<details><summary>Shared in ${shares.length} message(s)</summary>${shares.map(share => `<p>${esc(store().sourceLabel(share))}</p>`).join('')}</details>` : ''}
        <form data-file-details><label>Name<input name="name" value="${esc(item.name)}" required maxlength="180"></label>
        <label>Description<textarea name="description" maxlength="500">${esc(item.description)}</textarea></label><button>Save details</button></form>
        ${item.type.startsWith('image/') ? '<button type="button" data-collect-file>Add to stickers</button>' : ''}<p class="files-detail-status" role="status"></p>`;
      if (item.type === 'text/html') window.IFChatComponents.mount(panel.querySelector('.chat-component-preview'), content);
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
      <p class="files-status" role="status"></p><div class="files-list"></div><section class="files-preview" hidden aria-label="File preview"></section></section>`;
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
      if (button.dataset.openFile) preview(button.dataset.openFile);
      if (button.hasAttribute('data-close-file')) {
        revision++;
        container.querySelector('.files-preview').hidden = true;
        container.querySelector('.chat-component-preview')?.replaceChildren();
        selected = undefined;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = undefined;
        refresh();
      }
      if (button.hasAttribute('data-collect-file') && selected) {
        const form = container.querySelector('[data-file-details]');
        try {
          await collect(selected, form.elements.name.value, form.elements.description.value);
          container.querySelector('.files-detail-status').textContent = 'Added to stickers. The image is shared with Files and Photo.';
        } catch (error) { container.querySelector('.files-detail-status').textContent = error.message; }
      }
    });
    container.addEventListener('submit', async event => {
      if (!event.target.matches('[data-file-details]')) return;
      event.preventDefault();
      if (!selected) return;
      try {
        await store().edit(selected.id, event.target.elements.name.value, event.target.elements.description.value);
        if (root === container) { container.querySelector('.files-detail-status').textContent = 'Saved on this device.'; refresh(); }
      } catch (error) { if (root === container) container.querySelector('.files-detail-status').textContent = error.message; }
    });
    if (fileId) preview(fileId);
    else refresh();
  }
  window.IFFiles = {mount, unmount, row, accept, collect};
})();
