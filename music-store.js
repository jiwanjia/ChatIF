/* Music metadata only: audio URLs and credentials never enter playlists. */
(() => {
  const storageKey = 'if.music.v1';
  const providers = ['audius', 'netease'];
  function read() {
    const raw = localStorage.getItem(storageKey);
    const saved = raw ? JSON.parse(raw) : {};
    return {connections: saved.connections || {}, playlists: saved.playlists || [], shared: saved.shared || {}, deviceId: saved.deviceId || crypto.randomUUID().replaceAll('-', '')};
  }
  function change(update) {
    const state = read();
    const result = update(state);
    localStorage.setItem(storageKey, JSON.stringify(state));
    return result;
  }
  function safeUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || url.username || url.password) return '';
      return url.href;
    } catch { return ''; }
  }
  function track(value) {
    if (!providers.includes(value?.provider) || !['string','number'].includes(typeof value.id) || !/^[a-z\d_-]{1,128}$/i.test(value.id)) throw Error('Invalid music source or song ID.');
    return {provider: value.provider, id: String(value.id), title: String(value.title || 'Untitled').slice(0, 300),
      artist: String(value.artist || '').slice(0, 300), album: String(value.album || '').slice(0, 300),
      cover: safeUrl(value.cover), duration: Math.max(0, Math.min(86400, Number(value.duration) || 0)),
      playable: value.playable !== false};
  }
  const identity = song => `${song.provider}:${song.id}`;
  function secret(provider) {
    try { return JSON.parse(window.IFCredentials.get('music', provider) || '{}'); }
    catch { throw Error('Music credential storage is unavailable or could not be read. Saved data was not cleared.'); }
  }
  function neteaseAccess() {
    const connection = read().connections.netease;
    const credentials = secret('netease');
    return {
      appId: connection?.appId || '',
      privateKey: credentials.privateKey || '',
      appSecret: credentials.appSecret || '',
      device: connection?.device,
      source: credentials.privateKey ? 'saved' : 'none'
    };
  }
  function saveConnection(provider, metadata, credentials) {
    if (!providers.includes(provider)) throw Error('Unknown music provider.');
    const before = window.IFCredentials.get('music', provider);
    const old = secret(provider);
    const reset = provider === 'netease' && (old.privateKey !== credentials.privateKey || read().connections.netease?.appId !== metadata.appId
      || JSON.stringify(read().connections.netease?.device) !== JSON.stringify(metadata.device));
    const next = {...old, ...credentials};
    if (reset) { delete next.accessToken; delete next.anonymousToken; delete next.refreshToken; }
    window.IFCredentials.set('music', provider, JSON.stringify(next));
    try {
      change(state => {
        state.connections[provider] = provider === 'audius' ? {name:'Audius', connected:false}
          : {...state.connections.netease, name:'NetEase Cloud Music', appId:String(metadata.appId).trim(), device:metadata.device, connected:false, openapiConnected:false};
      });
    } catch {
      window.IFCredentials.set('music', provider, before);
      throw Error('Could not save music settings. Previous connection kept.');
    }
  }
  function setSecret(provider, update) {
    window.IFCredentials.set('music', provider, JSON.stringify({...secret(provider), ...update}));
  }
  function neteaseMode() {
    const selected = read().connections.netease?.mode;
    if (selected === 'direct' || selected === 'openapi') return selected;
    if (/(?:^|;\s*)MUSIC_U=[^;]+/.test(String(secret('netease-local').cookie || ''))) return 'direct';
    return neteaseAccess().source === 'saved' ? 'openapi' : 'direct';
  }
  function updateNeteaseConnection(mode, {select = false, connected} = {}) {
    if (!['direct','openapi'].includes(mode)) throw Error('Choose Direct or OpenAPI.');
    try {
      change(state => {
        const connection = state.connections.netease || {name:'NetEase Cloud Music'};
        if (select) connection.mode = mode;
        if (typeof connected === 'boolean') connection[mode + 'Connected'] = connected;
        state.connections.netease = connection;
      });
    } catch {
      throw Error('Could not save the NetEase connection state. Previous settings and credentials are kept.');
    }
    window.dispatchEvent(new CustomEvent('if-music-connection-change'));
  }
  function create(name) {
    name = String(name || '').trim().slice(0, 80);
    if (!name) throw Error('Name your playlist.');
    return change(state => {
      if (state.playlists.length >= 100) throw Error('Keep up to 100 playlists on this device.');
      const list = {id:crypto.randomUUID(), name, tracks:[]};
      state.playlists.push(list);
      return list.id;
    });
  }
  function rename(id, name) {
    name = String(name || '').trim().slice(0, 80);
    if (!name) throw Error('Name your playlist.');
    change(state => {
      const list = state.playlists.find(list => list.id === id);
      if (!list) throw Error('Choose a playlist first.');
      list.name = name;
    });
  }
  function destroy(id) {
    change(state => {
      const index = state.playlists.findIndex(list => list.id === id);
      if (index < 0) throw Error('Choose a playlist first.');
      state.playlists.splice(index, 1);
    });
  }
  function add(id, songs) {
    const safe = songs.map(track);
    change(state => {
      const list = state.playlists.find(list => list.id === id);
      if (!list) throw Error('Choose a playlist first.');
      const seen = new Set(list.tracks.map(identity));
      for (const song of safe) if (!seen.has(identity(song))) { list.tracks.push(song); seen.add(identity(song)); }
      if (list.tracks.length > 1000) throw Error('Keep up to 1,000 songs in a playlist.');
    });
  }
  function remove(id, song) {
    change(state => {
      const list = state.playlists.find(list => list.id === id);
      if (!list) throw Error('Playlist unavailable.');
      list.tracks = list.tracks.filter(item => identity(item) !== identity(song));
    });
  }
  function exportPlaylist(id) {
    const list = read().playlists.find(list => list.id === id);
    if (!list) throw Error('Choose a playlist first.');
    return {format:'if-music-playlist', version:1, name:list.name, tracks:list.tracks.map(track)};
  }
  function importPlaylist(value) {
    if (value?.format !== 'if-music-playlist' || value.version !== 1 || !Array.isArray(value.tracks) || value.tracks.length > 1000) throw Error('Choose an IF playlist JSON with up to 1,000 songs.');
    const tracks = value.tracks.map(track);
    const name = String(value.name || 'Imported playlist').trim().slice(0,80) || 'Imported playlist';
    return change(state => {
      if (state.playlists.length >= 100) throw Error('Keep up to 100 playlists on this device.');
      const id = crypto.randomUUID();
      state.playlists.push({id, name, tracks:[...new Map(tracks.map(song => [identity(song), song])).values()]});
      return id;
    });
  }
  window.IFMusicStore = {read, track, identity, safeUrl, secret, setSecret, saveConnection, neteaseAccess, neteaseMode, updateNeteaseConnection, create, rename, destroy, add, remove, exportPlaylist, importPlaylist,
    markConnected(provider, connected) { change(state => { if (state.connections[provider]) state.connections[provider].connected = connected; }); },
    deviceId() { return change(state => state.deviceId); }};
})();
