/* Prompt-library navigation and forms. Drafts survive leaving the app. */
(() => {
  let root, binding, kind = 'world', draft, entryIndex = 0, imported;
  const store = () => window.IFWorldbooks;
  const esc = value => window.IFContactsView.escape(value ?? '');
  const field = (label, name, value, extra = '') => `<label class="contacts-field"><span>${label}</span><input name="${name}" value="${esc(value)}" ${extra}></label>`;
  const option = (value, label, selected) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${label}</option>`;
  function status(text) { const node = root?.querySelector('.worldbook-status'); if (node) node.textContent = text; }
  function newEntry() { return {id:crypto.randomUUID(), title:'New entry', content:'', enabled:true, mode:'always', keys:[], secondary:[], logic:0, order:100, scanDepth:2, issues:[]}; }
  function entryEditor(entry) {
    return `<div class="worldbook-entry"><label class="contacts-switch"><span>Entry enabled</span><input name="entryEnabled" type="checkbox" ${entry.enabled ? 'checked' : ''}></label>
      ${field('Entry title','entryTitle',entry.title,'maxlength="120" required')}
      <label class="contacts-field"><span>When to use</span><select name="entryMode">${option('always','Always',entry.mode)}${option('keywords','Keywords',entry.mode)}</select></label>
      <label class="contacts-field"><span>Keywords · one per line</span><textarea name="entryKeys" rows="2">${esc(entry.keys.join('\n'))}</textarea></label>
      <details><summary>Matching &amp; order</summary><label class="contacts-field"><span>Secondary keywords · one per line</span><textarea name="entrySecondary" rows="2">${esc((entry.secondary || []).join('\n'))}</textarea></label>
      <label class="contacts-field"><span>Secondary condition</span><select name="entryLogic">${[option('0','Any match',String(entry.logic)),option('1','Not all match',String(entry.logic)),option('2','None match',String(entry.logic)),option('3','All match',String(entry.logic))].join('')}</select></label>
      ${field('Order · smaller first','entryOrder',entry.order,'type="number" min="-10000" max="10000" required')}${field('Recent messages to scan','entryDepth',entry.scanDepth,'type="number" min="0" max="1000" required')}
      <label class="contacts-switch"><span>Case sensitive</span><input name="entryCase" type="checkbox" ${entry.caseSensitive ? 'checked' : ''}></label><label class="contacts-switch"><span>Whole words</span><input name="entryWhole" type="checkbox" ${entry.wholeWords ? 'checked' : ''}></label></details>
      <label class="contacts-field"><span>Prompt text</span><textarea name="entryContent" rows="9" maxlength="60000" required>${esc(entry.content)}</textarea></label>
      ${entry.issues?.length ? `<p class="worldbook-warning">Not sent: ${esc(entry.issues.join(', '))}. Original rules remain in exports.</p><label class="contacts-switch"><span>Use the IF rules above instead</span><input name="entrySimplify" type="checkbox"></label>` : ''}</div>`;
  }
  function editor() {
    if (draft.legacy) return `<form class="worldbook-form"><div class="worldbook-toolbar"><button type="button" data-world-back>Back</button><button type="submit">Save</button></div><h3>${esc(draft.name)}</h3><label class="contacts-field"><span>Prompt text</span><textarea name="legacyText" rows="15" maxlength="20000">${esc(draft.text)}</textarea></label><p class="contacts-footnote">Used by: ${esc(draft.users.join(', ') || 'No companions')}. Kept at its original contact source.</p></form>`;
    return `<form class="worldbook-form"><div class="worldbook-toolbar"><button type="button" data-world-back>Back</button><button type="button" data-world-export>Export JSON</button><button type="submit">Save</button></div>
      ${field('Book name','bookName',draft.name,'maxlength="120" required')}<label class="contacts-switch"><span>Book enabled</span><input name="bookEnabled" type="checkbox" ${draft.enabled ? 'checked' : ''}></label>
      <label class="contacts-field"><span>Applies to</span><select name="bookScope">${option('global','All companions',draft.scope)}${option('selected','Selected companions',draft.scope)}${option('single','One companion',draft.scope)}</select></label>
      <fieldset class="worldbook-companions"><legend>Companions</legend>${window.IFContactsStore.list().map(profile => `<label><input name="bookContacts" type="checkbox" value="${esc(profile.id)}" ${draft.contactIds.includes(profile.id) ? 'checked' : ''}>${esc(profile.name)}</label>`).join('') || '<p>Add companions in Contacts; this book can be saved now.</p>'}</fieldset>
      <p class="contacts-footnote">All companions includes future contacts. Contacts can also select additional books.</p>
      <label class="contacts-field"><span>Entries</span><select name="entryIndex">${draft.entries.map((entry,index) => option(String(index),esc(entry.title),String(entryIndex))).join('')}</select></label><button type="button" data-world-add-entry>Add entry</button>
      ${entryEditor(draft.entries[entryIndex])}</form>`;
  }
  function usage(book) {
    return window.IFContactsStore.list().map(profile => {
      const report = window.IFWorldbookRuntime.latest(profile.id);
      const entries = report?.entries.filter(entry => entry.bookId === book.id);
      if (!entries?.length) return '';
      return `<p>${esc(profile.name)} · ${esc(report.status)} · ${esc(new Date(report.at).toLocaleString())}<br>${entries.map(entry => `${esc(entry.title)}: ${esc(entry.state)}`).join('<br>')}</p>`;
    }).join('') || '<p>No reply prepared this session yet.</p>';
  }
  function library() {
    const books = [...store().list(),...store().legacy()].filter(book => book.kind === kind);
    return `<div class="worldbook-actions"><button type="button" data-world-new>New book</button><label class="worldbook-import">Import JSON<input type="file" name="worldImport" accept="application/json,.json"></label></div>
      <p class="contacts-footnote">SillyTavern worldbooks &amp; character-card JSON, or IF exports. Imported books start unassigned. Fixed prompts precede triggered entries.</p>
      ${imported ? `<section class="contacts-paper worldbook-import-preview"><h3>Import preview</h3>${imported.map(book => `<p>${esc(book.name)} · ${book.entries.length} entries<br>${book.entries.filter(entry => entry.issues?.length).length} entries need rule review</p>${book.entries.filter(entry => entry.issues?.length).map(entry => `<p class="worldbook-warning">${esc(entry.title)}: ${esc(entry.issues.join(', '))}</p>`).join('')}`).join('')}<button type="button" data-world-import-confirm>Import as new books</button><button type="button" data-world-import-cancel>Cancel</button></section>` : ''}
      <div class="worldbook-list">${books.map(book => `<article class="contacts-paper"><button type="button" class="worldbook-open" data-world-id="${esc(book.id)}"><strong>${esc(book.name)}</strong><span>${book.legacy ? 'Existing prompt' : `${book.enabled ? 'Enabled' : 'Disabled'} · ${book.entries.length} entries`}</span></button><p class="contacts-footnote">Used by: ${esc(book.legacy ? book.users.join(', ') || 'No companions' : store().users(book).map(profile => profile.name).join(', ') || 'Not assigned')}</p>${book.legacy ? '' : `<details><summary>Latest use</summary>${usage(book)}</details>`}</article>`).join('') || '<p class="worldbook-empty">A little space for a new world.</p>'}</div>`;
  }
  function capture() {
    const form = root?.querySelector('.worldbook-form');
    if (!form || !draft) return;
    const data = new FormData(form);
    if (draft.legacy) { draft.text = data.get('legacyText'); return; }
    draft.name = data.get('bookName'); draft.enabled = data.has('bookEnabled'); draft.scope = data.get('bookScope'); draft.contactIds = data.getAll('bookContacts');
    const entry = draft.entries[entryIndex];
    Object.assign(entry, {title:data.get('entryTitle'), content:data.get('entryContent'), mode:data.get('entryMode'), enabled:data.has('entryEnabled'),
      keys:String(data.get('entryKeys')).split('\n').map(key => key.trim()).filter(Boolean),
      secondary:String(data.get('entrySecondary')).split('\n').map(key => key.trim()).filter(Boolean), logic:Number(data.get('entryLogic')),
      order:Number(data.get('entryOrder')), scanDepth:Number(data.get('entryDepth')), caseSensitive:data.has('entryCase'), wholeWords:data.has('entryWhole')});
    if (data.has('entrySimplify')) entry.issues = [];
  }
  function render() {
    if (!root) return;
    root.innerHTML = `<section class="worldbook-shell contacts-shell"><header class="contacts-heading"><div><p class="contacts-kicker">ROOM FOR EVERY WORLD</p><h2>無相<span>.</span></h2></div></header><div class="contacts-scroll"><nav class="worldbook-tabs" aria-label="Prompt categories">${[['world','World settings','world-setting-rays.svg'],['character','Character settings','world-setting.svg']].map(([value,label,icon]) => `<button type="button" data-world-kind="${value}" aria-pressed="${kind === value}"><img src="assets/icons/${icon}" alt="">${label}</button>`).join('')}</nav>${draft ? editor() : library()}</div><p class="worldbook-status contacts-status" role="status">${esc(store().notice())}</p></section>`;
  }
  function download() {
    const json = window.IFWorldbookImport.exportBook(draft);
    if (window.IFAndroidFiles?.exportPromptBooks) { window.IFAndroidFiles.exportPromptBooks(json); return; }
    const url = URL.createObjectURL(new Blob([json], {type:'application/json'}));
    const link = document.createElement('a'); link.href = url; link.download = 'if-prompt-book.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
    status('JSON download requested.');
  }
  function click(event) {
    const button = event.target.closest('button');
    if (!button || button.type === 'submit') return;
    try {
      capture();
      if (button.dataset.worldKind) { kind = button.dataset.worldKind; draft = undefined; }
      else if (button.hasAttribute('data-world-new')) { draft = {name:'', kind, scope:'selected', contactIds:[], enabled:true, entries:[newEntry()]}; entryIndex = 0; }
      else if (button.dataset.worldId) { draft = store().get(button.dataset.worldId) || store().legacy().find(book => book.id === button.dataset.worldId); entryIndex = 0; }
      else if (button.hasAttribute('data-world-back')) draft = undefined;
      else if (button.hasAttribute('data-world-add-entry')) { if (draft.entries.length >= 500) throw Error('Use up to 500 entries.'); draft.entries.push(newEntry()); entryIndex = draft.entries.length - 1; }
      else if (button.hasAttribute('data-world-import-cancel')) imported = undefined;
      else if (button.hasAttribute('data-world-import-confirm')) { store().importBooks(imported); kind = imported[0].kind; imported = undefined; render(); status('Imported as new books. Choose companions before use.'); return; }
      else if (button.hasAttribute('data-world-export')) { download(); return; }
      render();
    } catch (error) { status(error.message); }
  }
  async function change(event) {
    if (event.target.name === 'entryIndex') { capture(); entryIndex = Number(event.target.value); render(); }
    if (event.target.name !== 'worldImport') return;
    const file = event.target.files[0];
    const page = root;
    if (!file) return;
    try {
      if (file.size > 2*1024*1024) throw Error('Choose JSON under 2 MiB.');
      const value = JSON.parse(await file.text());
      if (root !== page || !event.target.isConnected) return;
      imported = window.IFWorldbookImport.parse(value,file.name); render();
    } catch (error) { if (root === page) status(error.message); }
  }
  function submit(event) {
    event.preventDefault(); capture();
    try {
      if (draft.legacy) store().saveLegacy(draft.id,draft.text);
      else draft = store().save(draft);
      render(); status('Saved on this device.');
    } catch (error) { status(error.message); }
  }
  function unmount() { capture(); binding?.abort(); root = undefined; }
  function mount(container) {
    unmount(); root = container; binding = new AbortController(); render();
    for (const [name,handler] of [['click',click],['change',change],['submit',submit]]) root.addEventListener(name,handler,{signal:binding.signal});
  }
  window.IFWorldbookApp = {mount, unmount};
})();
