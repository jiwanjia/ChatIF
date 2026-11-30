/* Provider responses become the same small track format consumed by IF. */
(() => {
  const store = () => window.IFMusicStore;
  /* Saved official credentials choose the NetEase OpenAPI; without them the app uses device-local direct mode. */
  const direct = () => { try { return store().neteaseAccess().source === 'none'; } catch { return false; } };
  async function audius(path, signal, query = {}) {
    const key = store().secret('audius').apiKey;
    if (!key) throw Error('Save your Audius API key first.');
    const params = new URLSearchParams(query);
    const result = await window.IFMusicNetwork.request(`https://api.audius.co/v1${path}?${params}`, {signal, headers:{'x-api-key':key}});
    if (!result || result.error) throw Error('Audius rejected the request. Check your API key and access.');
    return result.data;
  }
  async function check(provider, signal) {
    if (provider === 'netease') {
      if (direct()) {
        const message = await window.IFMusicDirect.status(signal);
        if (window.IFMusicDirect.signedIn()) store().markConnected(provider, true);
        return message;
      }
      const message = await window.IFMusicNetEase.check(signal);
      store().markConnected(provider, true);
      return message;
    }
    await audius('/tracks/trending',signal,{limit:1});
    store().markConnected(provider,true);
    return 'Connected · Audius';
  }
  async function search(provider, query, signal, offset = 0) {
    if (provider === 'netease') return direct() ? window.IFMusicDirect.search(query, signal, offset) : window.IFMusicNetEase.search(query, signal, offset);
    const data = await audius('/tracks/search',signal,{query,limit:20,offset});
    return (data || []).map(song => store().track({provider:'audius', id:song.id, title:song.title, artist:song.user?.name,
      cover:song.artwork?.['480x480'] || song.artwork?.['150x150'], duration:song.duration,
      playable:song.is_streamable !== false && song.is_stream_gated !== true && song.access?.stream !== false}));
  }
  async function stream(song, signal) {
    if (!song.playable) throw Error('This song is not available for playback.');
    if (song.provider === 'netease') return direct() ? window.IFMusicDirect.stream(song,signal) : window.IFMusicNetEase.stream(song,signal);
    // Audio elements cannot attach request headers; Audius supports api_key in the stream URL.
    const key = store().secret('audius').apiKey;
    if (!key) throw Error('Save your Audius API key first.');
    const data = await audius(`/tracks/${encodeURIComponent(song.id)}`,signal);
    if (data?.is_streamable === false || data?.is_stream_gated || data?.access?.stream === false) throw Error('This Audius track is restricted or unavailable.');
    return {url:`https://api.audius.co/v1/tracks/${encodeURIComponent(song.id)}/stream?api_key=${encodeURIComponent(key)}`,trial:null};
  }
  async function lyrics(song, signal) {
    if (song.provider === 'netease') {
      const result = direct() ? await window.IFMusicDirect.lyrics(song,signal) : await window.IFMusicNetEase.lyrics(song,signal);
      if (result.kind !== 'missing') return result;
    }
    return window.IFMusicLyrics.lookup(song,signal);
  }
  window.IFMusicProviders = {check, search, stream, lyrics, direct};
})();
