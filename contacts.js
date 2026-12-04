/* Contacts navigation, local form drafts and bounded avatar processing. */
(() => {
  const store = window.IFContactsStore;
  const view = window.IFContactsView;
  const sessions = new Map();
  const voiceSessions = new Map();
  let root, screen = 'list', selected, draft, globalDraft, openMessage;
  let avatarTask = 0;
  let connectionRevision = 0;
  let modelRequest;
  let voiceBinding;
  function status(text = store.notice()) { const node = root?.querySelector('.contacts-status'); if (node) node.textContent = text; }
  function capture() {
    if (!root) return;
    if (screen === 'global') globalDraft = root.querySelector('[name="globalPrompt"]').value;
    if (screen !== 'edit') return;
    const form = new FormData(root.querySelector('form'));
    draft.apiPreset = form.get('modelPreset') || '';
    draft.chatConnectionId = draft.apiPreset;
    draft.voiceConnectionId = form.get('voiceConnectionId') || '';
    for (const name of ['name', 'caption', 'prompt', 'provider', 'baseUrl', 'model', 'voiceProvider', 'voiceBaseUrl', 'voiceId', 'voiceModel', 'voiceAsrModel']) draft[name] = form.get(name);
    draft.useGlobal = form.has('useGlobal');
    draft.lorebookIds = form.getAll('lorebookIds');
    try { draft.toolSettings = window.IFProfileTools.capture(form, draft.id); } catch { /* Submit reports invalid settings. */ }
    sessions.set(draft.id || 'new', root.querySelector('[name="apiKey"]').value);
    voiceSessions.set(draft.id || 'new', root.querySelector('[name="voiceApiKey"]').value);
  }
  function render() {
    if (!root) return;
    modelRequest?.abort();
    voiceBinding?.();
    if (screen === 'edit' && draft.apiPreset) {
      try { window.IFModelPresets.get(draft.apiPreset); }
      catch { draft.apiPreset = ''; }
    }
    root.innerHTML = screen === 'edit' ? view.editor(draft) : screen === 'global' ? view.global(globalDraft ?? store.global()) : screen === 'detail' ? view.detail(store.get(selected)) : screen === 'preview' ? view.preview(store.get(selected), store.global()) : view.list(store.list());
    if (screen === 'edit') root.querySelector('[name="apiKey"]').value = draft.chatConnectionId ? '' : sessions.get(draft.id || 'new') ?? window.IFChatAPI.key(draft.id);
    if (screen === 'edit') root.querySelector('[name="voiceApiKey"]').value = draft.voiceConnectionId ? '' : voiceSessions.get(draft.id || 'new') ?? window.IFVoiceAPI.key(draft.id);
    if (screen === 'edit') bindVoiceModels();
    status();
    if (screen === 'list' || screen === 'detail') window.IFConversationFiles.bind(root, screen === 'detail' ? store.get(selected) : null, message => { render(); status(message); });
  }
  function bindVoiceModels() {
    voiceBinding?.();
    voiceBinding = window.IFVoiceModels.bind(root, () => {
      const id = root.querySelector('[name=voiceConnectionId]').value;
      return id ? window.IFModelPresets.get(id) : {voiceProvider: draft.voiceProvider, baseUrl: draft.voiceBaseUrl, key: voiceSessions.get(draft.id || 'new') || window.IFVoiceAPI.key(draft.id)};
    });
  }
  function navigate(next) { capture(); screen = next; render(); }
  async function loadAvatar(file) {
    if (!file) return;
    const task = ++avatarTask;
    const currentDraft = draft;
    const button = root.querySelector('button[type="submit"]');
    button.disabled = true;
    status('Preparing photo…');
    try {
      const avatar = await window.IFAvatarImages.read(file);
      if (task !== avatarTask || currentDraft !== draft) return;
      capture();
      draft.avatar = avatar;
      root.querySelector('.contacts-upload .contacts-avatar').outerHTML = view.avatar(draft, 'contacts-avatar-large');
      status('Photo ready. Save to keep it.');
    } catch (error) { if (task === avatarTask) status(error.message); }
    finally { if (task === avatarTask) button.disabled = false; }
  }
  function onClick(event) {
    const row = event.target.closest('[data-contact-id]');
    if (row) { selected = row.dataset.contactId; navigate('detail'); return; }
    const action = event.target.closest('[data-contact-action]')?.dataset.contactAction;
    if (!action) return;
    if (action === 'new' || action === 'edit') {
      capture();
      draft = action === 'edit' ? store.get(selected) : { name: '', caption: '', prompt: '', avatar: '', useGlobal: true, provider: 'compatible', model: '', baseUrl: '' };
      screen = 'edit'; render();
    } else if (action === 'global') navigate('global');
    else if (action === 'list' || action === 'detail' || action === 'preview') navigate(action);
    else if (action === 'cancel') { avatarTask++; draft = undefined; globalDraft = undefined; screen = selected ? 'detail' : 'list'; render(); }
    else if (action === 'message') openMessage(selected);
    else if (action === 'delete') deleteProfile();
    else if (action === 'models') fetchModels();
    else if (action === 'test') {
      testConnection();
    }
  }
  function deleteProfile() {
    const contact = store.get(selected);
    if (!contact) return;
    if (!window.confirm(`Delete ${contact.name} and their private conversation? Export conversation JSON first if you want to keep it. This cannot be undone. Group history and files are kept; this profile leaves its groups.`)) return;
    try {
      if (!store.remove(selected)) { status(store.notice()); return; }
      const id = selected;
      sessions.delete(id);
      voiceSessions.delete(id);
      selected = undefined;
      screen = 'list';
      const failures = [];
      for (const cleanup of [() => window.IFChatAPI.setKey(id, ''), () => window.IFVoiceAPI.setKey(id, ''),
        () => window.IFSessionMemory.resetProfile(id), () => localStorage.removeItem(`if.usage.v1.${id}`)]) {
        try { cleanup(); } catch { failures.push('Some saved connection data could not be cleared.'); }
      }
      render();
      status(failures[0] || 'Profile deleted. Group history and files are kept.');
    } catch (error) { status(error.message); }
  }
  async function fetchModels() {
    capture();
    modelRequest?.abort();
    const controller = new AbortController();
    modelRequest = controller;
    const revision = connectionRevision;
    const panel = root;
    const node = root.querySelector('.contacts-model-status');
    node.textContent = 'Fetching available models…';
    try {
      const models = await window.IFModelPresets.models({...draft}, sessions.get(draft.id || 'new'), controller.signal);
      if (controller.signal.aborted || root !== panel || !node.isConnected || revision !== connectionRevision) return;
      const select = root.querySelector('[name=availableModel]');
      select.replaceChildren(new Option('Choose a model', ''), ...models.map(id => new Option(id, id)));
      select.closest('label').hidden = !models.length;
      node.textContent = models.length ? `${models.length} models available. Choose one below, or enter a Model ID manually.` : 'No chat models returned. Enter a Model ID manually.';
    } catch (error) { if (!controller.signal.aborted && node.isConnected && revision === connectionRevision) node.textContent = error.message; }
  }
  async function testConnection() {
    capture();
    const node = root.querySelector('.contacts-test-status');
    const button = root.querySelector('[data-contact-action="test"]');
    const profile = { ...draft };
    const revision = connectionRevision;
    button.disabled = true;
    node.textContent = 'Testing this model…';
    try {
      await window.IFChatAPI.send(profile, [{ from: 'me', text: 'Reply with OK.' }], '', {
        key: sessions.get(profile.id || 'new') || '', maxTokens: 256
      });
      if (revision === connectionRevision) node.textContent = 'Connection successful · the model returned a text reply.';
    } catch (error) { if (revision === connectionRevision) node.textContent = error.message; }
    finally { button.disabled = false; }
  }
  function onInput(event) {
    if (event.target.matches('[type="search"]')) {
      const query = event.target.value.trim().toLocaleLowerCase();
      const rows = [...root.querySelectorAll('.contacts-row')];
      rows.forEach(row => { row.hidden = !row.textContent.toLocaleLowerCase().includes(query); });
      root.querySelector('.contacts-no-match').hidden = !rows.length || rows.some(row => !row.hidden);
    } else {
      capture();
      if (['provider', 'baseUrl', 'model', 'apiKey'].includes(event.target.name)) {
        modelRequest?.abort();
        root.querySelector('[data-model-results]').hidden = true;
        connectionRevision++;
        const node = root.querySelector('.contacts-test-status');
        if (node) node.textContent = 'Settings changed. Check connection to test these values.';
      }
    }
  }
  function onSubmit(event) {
    event.preventDefault(); capture();
    if (screen === 'global') {
      store.saveGlobal(globalDraft);
      globalDraft = undefined;
    } else {
      let contact;
      try {
        draft.toolSettings = window.IFProfileTools.capture(new FormData(root.querySelector('form')), draft.id);
        contact = store.save(draft);
      }
      catch (error) { status(error.message); return; }
      selected = contact.id;
      try {
        if (!draft.chatConnectionId) window.IFChatAPI.setKey(selected, sessions.get(draft.id || 'new') ?? window.IFChatAPI.key(selected));
        if (!draft.voiceConnectionId) window.IFVoiceAPI.setKey(selected, voiceSessions.get(draft.id || 'new') ?? window.IFVoiceAPI.key(selected));
      } catch (error) { draft.id = selected; status(error.message); return; }
      let presetWarning = '';
      try { if (!store.notice() && !draft.apiPreset && contact.baseUrl) window.IFModelPresets.save(contact, window.IFChatAPI.key(selected)); }
      catch { presetWarning = 'Profile saved; the model preset could not be saved.'; }
      if (!draft.id && voiceSessions.has('new')) { voiceSessions.set(selected, voiceSessions.get('new')); voiceSessions.delete('new'); }
      if (!draft.id && sessions.has('new')) { sessions.set(selected, sessions.get('new')); sessions.delete('new'); }
      draft = undefined;
      if (presetWarning) { screen = 'detail'; render(); status(presetWarning); return; }
    }
    screen = selected ? 'detail' : 'list'; render(); status(store.notice() || 'Saved on this device.');
  }
  function onChange(event) {
    if (event.target.name === 'lorebookIds') {
      event.target.closest('[data-preset-row]').querySelector('.contacts-preset-preview').hidden = !event.target.checked;
    }
    if (event.target.name === 'modelPreset') {
      try {
        const id = event.target.value;
        if (id) {
          const preset = window.IFModelPresets.get(id);
          for (const name of ['provider', 'baseUrl', 'model']) root.querySelector(`[name=${name}]`).value = preset[name];
          root.querySelector('[name=apiKey]').value = '';
        } else {
          root.querySelector('[name=baseUrl]').value = '';
          root.querySelector('[name=apiKey]').value = '';
        }
        onInput({target: root.querySelector('[name=provider]')});
        root.querySelector('[data-manual-connection]').hidden = true;
        const ready = root.querySelector('.contacts-preset-ready');
        ready.hidden = !id;
        ready.textContent = `Ready · ${draft.model} · Save this contact to use it.`;
        status(id ? 'Shared connection selected. Save this contact.' : 'Chat disabled. Add connections in Settings.');
      } catch (error) { status(error.message); }
    }
    if (event.target.name === 'voiceConnectionId') {
      try {
        const saved = event.target.value ? window.IFModelPresets.get(event.target.value) : null;
        root.querySelector('[name=voiceApiKey]').value = '';
        for (const [name, value] of Object.entries({voiceProvider: saved?.voiceProvider || '', voiceBaseUrl: saved?.baseUrl || '',
          voiceModel: saved?.voiceModel || '', voiceAsrModel: saved?.voiceAsrModel || ''})) {
          root.querySelector(`[name=${name}]`).value = value;
        }
        capture();
        bindVoiceModels();
      } catch (error) { status(error.message); }
    }
    if (event.target.name === 'availableModel' && event.target.value) {
      root.querySelector('[name=model]').value = event.target.value;
      capture();
      connectionRevision++;
    }
    if (event.target.name === 'avatarFile') loadAvatar(event.target.files[0]);
    if (event.target.name === 'voiceProvider') {
      const provider = event.target.value;
      const base = root.querySelector('[name=voiceBaseUrl]');
      base.value = provider === 'elevenlabs' ? 'https://api.elevenlabs.io/v1' : provider === 'deepseek' ? 'https://api.deepseek.com/v1' : '';
      root.querySelector('[name=voiceId]').value = provider === 'deepseek' ? 'tide' : '';
      capture();
    }
  }
  function unmount() {
    modelRequest?.abort();
    voiceBinding?.();
    capture(); avatarTask++;
    if (root) for (const [type, handler] of [['click', onClick], ['input', onInput], ['change', onChange], ['submit', onSubmit]]) root.removeEventListener(type, handler);
    root = undefined;
  }
  function mount(container, messageHandler) {
    unmount(); window.IFConnections?.migrate(); root = container; openMessage = messageHandler; render();
    for (const [type, handler] of [['click', onClick], ['input', onInput], ['change', onChange], ['submit', onSubmit]]) root.addEventListener(type, handler);
  }
  function back() {
    if (!root || screen === 'list') return false;
    if (screen === 'edit' || screen === 'global') { status('Save or cancel your changes before going back.'); return true; }
    navigate(screen === 'preview' ? 'detail' : 'list'); return true;
  }
  function openProfile(id) {
    const profile = store.get(id);
    if (!root || !profile) return;
    selected = id;
    draft = profile;
    screen = 'edit';
    render();
    const voice = root.querySelector('[name=voiceProvider]').closest('details');
    voice.open = true;
    voice.scrollIntoView({block: 'start'});
  }
  window.IFContacts = { mount, unmount, back, openProfile };
})();
