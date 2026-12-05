/* Music connection forms keep secrets outside their markup and playlist files. */
(() => {
  const esc = value => window.IFMessagesView.escapeText(value);
  let root, binding, request;
  let directPoll = null, directPollController, directPollTick;
  const logins = new Map();
  const store = () => window.IFMusicStore;
  const direct = () => window.IFMusicDirect;
  function stopDirectPoll() {
    if (directPoll) clearInterval(directPoll);
    directPoll = null;
    directPollController?.abort();
    directPollTick = undefined;
  }
  function startDirectPoll(form, key) {
    stopDirectPoll();
    const controller = new AbortController();
    directPollController = controller;
    let busy = false;
    const status = form.querySelector('.music-connection-status');
    const tick = async () => {
      if (busy || controller.signal.aborted || !form.isConnected) return;
      busy = true;
      try {
        if (direct().pendingLogin && !direct().pendingLogin()) {
          stopDirectPoll();
          status.textContent = 'Authorization link expired. Start authorization again.';
          return;
        }
        const result = await direct().pollLogin(key, controller.signal);
        if (controller.signal.aborted || !form.isConnected) return;
        if (result.startsWith('Signed in')) {
          stopDirectPoll();
          const box = form.querySelector('.music-login');
          if (box) box.innerHTML = '';
          status.textContent = result;
          refreshDirectState(form);
        } else status.textContent = result;
      } catch (error) {
        if (controller.signal.aborted) return;
        if (direct().pendingLogin && !direct().pendingLogin()) stopDirectPoll();
        if (form.isConnected) status.textContent = error.message;
      } finally { busy = false; }
    };
    directPollTick = tick;
    directPoll = setInterval(tick, 3000);
    tick();
  }
  function credentialSnapshot(provider) {
    try { return {credentials:store().secret(provider)}; }
    catch { return {unavailable:true, credentials:{}}; }
  }
  function directSignedIn() {
    try { return direct()?.signedIn() === true; }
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
  function directStateText() {
    try {
      if (!directSignedIn()) return 'Not signed in';
      if (!store().read().connections.netease?.directConnected) return 'Saved login · not checked';
      const name = direct()?.nickname?.() || '';
      return name ? `Signed in · ${name}` : 'Signed in';
    } catch { return 'Not signed in'; }
  }
  function neteaseSummary() {
    try {
      const connection = store().read().connections.netease;
      if (store().neteaseMode() === 'direct') {
        if (!directSignedIn()) return 'Direct · sign in required';
        return connection?.directConnected ? 'Direct · connected' : 'Direct · saved login, not checked';
      }
      return connection?.openapiConnected ? 'OpenAPI · connected' : 'OpenAPI · not checked';
    } catch { return 'Storage unavailable'; }
  }
  function refreshDirectState(form) {
    const node = form.querySelector('[data-music-direct-state]');
    if (node) node.textContent = directStateText();
    const signed = directSignedIn();
    const loginButton = form.querySelector('[data-music-direct-login]');
    const logoutButton = form.querySelector('[data-music-direct-logout]');
    if (loginButton) { loginButton.hidden = false; loginButton.textContent = signed ? 'Sign in again' : 'Sign in'; }
    if (logoutButton) logoutButton.hidden = !signed;
    if (form.dataset.musicConnection === 'netease') {
      const summary = form.closest('.music-connection').querySelector('summary small');
      summary.textContent = neteaseSummary();
    }
  }
  function markup() {
    const connections = store().read().connections;
    return `<details class="music-connections"><summary>Music connections</summary><p>NetEase supports Direct and official OpenAPI. Use Direct or Use OpenAPI selects the mode for search and playback without deleting the other connection. Each Check connection checks only its own section.</p>${!window.IFAndroidMusic ? '<p>Browser preview · NetEase may block cross-origin access. Native transport needs an APK containing this music update; an older installed APK does not include it.</p>' : ''}${['audius','netease'].map(provider => {
      const saved = connections[provider];
      const snapshot = credentialSnapshot(provider);
      const credentials = snapshot.unavailable ? null : snapshot.credentials;
      const summary = provider === 'netease' ? neteaseSummary() : snapshot.unavailable ? 'Storage unavailable' : saved?.connected ? 'Connected' : saved ? 'Saved · not checked' : 'Not connected';
      return `<details class="music-connection"><summary>${provider === 'audius' ? 'Audius' : 'NetEase Cloud Music'} <small>${summary}</small></summary><form data-music-connection="${provider}">
      ${provider === 'audius' ? `<label>API key<input name="apiKey" type="password" autocomplete="off" placeholder="Your Audius API key">${savedField('apiKey', credentials)}</label><p>Use an API key, not the backend-only bearer token.</p><p>Saved values stay in these fields and return when you reopen this page. Keys and secrets may appear as dots.</p><div class="music-actions"><button type="submit">Save</button><button type="button" data-music-check>Check connection</button></div>`
        : `<p>Sign in with your NetEase account. Direct sign-in keeps the cookie on this phone and needs no developer App ID.</p><details class="music-developer"><summary>I have my own developer App ID</summary><label>App ID<input name="appId" value="${esc(saved?.appId || '')}" maxlength="100" autocomplete="off"></label><label>Private key · PKCS#8<textarea name="privateKey" autocomplete="off" spellcheck="false" placeholder="BEGIN PRIVATE KEY"></textarea>${savedField('privateKey', credentials)}</label><label>App secret · optional, for token renewal<input name="appSecret" type="password" autocomplete="off" placeholder="Optional App secret">${savedField('appSecret', credentials)}</label><p>NetEase personal apps authorize only the developer account. Saved values stay on this device.</p><div class="music-actions"><button type="submit">Save</button><button type="button" data-music-authorize>Authorize account</button><button type="button" data-music-check>Check connection</button><button type="button" data-music-use-openapi>Use OpenAPI</button></div></details>`}
      ${provider === 'netease' ? `<div class="music-direct"><p>Direct mode · <small data-music-direct-state>${directStateText()}</small></p><p>Signed in on this device without developer credentials. Your NetEase cookie is stored on this phone and sent only to NetEase for Direct requests.</p><div class="music-actions"><button type="button" data-music-direct-login>Sign in</button><button type="button" data-music-use-direct>Use Direct</button><button type="button" data-music-direct-check>Check connection</button><button type="button" data-music-direct-logout hidden>Sign out</button></div></div>` : ''}<div class="music-login"></div><p class="music-connection-status" role="status"></p></form></details>`;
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
    form.closest('.music-connection').querySelector('summary small').textContent = provider === 'netease' ? neteaseSummary() : 'Saved · not checked';
    return provider;
  }
  async function action(form, mode) {
    request?.abort();
    const controller = new AbortController(); request = controller;
    const status = form.querySelector('.music-connection-status');
    let checkedMode;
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
      } else if (mode === 'direct-login' && window.IFAndroidMusic?.signIn) {
        stopDirectPoll();
        logins.delete(form);
        form.querySelector('.music-login').innerHTML = '';
        status.textContent = 'Sign in on the official NetEase page. IF will save the login automatically.';
        result = await direct().signIn(controller.signal);
        if (controller.signal.aborted || !form.isConnected) return;
        refreshDirectState(form);
      } else if (mode === 'direct-login') {
        stopDirectPoll();
        const login = await direct().beginLogin(controller.signal);
        if (controller.signal.aborted) return;
        logins.set(form,{...login, direct:true});
        const box = form.querySelector('.music-login');
        box.innerHTML = '<p>Open the link and approve with NetEase Cloud Music. This page checks automatically afterward.</p><button type="button" data-music-open-login>Open authorization link ↗</button>';
        startDirectPoll(form, login.key);
        result = 'Direct authorization link ready.';
      } else if (mode === 'use-direct') {
        if (!directSignedIn()) throw Error('Sign in with Direct first.');
        store().updateNeteaseConnection('direct', {select:true});
        result = 'Using Direct mode for search and playback.';
      } else if (mode === 'use-openapi') {
        const access = store().neteaseAccess();
        if (!access.appId || !access.privateKey) throw Error('Save your own App ID and private key first.');
        store().updateNeteaseConnection('openapi', {select:true});
        result = 'Using OpenAPI for search and playback. Check this connection to verify access.';
      } else if (mode === 'direct-logout') {
        stopDirectPoll();
        direct().logout();
        logins.delete(form);
        const box = form.querySelector('.music-login');
        if (box) box.innerHTML = '';
        refreshDirectState(form);
        result = 'Signed out of direct mode.';
      } else {
        checkedMode = provider === 'netease' ? mode === 'direct-check' ? 'direct' : 'openapi' : undefined;
        result = await window.IFMusicProviders.check(provider,controller.signal,checkedMode);
        if (checkedMode) result = (checkedMode === 'direct' ? 'Direct' : 'OpenAPI') + ' · ' + result;
      }
      if (controller.signal.aborted || !form.isConnected) return;
      status.textContent = result;
      form.closest('.music-connection').querySelector('summary small').textContent = provider === 'netease' ? neteaseSummary() : store().read().connections[provider]?.connected ? 'Connected' : store().read().connections[provider] ? 'Saved' : 'Not connected';
    } catch (error) {
      if (!controller.signal.aborted && form.isConnected) status.textContent = (checkedMode ? (checkedMode === 'direct' ? 'Direct' : 'OpenAPI') + ': ' : '') + error.message;
    } finally {
      if (form.isConnected && request === controller) {
        form.querySelectorAll('button').forEach(button => { button.disabled = false; });
        if (form.dataset.musicConnection === 'netease') refreshDirectState(form);
      }
    }
  }
  function unmount() { stopDirectPoll(); request?.abort(); binding?.abort(); logins.clear(); root = undefined; }
  function bind(container) {
    unmount(); root = container; binding = new AbortController();
    for (const form of root.querySelectorAll('[data-music-connection]')) {
      try {
        refreshSavedFields(form, true);
        refreshDirectState(form);
        const pending = form.dataset.musicConnection === 'netease' && !window.IFAndroidMusic?.signIn ? direct()?.pendingLogin?.() : null;
        if (pending) {
          logins.set(form,{...pending, direct:true});
          form.querySelector('.music-login').innerHTML = '<p>Waiting for NetEase authorization. Return here after approving.</p><button type="button" data-music-open-login>Open authorization link ↗</button>';
          startDirectPoll(form, pending.key);
        }
      }
      catch (error) { form.querySelector('.music-connection-status').textContent = error.message; }
    }
    window.addEventListener('focus', () => directPollTick?.(), {signal:binding.signal});
    window.addEventListener('if-music-connection-change', () => {
      for (const form of root.querySelectorAll('[data-music-connection]')) {
        if (form.dataset.musicConnection === 'netease') refreshDirectState(form);
      }
    }, {signal:binding.signal});
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') directPollTick?.();
    }, {signal:binding.signal});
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
      if (button.hasAttribute('data-music-direct-login')) action(form,'direct-login');
      if (button.hasAttribute('data-music-direct-check')) action(form,'direct-check');
      if (button.hasAttribute('data-music-use-direct')) action(form,'use-direct');
      if (button.hasAttribute('data-music-use-openapi')) action(form,'use-openapi');
      if (button.hasAttribute('data-music-direct-logout')) action(form,'direct-logout');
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
