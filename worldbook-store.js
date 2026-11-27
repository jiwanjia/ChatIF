/* Device-local prompt books. Existing contact prompts remain at their original source. */
(() => {
  const key = 'if.worldbooks.v1';
  const clone = value => JSON.parse(JSON.stringify(value));
  let state = {version:1, books:[]};
  let failure = '';
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.version !== 1 || !Array.isArray(saved.books)) throw Error();
      state = saved;
    }
  } catch { failure = 'Prompt library could not be read. Saved data is kept; reload before editing.'; }
  function commit(books) {
    if (failure) throw Error(failure);
    const next = {version:1, books};
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch { throw Error('Prompts were not saved. Your input is kept; free device storage and retry.'); }
    state = next;
  }
  function save(book) {
    if (!book.name?.trim() || !['world','character'].includes(book.kind)) throw Error('Give the prompt book a name and category.');
    if (!['global','selected','single'].includes(book.scope)) throw Error('Choose a prompt scope.');
    if (!Array.isArray(book.contactIds) || book.contactIds.some(id => typeof id !== 'string')) throw Error('Invalid companion selection.');
    const ids = [...new Set(book.contactIds || [])];
    if (book.scope === 'single' && ids.length > 1) throw Error('Choose only one companion for this scope.');
    if (!Array.isArray(book.entries) || !book.entries.length || book.entries.length > 500) throw Error('Use 1–500 entries per book.');
    if (book.entries.some(entry => !entry || typeof entry.id !== 'string' || typeof entry.title !== 'string'
      || typeof entry.content !== 'string' || entry.content.length > 60000 || !Array.isArray(entry.keys)
      || entry.keys.some(key => typeof key !== 'string') || !['always','keywords'].includes(entry.mode)
      || (entry.secondary !== undefined && (!Array.isArray(entry.secondary) || entry.secondary.some(key => typeof key !== 'string')))
      || (entry.issues !== undefined && (!Array.isArray(entry.issues) || entry.issues.some(issue => typeof issue !== 'string')))
      || !Number.isFinite(Number(entry.order ?? 100)) || !Number.isFinite(Number(entry.scanDepth ?? 2)))) throw Error('Invalid prompt entry.');
    const linked = window.IFContactsStore.list().filter(profile => profile.lorebookIds?.includes(book.id)).map(profile => profile.id);
    if (book.scope === 'single' && new Set([...ids,...linked]).size > 1) throw Error('This book is linked to more than one contact. Use Selected companions or unselect the extra links in Contacts.');
    const saved = {...clone(book), id:book.id || crypto.randomUUID(), name:book.name.trim().slice(0,120), contactIds:ids};
    const books = state.books.filter(item => item.id !== saved.id);
    books.push(saved);
    if (new TextEncoder().encode(JSON.stringify(books)).length > 2000000) throw Error('Prompt library limit reached (2 MB). Export this draft to keep it.');
    commit(books);
    return clone(saved);
  }
  function importBooks(books) {
    const incoming = books.map(book => ({...clone(book), id:crypto.randomUUID()}));
    const next = [...state.books, ...incoming];
    if (new TextEncoder().encode(JSON.stringify(next)).length > 2000000) throw Error('Prompt library is full. Nothing was imported.');
    commit(next);
    return incoming.map(clone);
  }
  function legacy() {
    const store = window.IFContactsStore;
    const books = [];
    books.push({id:'legacy-global', name:'Global prompt', kind:'character', legacy:true, text:store.global(), scope:'global',
      users:store.list().filter(profile => profile.useGlobal !== false).map(profile => profile.name)});
    for (const profile of store.list()) {
      if (profile.prompt) books.push({id:'legacy-contact:' + profile.id, name:profile.name + ' · Personality', kind:'character',
        legacy:true, text:profile.prompt, scope:'single', users:[profile.name], profileId:profile.id});
    }
    return books;
  }
  function saveLegacy(id, text) {
    const store = window.IFContactsStore;
    if (id === 'legacy-global') {
      if (!store.saveGlobal(text)) throw Error(store.notice());
    } else {
      const profile = store.get(id.replace('legacy-contact:',''));
      if (!profile) throw Error('This companion is unavailable.');
      store.save({...profile, prompt:text});
      if (store.notice()) throw Error(store.notice());
    }
  }
  function users(book) {
    return window.IFContactsStore.list().filter(profile => book.scope === 'global' || book.contactIds.includes(profile.id)
      || profile.lorebookIds?.includes(book.id));
  }
  function selectionMarkup(profile, esc) {
    return `<details class="contacts-paper"><summary>Prompt books</summary><p class="contacts-footnote">Manage text in 無相. Global books apply automatically; choose additional books here.</p>${state.books.map(book => {
      const assigned = book.scope === 'global' || book.contactIds.includes(profile.id);
      return `<label class="contacts-switch"><span>${esc(book.name)}${assigned ? ' · assigned' : ''}</span><input type="checkbox" name="lorebookIds" value="${esc(book.id)}" ${assigned || profile.lorebookIds?.includes(book.id) ? 'checked' : ''} ${assigned ? 'disabled' : ''}></label>`;
    }).join('') || '<p>No prompt books yet. Open 無相 to create or import one.</p>'}</details>`;
  }
  function validateSelection(profile) {
    for (const book of state.books.filter(book => book.scope === 'single' && profile.lorebookIds?.includes(book.id))) {
      const others = users(book).filter(user => user.id !== profile.id);
      if (others.length) throw Error(`${book.name} is limited to one companion. Change its scope in 無相 first.`);
    }
  }
  window.IFWorldbooks = {list:() => clone(state.books), get:id => clone(state.books.find(book => book.id === id) || null),
    save, importBooks, legacy, saveLegacy, users, selectionMarkup, validateSelection, notice:() => failure};
})();
