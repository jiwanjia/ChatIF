/* Parse lyric timing without inventing timestamps for plain text. */
(() => {
  function parse(synced = '', plain = '', instrumental = false) {
    if (instrumental) return {kind:'instrumental', lines:[], text:''};
    const lines = [];
    const offset = Number(String(synced).match(/\[offset:([+-]?\d+)\]/i)?.[1] || 0) / 1000;
    for (const line of String(synced).slice(0,200000).split(/\r?\n/)) {
      const stamps = [...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
      const text = line.replace(/\[[^\]]*\]/g, '').trim().slice(0,1000);
      for (const stamp of stamps) {
        const seconds = Number(stamp[1]) * 60 + Number(stamp[2]) + Number('0.' + (stamp[3] || '0')) + offset;
        if (Number(stamp[2]) < 60) lines.push({time:Math.max(0,seconds), text});
      }
    }
    lines.sort((a,b) => a.time - b.time);
    if (lines.some(line => line.text)) return {kind:'synced', lines:lines.slice(0,5000), text:''};
    const text = String(plain || synced).replace(/\[[^\]]*\]/g,'').trim().slice(0,100000);
    return {kind:text ? 'plain':'missing', lines:[], text};
  }
  async function lookup(song, signal) {
    const params = new URLSearchParams({track_name:song.title, artist_name:song.artist});
    if (song.album) params.set('album_name',song.album);
    if (song.duration) params.set('duration',String(Math.round(song.duration)));
    const result = await window.IFMusicNetwork.request(`https://lrclib.net/api/get?${params}`, {signal});
    return result ? {...parse(result.syncedLyrics, result.plainLyrics, result.instrumental), source:'LRCLIB'}
      : {...parse(), source:'LRCLIB'};
  }
  function indexAt(lyrics, seconds) {
    let index = -1;
    for (let i = 0; i < lyrics.lines.length && lyrics.lines[i].time <= seconds; i++) index = i;
    return index;
  }
  function recent(lyrics, seconds) {
    return lyrics.lines.slice(0,indexAt(lyrics,seconds)+1).filter(line => line.text).slice(-5).map(line => line.text);
  }
  window.IFMusicLyrics = {parse, lookup, indexAt, recent};
})();
