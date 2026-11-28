/* Plus offers files or private saved excerpts; Send grants chat access. */
(() => {
  let picker, outsideController;
  let generation = 0;
  function close() { outsideController?.abort(); generation++; picker?.remove(); picker = undefined; }
  function files(container, {contact, onSelect}, photo = false) {
    close();
    const current = generation;
    const input = document.createElement('input');
    picker = input;
    input.type = 'file';
    input.accept = photo ? 'image/png,image/jpeg,image/webp,image/gif' : '.txt,.md,.html,.htm,text/plain,text/markdown,text/html';
    input.multiple = true;
    input.hidden = true;
    container.append(input);
    input.addEventListener('cancel', close);
    input.addEventListener('change', async () => {
      const selected = [];
      try {
        for (const file of [...input.files].slice(0, 8)) {
          if (!photo && !/\.(txt|md|html?)$/i.test(file.name)) throw Error('Choose TXT, MD or HTML text files.');
          selected.push(await window.IFFileStore.add(file, {conversationId: contact.id, chatName: contact.name,
            senderName: window.IFOurProfiles.get('yueyue').name, at: new Date().toISOString()}));
        }
        if (current === generation) onSelect(selected);
      } catch (error) {
        if (current === generation) {
          if (selected.length) onSelect(selected);
          window.IFHomeLayoutNotice(error.message, true);
        }
      } finally { if (current === generation) close(); }
    });
    input.click();
  }
  function mount(container, options) {
    if (picker?.classList.contains('attachment-choices')) { close(); return; }
    close();
    const current = generation;
    const element = document.createElement('section');
    picker = element;
    element.className = 'attachment-panel attachment-choices';
    const esc = value => window.IFContactsView.escape(value);
    element.innerHTML = '<div class="attachment-choice-grid"><button type="button" data-attach-files><span aria-hidden="true"><svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 6h6l2 2h10v11H3z"/></svg></span>Files</button><button type="button" data-attach-saved><span aria-hidden="true">' + window.IFMessagesView.icon('heart') + '</span>Saved</button><button type="button" data-attach-photo><span aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="2"/><path d="m3 18 6-6 4 4 3-3 5 5"/></svg></span>Photo</button></div>';
    container.querySelector('.chat-compose-status').before(element);
    outsideController = new AbortController();
    document.addEventListener('pointerdown', event => {
      if (!element.contains(event.target) && !event.target.closest('[data-open-attachments]')) close();
    }, {signal:outsideController.signal});
    element.querySelector('[data-attach-photo]').onclick = () => files(container, options, true);
    element.querySelector('[data-attach-files]').onclick = () => files(container, options);
    element.querySelector('[data-attach-saved]').onclick = async () => {
      outsideController?.abort();
      element.classList.add('saved-picker');
      element.classList.remove('attachment-choices');
      const selected = new Set();
      let searchVersion = 0;
      element.innerHTML = '<header><h3>Saved moments.</h3><button type="button" data-attach-close aria-label="Close">×</button></header><p class="saved-picker-help">Only the original conversation text is attached. Your private notes stay private.</p><input type="search" class="saved-picker-search" placeholder="Find a saved moment" aria-label="Search saved moments"><div class="saved-picker-list"></div><p class="saved-picker-status" role="status"></p><button type="button" data-attach-confirm disabled>Attach selected text</button>';
      element.querySelector('[data-attach-close]').onclick = close;
      async function show() {
        const revision = ++searchVersion;
        try {
          const notes = (await window.IFNotebookStore.userNotes({query: element.querySelector('input').value})).filter(note => note.excerpt && note.collected !== false);
          if (current !== generation || revision !== searchVersion || !element.isConnected) return;
          element.querySelector('.saved-picker-list').innerHTML = notes.map(note => `<button type="button" class="saved-picker-row" data-saved-id="${esc(note.id)}" aria-pressed="${selected.has(note.id)}"><small>${esc(note.conversationName || 'Saved conversation')}</small><strong>${esc(note.title)}</strong><span>${esc(note.excerpt.slice(0, 180))}</span></button>`).join('') || '<p>No saved moments yet. Tap a message’s little heart to keep its original words.</p>';
          element.querySelectorAll('[data-saved-id]').forEach(button => button.onclick = () => {
            const id = button.dataset.savedId;
            if (selected.has(id)) selected.delete(id);
            else if (selected.size < 4) selected.add(id);
            button.setAttribute('aria-pressed', String(selected.has(id)));
            element.querySelector('[data-attach-confirm]').disabled = !selected.size;
          });
        } catch (error) { if (current === generation) element.querySelector('.saved-picker-status').textContent = error.message; }
      }
      element.querySelector('input').addEventListener('input', show);
      element.querySelector('[data-attach-confirm]').onclick = async () => {
        try {
          const items = await Promise.all([...selected].map(id => window.IFNotebookStore.sharedExcerpt(id)));
          if (items.reduce((sum, item) => sum + item.excerpt.length, 0) > 60000) throw Error('Choose fewer excerpts, up to 60,000 characters total.');
          if (current !== generation) return;
          options.onSaved(items);
          close();
        } catch (error) { if (current === generation) element.querySelector('.saved-picker-status').textContent = error.message; }
      };
      await show();
    };
  }
  window.IFChatAttachments = {mount, close};
})();
