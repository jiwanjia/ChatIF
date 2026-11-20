/* Explicit selection shares a file with one conversation only on Send. */
(() => {
  let panel;
  let generation = 0;
  function close() { generation++; panel?.remove(); panel = undefined; }
  async function mount(container, {contact, onSelect, onStickers}) {
    close();
    const current = generation;
    const element = document.createElement('section');
    panel = element;
    element.className = 'attachment-panel';
    element.setAttribute('aria-label', 'Add to message');
    element.innerHTML = `<header><h3>Add to message</h3><button type="button" data-attachment-close aria-label="Close attachments">×</button></header>
      <div class="files-controls"><label class="files-import">＋ Photos or documents<input type="file" multiple accept="${window.IFFiles.accept}" aria-label="Choose photos or documents"></label>
      <button type="button" data-attachment-stickers>Stickers</button><button type="button" data-attachment-voice>Voice message</button><input type="search" placeholder="Choose from Files" aria-label="Search device files"></div>
      <p class="attachment-status" role="status">Selected files go to this chat’s API only when read through its tools. Image pixels stay on this device.</p><div class="files-list"></div>`;
    container.append(element);
    const status = element.querySelector('.attachment-status');
    async function list() {
      const files = await window.IFFileStore.list({query: element.querySelector('[type=search]').value});
      if (current !== generation) return;
      element.querySelector('.files-list').innerHTML = files.map(file => window.IFFiles.row(file, 'select-file')).join('') || '<p class="files-empty">No saved files yet.</p>';
    }
    element.querySelector('[type=search]').addEventListener('input', () => list().catch(error => { status.textContent = error.message; }));
    element.querySelector('[type=file]').addEventListener('change', async event => {
      const files = [...event.target.files];
      event.target.value = '';
      const selected = [];
      try {
        for (const file of files.slice(0, 8)) {
          selected.push(await window.IFFileStore.add(file, {conversationId: contact.id, chatName: contact.name,
            senderName: window.IFOurProfiles.get('yueyue').name, at: new Date().toISOString()}));
        }
        if (current === generation) { onSelect(selected); close(); }
      } catch (error) { if (current === generation) { status.textContent = `${selected.length} saved to Files. ${error.message}`; list(); } }
    });
    element.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-attachment-close')) close();
      if (button.hasAttribute('data-attachment-stickers')) { close(); onStickers(); }
      if (button.hasAttribute('data-attachment-voice')) {
        close();
        window.IFChatVoice.mount(container, contact, (transcript, file) => onSelect([file], transcript));
      }
      if (button.dataset.selectFile) {
        try {
          const file = await window.IFFileStore.get(button.dataset.selectFile);
          if (current === generation) { onSelect([file]); close(); }
        } catch (error) { if (current === generation) status.textContent = error.message; }
      }
    });
    try { await list(); } catch (error) { status.textContent = error.message; }
  }
  window.IFChatAttachments = {mount, close};
})();
