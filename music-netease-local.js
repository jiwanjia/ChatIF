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
  function signedIn() { return cookie().includes('MUSIC_U='); }
  function nickname() { return String(secret().nickname || ''); }
  function csrf() {
    const match = cookie().match(/(?:^|;\s*)__csrf=([^;]+)/);
    return match ? match[1] : '';
  }
  async function weapi(path, params, signal) {
    if (!signedIn()) throw Error('Sign in with NetEase Cloud Music first (Connections).');
    const result = await window.IFMusicNetwork.native('weapi', {path, params:JSON.stringify(params), cookie:cookie(), csrf:csrf()}, {signal});
    let data;
    try { data = JSON.parse(result?.body || '{}'); } catch { throw Error('NetEase direct mode returned an unreadable response.'); }
    const code = Number(data.code);
    if (code === 301) throw Error('NetEase sign-in expired. Open Connections and sign in again.');
    if (code === -460) throw Error('NetEase refused this network. Try again later.');
    if (code !== 200) throw Error(`NetEase direct request failed (code ${Number.isFinite(code) ? code : 'unknown'}).`);
    return data;
  }
  async function beginLogin(signal) {
    const data = await window.IFMusicNetwork.request('https://interface.music.163.com/api/login/qrcode/unikey', {signal, body:'type=3'});
    if (Number(data?.code) !== 200 || !data?.unikey) throw Error('NetEase did not return an authorization key.');
    return {url:`https://music.163.com/login?codekey=${encodeURIComponent(data.unikey)}`, key:String(data.unikey)};
  }
  async function pollLogin(key, signal) {
    const data = await window.IFMusicNetwork.request('https://interface.music.163.com/api/login/qrcode/client/login',
      {signal, body:`key=${encodeURIComponent(key)}&type=3`});
    const code = Number(data?.code);
    if (code === 803) {
      const raw = String(data.cookie || '');
      if (!raw.includes('MUSIC_U=')) throw Error('NetEase returned no sign-in cookie. Try again.');
      store().setSecret(secretKey, {cookie: raw});
      store().markConnected('netease', true);
      const name = await status(signal, true).catch(() => '');
      const saved = name.startsWith('Signed in ·') ? name.slice(12).trim() : '';
      if (saved) store().setSecret(secretKey, {nickname: saved});
      return name.startsWith('Signed in ·') ? name : 'Signed in.';
    }
    if (code === 801) return 'Waiting for you to open the authorization link.';
    if (code === 802) return 'Confirm authorization in NetEase Cloud Music, then check again.';
    throw Error('Authorization link expired. Start authorization again.');
  }
  async function status(signal, silent = false) {
    if (!signedIn()) {
      if (silent) return 'Not signed in';
      return 'Not signed in · use Direct sign-in below.';
    }
    try {
      const data = await weapi('nuser/account/get', {}, signal);
      return data?.profile?.nickname ? `Signed in · ${data.profile.nickname}` : 'Signed in';
    } catch (error) {
      if (error?.message?.includes('expired')) return 'Sign-in expired · sign in again.';
      throw error;
    }
  }
  function logout() {
    store().setSecret(secretKey, {cookie: '', nickname: ''});
    store().markConnected('netease', false);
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
    try { data = await weapi('song/lyric', {id:song.id}, signal); } catch { /* Lyrics are optional. */ }
    if (data?.nolyric || data?.uncollected) return {...window.IFMusicLyrics.parse(), source:'NetEase Cloud Music'};
    return {...window.IFMusicLyrics.parse(data?.lrc?.lyric, ''), source:'NetEase Cloud Music'};
  }
  window.IFMusicDirect = {signedIn, nickname, beginLogin, pollLogin, status, logout, search, stream, lyrics};
  // Backwards-compatible alias used by tests and older references.
  window.IFMusicNetEaseLocal = window.IFMusicDirect;
})();
