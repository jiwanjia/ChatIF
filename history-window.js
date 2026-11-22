/* Render a bounded part of history without changing original message indices. */
(() => {
  const windows = new Map();
  const pageSize = 20;
  function range(id, length) {
    const saved = windows.get(id);
    if (!saved) return {start: Math.max(0, length - pageSize), end: length};
    const end = saved.latest ? length : Math.min(saved.end, length);
    return {start: Math.max(0, Math.min(saved.start, end)), end};
  }
  function earlier(id, length, boundaries = []) {
    const current = range(id, length);
    const floor = Math.max(0, ...boundaries.filter(count => count < current.start));
    windows.set(id, {start: Math.max(floor, current.start - pageSize), end: current.end, latest: current.end === length});
  }
  function reveal(id, length, index) {
    if (!Number.isInteger(index) || index < 0 || index >= length) return false;
    const end = Math.min(length, index + 11);
    windows.set(id, {start: Math.max(0, index - 9), end, latest: end === length});
    return true;
  }
  let dispose = () => {};
  // Keep a wheel sequence across page renders, including short, non-scrolling pages.
  let lastWheel = -Infinity, wheelAtTop = false, wheelDistance = 0, wheelHandled = false;
  function bind(root, onEarlier) {
    dispose();
    const scroller = root.querySelector('.chat-message-scroll');
    if (!scroller || !root.querySelector('[data-history-earlier]')) return;
    const controller = new AbortController();
    const listen = (name, handler, options = {}) => scroller.addEventListener(name, handler, {...options, signal: controller.signal});
    let touch;
    listen('touchstart', event => { touch = {y: event.touches[0].clientY, atTop: scroller.scrollTop <= 1}; }, {passive: true});
    listen('touchend', event => {
      if (touch?.atTop && event.changedTouches[0].clientY - touch.y > 45 && scroller.scrollTop <= 1) onEarlier();
      touch = undefined;
    }, {passive: true});
    listen('touchcancel', () => { touch = undefined; }, {passive: true});
    listen('pointerdown', event => { if (event.pointerType === 'pen') touch = {y: event.clientY, atTop: scroller.scrollTop <= 1}; });
    listen('pointerup', event => {
      if (event.pointerType === 'pen') {
        if (touch?.atTop && event.clientY - touch.y > 45 && scroller.scrollTop <= 1) onEarlier();
        touch = undefined;
      }
    });
    listen('pointercancel', event => { if (event.pointerType === 'pen') touch = undefined; });
    listen('wheel', event => {
      const now = performance.now();
      if (now - lastWheel > 220) { wheelAtTop = scroller.scrollTop <= 1; wheelDistance = 0; wheelHandled = false; }
      lastWheel = now;
      if (!wheelAtTop || wheelHandled || event.deltaY >= 0) return;
      wheelDistance -= event.deltaY;
      if (wheelDistance >= 40) { event.preventDefault(); wheelHandled = true; onEarlier(); }
    }, {passive: false});
    dispose = () => controller.abort();
  }
  window.IFHistoryWindow = {range, earlier, reveal, bind, close: () => dispose(), reset: id => windows.delete(id)};
})();
