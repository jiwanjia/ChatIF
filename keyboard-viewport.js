/* Some mobile browsers resize only the visual viewport when the keyboard opens. */
(() => {
  const statusBar = document.querySelector('.phone-home > .status-bar');
  const alignHeader = () => statusBar?.parentElement.style.setProperty('--chat-status-bottom', `${statusBar.offsetTop + statusBar.offsetHeight}px`);
  if (statusBar) new ResizeObserver(alignHeader).observe(statusBar);
  alignHeader();
  const viewport = window.visualViewport;
  if (!viewport) return;
  let frame;
  let restingHeight = window.innerHeight;
  function reveal(focused) {
    if (!focused?.isConnected || document.activeElement !== focused) return;
    // scrollIntoView alone targets the layout viewport on affected WebViews.
    for (let parent = focused.parentElement; parent; parent = parent.parentElement) {
      if (!/auto|scroll/.test(getComputedStyle(parent).overflowY)) continue;
      const box = parent.getBoundingClientRect();
      const input = focused.getBoundingClientRect();
      const bottom = Math.min(box.bottom, viewport.offsetTop + viewport.height) - 12;
      const top = Math.max(box.top, viewport.offsetTop) + 8;
      if (input.bottom > bottom) parent.scrollTop += input.bottom - bottom;
      else if (input.top < top) parent.scrollTop -= top - input.top;
    }
  }
  function update() {
    frame = undefined;
    const focused = document.activeElement;
    const editing = focused?.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,[contenteditable=true]');
    if (!editing) restingHeight = window.innerHeight;
    const covered = editing && viewport.scale === 1 && Math.max(window.innerHeight,restingHeight) - viewport.height > 100;
    document.documentElement.dataset.keyboard = String(!!covered);
    document.documentElement.style.setProperty('--if-visible-height', `${viewport.height}px`);
    document.documentElement.style.setProperty('--if-visible-top', `${viewport.offsetTop}px`);
    if (editing) requestAnimationFrame(() => reveal(focused));
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  viewport.addEventListener('resize',schedule);
  viewport.addEventListener('scroll',schedule);
  window.addEventListener('resize',schedule);
  document.addEventListener('focusin',schedule);
  document.addEventListener('focusout',schedule);
})();
