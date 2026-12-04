/* Android owns playback; this narrow audio interface preserves the existing provider/queue code. */
(() => {
  if (!window.IFAndroidMusicPlayback) return;
  const listeners = new Map();
  let revision = 0;
  let source = '';
  let paused = true;
  let position = 0;
  let duration = 0;
  function emit(type) { for (const listener of listeners.get(type) || []) listener(); }
  function load(url = '') {
    const song = window.IFMusicPlayer?.snapshot().current;
    window.IFAndroidMusicPlayback.load(JSON.stringify({revision, url,
      title: song?.title || 'Loading IF music', artist: song?.artist || ''}));
  }
  function command(action, seconds = 0) { window.IFAndroidMusicPlayback.command(revision, action, seconds); }
  function receive(value) {
    if (!value || value.revision !== revision || !['waiting', 'playing', 'pause', 'ended', 'timeupdate', 'durationchange', 'error', 'stopped'].includes(value.type)) return;
    paused = !value.playing;
    position = Number.isFinite(value.position) ? Math.max(0, value.position) : position;
    duration = Number.isFinite(value.duration) ? Math.max(0, value.duration) : duration;
    if (value.type === 'error') source = '';
    if (value.type === 'stopped') {
      source = '';
      emit('pause');
    } else emit(value.type);
  }
  const audio = {
    get paused() { return paused; },
    get duration() { return duration || NaN; },
    get currentTime() { return position; },
    set currentTime(value) {
      if (!Number.isFinite(value)) return;
      command('seek', Math.max(0, Math.min(duration || value, value)));
    },
    set src(value) { source = value; load(value); },
    getAttribute: name => name === 'src' ? source : null,
    removeAttribute(name) { if (name === 'src') source = ''; },
    load() {
      revision++;
      paused = true;
      position = 0;
      duration = 0;
      load();
    },
    play() { command('play'); return Promise.resolve(); },
    pause() { command('pause'); paused = true; emit('pause'); },
    addEventListener(type, callback) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(callback);
    }
  };
  window.IFMusicPlayback = {audio, receive};
})();
