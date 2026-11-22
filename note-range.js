/* One small range sheet serves text summaries and private saved excerpts. */
(() => {
  let panel;
  let version = 0;
  const esc = value => window.IFContactsView.escape(value);
  function close() { version++; panel?.remove(); panel = undefined; }
  async function mount(container, {conversation, mode = 'note', initialIndex, onConfirm}) {
    close();
    const current = version;
    const element = document.createElement('section');
    panel = element;
    element.className = 'note-range-sheet';
    element.setAttribute('role', 'dialog');
    element.setAttribute('aria-label', mode === 'save' ? 'Save conversation' : 'Make a note');
    container.append(element);
    const profiles = window.IFNoteSummary.members(conversation);
    let profile = window.IFNoteSummary.profileFor(conversation);
    if (!profile && mode === 'note') { element.innerHTML = '<p>Add a companion before making a note.</p><button type="button" data-range-cancel>Close</button>'; element.querySelector('button').onclick = close; return; }
    async function range() {
      const history = window.IFContactsStore.thread(conversation.id);
      const start = mode === 'save' ? initialIndex || 0 : await window.IFSessionMemory.boundary(conversation.id, profile.id, history, conversation.savedGroup);
      if (current !== version || !element.isConnected) return;
      element.innerHTML = `<header><div><span class="contacts-kicker">${mode === 'save' ? 'YOUR PRIVATE COLLECTION' : 'TEXT ONLY'}</span><h3>${mode === 'save' ? 'Save a little moment.' : 'What shall I remember?'}</h3></div><button type="button" data-range-cancel aria-label="Close">×</button></header>
        <p class="note-range-intro">${mode === 'save' ? 'Choose one message or a continuous range. Your note stays private.' : `${esc(profile.name)} · Stickers and files are ignored.`}</p>
        <div class="note-range-fields"><label>From message<input type="number" name="rangeStart" min="1" max="${history.length}" placeholder="${start + 1}"></label><label>To message<input type="number" name="rangeEnd" min="1" max="${history.length}" placeholder="${mode === 'save' ? start + 1 : history.length}"></label></div>
        <p class="note-range-default">${mode === 'note' ? 'Leave blank: since the last compression, through the latest message.' : 'Leave blank: save the selected message.'}</p><div class="note-range-preview"></div>
        ${mode === 'save' ? '<label class="contacts-field"><span>My little note · optional</span><textarea name="rangeAnnotation" rows="2" maxlength="8000" placeholder="Just for you"></textarea></label>' : ''}
        <p class="note-range-status" role="status"></p><div class="note-range-actions">${conversation.savedGroup && mode === 'note' ? '<button type="button" data-range-profile>Change companion</button>' : ''}<button type="button" data-range-submit>${mode === 'save' ? 'Save privately' : 'Summarize text'}</button></div>`;
      function selection() {
        const from = element.querySelector('[name=rangeStart]').value;
        const to = element.querySelector('[name=rangeEnd]').value;
        return {start: from ? Number(from) - 1 : start, end: to ? Number(to) : mode === 'save' ? start + 1 : history.length};
      }
      function preview() {
        const selected = selection();
        const valid = Number.isInteger(selected.start) && Number.isInteger(selected.end) && selected.start >= 0 && selected.end <= history.length && selected.start < selected.end;
        element.querySelector('[data-range-submit]').disabled = !valid;
        const messages = valid ? window.IFNoteSummary.textMessages(history, selected.start, selected.end) : [];
        element.querySelector('.note-range-preview').innerHTML = valid ? `<span>${selected.end - selected.start} messages · ${messages.length} with text</span><p>${esc(messages[0]?.text.slice(0, 180) || 'No text in this range.')}</p>${messages.length > 1 ? `<p>${esc(messages.at(-1).text.slice(0, 180))}</p>` : ''}` : '<p>Choose a range within this conversation.</p>';
      }
      element.querySelectorAll('input').forEach(input => input.addEventListener('input', preview));
      element.querySelector('[data-range-cancel]').onclick = close;
      element.querySelector('[data-range-profile]')?.addEventListener('click', chooseProfile);
      element.querySelector('[data-range-submit]').onclick = async () => {
        const button = element.querySelector('[data-range-submit]');
        button.disabled = true;
        try {
          await onConfirm({profile, ...selection(), annotation: element.querySelector('[name=rangeAnnotation]')?.value || ''});
          if (current === version) close();
        } catch (error) { if (current === version && element.isConnected) { element.querySelector('.note-range-status').textContent = error.message; button.disabled = false; } }
      };
      preview();
    }
    function chooseProfile() {
      element.innerHTML = `<header><div><span class="contacts-kicker">GROUP SUMMARY</span><h3>Who keeps this note?</h3></div><button type="button" data-range-cancel aria-label="Close">×</button></header><p class="note-range-intro">The earliest-created group companion is the default.</p><div class="note-summary-members">${profiles.map(member => `<button type="button" data-summary-profile="${esc(member.id)}" aria-pressed="${member.id === profile.id}">${window.IFContactsView.avatar(member)}<span><strong>${esc(member.name)}</strong><small>${esc(member.model || 'Model not configured')}</small></span></button>`).join('')}</div><div class="note-range-actions"><button type="button" data-range-next>Choose range →</button></div>`;
      element.querySelector('[data-range-cancel]').onclick = close;
      element.querySelectorAll('[data-summary-profile]').forEach(button => button.onclick = () => {
        profile = profiles.find(member => member.id === button.dataset.summaryProfile);
        element.querySelectorAll('[data-summary-profile]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      });
      element.querySelector('[data-range-next]').onclick = range;
    }
    if (conversation.savedGroup && mode === 'note') chooseProfile();
    else await range();
  }
  window.IFNoteRange = {mount, close};
})();
