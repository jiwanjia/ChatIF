/* One selection dialog for Photo books and My notes. */
(() => {
  const esc = value => window.IFContactsView.escape(value);
  const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></svg>';
  const date = () => new Date().toISOString().slice(0, 10);
  async function photos(host, book, refresh) {
    return open(host, {
      title: book.name, kind: 'photos', load: () => window.IFCollections.photos(book), refresh,
      remove: ids => window.IFFileStore.removeMany(ids),
      export: async items => {
        const entries = [];
        for (const [index, item] of items.entries()) {
          let name = item.name.replace(/[\\/\x00-\x1f]/g, '_');
          if (!/\.(png|jpe?g|webp|gif)$/i.test(name)) name += {'image/png':'.png', 'image/jpeg':'.jpg', 'image/webp':'.webp', 'image/gif':'.gif'}[item.type];
          entries.push({name: `${String(index + 1).padStart(4, '0')}-${name}`,
            blob: await window.IFFileStore.blob(item.id)});
        }
        return window.IFCollectionArchive.save(await window.IFCollectionArchive.zip(entries), `if-photos-${date()}.zip`);
      }
    });
  }
  async function notes(host, refresh) {
    return open(host, {
      title: 'My notes', kind: 'notes', load: () => window.IFNotebookStore.userNotes(), refresh,
      remove: ids => window.IFNotebookStore.removeUser(ids), import: file => window.IFNotebookTransfer.restore(file),
      export: async items => window.IFCollectionArchive.save(await window.IFNotebookTransfer.backup(items), `if-notes-${date()}.json`)
    });
  }
  async function open(host, actions) {
    let items = await actions.load();
    if (!host.isConnected) return;
    const photo = actions.kind === 'photos';
    const fields = `<div class="collection-manager-tools"><label class="collection-select-all"><input type="checkbox" data-select-all>Select all</label><span data-selected-count></span><button type="button" data-collection-export aria-label="Export all ${actions.kind}" title="Export all ${actions.kind}">${window.IFActionIcons.render('export')}</button>${actions.import ? `<label class="collection-transfer-icon" title="Import My notes JSON" aria-label="Import My notes JSON">${window.IFActionIcons.render('import')}<input type="file" name="notesImport" accept="application/json" aria-label="Import My notes JSON" hidden></label>` : ''}</div><div class="collection-manager-list"></div>${photo ? '<p>Delete removes the local originals from all books, stickers and linked previews.</p>' : ''}`;
    const dialog = window.IFCollectionDialog.open(host, actions.title, fields, 'Delete selected', async () => {
      const ids = selected();
      if (!ids.length) throw Error('Select items to delete.');
      const message = photo ? `Delete ${ids.length} local original photo(s)? Other books, stickers and linked previews will lose these images.` : `Delete ${ids.length} note(s)? This cannot be undone.`;
      if (!window.confirm(message)) throw Error('Deletion canceled.');
      await actions.remove(ids);
    });
    dialog.classList.add('collection-manager');
    const form = dialog.querySelector('form');
    const list = dialog.querySelector('.collection-manager-list');
    const submit = form.querySelector('[type=submit]');
    const close = dialog.querySelector('[data-close]');
    const output = dialog.querySelector('[role=status]');
    const exportButton = dialog.querySelector('[data-collection-export]');
    let release = () => {}, busy = false;
    function selected() { return [...list.querySelectorAll('input:checked')].map(input => input.value); }
    function update() {
      const count = selected().length;
      submit.disabled = busy || !count;
      close.disabled = busy;
      exportButton.disabled = busy || !items.length;
      const all = dialog.querySelector('[data-select-all]');
      all.checked = !!items.length && count === items.length;
      all.indeterminate = count > 0 && count < items.length;
      all.disabled = busy || !items.length;
      dialog.querySelector('[data-selected-count]').textContent = `${count} / ${items.length}`;
      const label = `Export ${count ? 'selected' : 'all'} ${actions.kind}${photo ? ' ZIP' : ' JSON'}`;
      exportButton.setAttribute('aria-label', label);
      exportButton.title = label;
      list.querySelectorAll('input').forEach(input => { input.disabled = busy; });
      const upload = form.elements.notesImport;
      if (upload) upload.disabled = busy;
    }
    async function render() {
      release();
      list.classList.toggle('collection-photo-grid', photo);
      list.innerHTML = items.map(item => photo
        ? `<label class="collection-photo-choice" title="${esc(item.name)}"><input type="checkbox" name="selected" value="${esc(item.id)}" aria-label="${esc(item.name)}"><img data-photo-thumbnail="${esc(item.id)}" alt="${esc(item.name)}" loading="lazy"></label>`
        : `<label class="collection-note-choice"><input type="checkbox" name="selected" value="${esc(item.id)}"><span><strong>${esc(item.title)}</strong><time>${esc(new Date(item.at).toLocaleString())}</time><small>${esc((item.text || item.excerpt || '').slice(0, 160))}</small></span></label>`).join('') || '<p>Nothing here yet.</p>';
      update();
      const dispose = await window.IFAlbumPhotoPicker.thumbnails(list);
      if (dialog.isConnected) release = dispose; else dispose();
    }
    dialog.addEventListener('change', event => {
      if (event.target.hasAttribute('data-select-all')) list.querySelectorAll('input').forEach(input => { input.checked = event.target.checked; });
      update();
    });
    const deleteSelection = form.onsubmit;
    form.onsubmit = async event => {
      busy = true;
      update();
      try { await deleteSelection(event); }
      finally { busy = false; update(); }
    };
    dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
    exportButton.onclick = async () => {
      busy = true;
      update();
      try {
        const ids = new Set(selected());
        output.textContent = await actions.export(ids.size ? items.filter(item => ids.has(item.id)) : items);
      } catch (error) { output.textContent = error.message; }
      finally { busy = false; update(); }
    };
    if (actions.import) {
      const input = form.elements.notesImport;
      input.onclick = () => { input.value = ''; };
      input.onchange = async () => {
        if (!input.files[0]) return;
        busy = true;
        update();
        try {
          const count = await actions.import(input.files[0]);
          items = await actions.load();
          await render();
          output.textContent = count ? `Imported ${count} note(s).` : 'Already imported. No duplicate added.';
          input.value = '';
        } catch (error) { output.textContent = error.message; }
        finally { busy = false; update(); }
      };
    }
    dialog.addEventListener('close', () => {
      release();
      Promise.resolve(actions.refresh()).catch(error => {
        const status = host.querySelector('[role=status]');
        if (status) status.textContent = error.message;
      });
    }, {once: true});
    await render();
    return dialog;
  }
  window.IFCollectionManager = {photos, notes, icon};
})();
