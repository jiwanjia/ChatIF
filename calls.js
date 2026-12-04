(() => {
  const people = [
    { id: 'yan', name: 'Yan', portrait: 'chat-portrait-yan', note: 'A voice that feels like home.' },
    { id: 'yueyue', name: 'Yueyue', portrait: 'chat-portrait-yueyue', note: 'A little moment for yourself.' }
  ];
  const escapeText = window.IFMessagesView.escapeText;
  const currentPeople = () => window.IFEdition.personal ? people.map(person => ({ ...person, name: window.IFOurProfiles.get(person.id).name })) : [];
  const findPerson = id => currentPeople().find(person => person.id === id) || window.IFContactsStore.get(id);
  const handset = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5 3.9 5.2c-2 1.5 2 7.5 4.5 10s8.5 6.5 10 4.5l1.7-2.7-4.3-3-2.1 1.7c-2.2-1.1-4.3-3.2-5.4-5.4L10 8.2z"/></svg>';
  let root;
  let contact;
  let volume = 65;
  let minimize;
  let restore;
  let ball;
  let openProfile;
  let callError = '';
  let invitationPoll;

  function avatar(person) {
    const content = person.custom ? (person.avatar ? `<img src="${escapeText(person.avatar)}" alt="">` : escapeText(Array.from(person.name)[0] || '')) : '';
    return `<span class="chat-avatar ${escapeText(person.portrait || '')}" aria-hidden="true">${content}</span>`;
  }

  function directory() {
    const contacts = window.IFContactsStore.list();
    const configured = person => {
      try {
        const profile = window.IFConnections?.resolve(person, 'voice') || person;
        return ['compatible', 'elevenlabs', 'deepseek'].includes(profile.voiceProvider) && profile.voiceBaseUrl && profile.voiceId;
      } catch { return false; }
    };
    root.innerHTML = `<section class="calls-directory"><header><span class="chat-eyebrow">A FAMILIAR VOICE</span><h2>Just a call away.</h2><p>给想念的声音，留一个位置。</p></header>
      <button type="button" class="calls-letter" data-change-card="phone" title="Tap to change photo · Hold to restore default" aria-label="Change Phone card photo"><span>to someone<br><i>close to your heart.</i></span><span aria-hidden="true">♡</span><small class="appearance-status" role="status"></small></button>
      <div class="chat-section-heading"><h3>Your people</h3><span>${currentPeople().length ? `${currentPeople().length} PREVIEWS · ` : ''}${contacts.length} CONTACTS</span></div>
      <div class="calls-people">${[...currentPeople(), ...contacts].map(person => `<button class="conversation-row calls-contact" type="button" data-call="${escapeText(person.id)}">
      ${avatar(person)}<span class="conversation-copy"><strong>${escapeText(person.name)}</strong><span class="calls-contact-status">${person.custom ? (configured(person) ? 'Voice configured' : 'Configure Voice in Profile') : escapeText(person.note)}</span></span><span class="calls-row-icon">${handset}</span></button>`).join('') || '<p class="calls-empty">No contacts yet. Add someone in Contacts; they will appear here.</p>'}</div>
      <p class="calls-preview-note">Choose a saved companion, then tap Call to start. Built-in cards are previews.</p>
      <details class="calls-profiles"><summary>Profiles · ${contacts.length} contacts</summary><div class="calls-people">${contacts.map(person => `<button class="conversation-row calls-contact" type="button" data-phone-profile="${escapeText(person.id)}">${avatar(person)}<span class="conversation-copy"><strong>${escapeText(person.name)}</strong><span class="calls-contact-status">${configured(person) ? 'Voice configured' : 'Voice not configured'}</span></span><span class="calls-profile-link">Profile ›</span></button>`).join('') || '<p class="calls-empty">Add someone in Contacts to edit their voice settings here.</p>'}</div>
      <p class="calls-preview-note">Names and photos follow Contacts. Profiles open Voice API settings. Live calls require the updated Android app.</p></details></section>`;
    root.querySelectorAll('[data-phone-profile]').forEach(button => button.addEventListener('click', () => openProfile(button.dataset.phoneProfile)));
    root.querySelectorAll('[data-call]').forEach(button => button.addEventListener('click', () => {
      const active = window.IFCallClient?.state();
      contact = findPerson(active && window.IFCallClient.owns(active.contactId) ? active.contactId : button.dataset.call);
      callError = '';
      render();
      root.querySelector('.call-avatar-button').focus({ preventScroll: true });
    }));
  }

  function render() {
    if (!root) return;
    window.IFChatAppearance.pageBackground(root, contact?.id);
    if (!contact) return directory();
    contact = findPerson(contact.id) || contact;
    const displayName = escapeText(contact.name);
    const live = !!window.IFContactsStore.get(contact.id);
    root.innerHTML = `<section class="call-screen" aria-label="${displayName} ${live ? 'call' : 'call preview'}">
      <header class="call-heading"><span class="call-eyebrow">A LITTLE CLOSER</span><h2>${displayName}</h2><span class="call-connection">${live ? 'Ready to call' : 'Call preview · No connection'}</span></header>
      <button class="call-avatar-button" type="button" aria-label="Minimize call with ${displayName}">${avatar(contact)}<span>tap to keep me close</span></button>
      <div class="call-transcript" aria-label="${live ? 'Call transcript' : 'Sample voice transcript'}">${live ? '<p class="call-live-text">Tap Call when you are ready.</p>' : '<p>今天有没有什么，<br>想慢慢说给我听？</p><p>不用急，<br>我们还有一点时间。</p><p>就这样待一会儿，<br>也很好。</p>'}<small>${live ? 'Generated words are kept when you interrupt.' : 'Sample words · No audio playing'}</small></div>
      ${live ? '<p class="call-error" role="status"></p><div class="call-actions"><button type="button" data-call-start>Call</button><button type="button" data-call-retry hidden>Retry audio / save</button></div>' : ''}
      ${live ? '<section class="call-appointment"><p data-call-appointment role="status"></p><div class="call-actions"><button type="button" data-call-answer hidden>Answer</button><button type="button" data-call-cancel hidden>Cancel appointment</button><button type="button" data-call-permissions hidden>Allow scheduled calls</button></div><details><summary>Arrange a call</summary><form data-call-schedule><label>Call me in <input name="minutes" type="number" min="1" max="43200" value="5" required> minutes</label><label>Reason <input name="reason" maxlength="500" value="Our agreed call" required></label><button type="submit">Schedule call</button></form></details></section>' : ''}
      <label class="call-volume"><span aria-hidden="true">−</span><input type="range" min="0" max="100" value="${volume}" aria-label="Call volume"><span aria-hidden="true">＋</span><output>${volume}%</output></label>
      <footer class="call-footer"><button class="call-end" type="button" aria-label="${live ? 'End call or return' : 'End call preview'}">${handset}</button><span>End call</span></footer>
    </section>`;
    root.querySelector('.call-avatar-button').addEventListener('click', minimize);
    root.querySelector('.call-end').addEventListener('click', end);
    root.querySelector('[data-call-start]')?.addEventListener('click', () => {
      callError = '';
      try { window.IFCallClient.begin(contact.id); }
      catch (error) { callError = error.message; }
      updateLive();
    });
    root.querySelector('[data-call-retry]')?.addEventListener('click', () => { callError = ''; window.IFCallClient.retry(); updateLive(); });
    const appointmentAction = action => {
      callError = '';
      try { action(); } catch (error) { callError = error.message; }
      updateLive();
      updateInvitation();
    };
    root.querySelector('[data-call-answer]')?.addEventListener('click', () => appointmentAction(() => window.IFScheduledCalls.answer()));
    root.querySelector('[data-call-cancel]')?.addEventListener('click', () => appointmentAction(() => window.IFScheduledCalls.cancel(contact.id)));
    root.querySelector('[data-call-permissions]')?.addEventListener('click', () => appointmentAction(() => window.IFScheduledCalls.permissions()));
    root.querySelector('[data-call-schedule]')?.addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(event.target);
      const minutes = Number(data.get('minutes'));
      appointmentAction(() => window.IFScheduledCalls.schedule(contact.id, Date.now() + minutes * 60000, String(data.get('reason'))));
    });
    const transcript = root.querySelector('.call-transcript');
    transcript.scrollTop = transcript.scrollHeight;
    root.querySelector('input[type=range]').addEventListener('input', event => {
      volume = Number(event.target.value);
      root.querySelector('output').textContent = `${volume}%`;
      if (live) window.IFCallClient?.volume(volume);
    });
    updateLive();
    updateInvitation();
  }

  function updateInvitation() {
    const label = root?.querySelector('[data-call-appointment]');
    if (!label || !contact) return;
    const state = window.IFScheduledCalls?.state() || {};
    const pending = ['scheduled', 'ringing'].includes(state.status);
    const same = state.contactId === contact.id;
    const ringing = same && state.status === 'ringing';
    label.textContent = same && state.status ? `${state.status} · ${new Date(state.at).toLocaleString()} · ${state.reason}`
      : pending ? 'Another companion has a call appointment. Cancel it before scheduling another.' : 'Arrange a call here or ask your companion in Chat.';
    root.querySelector('[data-call-answer]').hidden = !ringing;
    root.querySelector('[data-call-answer]').disabled = !!window.IFCallClient?.owns(contact.id);
    root.querySelector('[data-call-cancel]').hidden = !same || !pending;
    root.querySelector('[data-call-cancel]').textContent = ringing ? 'Decline' : 'Cancel appointment';
    root.querySelector('[data-call-permissions]').hidden = !window.IFAndroidCallInvitation || !!(state.exactAllowed && state.notificationsAllowed);
    root.querySelector('[data-call-schedule] button').disabled = pending || !window.IFAndroidCallInvitation;
    if (ringing) root.querySelector('[data-call-start]').hidden = true;
  }

  document.addEventListener('if-call-invitation', () => {
    const state = window.IFScheduledCalls.state();
    if (root && state.status === 'ringing' && contact?.id !== state.contactId && !window.IFCallClient?.owns(contact?.id)) {
      contact = findPerson(state.contactId);
      render();
    } else updateInvitation();
  });

  function updateLive() {
    if (!root || !contact || !root.querySelector('.call-live-text')) return;
    const state = window.IFCallClient?.state() || {};
    const same = state.contactId === contact.id;
    root.querySelector('.call-connection').textContent = same ? state.status || 'Ready to call' : 'Ready to call';
    root.querySelector('.call-live-text').textContent = same && state.text ? state.text : 'Tap Call when you are ready.';
    root.querySelector('.call-error').textContent = callError || (same ? state.error || (state.savePending ? 'Saving call text. Keep IF open; use Retry if saving fails.' : '') : '');
    root.querySelector('[data-call-start]').hidden = same && !!(state.running || state.pending || state.savePending);
    root.querySelector('[data-call-retry]').hidden = !same || !(state.error || state.savePending);
  }

  document.addEventListener('if-call-changed', () => {
    updateLive();
    updateInvitation();
    if (!root && contact && window.IFContactsStore.get(contact.id) && !window.IFCallClient.owns(contact.id)) ball.hidden = true;
  });

  function initialize(options) {
    minimize = options.minimize;
    restore = options.restore;
    openProfile = options.openProfile;
    ball = document.createElement('button');
    ball.type = 'button';
    ball.className = 'call-ball';
    ball.hidden = true;
    document.querySelector('.little-room').append(ball);
    ball.addEventListener('click', restore);
  }

  function mount(container) {
    root = container;
    window.IFCallClient?.sync();
    const active = window.IFCallClient?.state();
    if (active && window.IFCallClient.owns(active.contactId)) contact = findPerson(active.contactId);
    try {
      const invitation = window.IFScheduledCalls?.sync();
      if (invitation?.status === 'ringing' && !active?.running) contact = findPerson(invitation.contactId);
    } catch (error) { callError = error.message; }
    clearInterval(invitationPoll);
    invitationPoll = setInterval(() => {
      try { window.IFScheduledCalls?.sync(); }
      catch (error) { callError = error.message; updateLive(); }
    }, 1000);
    ball.hidden = true;
    render();
  }

  function unmount() {
    clearInterval(invitationPoll);
    window.IFChatAppearance.pageBackground(root);
    root = undefined;
    ball.hidden = !contact;
    if (contact) {
      contact = findPerson(contact.id) || contact;
      ball.innerHTML = `${avatar(contact)}<span class="call-ball-mark">${handset}</span>`;
      ball.setAttribute('aria-label', `Restore call with ${contact.name}`);
    }
  }

  function end() {
    const active = window.IFCallClient?.state();
    if (contact && active?.contactId === contact.id && (active.running || active.pending)) {
      window.IFCallClient.end();
      return;
    }
    contact = undefined;
    ball.hidden = true;
    render();
  }

  window.IFCalls = { initialize, mount, unmount, end };
})();
