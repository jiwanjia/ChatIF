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
  let settingsOpen = false;
  let endRequested = false;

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
    root.innerHTML = `<section class="calls-directory"><header><span class="chat-eyebrow">A FAMILIAR VOICE</span><div class="chat-welcome-row"><h2>Just a call away.</h2><button type="button" class="chat-icon-button" data-phone-settings aria-label="Phone settings"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="16" cy="17" r="3"/></svg></button></div><p>给想念的声音，留一个位置。</p></header>
      <button type="button" class="calls-letter" data-change-card="phone" title="Tap to change photo · Hold to restore default" aria-label="Change Phone card photo"><span>to someone<br><i>close to your heart.</i></span><span aria-hidden="true">♡</span><small class="appearance-status" role="status"></small></button>
      <div class="chat-section-heading"><h3>Your people</h3><span>${currentPeople().length ? `${currentPeople().length} PREVIEWS · ` : ''}${contacts.length} CONTACTS</span></div>
      <div class="calls-people">${[...currentPeople(), ...contacts].map(person => `<button class="conversation-row calls-contact" type="button" data-call="${escapeText(person.id)}">
      ${avatar(person)}<span class="conversation-copy"><strong>${escapeText(person.name)}</strong><span class="calls-contact-status">${person.custom ? (configured(person) ? 'Voice configured' : 'Configure Voice in Profile') : escapeText(person.note)}</span></span><span class="calls-row-icon">${handset}</span></button>`).join('') || '<p class="calls-empty">No contacts yet. Add someone in Contacts; they will appear here.</p>'}</div>
      <p class="calls-preview-note">Tap a companion to call. Built-in cards are previews.</p></section>`;
    root.querySelector('[data-phone-settings]').addEventListener('click', () => { settingsOpen = true; render(); });
    root.querySelectorAll('[data-call]').forEach(button => button.addEventListener('click', () => {
      const active = window.IFCallClient?.state();
      contact = findPerson(active && window.IFCallClient.owns(active.contactId) ? active.contactId : button.dataset.call);
      callError = '';
      endRequested = false;
      render();
      const invitation = window.IFScheduledCalls?.state();
      if (window.IFContactsStore.get(contact.id) && !window.IFCallClient?.owns(contact.id) && !(invitation?.status === 'ringing' && invitation.contactId === contact.id)) startCall();
      root.querySelector('.call-avatar-button').focus({ preventScroll: true });
    }));
  }

  function settings() {
    const contacts = window.IFContactsStore.list();
    root.innerHTML = `<section class="calls-directory calls-settings"><header class="calls-settings-heading"><button type="button" class="contacts-text-button" data-phone-back>‹ Phone</button><h2>Phone settings</h2></header>
      <h3>Companion voices</h3><p>Uses the same Voice connection as Messages.</p><div class="calls-people">${contacts.map(person => `<button class="conversation-row calls-contact" type="button" data-phone-profile="${escapeText(person.id)}">${avatar(person)}<span class="conversation-copy"><strong>${escapeText(person.name)}</strong><span>Voice settings</span></span><span aria-hidden="true">›</span></button>`).join('') || '<p>Add a companion in Contacts first.</p>'}</div>
      <section class="call-appointment"><h3>Scheduled calls</h3><p>Choose when a companion will ring you. Answer the incoming call to start talking.</p><p data-call-appointment role="status"></p><div class="call-actions"><button type="button" data-call-cancel hidden>Cancel appointment</button><button type="button" data-call-permissions hidden>Allow scheduled calls</button></div>
      <form data-call-schedule><label>Companion <select name="contactId" required><option value="">Choose a companion</option>${contacts.map(person => `<option value="${escapeText(person.id)}">${escapeText(person.name)}</option>`).join('')}</select></label><label>Call me in <input name="minutes" type="number" min="1" max="43200" value="5" required> minutes</label><label>Reason <input name="reason" maxlength="500" value="Our agreed call" required></label><button type="submit">Schedule call</button></form><p class="call-error" role="status"></p></section></section>`;
    root.querySelector('[data-phone-back]').addEventListener('click', () => { settingsOpen = false; render(); });
    root.querySelectorAll('[data-phone-profile]').forEach(button => button.addEventListener('click', () => openProfile(button.dataset.phoneProfile)));
    root.querySelector('[data-call-permissions]').addEventListener('click', () => invitationAction(() => window.IFScheduledCalls.permissions()));
    root.querySelector('[data-call-cancel]').addEventListener('click', () => invitationAction(() => window.IFScheduledCalls.cancel(window.IFScheduledCalls.state().contactId)));
    root.querySelector('[data-call-schedule]').addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(event.target);
      invitationAction(() => window.IFScheduledCalls.schedule(String(data.get('contactId')), Date.now() + Number(data.get('minutes')) * 60000, String(data.get('reason'))));
    });
    updateInvitation();
  }

  function invitationAction(action) {
    callError = '';
    try { action(); } catch (error) { callError = error.message; }
    if (root?.querySelector('.call-error')) root.querySelector('.call-error').textContent = callError;
    updateLive();
    updateInvitation();
  }

  function startCall() {
    callError = '';
    try { window.IFCallClient.begin(contact.id); }
    catch (error) { callError = error.message; }
    updateLive();
  }

  function render() {
    if (!root) return;
    window.IFChatAppearance.pageBackground(root, contact?.id);
    if (settingsOpen && !contact) return settings();
    if (!contact) return directory();
    contact = findPerson(contact.id) || contact;
    const displayName = escapeText(contact.name);
    const live = !!window.IFContactsStore.get(contact.id);
    root.innerHTML = `<section class="call-screen" aria-label="${displayName} ${live ? 'call' : 'call preview'}">
      <header class="call-heading"><span class="call-eyebrow">A LITTLE CLOSER</span><h2>${displayName}</h2><span class="call-connection">${live ? 'Connecting…' : 'Call preview · No connection'}</span></header>
      <button class="call-avatar-button" type="button" aria-label="Minimize call with ${displayName}">${avatar(contact)}<span>tap to keep me close</span></button>
      <div class="call-transcript" aria-label="${live ? 'Call transcript' : 'Sample voice transcript'}">${live ? '<p class="call-live-text">Connecting…</p>' : '<p>今天有没有什么，<br>想慢慢说给我听？</p><p>不用急，<br>我们还有一点时间。</p><p>就这样待一会儿，<br>也很好。</p>'}<small>${live ? 'Generated words are kept when you interrupt.' : 'Sample words · No audio playing'}</small></div>
      ${live ? '<p class="call-error" role="status"></p><div class="call-actions"><button type="button" data-call-retry hidden>Retry audio / save</button></div>' : ''}
      ${live ? '<section class="call-invitation" hidden><p data-call-appointment role="status"></p><div class="call-actions"><button type="button" data-call-answer hidden>Answer</button><button type="button" data-call-cancel hidden>Decline</button></div></section>' : ''}
      <label class="call-volume"><span aria-hidden="true">−</span><input type="range" min="0" max="100" value="${volume}" aria-label="Call volume"><span aria-hidden="true">＋</span><output>${volume}%</output></label>
      <footer class="call-footer"><button class="call-end" type="button" aria-label="${live ? 'End call or return' : 'End call preview'}">${handset}</button><span>End call</span></footer>
    </section>`;
    root.querySelector('.call-avatar-button').addEventListener('click', minimize);
    root.querySelector('.call-end').addEventListener('click', end);
    root.querySelector('[data-call-retry]')?.addEventListener('click', () => {
      callError = '';
      if (window.IFCallClient.owns(contact.id)) window.IFCallClient.retry();
      else startCall();
      updateLive();
    });
    root.querySelector('[data-call-answer]')?.addEventListener('click', () => invitationAction(() => window.IFScheduledCalls.answer()));
    root.querySelector('[data-call-cancel]')?.addEventListener('click', () => {
      invitationAction(() => window.IFScheduledCalls.cancel(contact.id));
      if (!callError) { contact = undefined; render(); }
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
    if (!label) return;
    const state = window.IFScheduledCalls?.state() || {};
    const pending = ['scheduled', 'ringing'].includes(state.status);
    const ringing = state.status === 'ringing' && state.contactId === contact?.id;
    label.textContent = state.status ? `${state.status} · ${new Date(state.at).toLocaleString()} · ${state.reason}` : 'No scheduled call.';
    const invitation = root.querySelector('.call-invitation');
    if (invitation) invitation.hidden = !ringing;
    const answer = root.querySelector('[data-call-answer]');
    if (answer) { answer.hidden = !ringing; answer.disabled = !!window.IFCallClient?.owns(contact?.id); }
    const cancel = root.querySelector('[data-call-cancel]');
    cancel.hidden = settingsOpen ? !pending : !ringing;
    cancel.textContent = state.status === 'ringing' ? 'Decline' : 'Cancel appointment';
    const permissions = root.querySelector('[data-call-permissions]');
    if (permissions) permissions.hidden = !window.IFAndroidCallInvitation || !!(state.exactAllowed && state.notificationsAllowed);
    const schedule = root.querySelector('[data-call-schedule] button');
    if (schedule) schedule.disabled = pending || !window.IFAndroidCallInvitation;
    if (ringing && !window.IFCallClient?.owns(contact.id)) root.querySelector('.call-connection').textContent = 'Incoming call';
  }

  document.addEventListener('if-call-invitation', () => {
    const state = window.IFScheduledCalls.state();
    if (root && state.status === 'ringing' && contact?.id !== state.contactId && !window.IFCallClient?.owns(contact?.id)) {
      contact = findPerson(state.contactId);
      settingsOpen = false;
      render();
    } else updateInvitation();
  });

  function updateLive() {
    if (!root || !contact || !root.querySelector('.call-live-text')) return;
    const state = window.IFCallClient?.state() || {};
    const same = state.contactId === contact.id;
    const error = callError || (same ? state.error : '');
    root.querySelector('.call-connection').textContent = error ? 'Call needs attention' : same ? state.status || 'Connecting…' : 'Connecting…';
    root.querySelector('.call-live-text').textContent = same && state.text ? state.text : 'Connecting…';
    root.querySelector('.call-error').textContent = callError || (same ? state.error || (state.savePending ? 'Saving call text. Keep IF open; use Retry if saving fails.' : '') : '');
    root.querySelector('[data-call-retry]').hidden = !(callError || (same && (state.error || state.savePending)));
  }

  document.addEventListener('if-call-changed', () => {
    if (endRequested && contact && !window.IFCallClient.owns(contact.id)) { contact = undefined; endRequested = false; render(); }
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
    settingsOpen = false;
    window.IFCallClient?.sync();
    const active = window.IFCallClient?.state();
    if (active && window.IFCallClient.owns(active.contactId)) contact = findPerson(active.contactId);
    else if (contact && window.IFContactsStore.get(contact.id)) contact = undefined;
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
    ball.hidden = !contact || (!!window.IFContactsStore.get(contact.id) && !window.IFCallClient?.owns(contact.id));
    if (contact) {
      contact = findPerson(contact.id) || contact;
      ball.innerHTML = `${avatar(contact)}<span class="call-ball-mark">${handset}</span>`;
      ball.setAttribute('aria-label', `Restore call with ${contact.name}`);
    }
  }

  function end() {
    const active = window.IFCallClient?.state();
    if (contact && active?.contactId === contact.id && (active.running || active.pending)) {
      endRequested = true;
      window.IFCallClient.end();
      return;
    }
    contact = undefined;
    ball.hidden = true;
    render();
  }

  function back() {
    if (!settingsOpen) return false;
    settingsOpen = false;
    render();
    return true;
  }
  window.IFCalls = { initialize, mount, unmount, end, back };
})();
