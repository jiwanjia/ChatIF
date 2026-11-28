/* Music connection forms keep secrets outside their markup and playlist files. */
(() => {
  const esc = value => window.IFMessagesView.escapeText(value);
  let root, binding, request;
  const logins = new Map();
  const store = () => window.IFMusicStore;
  function credentialSnapshot(provider) {
    try { return {credentials:store().secret(provider)}; }
    catch { return {unavailable:true, credentials:{}}; }
  }
  function builtinConnection() {
    try { return store().neteaseAccess().builtin === true; }
    catch { return false; }
  }
  function credentialStatus(name, credentials) {
    if (credentials === null) return 'Storage unavailable · saved data was not cleared';
    if (credentials[name]) return 'Saved on this device';
    return name === 'appSecret' ? 'Not saved · optional' : 'Not saved';
  }
  function savedField(name, credentials) {
    return `<small class="music-credential-state" data-music-saved="${name}">${credentialStatus(name, credentials)}</small>`;
  }
  function refreshSavedFields(form, restoreValues = false) {
    const credentials = store().secret(form.dataset.musicConnection);
    for (const node of form.querySelectorAll('[data-music-saved]')) {
      node.textContent = credentialStatus(node.dataset.musicSaved, credentials);
      if (restoreValues) form.elements[node.dataset.musicSaved].value = credentials[node.dataset.musicSaved] || '';
    }
  }
  function markup() {
    const connections = store().read().connections;
    const builtin = builtinConnection();
    return `<details class="music-connections"><summary>Music connections</summary><p>${builtin ? 'Sign in with your own NetEase account. This app already includes its music connection.' : 'NetEase connects through the app build; this browser preview has no music connection.'}</p>${!window.IFAndroidMusic ? '<p>Browser preview · NetEase may block cross-origin access. Native transport needs an APK containing this music update; an older installed APK does not include it.</p>' : ''}${['audius','netease'].map(provider => {
      const saved = connections[provider];
      const snapshot = credentialSnapshot(provider);
      const credentials = snapshot.unavailable ? null : snapshot.credentials;
      const masked = provider === 'netease';
      return `<details class="music-connection"><summary>${provider === 'audius' ? 'Audius' : 'NetEase Cloud Music'} <small>${snapshot.unavailable ? 'Storage unavailable' : saved?.connected ? 'Connected' : saved ? 'Saved · not checked' : 'Not connected'}</small></summary><form data-music-connection="${provider}">
      ${provider === 'audius' ? `<label>API key<input name="apiKey" type="password" autocomplete="off" placeholder="Your Audius API key">${savedField('apiKey', credentials)}</label><p>Use an API key, not the backend-only bearer token.</p>`
        : `<label${masked ? ' hidden' : ''}>App ID<input name="appId" value="${esc(saved?.appId || '')}" maxlength="100" required autocomplete="off"></label><label${masked ? ' hidden' : ''}>Private key · PKCS#8<textarea name="privateKey" autocomplete="off" spellcheck="false" placeholder="BEGIN PRIVATE KEY"></textarea>${savedField('privateKey', credentials)}</label><label${masked ? ' hidden' : ''}>App secret · optional, for token renewal<input name="appSecret" type="password" autocomplete="off" placeholder="Optional App secret">${savedField('appSecret', credentials)}</label>`}
      <p>${provider === 'netease' ? (builtin ? 'The NetEase connection is built into this app. Use Authorize account to sign in with your own NetEase account.' : 'The NetEase connection is configured by the app build; this browser preview cannot use it.') : 'Saved values stay in these fields and return when you reopen this page. Keys and secrets may appear as dots.'}</p><div class="music-actions"><button type="submit"${masked ? ' hidden' : ''}>Save</button>${provider === 'netease' ? '<button type="button" data-music-authorize>Authorize account</button>' : ''}<button type="button" data-music-check>Check connection</button></div><div class="music-login"></div><p class="music-connection-status" role="status"></p></form></details>`;
    }).join('')}</details>`;
  }
  function save(form) {
    const provider = form.dataset.musicConnection;
    const credentials = store().secret(provider);
    for (const name of provider === 'audius' ? ['apiKey'] : ['privateKey','appSecret']) {
      const value = form.elements[name].value.trim();
      if (value) credentials[name] = value;
    }
    if (provider === 'audius' && !credentials.apiKey) throw Error('Enter your Audius API key.');
    if (provider === 'netease' && (!form.elements.appId.value.trim() || !credentials.privateKey)) throw Error('Enter your NetEase App ID and PKCS#8 private key.');
    const previous = store().read().connections[provider];
    const appId = provider === 'netease' ? form.elements.appId.value.trim() : '';
    const metadata = provider === 'audius' ? {} : {
      appId,
      device:window.IFMusicNetEase.device(previous?.appId === appId ? previous.device : undefined)
    };
    store().saveConnection(provider,metadata,credentials);
    refreshSavedFields(form, true);
    form.closest('.music-connection').querySelector('summary small').textContent = 'Saved · not checked';
    return provider;
  }
  async function action(form, mode) {
    request?.abort();
    const controller = new AbortController(); request = controller;
    const status = form.querySelector('.music-connection-status');
    try {
      const provider = form.dataset.musicConnection;
      if (mode === 'save' || (provider !== 'netease' && mode !== 'poll')) save(form);
      status.textContent = mode === 'save' ? 'Saved on this device.' : 'Connecting…';
      if (mode === 'save') return;
      form.querySelectorAll('button').forEach(button => { button.disabled = true; });
      let result;
      if (mode === 'authorize') {
        const login = await window.IFMusicNetEase.beginLogin(controller.signal);
        if (controller.signal.aborted) return;
        logins.set(form,login);
        const box = form.querySelector('.music-login');
        box.innerHTML = '<p>Open the official link and approve with NetEase Cloud Music. Then return here.</p><button type="button" data-music-open-login>Open authorization link ↗</button><button type="button" data-music-poll>Check authorization</button>';
        result = 'Authorization link ready · expires in five minutes.';
      } else if (mode === 'poll') {
        const login = logins.get(form);
        if (!login) throw Error('Start authorization first.');
        result = await window.IFMusicNetEase.pollLogin(login.key,controller.signal);
      } else result = await window.IFMusicProviders.check(provider,controller.signal);
      if (controller.signal.aborted || !form.isConnected) return;
      status.textContent = result;
      form.closest('.music-connection').querySelector('summary small').textContent = store().read().connections[provider]?.connected ? 'Connected' : 'Saved';
    } catch (error) {
      if (!controller.signal.aborted && form.isConnected) status.textContent = error.message;
    } finally {
      if (form.isConnected && request === controller) form.querySelectorAll('button').forEach(button => { button.disabled = false; });
    }
  }
  function unmount() { request?.abort(); binding?.abort(); logins.clear(); root = undefined; }
  function bind(container) {
    unmount(); root = container; binding = new AbortController();
    for (const form of root.querySelectorAll('[data-music-connection]')) {
      try { refreshSavedFields(form, true); }
      catch (error) { form.querySelector('.music-connection-status').textContent = error.message; }
    }
    root.addEventListener('submit', event => {
      const form = event.target.closest('[data-music-connection]');
      if (!form) return;
      event.preventDefault(); action(form,'save');
    }, {signal:binding.signal});
    root.addEventListener('click', event => {
      const form = event.target.closest('[data-music-connection]');
      if (!form) return;
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-music-check')) action(form,'check');
      if (button.hasAttribute('data-music-authorize')) action(form,'authorize');
      if (button.hasAttribute('data-music-poll')) action(form,'poll');
      if (button.hasAttribute('data-music-open-login')) {
        const login = logins.get(form);
        if (!login) return;
        if (window.IFAndroidMusic) window.IFAndroidMusic.openAuthorization(login.url);
        else window.open(login.url,'_blank','noopener,noreferrer');
      }
    }, {signal:binding.signal});
  }
  window.IFMusicConnections = {markup, bind, unmount};
})();
