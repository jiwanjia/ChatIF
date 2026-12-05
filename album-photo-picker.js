/* Photo imports and thumbnail selection reuse existing file entities. */
(() => {
  const esc = value => window.IFContactsView.escape(value);
  async function digest(blob) {
    const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    return Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, '0')).join('');
  }
  async function importPhoto(file, items, imports, hashes) {
    if (imports.has(file)) return imports.get(file);
    if (!file?.size || file.size > 30 * 1024 * 1024) throw Error('Choose a photo up to 30 MiB.');
    const hash = await digest(file);
    let existing = items.find(item => item.photoSourceDigest === hash);
    if (!existing) {
      for (const item of items.filter(item => item.size === file.size)) {
        if (!hashes.has(item.id)) hashes.set(item.id, await digest(await window.IFFileStore.blob(item.id)));
        if (hashes.get(item.id) === hash) { existing = item; break; }
      }
    }
    if (existing) { imports.set(file, existing); return existing; }
    const saved = await window.IFFileStore.add(file);
    imports.set(file, saved);
    items.push({...saved, photoSourceDigest: hash});
    const record = await window.IFFileStore.read('files', saved.id);
    await window.IFFileStore.put('files', {...record, photoSourceDigest: hash});
    return saved;
  }
  async function open(host, target, refresh) {
    const items = await window.IFFileStore.list({images: true});
    if (!host.isConnected) return;
    const library = target.id === 'photo';
    const stickers = target.id === 'stickers';
    const included = new Set(stickers ? (await window.IFCollections.photos(target)).map(item => item.id) : target.fileIds || []);
    const imports = new Map(), hashes = new Map(), urls = [];
    const choices = library ? '<p>PHOTO already contains every saved image. Upload a new photo here.</p>'
      : `<p>Select photos already in IF, or upload new ones. Added photos cannot be selected again.</p><div class="collection-photo-grid">${items.map(item => `<label class="collection-photo-choice ${included.has(item.id) ? 'is-added' : ''}" title="${esc(item.name)}"><input type="checkbox" name="existing" value="${esc(item.id)}" aria-label="${esc(item.name)}" ${included.has(item.id) ? 'checked disabled' : ''}><img data-photo-thumbnail="${esc(item.id)}" alt="${esc(item.name)}"><span>${included.has(item.id) ? 'Added' : ''}</span></label>`).join('') || '<p>No saved photos yet. Upload photos below.</p>'}</div>`;
    const action = stickers ? 'Add stickers' : 'Add photos';
    const dialog = window.IFCollectionDialog.open(host, action, `${choices}<label>Upload from device<input name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple></label>`, action, async form => {
      const before = new Set((await window.IFCollections.photos(target)).map(item => item.id));
      const ids = [...form.querySelectorAll('[name=existing]:checked:not(:disabled)')].map(input => input.value);
      for (const file of form.elements.photos.files) ids.push((await importPhoto(file, items, imports, hashes)).id);
      if (!ids.length) throw Error('Choose photos to add.');
      const added = [...new Set(ids)].filter(id => !before.has(id));
      if (stickers) {
        for (const id of added) {
          const item = await window.IFFileStore.get(id);
          await window.IFStickers.collect(id, item.name.slice(0, 80), item.description || item.name);
        }
      } else if (!library && added.length) await window.IFCollections.addFiles(target.id, added);
      const kind = stickers ? 'sticker' : 'photo';
      await refresh(added.length ? `${added.length} ${kind}${added.length === 1 ? '' : 's'} added.` : 'Already in this book. No duplicate added.');
    });
    const release = () => urls.splice(0).forEach(url => URL.revokeObjectURL(url));
    dialog.addEventListener('close', release, {once: true});
    await Promise.all([...dialog.querySelectorAll('[data-photo-thumbnail]')].map(async image => {
      try {
        const blob = await window.IFFileStore.blob(image.dataset.photoThumbnail);
        if (!image.isConnected) return;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        image.src = url;
      } catch { image.alt = 'Photo unavailable'; }
    }));
    if (!dialog.isConnected) release();
  }
  async function gallery(host, selectedId, onSelect, onError) {
    let items = await window.IFFileStore.list({images: true});
    const imports = new Map(), hashes = new Map(), urls = [];
    let disposed = false;
    const release = () => urls.splice(0).forEach(url => URL.revokeObjectURL(url));
    function select(item) {
      onSelect(item);
      selectedId = item.id;
      host.querySelectorAll('[data-gallery-photo]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.galleryPhoto === selectedId));
      });
    }
    async function render() {
      if (disposed || !host.isConnected) return;
      release();
      host.classList.add('collection-photo-grid', 'file-preview-gallery');
      host.innerHTML = `<label class="collection-photo-choice photo-gallery-upload" aria-label="Upload photos from device" title="Upload photos from device"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="16" height="16" rx="3"/><path d="M3 7v12a2 2 0 0 0 2 2h12M6 15l4-4 4 4 3-3 3 3"/><circle cx="10" cy="8" r="1"/></svg><input type="file" name="galleryPhotos" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden></label>${items.map(item => `<button type="button" class="collection-photo-choice" data-gallery-photo="${esc(item.id)}" aria-label="${esc(item.name)}" aria-pressed="${item.id === selectedId}"><img data-photo-thumbnail="${esc(item.id)}" alt="${esc(item.name)}"></button>`).join('')}`;
      host.querySelectorAll('[data-gallery-photo]').forEach(button => {
        button.onclick = () => select(items.find(item => item.id === button.dataset.galleryPhoto));
      });
      const upload = host.querySelector('input');
      // A fresh chooser must accept the same file again after a failed import.
      upload.onclick = () => { upload.value = ''; };
      upload.onchange = async event => {
        const input = event.currentTarget;
        input.disabled = true;
        try {
          let first;
          for (const file of input.files) {
            if (disposed || !host.isConnected) return;
            const saved = await importPhoto(file, items, imports, hashes);
            first ||= saved;
          }
          items = await window.IFFileStore.list({images: true});
          await render();
          if (!disposed && host.isConnected && first) select(items.find(item => item.id === first.id));
        } catch (error) { if (!disposed) onError(error); }
        finally { input.disabled = false; }
      };
      await Promise.all([...host.querySelectorAll('[data-photo-thumbnail]')].map(async image => {
        try {
          const blob = await window.IFFileStore.blob(image.dataset.photoThumbnail);
          if (disposed || !image.isConnected) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          image.src = url;
        } catch { image.alt = 'Photo unavailable'; }
      }));
    }
    await render();
    return () => { disposed = true; release(); };
  }
  window.IFAlbumPhotoPicker = {open, importPhoto, gallery};
})();
