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
    if (target.id === 'stickers') return;
    const items = await window.IFFileStore.list({images: true});
    if (!host.isConnected) return;
    const library = target.id === 'photo';
    const included = new Set(target.fileIds || []);
    const imports = new Map(), hashes = new Map(), urls = [];
    const choices = library ? '<p>PHOTO already contains every saved image. Upload a new photo here.</p>'
      : `<p>Select photos already in IF, or upload new ones. Added photos cannot be selected again.</p><div class="collection-photo-grid">${items.map(item => `<label class="collection-photo-choice ${included.has(item.id) ? 'is-added' : ''}" title="${esc(item.name)}"><input type="checkbox" name="existing" value="${esc(item.id)}" aria-label="${esc(item.name)}" ${included.has(item.id) ? 'checked disabled' : ''}><img data-photo-thumbnail="${esc(item.id)}" alt="${esc(item.name)}"><span>${included.has(item.id) ? 'Added' : ''}</span></label>`).join('') || '<p>No saved photos yet. Upload photos below.</p>'}</div>`;
    const dialog = window.IFCollectionDialog.open(host, 'Add photos', `${choices}<label>Upload from device<input name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple></label>`, 'Add photos', async form => {
      const before = new Set((await window.IFCollections.photos(target)).map(item => item.id));
      const ids = [...form.querySelectorAll('[name=existing]:checked:not(:disabled)')].map(input => input.value);
      for (const file of form.elements.photos.files) ids.push((await importPhoto(file, items, imports, hashes)).id);
      if (!ids.length) throw Error('Choose photos to add.');
      const added = [...new Set(ids)].filter(id => !before.has(id));
      if (!library && added.length) await window.IFCollections.addFiles(target.id, added);
      await refresh(added.length ? `${added.length} photo${added.length === 1 ? '' : 's'} added.` : 'Already in this book. No duplicate added.');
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
  window.IFAlbumPhotoPicker = {open, importPhoto};
})();
