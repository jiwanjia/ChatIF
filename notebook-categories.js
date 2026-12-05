/* My Notes category cards, appearance, and category selection. */
(() => {
  const store = () => window.IFCollections;
  const esc = value => window.IFContactsView.escape(value);
  const pen = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 16 10-11c1-1 4 2 3 3L8 19l-4 1 1-4Zm8-9 3 3M4 20l4-1M4 22c5-2 10 1 16-1"/></svg>';
  function cards() {
    return `<div class="notes-categories">${store().categories().map(item => `<div class="notes-category ${item.coverFileId ? 'has-cover' : ''}"><button type="button" data-category="${esc(item.id)}" aria-label="Open ${esc(item.name)}">${item.coverFileId ? `<img data-category-cover="${esc(item.coverFileId)}" alt="">` : ''}<span>${esc(item.name)}</span></button><button type="button" data-edit-category="${esc(item.id)}" aria-label="Edit ${esc(item.name)}">${pen}</button></div>`).join('')}</div>`;
  }
  function picker(id, expanded) {
    const item = store().category(id);
    return `<div class="notes-category-switch"><button type="button" class="notes-companion-select" data-category-picker aria-expanded="${expanded}">${esc(item.name)} ⌄</button><div class="notes-category-options" ${expanded ? '' : 'hidden'}>${store().categories().map(item => `<button type="button" data-category="${esc(item.id)}" aria-pressed="${id === item.id}">${esc(item.name)}</button>`).join('')}</div></div>`;
  }
  function edit(host, id, refresh) {
    const item = id ? store().category(id) : null;
    window.IFCollectionDialog.open(host, item ? 'Edit category' : 'Add category', `<label>Category name<input name="categoryName" maxlength="80" required value="${esc(item?.name || '')}"></label>`, 'Save', async form => {
      store().saveCategory(id, form.elements.categoryName.value);
      await refresh();
    });
  }
  function appearance(host, refresh) {
    let savedFile;
    const dialog = window.IFCollectionDialog.open(host, 'Category appearance', `<label>Category<select name="category">${store().categories().map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('')}</select></label><label>Cover photo<input name="cover" type="file" accept="image/jpeg,image/png,image/webp,image/gif" required></label><p>The image stretches to fill the category area, with the name on top. Transparent PNGs keep their shape.</p>`, 'Save cover', async form => {
      if (!savedFile) savedFile = await window.IFFileStore.add(form.elements.cover.files[0]);
      const item = store().category(form.elements.category.value);
      store().saveCategory(item.id, item.name, savedFile.id);
      await refresh();
    });
    dialog.querySelector('[name=cover]').onchange = () => { savedFile = undefined; };
  }
  async function covers(host) {
    const urls = [];
    await Promise.all([...host.querySelectorAll('[data-category-cover]')].map(async image => {
      try {
        const blob = await window.IFFileStore.blob(image.dataset.categoryCover);
        if (!image.isConnected) return;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        image.src = url;
      } catch { image.alt += ' · Photo unavailable'; }
    }));
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }
  window.IFNotebookCategories = {cards, picker, edit, appearance, covers};
})();
