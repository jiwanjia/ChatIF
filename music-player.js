/* One playback backend survives navigation; stale song requests cannot take over. */
(() => {
  const audio = window.IFMusicPlayback?.audio || new Audio();
  audio.preload = 'metadata';
  let current = null, queue = [], lyrics = window.IFMusicLyrics.parse();
  let controller, revision = 0, loading = false, message = '', trial = null, playing = false;
  let mode = 'list';
  try { const saved = localStorage.getItem('if.music.mode.v1'); if (['list', 'one', 'shuffle'].includes(saved)) mode = saved; } catch {}
  const emit = type => window.dispatchEvent(new CustomEvent(type || 'if-music-change'));
  const snapshot = () => ({current, queue:[...queue], lyrics, loading, message, trial, mode,
    playing, position:audio.currentTime || 0, duration:Number.isFinite(audio.duration) ? audio.duration : current?.duration || 0});
  function setMode(value) {
    if (!['list', 'one', 'shuffle'].includes(value)) return;
    mode = value;
    try { localStorage.setItem('if.music.mode.v1', value); } catch {}
    emit();
  }
  async function select(song, songs = queue, skipUnavailable = true) {
    controller?.abort();
    const request = new AbortController();
    controller = request;
    const version = ++revision;
    audio.pause(); audio.removeAttribute('src'); audio.load();
    current = window.IFMusicStore.track(song);
    window.IFMusicWaveform?.clear();
    queue = (songs.length ? songs : [song]).map(window.IFMusicStore.track);
    lyrics = window.IFMusicLyrics.parse();
    loading = true; playing = false; trial = null; message = 'Loading song…'; emit();
    const lyricTask = window.IFMusicProviders.lyrics(current, request.signal).then(result => {
      if (version !== revision || request.signal.aborted) return;
      lyrics = result; emit();
    }).catch(error => {
      if (version !== revision || request.signal.aborted) return;
      lyrics = {...window.IFMusicLyrics.parse(), notice:'Lyrics could not be loaded.'}; emit();
    });
    try {
      const result = await window.IFMusicProviders.stream(current, request.signal);
      if (version !== revision || request.signal.aborted) return;
      trial = result.trial; audio.src = result.url;
      window.IFMusicWaveform?.load(result.url, {signal:request.signal, duration:current.duration});
      loading = false; message = trial ? 'Preview · platform access limit' : '';
      emit();
      await audio.play();
    } catch (error) {
      if (version !== revision || request.signal.aborted) return;
      loading = false;
      if (skipUnavailable && error.name !== 'NotAllowedError') {
        const index = queue.findIndex(item => window.IFMusicStore.identity(item) === window.IFMusicStore.identity(current || {}));
        const next = queue.slice(index + 1).find(item => item.playable !== false);
        if (next) { message = 'This song cannot be played here. Moving on…'; emit(); return select(next, queue, true); }
      }
      message = error.name === 'NotAllowedError' ? 'Tap Play to start listening.' : error.message || 'This song could not be played.';
      emit();
    }
    await lyricTask;
  }
  async function toggle() {
    if (!current) return;
    if (loading) {
      controller?.abort(); revision++; audio.pause(); loading = false; message = 'Loading stopped. Tap Play to try again.'; emit(); return;
    }
    if (!audio.paused) { audio.pause(); return; }
    if (!audio.getAttribute('src')) { await select(current,queue); return; }
    try { await audio.play(); }
    catch { message = 'Playback failed. Select the song again to refresh its stream.'; emit(); }
  }
  function step(direction) {
    if (!queue.length) return;
    const index = queue.findIndex(song => window.IFMusicStore.identity(song) === window.IFMusicStore.identity(current || {}));
    if (mode === 'shuffle' && queue.length > 1) {
      const next = (index + 1 + Math.floor(Math.random() * (queue.length - 1))) % queue.length;
      return select(queue[next],queue);
    }
    let next = index + direction;
    if (next < 0) next = queue.length - 1;
    if (next >= queue.length) next = 0;
    return select(queue[next],queue);
  }
  function seek(seconds) {
    if (!audio.getAttribute('src') || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.max(0,Math.min(audio.duration,Number(seconds) || 0));
    emit('if-music-time');
  }
  audio.addEventListener('playing', () => { playing = true; message = trial ? 'Preview · platform access limit' : ''; emit(); });
  for (const type of ['pause','waiting','ended']) audio.addEventListener(type, () => { playing = false; emit(); });
  for (const type of ['timeupdate','durationchange']) audio.addEventListener(type, () => emit('if-music-time'));
  audio.addEventListener('error', () => {
    playing = false;
    if (audio.getAttribute('src') && current) {
      const index = queue.findIndex(item => window.IFMusicStore.identity(item) === window.IFMusicStore.identity(current || {}));
      const next = queue.slice(index + 1).find(item => item.playable !== false);
      if (next) { message = 'Audio unavailable. Moving to the next playable song…'; emit(); select(next, queue, true); return; }
    }
    message = 'Audio unavailable. Select the song again, or check this platform’s permissions.';
    emit();
  });
  audio.addEventListener('ended', () => {
    if (mode === 'one' && current) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }
    step(1);
  });
  window.IFMusicPlayer = {snapshot, select, toggle, step, seek, setMode};
})();
