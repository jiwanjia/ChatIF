/* Companion notebooks and the user's private cross-conversation collection. */
(() => {
  let root, profileId = '', author = 'companion', conversationId = '', query = '', selected, editing = false;
  let generation = 0;
  let onSource = () => {};
  let shown = 20;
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
    return profiles;
  }
  function status(text) { const node = root?.querySelector('.notes-status'); if (node) node.textContent = text; }
  function readSelected() { return author === 'user' ? notebook().readUser(selected) : notebook().read(profileId, selected); }
  function entry(note) {
    return `<article class="contacts-paper notes-entry"><span class="contacts-kicker">${author === 'user' ? 'ONLY YOU CAN SEE THIS' : 'COMPANION NOTE'}</span><h3>${esc(note.title)}</h3><time>${esc(new Date(note.at).toLocaleString())}</time>
      ${note.excerpt ? `<small class="notes-source">${esc(note.conversationName || 'Saved conversation')}${note.collected === false ? ' · Not in Saved moments' : ''}</small><details open><summary>Original conversation</summary><p class="notes-text">${esc(note.excerpt)}</p></details><h4>My little note</h4>` : ''}
      <p class="notes-text">${esc(note.text || 'No private note added.')}</p>${note.source?.messageId ? '<button type="button" class="contacts-text-button" data-note-source>View original conversation ↗</button>' : ''}
      ${author === 'user' ? '<button type="button" class="contacts-text-button" data-note-edit>Edit my note</button>' : ''}
      ${note.revisions?.length ? `<details><summary>${note.revisions.length} earlier versions</summary>${note.revisions.map(version => `<p class="notes-text">${esc(version.at)} · ${esc(version.title)}\n${esc(version.text)}</p>`).join('')}</details>` : ''}</article>`;
  }
  function editor(note) {
    return `<form class="notes-editor"><label class="contacts-field"><span>Title · private</span><input name="noteTitle" maxlength="120" required value="${esc(note?.title || '')}"></label><label class="contacts-field"><span>My little note · private</span><textarea name="noteText" rows="8" maxlength="8000">${esc(note?.text || '')}</textarea></label><p class="contacts-footnote">Only you can see this. Attaching a saved moment shares its original conversation text only.</p><button type="submit" class="contacts-primary">Save note</button></form>`;
  }
  function conversations(notes) {
    const items = new Map();
    for (const note of notes) {
      const id = note.source?.conversationId || note.profileId;
      if (!id || items.has(id)) continue;
      const contact = window.IFContactsStore.get(id) || window.IFContactsStore.getGroup(id);
      items.set(id, contact?.name || note.conversationName || note.profileName || 'Archived conversation');
    }
    return `<label class="contacts-field"><span>Conversations</span><select name="noteConversation"><option value="">All private chats & groups</option>${[...items].map(([id, name]) => `<option value="${esc(id)}" ${id === conversationId ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label>`;
  }
  async function render() {
    if (!root) return;
    const current = ++generation;
    try {
      const profiles = await owners();
      if (!profiles.some(profile => profile.id === profileId)) profileId = profiles[0]?.id || '';
      const profile = profiles.find(item => item.id === profileId);
      const human = author === 'user';
      const note = selected ? await readSelected() : null;
      const allHuman = human ? await notebook().userNotes() : [];
      if (conversationId && !allHuman.some(item => (item.source?.conversationId || item.profileId) === conversationId)) conversationId = '';
      let notes, more;
      if (human) {
        const matches = await notebook().userNotes({conversationId, query});
        notes = matches.slice(0, shown); more = matches.length > shown;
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
      const picker = human ? conversations(allHuman) : `<label class="contacts-field"><span>Companion notebook</span><select name="noteProfile">${profiles.map(item => `<option value="${esc(item.id)}" ${item.id === profileId ? 'selected' : ''}>${esc(item.name)}${item.archived ? ' · archived' : ''}</option>`).join('')}</select></label>`;
      root.innerHTML = `<section class="notes-shell contacts-shell"><header class="contacts-heading"><div><p class="contacts-kicker">LITTLE THINGS TO KEEP</p><h2>Notes<span>.</span></h2></div>${selected || editing ? '<button type="button" class="contacts-text-button" data-notes-back>Back</button>' : human ? `<button type="button" class="contacts-text-button" data-notes-new ${!profiles.some(item => !item.archived) ? 'disabled' : ''}>New note</button>` : ''}</header>
        <div class="contacts-scroll">${selected || editing ? '' : picker}${editing ? editor(note) : note ? entry(note) : `<p class="notes-help">${human ? 'Your private notes and saved moments, from every chat. Tap a message’s little heart to save its original words.' : 'Written by your companion: memories from summaries, chosen moments and their own thoughts.'}</p><label class="contacts-field"><span>Search notes</span><input name="noteQuery" type="search" maxlength="200" value="${esc(query)}" placeholder="A word to remember"></label><div class="notes-list">${notes.map(item => `<button type="button" class="contacts-paper notes-row" data-note-id="${esc(item.id)}"><time>${esc(item.conversationName || item.profileName || '')} · ${esc(new Date(item.at).toLocaleDateString())}</time><strong>${esc(item.title)}</strong><span>${esc((item.text || item.excerpt || '').slice(0, 160))}</span></button>`).join('') || '<p class="contacts-footnote">Nothing here yet. A small thought can be enough.</p>'}</div>${more ? '<button type="button" class="contacts-text-button" data-notes-more>More notes</button>' : ''}`}</div><p class="notes-status contacts-status" role="status"></p>
        <nav class="notes-bottom" aria-label="Notebooks"><button type="button" data-note-author="companion" aria-pressed="${!human}" ${editing ? 'disabled' : ''}><span aria-hidden="true">✧</span>Companion</button><button type="button" data-note-author="user" aria-pressed="${human}" ${editing ? 'disabled' : ''}><span aria-hidden="true">♡</span>My notes</button></nav></section>`;
      root.querySelector('[name=noteProfile]')?.addEventListener('change', event => { profileId = event.target.value; selected = undefined; shown = 20; render(); });
      root.querySelector('[name=noteConversation]')?.addEventListener('change', event => { conversationId = event.target.value; shown = 20; render(); });
      root.querySelector('[name=noteQuery]')?.addEventListener('change', event => { query = event.target.value; shown = 20; render(); });
      root.querySelector('form')?.addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector('button');
        button.disabled = true;
        try {
          const title = form.elements.noteTitle.value;
          const text = form.elements.noteText.value;
          const owner = profiles.find(item => !item.archived);
          const saved = selected ? await notebook().editUser(selected, title, text) : await notebook().add(owner.id, {title, text, author: 'user'});
          if (current !== generation || !root) return;
          selected = saved.id; editing = false; await render(); status('Saved privately.');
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
    if (button.dataset.noteId) { selected = button.dataset.noteId; editing = false; render(); }
    else if (button.dataset.noteAuthor) { author = button.dataset.noteAuthor; selected = undefined; query = ''; shown = 20; render(); }
    else if (button.hasAttribute('data-notes-new')) { selected = undefined; editing = true; render(); }
    else if (button.hasAttribute('data-notes-back')) { selected = undefined; editing = false; render(); }
    else if (button.hasAttribute('data-note-edit')) { editing = true; render(); }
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
  function unmount() { generation++; root?.removeEventListener('click', click); root = undefined; }
  function mount(container, openSource) { unmount(); root = container; onSource = openSource; selected = undefined; editing = false; root.addEventListener('click', click); render(); }
  window.IFNotebook = {mount, unmount};
})();
