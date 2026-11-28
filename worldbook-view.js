/* Default Wuxiang presentation. Storage and interactions stay in the app controller. */
(() => {
  const esc = value => window.IFContactsView.escape(value ?? '');
  const field = (label,name,value,extra='') => `<label class="contacts-field"><span>${label}</span><input name="${name}" value="${esc(value)}" ${extra}></label>`;
  const controls = () => window.IFWorldbookControls;
  const pencil = () => window.IFActionIcons.render('pencil');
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
  function bookList(books,selected,editor = '') {
    return `<div class="worldbook-list">${books.map(book => `<article class="worldbook-card"><div class="worldbook-card-heading"><button type="button" class="worldbook-open" data-world-id="${esc(book.id)}" aria-expanded="${selected === book.id}"><span class="worldbook-row-title">${esc(book.name || 'Untitled')}</span><small>${modes(book)}</small><span class="worldbook-excerpt">${esc(book.entries.map(entry => entry.content).join(' ') || 'No prompt text yet.')}</span></button><button type="button" class="worldbook-enable" role="switch" aria-label="Enable ${esc(book.name)}" aria-checked="${book.enabled !== false && (book.kind !== 'character' || book.entries[0]?.enabled !== false)}" data-world-toggle="${esc(book.id)}"><span></span></button></div>${selected === book.id ? editor : ''}</article>`).join('')}</div>`;
  }
  function wheel(books,selected) {
    if (!books.length) return `<div class="worldbook-wheel-empty"><p>A world begins with a word.</p><button type="button" data-world-new aria-label="New world">${pencil()}<span>New world</span></button></div>`;
    const active = books.findIndex(book => book.id === selected);
    const lines = books.map((book,index) => {
      const angle = index * 180 / books.length;
      const title = book.name || 'Untitled';
      const short = Array.from(title.replace(/^世界\s*·\s*/, '')).slice(0,6).join('') + (Array.from(title.replace(/^世界\s*·\s*/, '')).length > 6 ? '…' : '');
      return `<g transform="rotate(${angle} 170 170)" class="worldbook-ray ${index === active ? 'is-selected' : ''}" role="button" tabindex="0" aria-label="${esc(title)}" aria-expanded="${index === active}" data-world-id="${esc(book.id)}"><title>${esc(title)}</title><line class="worldbook-ray-hit" x1="66" y1="170" x2="274" y2="170"/><line class="worldbook-ray-ink" x1="66" y1="170" x2="274" y2="170"/>${books.length <= 12 || index === active ? `<g class="worldbook-ray-labels" aria-hidden="true"><text x="58" y="173" text-anchor="end">${esc(short)}</text><text x="282" y="173">${esc(short)}</text></g>` : ''}</g>`;
    });
    // Paint the selected diameter last so crossing lines cannot dim it.
    if (active >= 0) lines.push(lines.splice(active,1)[0]);
    return `<div class="worldbook-wheel"><svg viewBox="0 0 340 340" aria-label="${books.length} worlds · choose a line">${lines.join('')}</svg></div>${books.length > 12 ? `<details class="worldbook-world-list"><summary>All worlds · ${books.length}</summary>${bookList(books,selected)}</details>` : ''}`;
  }
  function companions(book) {
    const profiles = window.IFContactsStore.list();
    const linked = profiles.filter(profile => profile.lorebookIds?.includes(book.id));
    return `<div class="worldbook-local" ${book.scope === 'global' ? 'hidden' : ''}><div class="companion-orbit worldbook-companions">${profiles.map(profile => `<button type="button" data-world-contact="${esc(profile.id)}" aria-label="${esc(profile.name)}" aria-pressed="${book.contactIds.includes(profile.id)}">${window.IFCompanionOrder.portrait(profile)}</button>`).join('') || '<p class="contacts-footnote">Add companions in Contacts when ready.</p>'}</div><p class="contacts-footnote">Choose avatars for this prompt.${linked.length ? ` Additional links in Contacts: ${esc(linked.map(profile => profile.name).join(', '))}.` : ''}</p></div>`;
  }
  function entryEditor(entry,flat = false) {
    return `<section class="worldbook-entry">
      <fieldset class="worldbook-trigger"><legend>When to use</legend>${[['always','Always'],['keywords','Keywords']].map(([value,label]) => `<label><input type="radio" name="entryMode" value="${value}" ${entry.mode === value ? 'checked' : ''}>${label}</label>`).join('')}</fieldset>
      <div class="worldbook-keywords" ${entry.mode !== 'keywords' ? 'hidden' : ''}>${controls().keywords('entryKeys','Keywords',entry.keys)}<p class="contacts-footnote">The app checks recent messages. Only matching text is sent; the model does not choose the trigger.</p></div>
      <div class="worldbook-text-heading"><span>Prompt text</span><label class="worldbook-upload">Upload text<input type="file" name="worldText" accept=".txt,.md,text/plain,text/markdown" aria-label="Upload setting text"></label></div>
      <textarea class="worldbook-content" name="entryContent" rows="8" maxlength="60000" aria-label="Prompt text" placeholder="Write or paste your own setting here…" required>${esc(entry.content)}</textarea>
      <details class="worldbook-advanced"><summary>${flat ? 'Matching options' : 'Prompt options'}</summary>${flat ? '' : `${field('Prompt label · optional','entryTitle',entry.title,'maxlength="120"')}<label class="contacts-switch"><span>Entry enabled</span><input name="entryEnabled" type="checkbox" ${entry.enabled ? 'checked' : ''}></label>`}
      ${controls().keywords('entrySecondary','Secondary keywords',entry.secondary || [])}
      ${controls().dropdown('entryLogic','Secondary condition',[['0','Any match'],['1','Not all match'],['2','None match'],['3','All match']],String(entry.logic ?? 0))}
      ${field('Order · smaller first','entryOrder',entry.order,'type="number" min="-10000" max="10000" required')}${field('Recent messages to scan','entryDepth',entry.scanDepth,'type="number" min="0" max="1000" required')}
      <label class="contacts-switch"><span>Case sensitive</span><input name="entryCase" type="checkbox" ${entry.caseSensitive ? 'checked' : ''}></label><label class="contacts-switch"><span>Whole words</span><input name="entryWhole" type="checkbox" ${entry.wholeWords ? 'checked' : ''}></label></details>
      ${entry.issues?.length ? `<p class="worldbook-warning">Not sent yet: ${esc(entry.issues.join(', '))}. Review these IF settings before enabling conversion.</p><label class="contacts-switch"><span>Use these IF rules instead</span><input name="entrySimplify" type="checkbox"></label>` : ''}</section>`;
  }
  function characterEditor(book) {
    if (book.entries.length !== 1) return '<p class="worldbook-warning">This older Character preset contains multiple prompts. Its data is kept unchanged. Export the library to keep all text; create separate Character presets to edit them individually.</p>';
    return `<form class="worldbook-form">${companions(book)}
      ${field('Preset name','bookName',book.name,'maxlength="120" required')}
      <input type="checkbox" name="bookEnabled" ${book.enabled ? 'checked' : ''} hidden>
      ${entryEditor(book.entries[0],true)}
      <details class="worldbook-advanced"><summary>Use with companions</summary>${controls().dropdown('bookScope','Who can use this?',[['global','Global · All companions'],['selected','Local · Selected companions'],['single','Local · One companion']],book.scope)}<p class="contacts-footnote" ${book.scope !== 'global' ? 'hidden' : ''}>Every companion, including future ones.</p></details>
      <button class="worldbook-save" type="submit">Save changes</button>
      <details class="worldbook-advanced"><summary>Latest use</summary>${usage(book)}</details></form>`;
  }
  function editor(book,index) {
    if (!book.legacy && book.kind === 'character') return characterEditor(book);
    if (book.legacy) return `<form class="worldbook-form"><div class="worldbook-editor-title"><h3>${esc(book.name)}</h3>${badges(book)}</div><p class="contacts-footnote">${source(book)} · ${book.scope === 'global' ? 'All companions that use the global prompt' : esc(book.users.join(', '))}</p><label class="contacts-field"><span>Prompt text</span><textarea class="worldbook-content" name="legacyText" rows="12" maxlength="20000">${esc(book.text)}</textarea></label><button class="worldbook-save" type="submit">Save changes</button></form>`;
    return `<form class="worldbook-form"><div class="worldbook-editor-title">${badges(book)}<small>${source(book)}${book.origin?.filename ? ` · ${esc(book.origin.filename)}` : ''}</small></div>
      ${book.kind === 'character' ? companions(book) : ''}
      ${field(book.kind === 'world' ? 'World title' : 'Prompt title','bookName',book.name,'maxlength="120" required')}
      <details class="worldbook-advanced"><summary>Use with companions</summary>${controls().dropdown('bookScope','Who can use this?',[['global','Global · All companions'],['selected','Local · Selected companions'],['single','Local · One companion']],book.scope)}${book.kind === 'world' ? companions(book) : ''}
      <p class="worldbook-global contacts-footnote" ${book.scope !== 'global' ? 'hidden' : ''}>Every companion, including future ones.</p>
      </details><details class="worldbook-advanced"><summary>More prompts · ${book.entries.length}</summary><div class="worldbook-entry-picker">${controls().dropdown('entryIndex',`Prompts · ${book.entries.length}`,book.entries.map((entry,i) => [String(i),`${entry.title || 'Prompt ' + (i + 1)} · ${entry.mode === 'keywords' ? 'Keywords' : 'Always'}`]),String(index))}<button type="button" data-world-add-entry aria-label="New prompt">${pencil()}</button></div></details>
      ${entryEditor(book.entries[index])}<div class="worldbook-toolbar"><button class="worldbook-save" type="submit">Save changes</button></div>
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
