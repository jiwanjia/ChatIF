/* Credentials stay outside profile exports and bundled defaults. */
(() => {
  function storageKey(kind, id) {
    if (!['chat', 'voice', 'mcp', 'model', 'music'].includes(kind) || !id) throw Error('Choose a saved profile first.');
    return `if.credentials.v1.${kind}.${id}`;
  }
  function get(kind, id) {
    if (!id) return '';
    try {
      const key = storageKey(kind, id);
      return window.IFAndroidCredentials ? window.IFAndroidCredentials.get(key) : localStorage.getItem(key) || '';
    } catch { return ''; }
  }
  function set(kind, id, value) {
    const key = storageKey(kind, id);
    const text = String(value || '').trim();
    if (window.IFAndroidCredentials) {
      if (!window.IFAndroidCredentials.set(key, text)) throw Error('Could not save the key. Your previous saved key is kept.');
    } else {
      try {
        if (text) localStorage.setItem(key, text);
        else localStorage.removeItem(key);
      } catch { throw Error('Could not save the key on this device.'); }
    }
  }
  window.IFCredentials = {get, set};
})();
