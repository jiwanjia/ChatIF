/* Small local indexes; image bytes stay in the shared file store. */
(() => {
  const key = 'if.collections.v1';
  const defaults = () => ({categories: ['life', 'meal', 'chat', 'work'].map(id => ({id, name: id})), books: []});
  function read() {
    const raw = localStorage.getItem(key);
    if (!raw) return defaults();
    const value = JSON.parse(raw);
    if (!Array.isArray(value.categories) || !Array.isArray(value.books)) throw Error('Collections could not be read. Your saved data has been kept.');
    return value;
  }
  function save(value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { throw Error('Not saved. Free device storage and retry.'); }
  }
  function title(value) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 80) throw Error('Use a name of 1–80 characters.');
    return value.trim();
  }
  function categories() { return read().categories; }
  function category(id) {
    const item = categories().find(item => item.id === id);
    if (!item) throw Error('This notebook category is unavailable.');
    return item;
  }
  function saveCategory(id, name, coverFileId) {
    const value = read();
    const previous = id ? category(id) : {id: crypto.randomUUID()};
    const item = {...previous, name: title(name)};
    if (coverFileId !== undefined) item.coverFileId = coverFileId;
    value.categories = id ? value.categories.map(old => old.id === id ? item : old) : [...value.categories, item];
    save(value);
    return item;
  }
  function books() {
    return [{id: 'photo', name: 'PHOTO'}, {id: 'stickers', name: 'STICKERS'}, ...read().books];
  }
  function addBook(name, categoryId = '') {
    if (categoryId) category(categoryId);
    const value = read();
    const book = {id: crypto.randomUUID(), name: title(name), categoryId, fileIds: []};
    value.books.push(book);
    save(value);
    return book;
  }
  async function addFiles(bookId, fileIds) {
    const files = await Promise.all(fileIds.map(id => window.IFFileStore.get(id)));
    if (files.some(item => !item.type.startsWith('image/'))) throw Error('Choose image files for this book.');
    const value = read();
    const book = value.books.find(item => item.id === bookId);
    if (!book) throw Error('This photo book is unavailable.');
    book.fileIds = [...new Set([...book.fileIds, ...fileIds])];
    save(value);
  }
  async function photos(book) {
    const files = await window.IFFileStore.list({images: true});
    if (book.id === 'photo') return files;
    if (book.id === 'stickers') {
      const stickers = (await window.IFFileStore.read('catalog')).filter(item => item.active);
      const ids = new Set(stickers.map(item => item.fileId || item.id));
      return files.filter(item => ids.has(item.id));
    }
    const ids = new Set(book.fileIds);
    return files.filter(item => ids.has(item.id));
  }
  function planCategories(names) {
    const value = read();
    const before = JSON.stringify(value);
    const ids = new Map();
    for (const name of names) {
      const label = title(name);
      let item = value.categories.find(item => item.name === label);
      if (!item) {
        item = {id: crypto.randomUUID(), name: label};
        value.categories.push(item);
      }
      ids.set(label, item.id);
    }
    return {value, before, ids};
  }
  function commitCategories(plan) {
    if (JSON.stringify(read()) !== plan.before) throw Error('Categories changed during import. Please retry.');
    if (JSON.stringify(plan.value) !== plan.before) save(plan.value);
  }
  window.IFCollections = {categories, category, saveCategory, books, addBook, addFiles, photos, planCategories, commitCategories};
})();
