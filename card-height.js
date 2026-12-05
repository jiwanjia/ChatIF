/* Resize the companion card in whole app-row steps without covering the player. */
(() => {
  const card = document.querySelector('.companion-card');
  const handle = card.querySelector('.card-resize-handle');
  const content = document.querySelector('.home-content');
  const appGrid = document.querySelector('.app-grid');
  const announce = window.IFHomeLayoutNotice;
  const key = 'if.cardRows';
  let rows = 0, base = 0, step = 0, maximum = 0, available = [0], drag;
  try { const saved = JSON.parse(localStorage.getItem(key)); if (Number.isInteger(saved) && Math.abs(saved) <= 3) rows = saved; } catch { /* Keep the default height. */ }

  function display(value) {
    const effective = available.includes(value) ? value : 0;
    const height = Math.min(maximum, base + effective * step);
    card.style.height = `${height}px`;
    card.style.setProperty('--card-height', `${height}px`);
    card.classList.toggle('is-compact-card', height < 190);
    handle.setAttribute('aria-valuenow', String(effective));
    handle.setAttribute('aria-valuetext', `${Math.round(height)} pixels. One app row per step, up to the available edge.`);
  }
  function measure() {
    if (card.hidden || card.closest('.phone-home').classList.contains('is-app-open')) return;
    card.style.removeProperty('height');
    card.classList.remove('is-compact-card');
    const naturalHeight = card.offsetHeight;
    step = document.querySelector('.dock .app-icon').offsetHeight + 24;
    const appSize = document.querySelector('.dock .app-icon').offsetHeight;
    const twoRows = 2 * (appSize + 23) + 9;
    const reservedGrid = Math.max(appGrid.offsetHeight, twoRows);
    const viewport = appGrid.closest('.home-page-viewport');
    const gridStyle = getComputedStyle(appGrid);
    const margins = parseFloat(gridStyle.marginTop) + parseFloat(gridStyle.marginBottom);
    const max = viewport.clientHeight - reservedGrid - margins - 8;
    maximum = Math.max(96, max);
    base = Math.max(96, Math.min(naturalHeight - 24, maximum));
    const min = Math.min(base, 125);
    available = [0];
    for (let index = -3; index <= 3; index++) {
      const height = base + index * step;
      if (index !== 0 && height >= min && height <= max) available.push(index);
    }
    const lastStep = Math.max(...available);
    if (lastStep < 3 && maximum > base + lastStep * step + 1) available.push(lastStep + 1);
    available.sort((a,b) => a-b);
    handle.setAttribute('aria-valuemin', String(available[0]));
    handle.setAttribute('aria-valuemax', String(available.at(-1)));
    display(rows);
  }
  function commit(value) {
    if (!available.includes(value)) return;
    rows = value; display(rows);
    try { localStorage.setItem(key, JSON.stringify(rows)); announce('Card height saved on this device.'); }
    catch { announce('Card height changed for now. This browser could not save it.', true); }
  }
  handle.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    const current = Number(handle.getAttribute('aria-valuenow'));
    drag = {y:event.clientY, initial:current, next:current};
    handle.setPointerCapture(event.pointerId);
    if (available.length === 1) announce('This screen already uses the available height. The lyric space stays clear.', true);
  });
  handle.addEventListener('pointermove', event => {
    if (!drag) return;
    const wanted = drag.initial + Math.round((event.clientY - drag.y) / step);
    drag.next = Math.max(available[0], Math.min(available.at(-1), wanted));
    display(drag.next);
  });
  handle.addEventListener('pointerup', () => { if (drag) commit(drag.next); drag = undefined; });
  handle.addEventListener('pointercancel', () => { drag = undefined; display(rows); });
  handle.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drag) { event.preventDefault(); event.stopPropagation(); drag = undefined; display(rows); return; }
    if (!['ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const current = Number(handle.getAttribute('aria-valuenow'));
    const next = event.key === 'Home' ? available[0] : event.key === 'End' ? available.at(-1) : current + (event.key === 'ArrowUp' ? 1 : -1);
    commit(next);
  });
  window.addEventListener('resize', measure);
  document.addEventListener('if-home-layout-change', measure);
  new ResizeObserver(measure).observe(content);
  new MutationObserver(() => requestAnimationFrame(measure)).observe(card.closest('.phone-home'), {attributes:true, attributeFilter:['class']});
  measure();
})();
