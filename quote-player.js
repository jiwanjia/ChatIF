/* Favorite words use the existing player space; no audio or network requests. */
(() => {
  const lines = [
    'Love is the only thing',
    'that we can carry with us when we go,',
    'and it makes the end so easy.',
    '--L.M.A',
    '自由就是活在有你的世界里--TLZY'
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

  function showNext() {
    previous.textContent = current.textContent;
    index = (index + 1) % lines.length;
    current.textContent = lines[index];
    player.querySelector('.music-controls span:last-child').textContent = `${index + 1} / ${lines.length}`;
    player.querySelector('.music-progress i').style.width = `${(index + 1) / lines.length * 100}%`;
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
    const visible = !document.hidden && room.dataset.phase === 'open' && !home.classList.contains('is-app-open');
    if (playing && visible) timer = setTimeout(() => { showNext(); schedule(); }, 4200);
  }

  button.addEventListener('click', () => {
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
  const observer = new MutationObserver(schedule);
  observer.observe(room, { attributes: true, attributeFilter: ['data-phase'] });
  observer.observe(home, { attributes: true, attributeFilter: ['class'] });
})();
