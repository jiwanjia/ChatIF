/* Wuxiang navigation, persistent draft sessions, imports and explicit saves. */
(() => {
  let root, binding, draft, kind = 'world';
  let interfaceOpen = false;
  let worldOverview = true;
  const drafts = new Map();
  const store = () => window.IFWorldbooks;
  const view = () => window.IFWorldbookView;
  const esc = value => window.IFContactsView.escape(value ?? '');
  function status(text) { const node = root?.querySelector('.worldbook-status'); if (node) node.textContent = text; }
  function newEntry(title = 'New prompt') { return {id:crypto.randomUUID(),title,content:'',enabled:true,mode:'always',keys:[],secondary:[],logic:0,order:100,scanDepth:2,issues:[]}; }
  function books() {
    const values = new Map(store().list().map(book => [book.id,book]));
    for (const [id,value] of drafts) values.set(id,value.book);
    return [...values.values()].filter(book => book.kind === kind);
  }
  function open(id) {
    const cached = drafts.get(id);
    draft = cached?.book || store().get(id) || store().legacy().find(book => book.id === id);
  }
  function capture() {
    window.IFWorldbookInterface.capture(root);
    const form = root?.querySelector('.worldbook-form');
    if (!form || !draft) return;
    const data = new FormData(form);
    if (draft.legacy) draft.text = data.get('legacyText');
    else {
      Object.assign(draft,{name:data.get('bookName'),enabled:data.has('bookEnabled'),scope:data.get('bookScope')});
      const lines = name => [...new Set([String(data.get(name) || ''),String(data.get(name+'Draft') || '')].join('\n').split('\n').map(key => key.trim()).filter(Boolean))];
      const flat = draft.kind === 'character';
      draft.entries.forEach((entry,index) => {
        const suffix = flat ? '' : index;
        Object.assign(entry,{title:flat ? draft.name : data.get('entryTitle'+suffix),content:data.get('entryContent'+suffix),mode:data.get('entryMode'+suffix) || 'always',
          keys:lines('entryKeys'+suffix),secondary:[],logic:0,caseSensitive:false,wholeWords:false});
        if (data.has('entrySimplify'+suffix)) entry.issues = [];
      });
    }
    drafts.set(draft.id,{book:draft});
  }
  function actions() {
    const icon = window.IFActionIcons.render;
    return `<div class="worldbook-actions" role="toolbar" aria-label="Prompt library actions"><button type="button" data-world-new aria-label="${kind === 'world' ? 'New world' : 'New prompt'}" title="${kind === 'world' ? 'New world' : 'New prompt'}">${icon('pencil')}</button><label class="worldbook-upload" title="Import settings">${icon('import')}<input type="file" name="worldImport" accept="application/json,.json" aria-label="Import settings JSON"></label><details class="worldbook-export-menu"><summary aria-label="Export settings" title="Export settings">${icon('export')}</summary><div><button type="button" data-world-export-library>Export library</button>${draft && !draft.legacy ? '<button type="button" data-world-export>Export this book</button>' : ''}</div></details></div>`;
  }
  function render() {
    if (!root) return;
    const scrollTop = root.querySelector('.contacts-scroll')?.scrollTop || 0;
    const openPanels = new Set([...root.querySelectorAll('.worldbook-advanced[open]')].map(panel => panel.querySelector('summary').textContent));
    window.IFWorldbookInterface.unmount();
    const custom = window.IFWorldbookInterface.active();
    const library = books();
    const editor = draft ? view().editor(draft) : '';
    const content = custom ? '<div class="worldbook-custom-frame"></div>' : `${view().navigation(kind)}${kind === 'world' ? view().wheel(library,draft?.id) + editor : view().bookList(library,draft?.id,editor)}`;
    root.innerHTML = `<section class="worldbook-shell contacts-shell" data-world-overview="${!custom && kind === 'world' && worldOverview && !draft}"><header class="worldbook-heading"><span>無相</span><div>${custom ? '' : actions()}${custom ? '<button type="button" data-interface-action="default">Default interface</button>' : ''}<button type="button" data-interface-toggle aria-expanded="${interfaceOpen}">Interface</button></div></header><div class="contacts-scroll">${window.IFWorldbookInterface.markup(interfaceOpen)}${content}</div><p class="worldbook-status contacts-status" role="status">${esc(store().notice())}</p></section>`;
    root.querySelectorAll('.worldbook-advanced').forEach(panel => {panel.open = openPanels.has(panel.querySelector('summary').textContent);});
    root.querySelector('.contacts-scroll').scrollTop = scrollTop;
    window.IFWorldbookInterface.mount(root,status,id => {
      drafts.delete(id); if (draft?.id === id) draft = undefined;
    },() => window.IFWorldbookImport.exportBooks(portableBooks()));
  }
  function portableBooks() {
    const legacy = store().legacy().filter(book => book.text.trim()).map(book => ({id:book.id,name:book.name,kind:'character',scope:book.scope,
      contactIds:book.profileId ? [book.profileId] : [],enabled:true,entries:[{...newEntry(),title:book.name,content:book.text}],origin:{format:'existing-if'}}));
    return [...store().list(),...legacy];
  }
  function download(all = false) {
    const json = all ? window.IFWorldbookImport.exportBooks(portableBooks()) : window.IFWorldbookImport.exportBook(draft);
    window.IFWorldbookInterface.download(json,all ? 'if-prompt-library.json' : 'if-prompt-book.json','application/json');
    status('Saved library download requested. Unsaved drafts are included only in Export this book.');
  }
  function click(event) {
    const button = event.target.closest('button,[data-world-id]');
    if (worldOverview && event.target.closest('.worldbook-wheel')) {
      worldOverview = false;
      if (!button) { render(); return; }
    }
    if (!button || button.type === 'submit') return;
    if (button.dataset.worldChoice) {
      const select = button.closest('.worldbook-select'), input = select.querySelector('input');
      input.value = button.dataset.value; input.dispatchEvent(new Event('change',{bubbles:true}));
      root.querySelector(`[name="${button.dataset.worldChoice}"]`)?.closest('.worldbook-select')?.querySelector('summary').focus();
      return;
    }
    const exportMenu = button.closest('.worldbook-export-menu');
    if (exportMenu) exportMenu.open = false;
    try {
      capture();
      if (button.dataset.worldToggle) {
        const id = button.dataset.worldToggle, book = store().get(id);
        if (!book) throw Error('Save this new preset before toggling it.');
        const flat = book.kind === 'character';
        const enabled = flat ? !(book.enabled && book.entries[0]?.enabled) : !book.enabled;
        const saved = store().save({...book,enabled,entries:flat ? book.entries.map(entry => ({...entry,enabled})) : book.entries});
        const cached = drafts.get(id);
        if (cached) cached.book.enabled = saved.enabled;
        if (flat && cached?.book.entries.length === 1) cached.book.entries[0].enabled = saved.entries[0].enabled;
        if (draft?.id === id) draft.enabled = saved.enabled;
        render(); return;
      }
      if (button.hasAttribute('data-interface-toggle')) {
        interfaceOpen = !interfaceOpen;
        root.querySelector('.worldbook-interface-settings').hidden = !interfaceOpen;
        button.setAttribute('aria-expanded',String(interfaceOpen));
        return;
      }
      if (button.dataset.interfaceAction) {
        if (window.IFWorldbookInterface.action(button.dataset.interfaceAction,root)) render();
        return;
      }
      if (button.dataset.keyName) {
        const index = Number(button.closest('[data-prompt-index]').dataset.promptIndex);
        draft.entries[index].keys.splice(Number(button.dataset.keyIndex),1);
      } else if (button.dataset.keyAdd) { /* capture includes the last editable keyword bubble. */ }
      else if (button.dataset.worldKind) { kind = button.dataset.worldKind; draft = undefined; if (kind === 'world') worldOverview = true; }
      else if (button.hasAttribute('data-world-new')) {
        worldOverview = false;
        draft = {id:crypto.randomUUID(),name:kind === 'world' ? 'New world' : 'New prompt',kind,scope:'selected',contactIds:[],enabled:true,entries:[newEntry(kind === 'world' ? '时间段1' : 'New prompt')]};
        drafts.set(draft.id,{book:draft});
      } else if (button.dataset.worldId) {
        worldOverview = false;
        if (draft?.id === button.dataset.worldId) draft = undefined;
        else open(button.dataset.worldId);
      }
      else if (button.dataset.worldContact) {
        const id = button.dataset.worldContact;
        draft.contactIds = draft.contactIds.includes(id) ? draft.contactIds.filter(value => value !== id) : draft.scope === 'single' ? [id] : [...draft.contactIds,id];
      } else if (button.hasAttribute('data-world-add-entry')) {
        if (draft.kind === 'character') throw Error('Each Character preset has one prompt. Create another preset instead.');
        if (draft.entries.length >= 500) throw Error('Use up to 500 prompts.');
        draft.entries.push(newEntry('时间段'+(draft.entries.length+1)));
      } else if (button.hasAttribute('data-world-export')) { download(); return; }
      else if (button.hasAttribute('data-world-export-library')) { download(true); return; }
      else return;
      if (draft) drafts.set(draft.id,{book:draft});
      render();
      if (button.dataset.keyAdd) root.querySelector(`[name="${button.dataset.keyAdd}Draft"]`)?.focus();
    } catch (error) { status(error.message); }
  }
  async function change(event) {
    const name = event.target.name;
    if (name === 'bookScope' || /^entryMode\d*$/.test(name)) {
      capture();
      if (draft.scope === 'single' && draft.contactIds.length > 1) {
        drafts.set(draft.id,{book:draft}); render();
        status('Choose one avatar before saving, or keep Selected companions.');
        return;
      }
      drafts.set(draft.id,{book:draft}); render(); return;
    }
    if (!['worldImport','worldText','interfaceFile'].includes(name)) return;
    const file = event.target.files[0], page = root, target = draft;
    const index = Number(event.target.closest('[data-prompt-index]')?.dataset.promptIndex || 0);
    if (!file) return;
    capture();
    try {
      if (file.size > 2*1024*1024) throw Error('Choose a file under 2 MiB.');
      const text = await file.text();
      if (root !== page || !event.target.isConnected) return;
      if (name === 'interfaceFile') { window.IFWorldbookInterface.stage(text,file.name); interfaceOpen = true; render(); status('Interface loaded for review. Choose Use interface to enable its scripts.'); }
      else if (name === 'worldText') {
        if (text.length > 60000) throw Error('Use up to 60,000 characters per setting.');
        if (draft !== target) return;
        const name = 'entryContent'+(draft.kind === 'world' ? index : '');
        root.querySelector(`[name="${name}"]`).value = text; capture(); status('Text loaded into this draft. Save changes to keep it.');
      } else {
        const incoming = store().importBooks(window.IFWorldbookImport.parse(JSON.parse(text),file.name));
        if (!incoming.length) { status('This IF library has no saved books.'); return; }
        kind = incoming[0].kind; open(incoming[0].id); render();
        status(`Imported ${incoming.length} new book(s). Choose Global or companion avatars to use them. Unsupported rules are marked in each setting.`);
      }
    } catch (error) { status(error.message); }
  }
  function submit(event) {
    if (!event.target.matches('.worldbook-form')) return;
    event.preventDefault(); capture();
    try {
      if (draft.legacy) store().saveLegacy(draft.id,draft.text);
      else draft = store().save(draft);
      drafts.set(draft.id,{book:draft}); render(); status('Saved on this device.');
    } catch (error) { status(error.message); }
  }
  function unmount() { capture(); binding?.abort(); window.IFWorldbookInterface.unmount(); root = undefined; }
  async function initializeDefaults() {
    if (!store().needsDefaults()) return;
    const page = root;
    try {
      const response = await fetch('examples/wuxiang-presets.json');
      if (!response.ok) throw Error('Starter presets could not be read. Reopen 無相 to retry.');
      const books = window.IFWorldbookImport.parse(await response.json(),'wuxiang-presets.json');
      store().initializeDefaults(books);
      if (root === page) render();
    } catch (error) { if (root === page) status(error.message); }
  }
  function mount(container) {
    unmount(); root = container; kind = 'world'; draft = undefined; worldOverview = true; binding = new AbortController(); render();
    initializeDefaults();
    for (const [name,handler] of [['click',click],['change',change],['submit',submit]]) root.addEventListener(name,handler,{signal:binding.signal});
    root.addEventListener('wuxiang-default',render,{signal:binding.signal});
    document.addEventListener('click',event => {
      root?.querySelectorAll('.worldbook-select[open],.worldbook-export-menu[open]').forEach(menu => {if (!menu.contains(event.target)) menu.open = false;});
    },{signal:binding.signal});
    root.addEventListener('keydown',event => {
      window.IFWorldbookControls.keydown(event);
      if (event.target.matches('.worldbook-ray') && ['Enter',' '].includes(event.key)) { event.preventDefault(); event.target.dispatchEvent(new MouseEvent('click',{bubbles:true})); }
    },{signal:binding.signal});
  }
  window.IFWorldbookApp = {mount,unmount};
})();
