/* Default Wuxiang presentation. Storage and interactions stay in the app controller. */
(() => {
  const esc = value => window.IFContactsView.escape(value ?? '');
  const field = (label,name,value,extra='') => `<label class="contacts-field"><span>${label}</span><input name="${name}" value="${esc(value)}" ${extra}></label>`;
  const option = (value,label,selected) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${label}</option>`;
  const source = book => book.legacy ? 'Existing IF prompt' : book.origin?.format === 'if' ? 'IF import' : book.source ? 'Earlier import' : 'Created here';
  const scope = book => book.scope === 'global' ? 'Global' : book.scope === 'single' ? 'Local · One' : 'Local · Selected';
  function modes(book) {
    if (book.legacy) return 'Always';
    return [...new Set(book.entries.map(entry => entry.mode === 'keywords' ? 'Keywords' : 'Always'))].join(' + ');
  }
  function badges(book) {
    return `<span class="worldbook-badges"><span>${scope(book)}</span><span>${modes(book)}</span>${book.enabled === false ? '<span>Disabled</span>' : ''}</span>`;
  }
  function navigation(kind) {
    return `<nav class="worldbook-tabs" aria-label="Prompt categories">${[['world','World','world-setting-rays.svg'],['character','Character','world-setting.svg']].map(([value,label,icon]) => `<button type="button" data-world-kind="${value}" aria-pressed="${kind === value}"><img src="assets/icons/${icon}" alt="">${label}</button>`).join('')}</nav>`;
  }
  function bookList(books,selected) {
    return `<div class="worldbook-list">${books.map(book => `<button type="button" class="worldbook-open" data-world-id="${esc(book.id)}" aria-pressed="${selected === book.id}"><span class="worldbook-row-title">${esc(book.name || 'Untitled')}${badges(book)}</span><small>${source(book)}</small></button>`).join('')}</div>`;
  }
  function wheel(books,selected) {
    if (!books.length) return '<div class="worldbook-wheel-empty"><p>A world begins with a word.</p><button type="button" data-world-new>＋ New world</button></div>';
    const active = Math.max(0,books.findIndex(book => book.id === selected));
    const lines = books.map((book,index) => {
      const angle = index * 180 / books.length;
      return `<g transform="rotate(${angle} 170 170)" class="worldbook-ray ${index === active ? 'is-selected' : ''}" role="button" tabindex="0" aria-label="${esc(book.name || 'Untitled')}" aria-pressed="${index === active}" data-world-id="${esc(book.id)}"><title>${esc(book.name || 'Untitled')}</title><line class="worldbook-ray-hit" x1="66" y1="170" x2="274" y2="170"/><line class="worldbook-ray-ink" x1="66" y1="170" x2="274" y2="170"/></g>`;
    });
    // Paint the selected diameter last so crossing lines cannot dim it.
    const selectedLine = lines.splice(active,1)[0];
    const title = books[active].name || 'Untitled';
    const short = Array.from(title).slice(0,6).join('') + (Array.from(title).length > 6 ? '…' : '');
    return `<div class="worldbook-wheel"><svg viewBox="0 0 340 340" aria-label="${books.length} worlds · choose a line">${lines.join('')}${selectedLine}<g class="worldbook-ray-labels" transform="rotate(${active * 180 / books.length} 170 170)" aria-hidden="true"><text x="58" y="173" text-anchor="end">${esc(short)}</text><text x="282" y="173">${esc(short)}</text></g></svg></div><details class="worldbook-world-list" ${books.length > 12 ? 'open' : ''}><summary>All worlds · ${books.length}</summary>${bookList(books,selected)}</details>`;
  }
  function companions(book) {
    const profiles = window.IFContactsStore.list();
    const linked = profiles.filter(profile => profile.lorebookIds?.includes(book.id));
    return `<div class="worldbook-local" ${book.scope === 'global' ? 'hidden' : ''}><div class="companion-orbit worldbook-companions">${profiles.map(profile => `<button type="button" data-world-contact="${esc(profile.id)}" aria-label="${esc(profile.name)}" aria-pressed="${book.contactIds.includes(profile.id)}">${window.IFCompanionOrder.portrait(profile)}</button>`).join('') || '<p class="contacts-footnote">Add companions in Contacts when ready.</p>'}</div><p class="contacts-footnote">Choose avatars for this prompt.${linked.length ? ` Additional links in Contacts: ${esc(linked.map(profile => profile.name).join(', '))}.` : ''}</p></div>`;
  }
  function entryEditor(entry) {
    return `<section class="worldbook-entry">
      ${field('Setting title','entryTitle',entry.title,'maxlength="120" required')}
      <fieldset class="worldbook-trigger"><legend>When to use</legend>${[['always','Always'],['keywords','Keywords']].map(([value,label]) => `<label><input type="radio" name="entryMode" value="${value}" ${entry.mode === value ? 'checked' : ''}>${label}</label>`).join('')}</fieldset>
      <div class="worldbook-keywords" ${entry.mode !== 'keywords' ? 'hidden' : ''}><label class="contacts-field"><span>Keywords · one per line</span><textarea name="entryKeys" rows="2">${esc(entry.keys.join('\n'))}</textarea></label><p class="contacts-footnote">The app checks recent messages. Only matching text is sent; the model does not choose the trigger.</p></div>
      <div class="worldbook-text-heading"><span>Prompt text</span><label class="worldbook-upload">Upload text<input type="file" name="worldText" accept=".txt,.md,text/plain,text/markdown" aria-label="Upload setting text"></label></div>
      <textarea class="worldbook-content" name="entryContent" rows="8" maxlength="60000" aria-label="Prompt text" placeholder="Write or paste your own setting here…" required>${esc(entry.content)}</textarea>
      <details class="worldbook-advanced"><summary>Entry options</summary><label class="contacts-switch"><span>Entry enabled</span><input name="entryEnabled" type="checkbox" ${entry.enabled ? 'checked' : ''}></label>
      <label class="contacts-field"><span>Secondary keywords · one per line</span><textarea name="entrySecondary" rows="2">${esc((entry.secondary || []).join('\n'))}</textarea></label>
      <label class="contacts-field"><span>Secondary condition</span><select name="entryLogic">${[option('0','Any match',String(entry.logic)),option('1','Not all match',String(entry.logic)),option('2','None match',String(entry.logic)),option('3','All match',String(entry.logic))].join('')}</select></label>
      ${field('Order · smaller first','entryOrder',entry.order,'type="number" min="-10000" max="10000" required')}${field('Recent messages to scan','entryDepth',entry.scanDepth,'type="number" min="0" max="1000" required')}
      <label class="contacts-switch"><span>Case sensitive</span><input name="entryCase" type="checkbox" ${entry.caseSensitive ? 'checked' : ''}></label><label class="contacts-switch"><span>Whole words</span><input name="entryWhole" type="checkbox" ${entry.wholeWords ? 'checked' : ''}></label></details>
      ${entry.issues?.length ? `<p class="worldbook-warning">Not sent yet: ${esc(entry.issues.join(', '))}. Review these IF settings before enabling conversion.</p><label class="contacts-switch"><span>Use these IF rules instead</span><input name="entrySimplify" type="checkbox"></label>` : ''}</section>`;
  }
  function editor(book,index) {
    if (book.legacy) return `<form class="worldbook-form"><div class="worldbook-editor-title"><h3>${esc(book.name)}</h3>${badges(book)}</div><p class="contacts-footnote">${source(book)} · ${book.scope === 'global' ? 'All companions that use the global prompt' : esc(book.users.join(', '))}</p><label class="contacts-field"><span>Prompt text</span><textarea name="legacyText" rows="12" maxlength="20000">${esc(book.text)}</textarea></label><button class="worldbook-save" type="submit">Save changes</button></form>`;
    return `<form class="worldbook-form"><div class="worldbook-editor-title">${badges(book)}<small>${source(book)}${book.origin?.filename ? ` · ${esc(book.origin.filename)}` : ''}</small></div>
      ${field(book.kind === 'world' ? 'World title' : 'Prompt title','bookName',book.name,'maxlength="120" required')}
      <label class="contacts-field"><span>Who can use this?</span><select name="bookScope">${option('global','Global · All companions',book.scope)}${option('selected','Local · Selected companions',book.scope)}${option('single','Local · One companion',book.scope)}</select></label>${companions(book)}
      <p class="worldbook-global contacts-footnote" ${book.scope !== 'global' ? 'hidden' : ''}>Every companion, including future ones.</p>
      <div class="worldbook-entry-picker"><label class="contacts-field"><span>Settings · ${book.entries.length}</span><select name="entryIndex">${book.entries.map((entry,i) => option(String(i),`${esc(entry.title)} · ${entry.mode === 'keywords' ? 'Keywords' : 'Always'}`,String(index))).join('')}</select></label><button type="button" data-world-add-entry>＋</button></div>
      ${entryEditor(book.entries[index])}<div class="worldbook-toolbar"><button class="worldbook-save" type="submit">Save changes</button><button type="button" data-world-export>Export this book</button></div>
      <details class="worldbook-advanced"><summary>Book options &amp; latest use</summary><label class="contacts-switch"><span>Book enabled</span><input name="bookEnabled" type="checkbox" ${book.enabled ? 'checked' : ''}></label>${usage(book)}</details></form>`;
  }
  function usage(book) {
    return window.IFContactsStore.list().map(profile => {
      const report = window.IFWorldbookRuntime.latest(profile.id);
      const entries = report?.entries.filter(entry => entry.bookId === book.id);
      if (!entries?.length) return '';
      return `<p>${esc(profile.name)} · ${esc(report.status)}<br>${entries.map(entry => `${esc(entry.title)}: ${esc(entry.state)}`).join('<br>')}</p>`;
    }).join('') || '<p>No reply prepared this session yet.</p>';
  }
  window.IFWorldbookView = {navigation,bookList,wheel,editor,source};
})();
