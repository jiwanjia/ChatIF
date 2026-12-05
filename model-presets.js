/* Model connections are reusable; personality and tool permissions never are. */
(() => {
  const storageKey = 'if.model-presets.v1';
  const platforms = [
    {id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', provider: 'compatible', voiceProvider: 'deepseek'},
    {id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', provider: 'compatible', voiceProvider: 'compatible'},
    {id: 'anthropic', name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1', provider: 'anthropic'},
    {id: 'openrouter', name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', provider: 'compatible'},
    {id: 'elevenlabs', name: 'ElevenLabs', baseUrl: 'https://api.elevenlabs.io/v1', provider: 'compatible', voiceProvider: 'elevenlabs', voiceOnly: true},
    {id: 'gemini', name: 'Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', provider: 'gemini'}
  ];
  function platformOptions(voiceOnly) {
    return platforms.filter(item => voiceOnly ? item.voiceProvider : !item.voiceOnly);
  }
  function platformFor(connection) {
    const baseUrl = (connection.baseUrl || '').trim().replace(/\/+$/, '');
    return platformOptions(connection.chatEnabled === false).find(item => item.baseUrl === baseUrl
      && item.provider === connection.provider
      && (connection.chatEnabled === false ? item.voiceProvider === connection.voiceProvider : !connection.voiceProvider));
  }
  function list() {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(saved)) throw Error('Saved model presets could not be read.');
    return saved;
  }
  function save(profile, key) {
    if (!profile.baseUrl?.trim() || !profile.model?.trim()) return;
    const saved = list();
    const connection = {provider: profile.provider, baseUrl: profile.baseUrl.trim().replace(/\/+$/, ''), model: profile.model.trim()};
    const previous = saved.find(item => !item.managed && item.provider === connection.provider && item.baseUrl === connection.baseUrl && item.model === connection.model);
    const id = previous?.id || crypto.randomUUID();
    const previousKey = window.IFCredentials.get('model', id);
    window.IFCredentials.set('model', id, key);
    try { localStorage.setItem(storageKey, JSON.stringify([...saved.filter(item => item.id !== id), {id, ...connection}])); }
    catch (error) { window.IFCredentials.set('model', id, previousKey); throw error; }
  }
  function saveConnection(connection, key) {
    const saved = list();
    const previous = connection.id ? saved.find(item => item.id === connection.id) : null;
    if (connection.id && !previous) throw Error('This saved connection is unavailable.');
    const name = String(connection.name || '').trim();
    const baseUrl = String(connection.baseUrl || '').trim().replace(/\/+$/, '');
    const model = String(connection.model || '').trim();
    if (!name || name.length > 60) throw Error('Give this connection a name up to 60 characters.');
    const chatEnabled = connection.chatEnabled !== false;
    const voiceProvider = String(connection.voiceProvider || '');
    if ((chatEnabled && !model) || model.length > 150) throw Error('Choose a chat model first.');
    if (!['', 'compatible', 'elevenlabs', 'deepseek'].includes(voiceProvider)) throw Error('Choose a supported voice format.');
    if (!chatEnabled && !voiceProvider) throw Error('Enable chat or voice for this connection.');
    const linked = window.IFContactsStore?.list() || [];
    if (previous && ((!chatEnabled && linked.some(profile => profile.chatConnectionId === previous.id))
        || (!voiceProvider && linked.some(profile => profile.voiceConnectionId === previous.id)))) {
      throw Error('A companion uses this capability. Unlink it in Contacts before disabling it.');
    }
    const voiceModel = String(connection.voiceModel || '').trim();
    const voiceAsrModel = String(connection.voiceAsrModel || '').trim();
    const voiceFormat = connection.voiceFormat || 'mp3';
    if (!['mp3', 'wav', 'opus', 'flac', 'aac'].includes(voiceFormat)) throw Error('Choose a supported audio format.');
    if ([voiceModel, voiceAsrModel].some(value => value.length > 150)) throw Error('Model IDs must be at most 150 characters.');
    if (!key?.trim()) throw Error('Enter an API key before saving this connection.');
    let url;
    try { url = new URL(baseUrl); } catch { throw Error('Enter a valid API base URL.'); }
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (baseUrl.length > 500 || (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) throw Error('Use an HTTPS base URL without credentials, query or fragment.');
    if (!['compatible', 'anthropic', 'gemini'].includes(connection.provider)) throw Error('Choose a supported API type.');
    const record = {id: previous?.id || crypto.randomUUID(), name, provider: connection.provider, baseUrl, model,
      chatEnabled, voiceProvider, voiceModel, voiceAsrModel, voiceFormat, managed: true};
    const previousKey = window.IFCredentials.get('model', record.id);
    window.IFCredentials.set('model', record.id, key);
    try { localStorage.setItem(storageKey, JSON.stringify([...saved.filter(item => item.id !== record.id), record])); }
    catch {
      try { window.IFCredentials.set('model', record.id, previousKey); }
      catch { throw Error('Connection could not be saved and its previous key could not be restored. Check it before using this preset.'); }
      throw Error('Connection could not be saved. The previous connection and key are kept.');
    }
    return {...record};
  }
  function removeConnection(id) {
    const saved = list();
    if (!saved.some(item => item.id === id)) throw Error('This saved connection is unavailable.');
    localStorage.setItem(storageKey, JSON.stringify(saved.filter(item => item.id !== id)));
    try { window.IFCredentials.set('model', id, ''); }
    catch { throw Error('Connection removed, but its device-local key could not be cleared. Linked companions need another connection.'); }
  }
  function available() {
    const presets = list();
    for (const profile of window.IFContactsStore?.list() || []) {
      if (!profile.baseUrl?.trim() || !profile.model?.trim()) continue;
      const baseUrl = profile.baseUrl.trim().replace(/\/+$/, '');
      if (presets.some(item => item.provider === profile.provider && item.baseUrl === baseUrl && item.model === profile.model.trim())) continue;
      presets.push({id: 'contact:' + profile.id, provider: profile.provider, baseUrl, model: profile.model.trim()});
    }
    return presets;
  }
  function get(id) {
    const preset = available().find(item => item.id === id);
    if (!preset) throw Error('This preset is unavailable.');
    const key = id.startsWith('contact:') ? window.IFCredentials.get('chat', id.slice(8)) : window.IFCredentials.get('model', id);
    return {...preset, key};
  }
  function markup(escape, selected = '', kind = 'chat') {
    let presets;
    try { presets = available(); } catch { return '<p role="status">Saved model presets could not be read.</p>'; }
    presets = presets.filter(item => !item.id.startsWith('contact:') && (kind === 'voice' ? item.voiceProvider : item.chatEnabled !== false));
    const name = kind === 'voice' ? 'voiceConnectionId' : 'modelPreset';
    const missing = selected && !presets.some(item => item.id === selected)
      ? `<option value="${escape(selected)}" selected disabled>Deleted connection · choose another</option>` : '';
    return `<label class="contacts-field"><span>${kind === 'voice' ? 'Voice' : 'Mind'} connection</span><select name="${name}"><option value="">Not configured</option>${missing}${presets.map(item => `<option value="${escape(item.id)}" ${item.id === selected ? 'selected' : ''}>${escape(item.name || item.model)} · ${escape(item.baseUrl)}</option>`).join('')}</select></label><p class="contacts-preset-help">Manage URL and key once in Settings → API connections. Each companion keeps their own model and voice choices.</p>${kind === 'chat' ? `<p class="contacts-preset-ready" ${selected && !missing ? '' : 'hidden'}>Shared connection selected.</p>` : ''}`;
  }
  async function models(profile, key, signal) {
    if (!key?.trim()) throw Error('Enter the API key before fetching models.');
    let url;
    try { url = new URL(profile.baseUrl); } catch { throw Error('Enter a valid API base URL first.'); }
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) throw Error('Use an HTTPS base URL without credentials, query or fragment.');
    if (!['compatible', 'anthropic', 'gemini'].includes(profile.provider)) throw Error('Choose a supported API type.');
    const headers = profile.provider === 'anthropic' ? {'x-api-key': key.trim(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'}
      : profile.provider === 'gemini' ? {'x-goog-api-key': key.trim()} : {Authorization: `Bearer ${key.trim()}`};
    const endpoint = url.href.replace(/\/+$/, '') + '/models';
    const found = new Set();
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel, {once: true});
    const timeout = setTimeout(cancel, 20000);
    let cursor = '';
    try {
      for (let page = 0; page < 10; page++) {
        const request = new URL(endpoint);
        if (cursor) request.searchParams.set(profile.provider === 'gemini' ? 'pageToken' : 'after_id', cursor);
        const response = await fetch(request.href, {headers, signal: controller.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'});
        if (!response.ok) throw Error(`Model list failed (HTTP ${response.status}). Check this URL and key, or enter a Model ID manually.`);
        const data = await response.json();
        if (controller.signal.aborted) throw Error('Model list stopped.');
        const rows = profile.provider === 'gemini' ? data.models : data.data;
        if (!Array.isArray(rows)) throw Error('This API did not return a model list. Enter a Model ID manually.');
        for (const item of rows) {
          if (profile.provider === 'gemini' && item.supportedGenerationMethods && !item.supportedGenerationMethods.includes('generateContent')) continue;
          const id = profile.provider === 'gemini' ? item.name?.replace(/^models\//, '') : item.id;
          if (typeof id === 'string' && id.trim() && id.length <= 150) found.add(id);
        }
        const next = profile.provider === 'gemini' ? data.nextPageToken : profile.provider === 'anthropic' && data.has_more ? data.last_id : '';
        if (!next) return [...found].sort();
        if (typeof next !== 'string' || next === cursor) throw Error('Model list pagination failed. Enter a Model ID manually.');
        cursor = next;
      }
      throw Error('Model list has more than 10 pages. Enter a Model ID manually.');
    } catch (error) {
      if (controller.signal.aborted) throw Error('Model list stopped or timed out. You can retry.');
      if (error instanceof TypeError) throw Error('Could not fetch models. Check URL, network and CORS, or enter a Model ID manually.');
      throw error;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
    }
  }
  window.IFModelPresets = {save, get, markup, models, list, saveConnection, removeConnection, platformOptions, platformFor};
})();
