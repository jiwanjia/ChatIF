/* Settings owns shared account credentials and supported API formats. */
(() => {
  let panel, page, draft, request, binding, voiceBinding;
  let models = [];
  let settingsScroll = 0;
  const presets = () => window.IFModelPresets;
  const esc = value => window.IFContactsView.escape(value);
  function markup() {
    return '<section class="settings-api-entry"><button type="button" data-api-open><span class="api-entry-icon" aria-hidden="true">⌘</span><span><strong>API connections</strong><small>Save once. Choose in Contacts.</small></span><b aria-hidden="true">›</b></button></section><section class="api-settings-page" hidden aria-label="API connections"></section>';
  }
  function status(text) { const node = page?.querySelector('.api-manager-form .api-manager-status') || page?.querySelector('.api-manager-status'); if (node) node.textContent = text; }
  function cancelRequest() { request?.abort(); request = undefined; }
  function capabilityLabel(connection) {
    if (connection.chatEnabled === false) return 'Voice';
    return connection.voiceProvider ? 'Mind + Voice' : 'Mind';
  }
  function savedConnection(item) {
    const model = item.chatEnabled === false ? item.voiceModel : item.model;
    const label = item.chatEnabled === false ? 'Speech model' : 'Model';
    return `<button type="button" class="api-connection-row" data-api-edit="${esc(item.id)}"><span aria-hidden="true">${item.provider === 'anthropic' ? 'A' : item.provider === 'gemini' ? 'G' : '↗'}</span><span><strong>${esc(item.name || model || 'Unnamed connection')}</strong><small>${capabilityLabel(item)} · Saved</small><small>${label}: ${esc(model || 'Not configured')}</small><small>URL: ${esc(item.baseUrl)}</small></span><b aria-hidden="true">›</b></button>`;
  }
  function showList(message = '') {
    voiceBinding?.(); voiceBinding = undefined;
    cancelRequest(); draft = undefined; models = [];
    try {
      const migrationNotice = window.IFConnections?.migrate() || '';
      const connections = presets().list();
      page.innerHTML = `<header class="api-manager-heading"><button type="button" data-api-back>‹ Settings</button><span>YOUR CONNECTIONS</span></header><div class="api-manager-title"><h2>API connections</h2><p>Choose a saved connection in Contacts.</p></div><div class="api-connection-add-actions"><button type="button" class="api-manager-primary" data-api-add="mind">＋ Add mind connection</button><button type="button" class="api-manager-primary" data-api-add="voice">＋ Add voice connection</button><button type="button" class="api-manager-primary" data-api-add="image" disabled>＋ Add image connection · Coming soon</button></div><h3 class="api-saved-heading">Saved connections <small>${connections.length}</small></h3><div class="api-manager-list" aria-label="Saved connections">${connections.map(savedConnection).join('') || '<div class="api-manager-empty"><span aria-hidden="true">✧</span><h3>No saved connections</h3><p>Add a Mind or Voice connection.</p></div>'}</div><details class="api-manager-footnote"><summary>Connection help</summary><p>Keys stay on this device and are excluded from conversation exports. URL and key changes apply to every linked companion.</p></details><p class="api-manager-status" role="status"></p>`;
      for (const row of page.querySelectorAll('[data-api-edit]')) {
        const card = document.createElement('article');
        card.className = 'api-connection-card';
        const editor = document.createElement('div');
        editor.className = 'api-inline-editor'; editor.hidden = true;
        row.setAttribute('aria-expanded','false');
        row.replaceWith(card); card.append(row,editor);
      }
      status(message || migrationNotice);
    } catch (error) { page.innerHTML = '<button type="button" data-api-back>‹ Settings</button><p class="api-manager-status" role="status"></p>'; status(error.message); }
  }
  function field(label, name, value, attributes = '') {
    return `<label class="api-manager-field"><span>${label}</span><input name="${name}" value="${esc(value || '')}" ${attributes}></label>`;
  }
  function edit(id, kind = 'mind') {
    cancelRequest();
    voiceBinding?.();
    try {
      const initialPlatform = presets().platformOptions(kind === 'voice')
        .find(item => item.id === (kind === 'voice' ? 'elevenlabs' : 'openai'));
      const connection = id ? presets().get(id) : {name: initialPlatform.name, provider: initialPlatform.provider,
        baseUrl: initialPlatform.baseUrl, model: '', key: '',
        chatEnabled: kind !== 'voice', voiceProvider: kind === 'voice' ? initialPlatform.voiceProvider : ''};
      draft = {...connection};
      const platform = presets().platformFor(draft)?.id || 'custom';
      models = connection.model ? [connection.model] : [];
      const row = id ? [...page.querySelectorAll('[data-api-edit]')].find(node => node.dataset.apiEdit === id) : null;
      const editor = row ? row.parentElement.querySelector('.api-inline-editor') : page;
      if (row) { editor.hidden = false; row.setAttribute('aria-expanded','true'); }
      editor.innerHTML = `<form class="api-manager-form"><header class="api-manager-heading"><button type="button" data-api-cancel>‹ Connections</button><span>${id ? 'EDIT CONNECTION' : 'NEW CONNECTION'}</span></header><div class="api-manager-title"><h2>${id ? 'Keep it connected.' : 'Where shall we connect?'}</h2><p>One setup, ready for your companions.</p></div>
        <section class="api-manager-section"><h3><span>01</span> Your platform</h3>${field('Connection name', 'connectionName', draft.name, 'required maxlength="60" placeholder="My OpenRouter" autocomplete="off"')}<label class="api-manager-field"><span>Platform</span><select name="connectionPlatform">${presets().platformOptions(draft.chatEnabled === false).map(item => `<option value="${item.id}" ${platform === item.id ? 'selected' : ''}>${item.name}</option>`).join('')}<option value="custom" ${platform === 'custom' ? 'selected' : ''}>Custom</option></select></label><label class="api-manager-field"><span>API type</span><select name="connectionProvider"><option value="compatible" ${draft.provider === 'compatible' ? 'selected' : ''}>Compatible API · OpenRouter & others</option><option value="anthropic" ${draft.provider === 'anthropic' ? 'selected' : ''}>Anthropic</option><option value="gemini" ${draft.provider === 'gemini' ? 'selected' : ''}>Gemini</option></select></label></section>
        <section class="api-manager-section"><h3><span>02</span> Connection details</h3>${field('Base URL', 'connectionUrl', draft.baseUrl, 'required type="url" maxlength="500" placeholder="https://openrouter.ai/api/v1" autocomplete="off"')}${field('API key', 'connectionKey', '', 'required type="password" autocomplete="off" placeholder="Your platform API key"')}<p class="api-manager-hint">Use the API base URL: /api/v1 for OpenRouter, /v1 for Anthropic, /v1beta for Gemini.</p>${window.IFModelLoadFeedback.markup('data-api-fetch')}<p class="api-model-status" role="status"></p></section>
        <section class="api-manager-section"><h3><span>03</span> Choose your model</h3>${field('Search models', 'modelSearch', '', 'type="search" placeholder="Find a model in the fetched list" autocomplete="off"')}<label class="api-manager-field"><span>Available models</span><select name="connectionModel" required></select></label><p class="api-selected-model"></p><details class="api-model-manual"><summary>Enter a model ID manually</summary>${field('Model ID', 'manualModel', '', 'maxlength="150" placeholder="Only if the platform cannot list models"')}</details></section>
        <section class="api-manager-section"><h3><span>04</span> Speech &amp; transcription</h3>
          <label class="contacts-switch"><span>Chat enabled</span><input type="checkbox" name="chatEnabled" ${draft.chatEnabled !== false ? 'checked' : ''}></label>
          <label class="api-manager-field"><span>Voice API format</span><select name="connectionVoiceProvider"><option value="">Voice disabled</option>${[['compatible','Compatible audio · gateways & others'],['elevenlabs','ElevenLabs'],['deepseek','DeepSeek · ASR & TTS']].map(([value,label]) => `<option value="${value}" ${draft.voiceProvider === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
          ${window.IFVoiceModels.markup(esc, {speech: 'connectionVoiceModel', transcription: 'connectionAsrModel'}, {speech: draft.voiceModel, transcription: draft.voiceAsrModel})}
          <label class="api-manager-field" data-voice-format><span>Voice message audio file</span><select name="connectionVoiceFormat">${[['mp3','MP3 (recommended)'],['wav','WAV'],['opus','Opus'],['flac','FLAC'],['aac','AAC']].map(([value,label]) => `<option value="${value}" ${(draft.voiceFormat || 'mp3') === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
          <p class="api-manager-hint" data-voice-format-help>Your provider must support this format. Calls choose automatically.</p>
          <p class="api-manager-hint">Choose models and voices in Contacts.</p></section>
        <p class="api-manager-status" role="status"></p><button type="submit" class="api-manager-primary">Save connection</button>${id ? '<button type="button" class="api-manager-delete" data-api-delete>Delete connection</button>' : ''}</form>`;
      page.querySelector('[name=connectionKey]').value = draft.key;
      page.querySelector('[name=connectionModel]').required = draft.chatEnabled !== false;
      configureForm(); bindVoiceModels();
      populateModels(); if (!id) panel.scrollTop = 0;
    } catch (error) { status(error.message); }
  }
  function configureForm() {
    const voiceOnly = draft.chatEnabled === false;
    const shared = !voiceOnly && !!draft.voiceProvider;
    const label = capabilityLabel(draft);
    page.querySelector('.api-manager-form .api-manager-title h2').textContent = `${label} connection.`;
    page.querySelector('.api-manager-form .api-manager-title p').textContent = voiceOnly ? 'Speech and transcription' : 'Chat model';
    const custom = page.querySelector('[name=connectionPlatform]').value === 'custom';
    page.querySelector('[name=connectionProvider]').closest('label').hidden = voiceOnly || !custom;
    page.querySelector('[name=connectionUrl]').closest('label').hidden = !custom;
    const voiceFormat = page.querySelector('[name=connectionVoiceProvider]').closest('label');
    const voiceSection = page.querySelector('.voice-model-choices').closest('section');
    page.querySelector('[name=connectionPlatform]').closest('section').append(voiceFormat);
    voiceFormat.hidden = !custom || (!voiceOnly && !shared);
    page.querySelector('[data-api-fetch]').hidden = voiceOnly;
    page.querySelector('[data-api-fetch]').after(page.querySelector('[data-voice-fetch]'), page.querySelector('[data-voice-model-status]'));
    page.querySelector('.api-model-status').hidden = voiceOnly;
    page.querySelector('[name=modelSearch]').closest('section').hidden = voiceOnly;
    voiceSection.hidden = !voiceOnly && !shared;
    page.querySelector('[name=chatEnabled]').closest('label').hidden = true;
    page.querySelector('[name=connectionVoiceProvider] option[value=""]').hidden = voiceOnly;
    const hint = voiceSection.lastElementChild;
    hint.textContent = shared ? 'Shared URL and key for Mind and Voice.'
      : 'Choose the API format your voice provider supports.';
    page.querySelector('.api-manager-hint').textContent = custom
      ? 'Enter your provider’s base URL and choose its API format.'
      : 'Platform address and API format are built in. Enter your API key.';
  }
  function bindVoiceModels() {
    voiceBinding?.();
    voiceBinding = window.IFVoiceModels.bind(page, () => ({...draft, key: page.querySelector('[name=connectionKey]').value}));
    const compatible = draft.voiceProvider === 'compatible';
    page.querySelector('[data-voice-format]').hidden = !compatible;
    page.querySelector('[data-voice-format-help]').hidden = !compatible;
  }
  function capture() {
    if (!draft || !page) return;
    draft.name = page.querySelector('[name=connectionName]').value;
    draft.provider = page.querySelector('[name=connectionProvider]').value;
    draft.baseUrl = page.querySelector('[name=connectionUrl]').value;
    draft.key = page.querySelector('[name=connectionKey]').value;
    draft.model = page.querySelector('[name=connectionModel]').value;
    draft.chatEnabled = page.querySelector('[name=chatEnabled]').checked;
    draft.voiceProvider = page.querySelector('[name=connectionVoiceProvider]').value;
    draft.voiceModel = page.querySelector('[name=connectionVoiceModel]').value;
    draft.voiceAsrModel = page.querySelector('[name=connectionAsrModel]').value;
    draft.voiceFormat = page.querySelector('[name=connectionVoiceFormat]').value;
    page.querySelector('[name=connectionModel]').required = draft.chatEnabled;
  }
  function populateModels() {
    const query = page.querySelector('[name=modelSearch]').value.trim().toLocaleLowerCase();
    const filtered = models.filter(model => model.toLocaleLowerCase().includes(query));
    // A search hides options, never the user's selected model.
    const options = [...new Set([...(draft.model ? [draft.model] : []), ...filtered])];
    const select = page.querySelector('[name=connectionModel]');
    select.replaceChildren(new Option(models.length ? 'Choose a model' : 'Fetch models to choose', ''), ...options.map(model => new Option(model, model)));
    select.value = draft.model;
    page.querySelector('.api-selected-model').textContent = draft.model ? `Selected · ${draft.model}` : `${filtered.length} models · choose one above`;
  }
  async function fetchModels() {
    capture(); cancelRequest();
    const current = draft;
    const controller = new AbortController(); request = controller;
    const node = page.querySelector('.api-model-status');
    const button = page.querySelector('[data-api-fetch]');
    window.IFModelLoadFeedback.set(button, 'loading'); node.textContent = 'Loading models…';
    try {
      const result = await presets().models({...current}, current.key, controller.signal);
      if (controller.signal.aborted || current !== draft || !node.isConnected) return;
      if (!result.length) throw Error('No models returned. Enter a model ID manually.');
      models = result;
      if (!models.includes(draft.model)) draft.model = '';
      populateModels();
      window.IFModelLoadFeedback.set(button, 'success');
      node.textContent = `${result.length} models loaded.`;
      page.querySelector('[name=modelSearch]').focus({preventScroll: true});
    } catch (error) {
      if (!controller.signal.aborted && node.isConnected) {
        window.IFModelLoadFeedback.set(button, 'error');
        node.textContent = error.message;
      }
    }
    finally { if (node.isConnected && request === controller) button.disabled = false; }
  }
  function selectPlatform() {
    capture(); cancelRequest(); voiceBinding?.();
    const platform = presets().platformOptions(draft.chatEnabled === false)
      .find(item => item.id === page.querySelector('[name=connectionPlatform]').value);
    if (platform) {
      page.querySelector('[name=connectionProvider]').value = platform.provider;
      page.querySelector('[name=connectionUrl]').value = platform.baseUrl;
      page.querySelector('[name=connectionVoiceProvider]').value = draft.chatEnabled === false ? platform.voiceProvider : '';
      page.querySelector('[name=connectionName]').value = platform.name;
      page.querySelector('[name=connectionKey]').value = '';
      for (const name of ['connectionVoiceModel', 'connectionAsrModel']) page.querySelector(`[name=${name}]`).value = '';
    }
    input({target: page.querySelector('[name=connectionUrl]')});
    configureForm(); bindVoiceModels();
  }
  function input(event) {
    if (!draft) return;
    if (event.target.name === 'connectionPlatform') {
      if (event.type === 'change') selectPlatform();
      return;
    }
    if (event.target.name === 'modelSearch') { populateModels(); return; }
    capture();
    if (['connectionProvider', 'connectionUrl', 'connectionKey'].includes(event.target.name)) {
      voiceBinding?.();
      window.IFModelLoadFeedback.set(page.querySelector('[data-voice-fetch]'), 'idle');
      page.querySelector('[data-voice-model-status]').textContent = '';
      cancelRequest(); models = []; draft.model = '';
      page.querySelector('[name=manualModel]').value = '';
      window.IFModelLoadFeedback.set(page.querySelector('[data-api-fetch]'), 'idle');
      page.querySelector('.api-model-status').textContent = 'Connection changed. Fetch models for these values.';
      populateModels();
    }
    if (event.target.name === 'manualModel') {
      draft.model = event.target.value.trim(); populateModels();
    }
    if (event.target.name === 'connectionModel') populateModels();
    if (event.type === 'change' && ['connectionVoiceProvider', 'connectionUrl', 'connectionKey'].includes(event.target.name)) bindVoiceModels();
  }
  function click(event) {
    const expanded = page?.querySelector('.api-connection-row[aria-expanded=true]')?.parentElement;
    if (draft?.id && expanded && event.target.isConnected && !expanded.contains(event.target)) showList();
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-api-open')) {
      settingsScroll = panel.scrollTop; panel.classList.add('api-page-open'); page.hidden = false; showList(); panel.scrollTop = 0;
    } else if (button.hasAttribute('data-api-back')) back();
    else if (button.hasAttribute('data-api-add')) edit(undefined, button.dataset.apiAdd);
    else if (button.dataset.apiEdit) {
      const collapse = draft?.id === button.dataset.apiEdit;
      showList();
      if (!collapse) edit(button.dataset.apiEdit);
    }
    else if (button.hasAttribute('data-api-cancel')) { showList(); panel.scrollTop = 0; }
    else if (button.hasAttribute('data-api-fetch')) fetchModels();
    else if (button.hasAttribute('data-api-delete')) {
      if (!window.confirm('Delete this saved connection? Linked companions will need another connection. Their profiles and conversations are kept.')) return;
      try { presets().removeConnection(draft.id); showList('Connection deleted. Choose another connection for linked companions in Contacts.'); }
      catch (error) { showList(error.message); }
    }
  }
  function submit(event) {
    if (!event.target.matches('.api-manager-form')) return;
    event.preventDefault(); capture(); cancelRequest();
    try { presets().saveConnection(draft, draft.key); showList('Connection saved. Choose it in Contacts → API connection.'); panel.scrollTop = 0; }
    catch (error) { status(error.message); }
  }
  function back() {
    if (!panel?.classList.contains('api-page-open')) return false;
    cancelRequest();
    if (draft) { showList(); panel.scrollTop = 0; }
    else { page.hidden = true; page.replaceChildren(); panel.classList.remove('api-page-open'); panel.scrollTop = settingsScroll; panel.querySelector('[data-api-open]').focus({preventScroll: true}); }
    return true;
  }
  function unmount() { cancelRequest(); voiceBinding?.(); voiceBinding = undefined; binding?.abort(); panel?.classList.remove('api-page-open'); panel = page = draft = undefined; models = []; }
  function bind(container) {
    unmount(); panel = container; page = panel.querySelector('.api-settings-page'); binding = new AbortController();
    panel.addEventListener('click', click, {signal: binding.signal});
    panel.addEventListener('input', input, {signal: binding.signal});
    panel.addEventListener('change', input, {signal: binding.signal});
    panel.addEventListener('submit', submit, {signal: binding.signal});
  }
  window.IFAPISettings = {markup, bind, back, unmount};
})();
