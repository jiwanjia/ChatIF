/* Notes navigation and user-authored entries in the existing IF paper style. */
(() => {
  let root, profileId = '', author = 'companion', query = '', selected, editing = false;
  let generation = 0;
  let onSource = () => {};
  let shown = 20;
  const esc = value => window.IFContactsView.escape(value);
  async function owners() {
    const profiles = window.IFContactsStore.list();
    const ids = new Set(profiles.map(profile => profile.id));
    for (const note of await window.IFFileStore.read('notes')) {
      if (!ids.has(note.profileId)) { profiles.push({id: note.profileId, name: note.profileName || 'Archived companion', archived: true}); ids.add(note.profileId); }
    }
    return profiles;
  }
  function status(text) { const node = root?.querySelector('.notes-status'); if (node) node.textContent = text; }
  async function render() {
    if (!root) return;
    const current = ++generation;
    try {
      const profiles = await owners();
      if (current !== generation || !root) return;
      if (!profiles.some(profile => profile.id === profileId)) profileId = profiles[0]?.id || '';
      const profile = profiles.find(item => item.id === profileId);
      const note = selected ? await window.IFNotebookStore.read(profileId, selected) : null;
      const page = await window.IFNotebookStore.list(profileId, {author, query, limit: 20});
      let notes = page.notes;
      let offset = page.next_offset;
      while (offset !== null && notes.length < shown) {
        const next = await window.IFNotebookStore.list(profileId, {author, query, offset, limit: 20});
        notes = [...notes, ...next.notes]; offset = next.next_offset;
      }
      if (current !== generation || !root) return;
      root.innerHTML = `<section class="notes-shell contacts-shell"><header class="contacts-heading"><div><p class="contacts-kicker">LITTLE THINGS TO KEEP</p><h2>Notes<span>.</span></h2></div>${selected || editing ? '<button type="button" class="contacts-text-button" data-notes-back>Back</button>' : `<button type="button" class="contacts-text-button" data-notes-new ${!profile || profile.archived ? 'disabled' : ''}>New note</button>`}</header>
        <div class="contacts-scroll"><label class="contacts-field"><span>Notebook</span><select name="noteProfile">${profiles.map(item => `<option value="${esc(item.id)}" ${item.id === profileId ? 'selected' : ''}>${esc(item.name)}${item.archived ? ' · archived' : ''}</option>`).join('')}</select></label>
        ${!profile ? '<p class="contacts-empty">Create a companion in Contacts to start a notebook.</p>' : editing ? `<form class="notes-editor"><label class="contacts-field"><span>Title</span><input name="noteTitle" maxlength="120" required value="${esc(note?.title || '')}"></label><label class="contacts-field"><span>My note</span><textarea name="noteText" rows="10" maxlength="8000" required>${esc(note?.text || '')}</textarea></label><p class="contacts-footnote">Written by you. Your companion can read this note when Notebook is enabled.</p><button type="submit" class="contacts-primary">Save note</button></form>` : note ? `<article class="contacts-paper notes-entry"><span class="contacts-kicker">${note.author === 'user' ? 'MY NOTE' : 'COMPANION NOTE'}</span><h3>${esc(note.title)}</h3><time>${esc(new Date(note.at).toLocaleString())}</time><p class="notes-text">${esc(note.text)}</p>${note.source ? '<button type="button" class="contacts-text-button" data-note-source>View original conversation ↗</button>' : ''}${note.author === 'user' && !profile.archived ? '<button type="button" class="contacts-text-button" data-note-edit>Edit my note</button>' : ''}${note.revisions.length ? `<details><summary>${note.revisions.length} earlier versions</summary>${note.revisions.map(version => `<p class="notes-text">${esc(version.at)} · ${esc(version.title)}\n${esc(version.text)}</p>`).join('')}</details>` : ''}</article>` : `<div class="notes-filters"><button type="button" data-note-author="companion" aria-pressed="${author === 'companion'}">Companion notes</button><button type="button" data-note-author="user" aria-pressed="${author === 'user'}">My notes</button></div><label class="contacts-field"><span>Search notes</span><input name="noteQuery" type="search" maxlength="200" value="${esc(query)}" placeholder="A word to remember"></label><div class="notes-list">${notes.map(item => `<button type="button" class="contacts-paper notes-row" data-note-id="${esc(item.id)}"><time>${esc(new Date(item.at).toLocaleDateString())}</time><strong>${esc(item.title)}</strong><span>${esc(item.text.slice(0, 160))}</span></button>`).join('') || '<p class="contacts-footnote">Nothing here yet. A small thought can be enough.</p>'}</div>${offset !== null ? '<button type="button" class="contacts-text-button" data-notes-more>More notes</button>' : ''}`}</div><p class="notes-status contacts-status" role="status"></p></section>`;
      root.querySelector('[name=noteProfile]').onchange = event => { profileId = event.target.value; selected = undefined; editing = false; shown = 20; render(); };
      root.querySelector('[name=noteQuery]')?.addEventListener('change', event => { query = event.target.value; shown = 20; render(); });
      root.querySelector('form')?.addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector('button');
        button.disabled = true;
        try {
          const title = form.elements.noteTitle.value;
          const text = form.elements.noteText.value;
          const saved = selected ? await window.IFNotebookStore.edit(profileId, selected, title, text) : await window.IFNotebookStore.add(profileId, {title, text, author: 'user'});
          if (current !== generation || !root) return;
          selected = saved.id; editing = false; await render(); status('Saved in your notebook.');
        } catch (error) { if (current === generation) status(error.message); }
        finally { button.disabled = false; }
      });
    } catch (error) {
      if (current === generation && root) { root.innerHTML = '<section class="contacts-shell"><h2>Notes</h2><p class="notes-status" role="status"></p><button type="button" data-notes-back>Retry</button></section>'; status(error.message); }
    }
  }
  async function click(event) {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.noteId) { selected = button.dataset.noteId; editing = false; render(); }
    else if (button.dataset.noteAuthor) { author = button.dataset.noteAuthor; shown = 20; render(); }
    else if (button.hasAttribute('data-notes-new')) { selected = undefined; editing = true; render(); }
    else if (button.hasAttribute('data-notes-back')) { selected = undefined; editing = false; render(); }
    else if (button.hasAttribute('data-note-edit')) { editing = true; render(); }
    else if (button.hasAttribute('data-notes-more')) { shown += 20; render(); }
    else if (button.hasAttribute('data-note-source')) {
      try {
        const note = await window.IFNotebookStore.read(profileId, selected);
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
