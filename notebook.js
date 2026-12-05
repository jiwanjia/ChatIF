/* Companion notebooks and the user's private cross-conversation collection. */
(() => {
  let root, profileId = '', author = 'companion', conversationId = '', query = '', selected, editing = false;
  let generation = 0;
  let categoryId = '', categoryPickerOpen = false;
  let selectedDay = '', week = '';
  const timeline = () => window.IFNotebookTimeline;
  let releaseCovers = () => {};
  const categories = () => window.IFNotebookCategories;
  let pickerOpen = false;
  let onSource = () => {};
  let shown = 20;
  let recovery = Promise.resolve('');
  const esc = value => window.IFContactsView.escape(value);
  const notebook = () => window.IFNotebookStore;
  async function owners() {
    const profiles = window.IFContactsStore.list();
    const ids = new Set(profiles.map(profile => profile.id));
    for (const note of await window.IFFileStore.read('notes')) {
      if (note.author === 'companion' && !ids.has(note.profileId)) {
        profiles.push({id: note.profileId, name: note.profileName || 'Archived companion', archived: true});
        ids.add(note.profileId);
      }
    }
    return profiles.sort((a,b) => Number(window.IFContactsStore.isFavorite(b.id)) - Number(window.IFContactsStore.isFavorite(a.id)));
  }
  function status(text) { const node = root?.querySelector('.notes-status'); if (node) node.textContent = text; }
  function readSelected() { return author === 'user' ? notebook().readUser(selected) : notebook().read(profileId, selected); }
  function entry(note, compact = false) {
    const human = author === 'user';
    const name = note.conversationName || note.profileName || 'Notes';
    let heading = `${note.title || name} · ${new Date(note.at).toLocaleString()}`;
    let body = note.excerpt || note.text;
    if (note.kind === 'collection' && note.excerpt?.includes('\n')) {
      const boundary = note.excerpt.indexOf('\n');
      heading = note.excerpt.slice(0,boundary);
      const separator = heading.lastIndexOf(' · ');
      const at = heading.slice(separator+3);
      if (separator >= 0 && Number.isFinite(Date.parse(at))) heading = heading.slice(0,separator) + ' · ' + new Date(at).toLocaleString();
      body = note.excerpt.slice(boundary+1);
    }
    const background = human ? timeline().background(note) : '';
    const appearance = background ? `has-background notes-ink-${note.backgroundInk === 'light' ? 'light' : 'dark'}` : '';
    if (compact) return `<button type="button" class="contacts-paper notes-card ${appearance}" data-note-id="${esc(note.id)}">${background}<strong>${esc(note.title || name)}</strong><time>${esc(new Date(note.at).toLocaleString())}</time><span>${esc(body || '')}</span></button>`;
    return `<article class="contacts-paper notes-entry"><div class="notes-entry-heading"><button type="button" class="notes-open" data-note-id="${esc(note.id)}">${esc(heading)}</button></div><p class="notes-text">${esc(body || '')}</p>
      ${note.source?.messageId ? '<button type="button" class="contacts-text-button" data-note-source>View original conversation ↗</button>' : ''}
      </article>`;
  }
  function editorHeader(note) {
    const disabled = note ? '' : 'disabled title="Save the note first"';
    return `<header class="notes-editor-toolbar"><button type="button" data-notes-back aria-label="Back">${window.IFMessagesView.icon('back')}</button><div><button type="button" data-note-background-edit aria-label="Change note background" ${disabled}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.5"/><path d="m4 17 5-5 4 4 3-3 5 5"/></svg></button><button type="button" data-note-tomato aria-label="Start Tomato" ${disabled}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8C8 5 3 8 3 13c0 5 4 8 9 8s9-3 9-8c0-5-5-8-9-5Z"/><path d="M12 9 8 6l4 1 1-4 1 4 4-1-4 3M12 7c0-2-1-4-3-5"/></svg></button></div></header>`;
  }
  function editor(note) {
    const background = note ? timeline().background(note) : '';
    const appearance = background ? `has-background notes-ink-${note.backgroundInk === 'light' ? 'light' : 'dark'}` : '';
    const savedHeader = note ? `<time class="notes-editor-date">${esc(new Date(note.at).toLocaleString())}</time>${background || note.excerpt ? `<div class="contacts-paper notes-entry ${appearance}">${background}${note.excerpt ? `<p class="notes-text">${esc(note.excerpt)}</p>` : '<div class="notes-background-preview"></div>'}</div>` : ''}` : '';
    return `<form class="notes-editor">${savedHeader}<label class="contacts-field"><span>Title</span><input name="noteTitle" maxlength="120" required value="${esc(note?.title || '')}"></label><label class="contacts-field"><span>Category</span><select name="noteCategory">${window.IFCollections.categories().map(item => `<option value="${esc(item.id)}" ${item.id === (note?.categoryId || (note ? 'chat' : categoryId)) ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select></label><label class="contacts-field"><span>Private note</span><textarea name="noteText" rows="8" maxlength="8000" placeholder="Write inside the grid…">${esc(note?.text || '')}</textarea></label><button type="submit" class="contacts-primary">Save note</button>${note?.source?.messageId ? '<button type="button" class="contacts-text-button" data-note-source>View original conversation ↗</button>' : ''}</form>`;
  }
  function conversations(notes) {
    const items = new Map();
    for (const note of notes) {
      const id = note.source?.conversationId || note.profileId;
      if (!id || items.has(id)) continue;
      const contact = window.IFContactsStore.get(id) || window.IFContactsStore.getGroup(id);
      items.set(id, contact?.name || note.conversationName || note.profileName || 'Archived conversation');
    }
    const selectedName = conversationId ? items.get(conversationId) : 'ALL';
    return `<button type="button" class="notes-companion-select" data-notes-picker>${esc(selectedName || 'ALL')} ⌄</button><div class="companion-orbit notes-owner-picker" ${pickerOpen ? '' : 'hidden'}><button type="button" data-note-conversation="" aria-pressed="${!conversationId}" aria-label="All conversations"><span class="companion-face source-all">ALL</span><span>All</span></button>${[...items].map(([id, name]) => {
      const profile = window.IFContactsStore.get(id) || window.IFContactsStore.getGroup(id) || {name};
      return `<button type="button" data-note-conversation="${esc(id)}" aria-pressed="${id === conversationId}" aria-label="${esc(name)}">${window.IFCompanionOrder.portrait(profile)}</button>`;
    }).join('')}</div><p class="notes-mode-help">Choose ALL or a conversation to filter saved notes. Notebook tools can read your written notes; conversation excerpts keep their original sharing rules.</p>`;
  }
  async function render() {
    if (!root) return;
    const current = ++generation;
    try {
      const recoveryWarning = await recovery;
      const profiles = await owners();
      if (!profiles.some(profile => profile.id === profileId)) profileId = profiles[0]?.id || '';
      const profile = profiles.find(item => item.id === profileId);
      const human = author === 'user';
      const note = selected ? await readSelected() : null;
      const allHuman = human && categoryId === 'chat' ? await notebook().userNotes({categoryId: 'chat'}) : [];
      if (conversationId && !allHuman.some(item => (item.source?.conversationId || item.profileId) === conversationId)) conversationId = '';
      let notes, more;
      let calendarNotes = [];
      if (human) {
        const matches = categoryId ? await notebook().userNotes({conversationId: categoryId === 'chat' ? conversationId : '', query, categoryId}) : [];
        calendarNotes = matches;
        const filtered = timeline().matches(matches, selectedDay);
        notes = filtered.slice(0, shown); more = filtered.length > shown;
      } else {
        const page = await notebook().list(profileId, {author: 'companion', query, limit: 20});
        notes = page.notes;
        let offset = page.next_offset;
        while (offset !== null && notes.length < shown) {
          const next = await notebook().list(profileId, {author: 'companion', query, offset, limit: 20});
          notes = [...notes, ...next.notes]; offset = next.next_offset;
        }
        more = offset !== null;
      }
      if (current !== generation || !root) return;
      const picker = human ? categoryId ? `<div class="notes-picker-row"><button type="button" class="notes-category-back" data-notes-back aria-label="Back to categories">${window.IFMessagesView.icon('back')}</button>${categories().picker(categoryId, categoryPickerOpen)}${categoryId === 'chat' ? conversations(allHuman) : ''}</div>` : '' : `<button type="button" class="notes-companion-select" data-notes-picker>${esc(profile?.name || 'Choose companion')} ⌄</button><div class="companion-orbit notes-owner-picker" ${pickerOpen ? '' : 'hidden'}>${profiles.map(item => `<button type="button" data-note-profile="${esc(item.id)}" aria-pressed="${item.id === profileId}" aria-label="${esc(item.name)}${item.archived ? ' · archived' : ''}">${window.IFCompanionOrder.portrait(item)}</button>`).join('')}</div>`;
      releaseCovers();
      const categoryHome = human && !categoryId && !selected && !editing;
      const privateActions = `<div class="notes-header-actions"><button type="button" data-add-category aria-label="Add category">${window.IFMessagesView.icon('plus')}</button><button type="button" data-category-appearance aria-label="Category appearance">${window.IFMessagesView.icon('clothing')}</button><button type="button" data-notes-manage aria-label="Import and export My notes" title="Import / Export My notes">${window.IFActionIcons.render('import')}${window.IFActionIcons.render('export')}</button></div>`;
      const categoryActions = '';
      const timelinePage = human && categoryId && !selected && !editing;
      const headerActions = selected || editing ? '<button type="button" class="contacts-text-button" data-notes-back>Back</button>' : human ? categoryId ? categoryActions : privateActions : '';
      const search = `<label class="notes-search">${window.IFMessagesView.icon('search')}<input name="noteQuery" type="search" maxlength="200" value="${esc(query)}" aria-label="Search notes" placeholder="Search notes"></label>`;
      const header = human && (editing || note) ? editorHeader(note) : timelinePage
        ? `<header class="notes-timeline-top"><div class="notes-timeline-top-row"><button type="button" class="notes-category-back" data-notes-back aria-label="Back to categories">${window.IFMessagesView.icon('back')}</button>${timeline().weekControls(week, selectedDay)}${categories().picker(categoryId, categoryPickerOpen)}</div>${timeline().calendar(week, selectedDay, calendarNotes, true)}${categoryId === 'chat' ? `<div class="notes-chat-filter">${conversations(allHuman)}</div>` : ''}</header>`
        : `<header class="contacts-heading"><div><p class="contacts-kicker">LITTLE THINGS TO KEEP</p><h2>Notes<span>.</span></h2></div>${headerActions}</header>`;
      let content;
      if (categoryHome) content = categories().cards();
      else if (editing || (human && note)) content = editor(note);
      else if (note) content = entry(note);
      else content = search + (human ? timeline().markup(notes, item => entry(item,true))
        : `<div class="notes-list">${notes.map(item => entry(item,true)).join('') || '<p class="contacts-footnote">Nothing here yet.</p>'}</div>`)
        + (more ? '<button type="button" class="contacts-text-button" data-notes-more>More notes</button>' : '');
      root.innerHTML = `<section class="notes-shell contacts-shell ${timelinePage ? 'notes-timeline-page' : ''}">${header}
        <div class="contacts-scroll ${timelinePage ? 'notes-white-sheet' : ''}">${timelinePage || selected || editing ? '' : picker}${content}</div><p class="notes-status contacts-status" role="status"></p>
        <nav class="notes-bottom" aria-label="Notebooks"><button type="button" data-note-author="companion" aria-pressed="${!human}" ${editing ? 'disabled' : ''}><span aria-hidden="true">✧</span>Companion</button><button type="button" data-note-author="user" aria-pressed="${human}" ${editing ? 'disabled' : ''}><span aria-hidden="true">${window.IFMessagesView.icon('heart')}</span>My notes</button></nav></section>`;
      status(recoveryWarning);
      const releases = await Promise.all([categories().covers(root), timeline().backgrounds(root)]);
      const release = () => releases.forEach(dispose => dispose());
      if (current !== generation) release(); else releaseCovers = release;
      root.querySelector('[name=noteProfile]')?.addEventListener('change', event => { profileId = event.target.value; selected = undefined; shown = 20; render(); });
      root.querySelector('[name=noteQuery]')?.addEventListener('change', event => { query = event.target.value; shown = 20; render(); });
      root.querySelector('.notes-editor')?.addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector('button[type=submit]');
        button.disabled = true;
        try {
          const title = form.elements.noteTitle.value;
          const text = form.elements.noteText.value;
          const saved = selected ? await notebook().editUser(selected, title, text, form.elements.noteCategory.value) : await notebook().add('', {title, text, author: 'user', categoryId: form.elements.noteCategory.value});
          if (current !== generation || !root) return;
          categoryId = saved.categoryId || 'chat'; selected = saved.id; editing = true; await render(); status('Saved privately.');
        } catch (error) { if (current === generation) status(error.message); }
        finally { button.disabled = false; }
      });
    } catch (error) {
      if (current === generation && root) { root.innerHTML = '<section class="contacts-shell"><h2>Notes</h2><p class="notes-status" role="status"></p><button type="button" data-notes-back>Retry</button></section>'; status(error.message); }
    }
  }
  async function click(event) {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.hasAttribute('data-note-background-edit')) {
      try {
        const note = await readSelected();
        const form = root.querySelector('.notes-editor');
        const draft = new FormData(form);
        await timeline().appearance(root, note, async () => {
          await render();
          const editorForm = root?.querySelector('.notes-editor');
          if (selected !== note.id || !editorForm) return;
          for (const name of ['noteTitle', 'noteCategory', 'noteText']) editorForm.elements[name].value = draft.get(name);
          editorForm.elements.noteCategory.dispatchEvent(new Event('change'));
        });
      } catch (error) { status(error.message); }
    }
    else if (button.hasAttribute('data-note-day')) { selectedDay = button.dataset.noteDay; shown = 20; render(); }
    else if (button.hasAttribute('data-notes-all')) { selectedDay = ''; shown = 20; render(); }
    else if (button.hasAttribute('data-notes-week')) { week = timeline().moveWeek(week, Number(button.dataset.notesWeek)); render(); }
    else if (button.hasAttribute('data-add-category')) categories().edit(root, '', render);
    else if (button.hasAttribute('data-edit-category')) categories().edit(root, button.dataset.editCategory, render);
    else if (button.hasAttribute('data-category-appearance')) categories().appearance(root, render);
    else if (button.hasAttribute('data-notes-manage')) {
      try { await window.IFCollectionManager.notes(root, render); }
      catch (error) { status(error.message); }
    }
    else if (button.hasAttribute('data-category-picker')) { categoryPickerOpen = !categoryPickerOpen; root.querySelector('.notes-category-options').hidden = !categoryPickerOpen; button.setAttribute('aria-expanded', String(categoryPickerOpen)); }
    else if (button.hasAttribute('data-category')) { categoryId = button.dataset.category; selectedDay = ''; conversationId = ''; categoryPickerOpen = false; selected = undefined; query = ''; shown = 20; render(); }
    else if (button.hasAttribute('data-note-tomato')) {
      try {
        const note = await readSelected();
        window.IFPomodoro.startNote(note);
        document.querySelector('.app[data-app=tomatoclock]').click();
      } catch (error) { status(error.message); }
    }
    else if (button.hasAttribute('data-notes-picker')) { pickerOpen = !pickerOpen; root.querySelector('.notes-owner-picker').hidden = !pickerOpen; }
    else if (button.dataset.noteProfile) { profileId = button.dataset.noteProfile; pickerOpen = false; selected = undefined; shown = 20; render(); }
    else if (button.hasAttribute('data-note-conversation')) { conversationId = button.dataset.noteConversation; pickerOpen = false; selected = undefined; shown = 20; render(); }
    else if (button.dataset.noteId) { selected = button.dataset.noteId; editing = author === 'user'; render(); }
    else if (button.dataset.noteAuthor) { author = button.dataset.noteAuthor; selectedDay = ''; categoryId = ''; conversationId = ''; pickerOpen = false; selected = undefined; query = ''; shown = 20; render(); }
    else if (button.hasAttribute('data-notes-new')) { selected = undefined; editing = true; render(); }
    else if (button.hasAttribute('data-notes-back')) { if (!selected && !editing && author === 'user') categoryId = ''; selected = undefined; editing = false; render(); }
    else if (button.hasAttribute('data-notes-more')) { shown += 20; render(); }
    else if (button.hasAttribute('data-note-source')) {
      try {
        const note = await readSelected();
        const source = note.source;
        if (!source || !window.IFContactsStore.thread(source.conversationId).some(message => message.id === source.messageId)) throw Error('The original message is no longer available. The saved note is kept.');
        onSource(source);
      } catch (error) { status(error.message); }
    }
  }
  function unmount() { generation++; releaseCovers(); root?.removeEventListener('click', click); root = undefined; }
  function mount(container, openSource) { unmount(); root = container; onSource = openSource; selectedDay = ''; week = timeline().weekStart(); categoryId = ''; conversationId = ''; pickerOpen = false; selected = undefined; editing = false; root.addEventListener('click', click); recovery = window.IFSessionMemory.recoverNotes().catch(error => error.message); render(); }
  function openCategory(id) { window.IFCollections.category(id); author = 'user'; selectedDay = ''; week = timeline().weekStart(); categoryId = id; selected = undefined; editing = false; conversationId = ''; query = ''; shown = 20; render(); }
  window.IFNotebook = {mount, unmount, openCategory};
})();
