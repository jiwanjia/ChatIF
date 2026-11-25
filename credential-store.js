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
      const native = window.IFAndroidCredentials;
      if (!native) return localStorage.getItem(key) || '';
      if (typeof native.read === 'function') {
        const result = JSON.parse(native.read(key));
        if (result.status === 'missing') return '';
        if (result.status !== 'ok' || typeof result.value !== 'string') throw Error('unavailable');
        return result.value;
      }
      const value = native.get(key);
      if (typeof value !== 'string') throw Error('unavailable');
      return value;
    } catch { throw Error('Credential storage is unavailable or could not be read. Saved data was not cleared.'); }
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
    if (get(kind, id) !== text) throw Error('Could not verify the saved key by reading it back. Keep this input and try again; do not clear app data.');
  }
  window.IFCredentials = {get, set};
})();
