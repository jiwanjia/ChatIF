/* Small, cancellable transport to fixed music services; no generic proxy. */
(() => {
  const pending = new Map();
  const hosts = new Set(['api.audius.co','openapi.music.163.com','interface.music.163.com','lrclib.net']);
  window.IFMusicNativeResult = (id, encoded) => {
    const task = pending.get(id);
    if (!task) return;
    try { task.resolve(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0))))); }
    catch { task.reject(Error('Music response could not be read.')); }
  };
  function attach(timer, id, controller, signal, request) {
    const cancel = () => { request?.cancel?.(id); pending.get(id)?.reject(new DOMException('Music request stopped.','AbortError')); };
    signal?.addEventListener('abort', cancel, {once:true});
    return () => { clearTimeout(timer); signal?.removeEventListener('abort', cancel); pending.delete(id); };
  }
  /* Native encrypted request (NetEase weapi); the native bridge performs signing so keys never sit in JS. */
  async function native(method, payload, {signal, timeoutMs = 20000} = {}) {
    const bridge = window.IFAndroidMusic;
    if (!bridge?.[method]) throw Error('This music mode needs the Android app.');
    if (signal?.aborted) throw new DOMException('Stopped.','AbortError');
    const controller = new AbortController();
    const stop = () => controller.abort();
    signal?.addEventListener('abort', stop, {once:true});
    if (signal?.aborted) stop();
    const id = crypto.randomUUID().replaceAll('-', '');
    const timer = setTimeout(stop, timeoutMs);
    const task = new Promise((resolve, reject) => pending.set(id, {resolve, reject}));
    const cleanup = attach(timer, id, controller, controller.signal, bridge);
    try {
      if (controller.signal.aborted) throw new DOMException('Music request stopped.','AbortError');
      bridge[method](JSON.stringify({id, ...payload}));
      const result = await task;
      if (result.error) throw Error(result.error);
      return result;
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      if (error instanceof TypeError) throw Error('NetEase could not be reached from this device.');
      throw error;
    } finally { cleanup(); }
  }
  async function request(url, {signal, body, headers = {}} = {}) {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !hosts.has(parsed.hostname) || parsed.port || parsed.username || parsed.password) throw Error('Choose an official music endpoint.');
    const controller = new AbortController();
    const stop = () => controller.abort();
    signal?.addEventListener('abort', stop, {once:true});
    if (signal?.aborted) stop();
    const timer = setTimeout(stop, 20000);
    try {
      let status, text;
      if (window.IFAndroidMusic) {
        const id = crypto.randomUUID().replaceAll('-', '');
        const native = new Promise((resolve, reject) => pending.set(id, {resolve, reject}));
        const cancel = () => { window.IFAndroidMusic.cancel(id); pending.get(id)?.reject(new DOMException('Music request stopped.','AbortError')); };
        controller.signal.addEventListener('abort', cancel, {once:true});
        try {
          if (controller.signal.aborted) throw new DOMException('Music request stopped.','AbortError');
          window.IFAndroidMusic.request(JSON.stringify({id, url:parsed.href, method:body ? 'POST' : 'GET', body:body || '', key:headers['x-api-key'] || ''}));
          const result = await native;
          if (result.error) throw Error(result.error);
          status = result.status; text = result.body;
        } finally { pending.delete(id); controller.signal.removeEventListener('abort', cancel); }
      } else {
        const response = await fetch(parsed.href, {method:body ? 'POST':'GET', body, headers,
          signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'});
        status = response.status;
        text = await response.text();
      }
      if (controller.signal.aborted) throw new DOMException('Music request stopped.','AbortError');
      if (status === 404 && parsed.hostname === 'lrclib.net') return null;
      if (status < 200 || status >= 300) throw Error(`Music request failed (HTTP ${status}). Check this platform's connection and permissions.`);
      if (text.length > 2 * 1024 * 1024) throw Error('Music response is too large.');
      return JSON.parse(text);
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      if (error instanceof SyntaxError) throw Error('The music service returned an unreadable response.');
      if (error instanceof TypeError) {
        const name = parsed.hostname === 'openapi.music.163.com' ? 'NetEase' : parsed.hostname === 'interface.music.163.com' ? 'NetEase' : parsed.hostname === 'api.audius.co' ? 'Audius' : 'LRCLIB';
        throw Error(window.IFAndroidMusic ? `${name} connection failed in Android. Check network access and try again.`
          : `${name} could not be reached from this browser preview. Network or cross-origin restrictions may block the response; this does not confirm a key error. The native music transport is available only in an APK containing this music update.`);
      }
      throw error;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
  }
  window.IFMusicNetwork = {request, native};
})();
