/* In-thread selection retains original indices across history pages. */
(() => {
  let state, binding;
  const esc = value => window.IFContactsView.escape(value);
  const active = id => state?.id === id;
  function detach() { binding?.abort(); }
  function cancel() { detach(); state = undefined; }
  function start(conversation, history, from) {
    cancel();
    state = {id: conversation.id, history, from, profileId: window.IFNoteSummary.profileFor(conversation)?.id,
      selected: new Set(),
      textIndices: new Set(window.IFNoteSummary.textMessages(history, 0, history.length).map(message => message.index))};
  }
  function attach(root, {conversation, busy, onCancel, onSummarize}) {
    if (!active(conversation.id)) return;
    detach(); binding = new AbortController();
    const signal = binding.signal;
    const thread = root.querySelector('.chat-thread');
    const scroller = root.querySelector('.chat-message-scroll');
    thread.classList.add('is-note-selecting');
    root.querySelector('[data-remember]').hidden = true;
    const profiles = window.IFNoteSummary.members(conversation);
    if (!profiles.some(profile => profile.id === state.profileId)) state.profileId = profiles[0]?.id;
    const toolbar = document.createElement('section');
    toolbar.className = 'chat-note-toolbar';
    toolbar.setAttribute('aria-label', 'Choose messages for a note');
    toolbar.innerHTML = `<div class="chat-note-title"><strong>A few moments to keep.</strong><button type="button" data-note-cancel ${busy ? 'disabled' : ''}>Cancel</button></div>${conversation.savedGroup ? `<label class="chat-note-profile"><span>Summary companion</span><select name="noteSummaryProfile" ${busy ? 'disabled' : ''}>${profiles.map(profile => `<option value="${esc(profile.id)}" ${profile.id === state.profileId ? 'selected' : ''}>${esc(profile.name)}</option>`).join('')}</select></label>` : ''}<div class="chat-note-controls"><button type="button" data-note-all ${busy ? 'disabled' : ''}>Select all</button><button type="button" data-note-recent aria-label="Select conversation since the last compression" ${busy ? 'disabled' : ''}>Recent</button><button type="button" data-note-clear ${busy ? 'disabled' : ''}>Clear</button><span class="chat-note-count" role="status"></span></div>`;
    root.querySelector('.chat-thread-header').after(toolbar);
    const line = document.createElement('div');
    line.className = 'chat-note-range-line';
    line.innerHTML = `<button type="button" data-note-range ${busy ? 'disabled' : ''}></button>`;
    scroller.querySelector('.chat-message-list').before(line);
    const actions = document.createElement('div');
    actions.className = 'chat-note-actions';
    actions.innerHTML = '<span>Only selected text is summarized.</span><button type="button" data-note-summarize>Summarize <span aria-hidden="true">↗</span></button>';
    root.querySelector('.chat-composer').before(actions);
    const articles = [...scroller.querySelectorAll('[data-message-index]')];
    for (const article of articles) {
      const index = Number(article.dataset.messageIndex);
      const row = document.createElement('div'); row.className = 'chat-select-row';
      const circle = document.createElement('button');
      circle.type = 'button'; circle.className = 'chat-note-circle'; circle.dataset.noteIndex = index;
      circle.setAttribute('role', 'checkbox'); circle.setAttribute('aria-label', `Select message ${index + 1}`);
      circle.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 10 3 3 7-7"/></svg>';
      circle.disabled = busy; article.tabIndex = -1;
      article.before(row); row.append(circle, article);
    }
    function update() {
      const selected = state.selected;
      toolbar.querySelector('.chat-note-count').textContent = `${selected.size} selected`;
      actions.querySelector('[data-note-summarize]').disabled = busy || !state.profileId || ![...selected].some(index => state.textIndices.has(index));
      thread.querySelectorAll('[data-note-index]').forEach(button => {
        const checked = selected.has(Number(button.dataset.noteIndex));
        button.setAttribute('aria-checked', String(checked));
        button.closest('.chat-select-row').classList.toggle('is-selected', checked);
      });
    }
    function rangeStart() {
      if (!articles.length) return 0;
      const edge = line.getBoundingClientRect().bottom;
      const first = articles.find(article => article.getBoundingClientRect().bottom > edge + 3);
      return Number((first || articles.at(-1)).dataset.messageIndex);
    }
    function updateLine() { line.querySelector('button').textContent = `From this message (#${rangeStart() + 1}) to latest ↓`; }
    scroller.addEventListener('scroll', updateLine, {signal, passive: true});
    root.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (button?.hasAttribute('data-note-cancel')) { onCancel(); return; }
      if (busy) return;
      if (button?.hasAttribute('data-note-all')) state.selected = new Set(state.history.map((_, index) => index));
      else if (button?.hasAttribute('data-note-recent')) state.selected = new Set(Array.from({length: state.history.length - state.from}, (_, offset) => state.from + offset));
      else if (button?.hasAttribute('data-note-clear')) state.selected.clear();
      else if (button?.hasAttribute('data-note-range')) {
        const from = rangeStart();
        state.selected = new Set(Array.from({length: state.history.length - from}, (_, offset) => from + offset));
      } else if (button?.hasAttribute('data-note-summarize')) {
        const indices = [...state.selected].sort((a, b) => a - b);
        const profile = window.IFContactsStore.get(state.profileId);
        onSummarize({profile, start: indices[0], end: indices.at(-1) + 1, indices});
        return;
      } else return;
      update();
    }, {signal});
    root.addEventListener('click', event => {
      const row = event.target.closest('.chat-select-row');
      if (!row) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (busy) return;
      const index = Number(row.querySelector('[data-note-index]').dataset.noteIndex);
      if (state.selected.has(index)) state.selected.delete(index);
      else state.selected.add(index);
      update();
    }, {capture: true, signal});
    toolbar.querySelector('select')?.addEventListener('change', event => { state.profileId = event.target.value; update(); }, {signal});
    update(); updateLine();
  }
  window.IFChatNoteSelection = {start, active, attach, detach, cancel};
})();
