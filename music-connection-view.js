/* Music connection dialogs own presentation; existing controllers own credentials. */
(() => {
  const esc = value => window.IFMessagesView.escapeText(value);
  const views = new WeakMap();
  function markup({connections, credentialSnapshot, neteaseSummary, directStateText, savedField}) {
    const forms = ['audius','netease'].map(provider => {
      const saved = connections[provider];
      const snapshot = credentialSnapshot(provider);
      const credentials = snapshot.unavailable ? null : snapshot.credentials;
      const summary = provider === 'netease' ? neteaseSummary() : saved?.connected ? 'Connected' : 'Not connected';
      const fields = provider === 'audius'
        ? `<label>API key<input name="apiKey" type="password" autocomplete="off" placeholder="Audius API key">${savedField('apiKey',credentials)}</label><div class="music-actions"><button type="submit">Save</button><button type="button" data-music-check>Check</button></div>`
        : `<section class="music-direct"><p data-music-direct-state>${directStateText()}</p><div class="music-actions"><button type="button" data-music-direct-login>Sign in</button><button type="button" data-music-direct-check>Check</button><button type="button" data-music-direct-logout>Sign out</button></div></section>
          <section class="music-developer" hidden><label>App ID<input name="appId" value="${esc(saved?.appId || '')}" maxlength="100" autocomplete="off"></label><label>Private key<textarea name="privateKey" autocomplete="off" spellcheck="false" placeholder="PKCS#8 private key"></textarea>${savedField('privateKey',credentials)}</label><label>App secret (optional)<input name="appSecret" type="password" autocomplete="off">${savedField('appSecret',credentials)}</label><div class="music-actions"><button type="submit">Save</button><button type="button" data-music-authorize>Sign in</button><button type="button" data-music-check>Check</button></div></section>`;
      return `<details class="music-connection" data-music-provider-screen="${provider}" open hidden><summary>${provider === 'audius' ? 'Audius' : 'NetEase Cloud'} <small>${summary}</small></summary><form data-music-connection="${provider}">${fields}<div class="music-login"></div><p class="music-connection-status" role="status"></p>${provider === 'netease' ? '<button type="button" class="music-developer-link" data-music-developer>Use my own developer App ID</button><button type="button" class="music-developer-link" data-music-return-direct hidden>Use Direct</button>' : ''}</form></details>`;
    }).join('');
    return `<section class="music-connections" role="dialog" aria-modal="true" aria-labelledby="music-dialog-title"><header class="music-dialog-heading"><button type="button" data-music-dialog-back aria-label="Back">‹</button><h3 id="music-dialog-title" tabindex="-1">Connections</h3><button type="button" data-music-dialog-close aria-label="Close connections">×</button></header><section class="music-provider-picker"><button type="button" data-music-provider="audius">Audius <span>›</span></button><button type="button" data-music-provider="netease">NetEase Cloud <span>›</span></button></section>${forms}</section>`;
  }
  function bind(root, signal, cancel) {
    const panel = root.querySelector('#music-connections-panel');
    const trigger = root.querySelector('[data-music-connections]');
    let developer = false;
    const background = [...panel.parentElement.children].filter(node => node !== panel);
    function show(provider = '', own = false) {
      cancel();
      developer = own;
      panel.querySelector('.music-provider-picker').hidden = !!provider;
      panel.querySelector('[data-music-dialog-back]').hidden = !provider;
      panel.querySelector('#music-dialog-title').textContent = !provider ? 'Connections' : provider === 'audius' ? 'Audius' : own ? 'Developer authentication' : 'NetEase Cloud';
      for (const card of panel.querySelectorAll('[data-music-provider-screen]')) card.hidden = card.dataset.musicProviderScreen !== provider;
      panel.querySelector('.music-direct').hidden = own;
      panel.querySelector('.music-developer').hidden = !own;
      panel.querySelector('[data-music-developer]').hidden = own;
      panel.querySelector('[data-music-return-direct]').hidden = !own;
      panel.querySelector('#music-dialog-title').focus();
    }
    function close() {
      cancel(); panel.hidden = true; trigger.setAttribute('aria-expanded','false');
      for (const node of background) node.inert = false;
      trigger.focus();
    }
    views.set(root, {open() {
      panel.hidden = false; trigger.setAttribute('aria-expanded','true');
      for (const node of background) node.inert = true;
      show();
    }, close});
    panel.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (event.target === panel || button?.hasAttribute('data-music-dialog-close')) close();
      else if (button?.dataset.musicProvider) show(button.dataset.musicProvider);
      else if (button?.hasAttribute('data-music-developer')) show('netease',true);
      else if (button?.hasAttribute('data-music-return-direct')) show('netease');
      else if (button?.hasAttribute('data-music-dialog-back')) show(developer ? 'netease' : '');
    }, {signal});
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
      if (event.key !== 'Tab') return;
      const buttons = [...panel.querySelectorAll('button,input,textarea')].filter(node => !node.disabled && node.getClientRects().length);
      const next = event.shiftKey ? buttons.at(-1) : buttons[0];
      if (!buttons.includes(document.activeElement) || document.activeElement === (event.shiftKey ? buttons[0] : buttons.at(-1))) { event.preventDefault(); next?.focus(); }
    }, {signal});
    signal.addEventListener('abort', () => { for (const node of background) node.inert = false; views.delete(root); }, {once:true});
  }
  window.IFMusicConnectionView = {markup,bind,open(root) { views.get(root)?.open(); }};
})();
