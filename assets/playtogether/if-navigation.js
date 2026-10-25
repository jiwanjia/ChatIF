/* Only the two existing rooms are included in the IF offline edition. */
window.ParkNavigation = (() => {
  function show(name, focus = true) {
    const selected = name === 'bedroom' ? 'bedroom' : 'home';
    document.querySelector('#living-room-view').hidden = selected !== 'home';
    document.querySelector('#bedroom-view').hidden = selected !== 'bedroom';
    history.replaceState(null, '', `#${selected}`);
    document.dispatchEvent(new CustomEvent('park-view-change', { detail: selected }));
    if (focus) document.querySelector(selected === 'home' ? '#room-floor' : '#bedroom-back').focus({ preventScroll: true });
  }
  document.addEventListener('DOMContentLoaded', () => show(location.hash.slice(1), false));
  document.querySelector('#room-enter-bedroom').addEventListener('click', () => show('bedroom'));
  document.querySelector('#bedroom-back').addEventListener('click', () => show('home'));
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  return { show };
})();
