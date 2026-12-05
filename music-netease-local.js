/* NetEase direct mode: community protocol, device-local cookie, no server in between. */
(() => {
  const store = () => window.IFMusicStore;
  const secretKey = 'netease-local';
  const direct = () => window.IFMusicDirect;
  function secret() {
    try { return store().secret(secretKey); }
    catch { return {}; }
  }
  function cookie() { return String(secret().cookie || ''); }
  function signedIn() { return /(?:^|;\s*)MUSIC_U=[^;]+/.test(cookie()); }
  function nickname() { return String(secret().nickname || ''); }
  function csrf() {
    const match = cookie().match(/(?:^|;\s*)__csrf=([^;]+)/);
    return match ? match[1] : '';
  }
  async function weapi(path, params, signal) {
    if (!signedIn()) throw Error('Sign in with NetEase Cloud Music first (Connections).');
    const requestCookie = cookie();
    const result = await window.IFMusicNetwork.native('weapi', {path, params:JSON.stringify(params), cookie:requestCookie, csrf:csrf()}, {signal});
    if (cookie() !== requestCookie) throw Error('NetEase login changed during the request. Try again.');
    const httpStatus = Number(result?.status);
    if (!Number.isInteger(httpStatus) || httpStatus < 100 || httpStatus > 599) throw Error('NetEase direct mode returned no valid HTTP status.');
    if (httpStatus < 200 || httpStatus >= 300) throw Error(`NetEase direct request failed (HTTP ${httpStatus}). Please try again later.`);
    if (typeof result.body !== 'string' || !result.body.trim()) throw Error('NetEase direct mode returned an empty response.');
    let data;
    try { data = JSON.parse(result.body); } catch { throw Error('NetEase direct mode returned an unreadable response.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data) || !['number', 'string'].includes(typeof data.code) || String(data.code).trim() === '') throw Error('NetEase direct mode returned an unexpected response.');
    const code = Number(data.code);
    if (!Number.isInteger(code)) throw Error('NetEase direct mode returned an unexpected response.');
    if (code === 301) {
      store().updateNeteaseConnection('direct', {connected:false});
      throw Error('NetEase sign-in expired. Open Connections and sign in again.');
    }
    if (code === -460) throw Error('NetEase refused this network. Try again later.');
    if (code !== 200) throw Error(`NetEase direct request failed (code ${code}).`);
    return data;
  }
  async function signIn(signal) {
    const result = await window.IFMusicNetwork.native('signIn', {}, {signal, timeoutMs:310000});
    if (!result.signedIn || !signedIn()) throw Error('NetEase login was not saved. Please try Sign in again.');
    store().updateNeteaseConnection('direct', {select:true, connected:true});
    return 'Signed in.';
  }
  async function beginLogin(signal) {
    const data = await window.IFMusicNetwork.request('https://interface.music.163.com/api/login/qrcode/unikey', {signal, body:'type=3'});
    if (Number(data?.code) !== 200 || !data?.unikey) throw Error('NetEase did not return an authorization key.');
    store().setSecret(secretKey, {loginKey:String(data.unikey), loginExpiresAt:Date.now() + 300000});
    return pendingLogin();
  }
  function pendingLogin() {
    const saved = secret();
    if (!saved.loginKey || Number(saved.loginExpiresAt) <= Date.now()) return null;
    const key = String(saved.loginKey);
    return {key, url:`https://music.163.com/login?codekey=${encodeURIComponent(key)}`};
  }
  async function pollLogin(key, signal) {
    const data = await window.IFMusicNetwork.request('https://interface.music.163.com/api/login/qrcode/client/login',
      {signal, body:`key=${encodeURIComponent(key)}&type=3`});
    const code = Number(data?.code);
    if (code === 803) {
      const raw = String(data.cookie || '');
      if (!raw.includes('MUSIC_U=')) throw Error('NetEase returned no sign-in cookie. Try again.');
      store().setSecret(secretKey, {cookie: raw, loginKey:'', loginExpiresAt:0});
      store().updateNeteaseConnection('direct', {select:true, connected:false});
      const name = await status(signal, true);
      const saved = name.startsWith('Signed in ·') ? name.slice(12).trim() : '';
      if (saved) store().setSecret(secretKey, {nickname: saved});
      return name.startsWith('Signed in ·') ? name : 'Signed in.';
    }
    if (code === 801) return 'Waiting for you to open the authorization link.';
    if (code === 802) return 'Confirm authorization in NetEase Cloud Music, then check again.';
    if (code === 800) {
      store().setSecret(secretKey, {loginKey:'', loginExpiresAt:0});
      throw Error('Authorization link expired. Start authorization again.');
    }
    throw Error('Authorization check failed. Return to IF to retry.');
  }
  async function status(signal, silent = false) {
    const checkedCookie = cookie();
    if (!signedIn()) {
      store().updateNeteaseConnection('direct', {connected:false});
      if (silent) return 'Not signed in';
      return 'Not signed in · use Direct sign-in below.';
    }
    try {
      const data = await weapi('nuser/account/get', {}, signal);
      const accountId = Number(data?.account?.id || data?.profile?.userId || 0);
      if (!Number.isFinite(accountId) || accountId <= 0) throw Error('NetEase did not verify an account for this saved login. Sign in again.');
      store().updateNeteaseConnection('direct', {connected:true});
      return data?.profile?.nickname ? `Signed in · ${data.profile.nickname}` : 'Signed in';
    } catch (error) {
      if (!signal?.aborted && cookie() === checkedCookie) store().updateNeteaseConnection('direct', {connected:false});
      throw error;
    }
  }
  function logout() {
    store().setSecret(secretKey, {cookie: '', nickname: '', loginKey:'', loginExpiresAt:0});
    store().updateNeteaseConnection('direct', {connected:false});
  }
  async function search(query, signal, offset = 0) {
    const data = await weapi('cloudsearch/get/web', {s:query, type:1, limit:20, offset}, signal);
    const songs = data?.result?.songs || [];
    return songs.map(song => store().track({provider:'netease', id:song.id, title:song.name,
      artist:(song.ar || []).map(artist => artist.name).filter(Boolean).join(', '),
      album:song.al?.name, cover:String(song.al?.picUrl || '').replace(/^http:/,'https:'), duration:(Number(song.dt) || 0) / 1000,
      playable:song.privilege?.st !== -200}));
  }
  async function stream(song, signal) {
    const data = await weapi('song/enhance/player/url', {ids:`[${song.id}]`, br:999000}, signal);
    const item = (data?.data || [])[0];
    const url = store().safeUrl(String(item?.url || '').replace(/^http:/,'https:'));
    if (!url) throw Error('This song cannot be played with the current NetEase account.');
    return {url, trial:null};
  }
  async function lyrics(song, signal) {
    let data = null;
    try { data = await weapi('song/lyric', {id:song.id, tv:-1, lv:-1, rv:-1, kv:-1, _nmclfl:1}, signal); } catch { /* Lyrics are optional. */ }
    if (data?.nolyric || data?.uncollected) return {...window.IFMusicLyrics.parse(), source:'NetEase Cloud Music'};
    return {...window.IFMusicLyrics.parse(data?.lrc?.lyric, ''), source:'NetEase Cloud Music'};
  }
  window.IFMusicDirect = {signedIn, nickname, signIn, beginLogin, pendingLogin, pollLogin, status, logout, search, stream, lyrics};
  // Backwards-compatible alias used by tests and older references.
  window.IFMusicNetEaseLocal = window.IFMusicDirect;
})();
