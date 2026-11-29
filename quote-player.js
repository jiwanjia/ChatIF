/* Favorite words use the existing player space; no audio or network requests. */
(() => {
  const lines = [
    'Love is the only thing',
    'that we can carry with us when we go,',
    'and it makes the end so easy.',
    '--L.M.A'
  ];
  const button = document.querySelector('.music-toggle');
  const player = document.querySelector('.music-widget');
  const previous = document.querySelector('.quote-previous');
  const current = document.querySelector('.quote-current');
  const home = document.querySelector('.phone-home');
  const room = document.querySelector('.little-room');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false;
  let index = -1;
  let timer;
  let waveformLevels;

  function showWaveform(state) {
    const progress = player.querySelector('.music-progress');
    const waveform = progress.querySelector('.music-waveform');
    const levels = window.IFMusicWaveform?.snapshot().levels;
    progress.classList.toggle('has-waveform', !!levels);
    progress.setAttribute('aria-label', levels ? 'Song waveform and playback progress' : 'Playback progress');
    progress.title = levels ? 'Whole-song waveform' : 'Playback progress';
    if (levels !== waveformLevels) {
      waveformLevels = levels;
      waveform.replaceChildren(...(levels || []).map(level => {
        const bar = document.createElement('b');
        bar.style.height = `${2 + level * 16}px`;
        return bar;
      }));
    }
    const position = state.duration ? Math.max(0,Math.min(1,state.position / state.duration)) : 0;
    [...waveform.children].forEach((bar,index) => {
      bar.style.setProperty('--heard', `${Math.max(0,Math.min(1,position * levels.length - index)) * 100}%`);
    });
  }

  function showNext() {
    previous.textContent = current.textContent;
    index = (index + 1) % lines.length;
    current.textContent = lines[index];
    player.querySelector('.music-controls span:last-child').textContent = `${index + 1} / ${lines.length}`;
    player.querySelector('.music-progress-fill').style.width = `${(index + 1) / lines.length * 100}%`;
    for (const line of [previous, current]) {
      line.getAnimations().forEach(animation => animation.cancel());
      if (!reducedMotion.matches) {
        const opacity = line === previous ? .38 : 1;
        line.animate([{ transform: 'translateY(100%)', opacity: 0 },
          { transform: 'translateY(0)', opacity }], { duration: 550, easing: 'ease-out' });
      }
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (window.IFMusicPlayer?.snapshot().current) return;
    const visible = !document.hidden && room.dataset.phase === 'open' && !home.classList.contains('is-app-open');
    if (playing && visible) timer = setTimeout(() => { showNext(); schedule(); }, 4200);
  }

  button.addEventListener('click', () => {
    if (window.IFMusicPlayer?.snapshot().current) { window.IFMusicPlayer.toggle(); return; }
    playing = !playing;
    if (playing && index < 0) showNext();
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? 'Pause quotes' : 'Play quotes');
    button.textContent = playing ? 'Ⅱ' : '▷';
    player.classList.toggle('is-playing', playing);
    player.querySelector('.music-state').textContent = playing ? 'Words, softly playing' : 'Favorite words';
    if (!playing) [previous, current].forEach(line => line.getAnimations().forEach(animation => animation.finish()));
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  function showMusic() {
    const state = window.IFMusicPlayer.snapshot();
    if (!state.current) return;
    clearTimeout(timer); playing = false;
    player.classList.toggle('is-playing',state.playing);
    button.setAttribute('aria-label',state.loading ? 'Stop loading song' : state.playing ? 'Pause music' : 'Play music');
    button.setAttribute('aria-pressed',String(state.playing));
    button.textContent = state.playing ? 'Ⅱ' : '▷';
    player.querySelector('.music-name').textContent = state.current.title;
    player.querySelector('.music-state').textContent = state.message || state.current.artist;
    player.querySelector('.music-controls span:first-child').textContent = state.current.provider;
    player.querySelector('.music-controls span:last-child').textContent = `${Math.floor(state.position / 60)}:${String(Math.floor(state.position % 60)).padStart(2,'0')}`;
    player.querySelector('.music-progress-fill').style.width = `${state.duration ? Math.min(100,state.position / state.duration * 100) : 0}%`;
    showWaveform(state);
    const image = player.querySelector('[data-music-cover]');
    const cover = state.current.cover;
    if (image.getAttribute('src') !== cover) { image.hidden = !cover; if (cover) image.src = cover; else image.removeAttribute('src'); }
    const recent = window.IFMusicLyrics.recent(state.lyrics,state.position);
    previous.textContent = recent.at(-2) || '';
    current.textContent = recent.at(-1) || (state.lyrics.kind === 'plain' ? 'Lyrics available in Music' : state.lyrics.kind === 'instrumental' ? 'Instrumental' : '');
  }
  player.querySelector('[data-music-cover]').addEventListener('error', event => { event.target.hidden = true; });
  window.addEventListener('if-music-change',showMusic);
  window.addEventListener('if-music-time',showMusic);
  window.addEventListener('if-music-waveform',showMusic);
  const observer = new MutationObserver(schedule);
  observer.observe(room, { attributes: true, attributeFilter: ['data-phase'] });
  observer.observe(home, { attributes: true, attributeFilter: ['class'] });
})();
