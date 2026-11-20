/* Long-press editing for the seven existing home slots; no app lifecycle changes. */
(() => {
  const home = document.querySelector('.phone-home');
  const grid = home.querySelector('.app-grid');
  const dock = home.querySelector('.dock');
  const done = home.querySelector('.app-layout-done');
  const status = home.querySelector('.app-layout-status');
  const buttons = [...home.querySelectorAll('.app[data-app]')];
  const defaultOrder = buttons.map(button => button.dataset.app);
  const gridSlots = Math.max(4, buttons.length - 4);
  const byId = new Map(buttons.map(button => [button.dataset.app, button]));
  const key = 'if.appOrder';
  let order = [...defaultOrder];
  let editing = false;
  let press, timer, ghost, target;
  let suppressClickUntil = 0;
  let noticeTimer;
  function announce(message, visible = false) {
    status.textContent = message;
    status.classList.toggle('home-layout-notice', visible);
    clearTimeout(noticeTimer);
    if (visible) noticeTimer = setTimeout(() => status.classList.remove('home-layout-notice'), 4500);
  }
  window.IFHomeLayoutNotice = announce;

  function apply() {
    order.forEach((id, index) => {
      const button = byId.get(id);
      if (index < gridSlots) grid.append(button);
      else dock.insertBefore(button, dock.querySelector('.dock-star-last'));
    });
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(saved) && new Set(saved).size === saved.length && saved.every(id => byId.has(id))) {
      const added = defaultOrder.filter(id => !saved.includes(id));
      order = [...saved.slice(0, Math.max(0, saved.length - 4)), ...added, ...saved.slice(-4)];
    }
  } catch { /* Keep the current home if storage is unavailable or malformed. */ }
  apply();

  function save() {
    try { localStorage.setItem(key, JSON.stringify(order)); announce('App positions saved on this device.'); }
    catch { announce('Positions changed for now. This browser could not save them.', true); }
  }
  function setEditing(value) {
    editing = value;
    home.classList.toggle('is-editing-apps', value);
    done.hidden = !value;
    status.textContent = value ? 'Drag apps to rearrange. Use arrow keys to move a focused app. Done exits.' : status.textContent;
    buttons.forEach(button => button.setAttribute('aria-description', value ? 'Use arrow keys to rearrange. Escape finishes.' : 'Long press to rearrange.'));
  }
  function resetDrag() {
    clearTimeout(timer);
    ghost?.remove();
    ghost = undefined;
    target?.classList.remove('app-drop-target');
    target = undefined;
    press?.button.classList.remove('app-drag-source');
    press = undefined;
  }
  function moveGhost(x, y) {
    ghost.style.left = `${x}px`;
    ghost.style.top = `${y}px`;
    target?.classList.remove('app-drop-target');
    target = undefined;
    let distance = Infinity;
    for (const button of buttons) {
      const rect = button.getBoundingClientRect();
      const next = Math.hypot(x - rect.left - rect.width / 2, y - rect.top - rect.height / 2);
      if (next < distance && next < 70) { distance = next; target = button; }
    }
    if (target !== press.button) target?.classList.add('app-drop-target');
  }
  function startDrag() {
    if (!press || home.classList.contains('is-app-open')) return;
    setEditing(true);
    press.button.setPointerCapture(press.pointerId);
    press.button.classList.add('app-drag-source');
    ghost = press.button.cloneNode(true);
    ghost.className = 'app app-drag-ghost';
    ghost.removeAttribute('data-app');
    ghost.removeAttribute('aria-description');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    const style = getComputedStyle(home);
    ghost.style.setProperty('--app-size', style.getPropertyValue('--app-size'));
    ghost.dataset.iconTheme = document.querySelector('.little-room').dataset.iconTheme;
    document.body.append(ghost);
    moveGhost(press.x, press.y);
  }
  function reorder(from, to) {
    if (from === to) return;
    const a = order.indexOf(from), b = order.indexOf(to);
    if ((a < gridSlots) !== (b < gridSlots)) [order[a], order[b]] = [order[b], order[a]];
    else { order.splice(a, 1); order.splice(b, 0, from); }
    apply(); save();
  }
  home.addEventListener('pointerdown', event => {
    const button = event.target.closest('.app[data-app]');
    if (!button || event.button !== 0 || home.classList.contains('is-app-open')) return;
    resetDrag();
    press = {button, x:event.clientX, y:event.clientY, pointerId:event.pointerId};
    if (editing) startDrag();
    else timer = setTimeout(startDrag, 480);
  });
  home.addEventListener('pointermove', event => {
    if (!press || press.pointerId !== event.pointerId) return;
    if (!ghost) {
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) resetDrag();
      return;
    }
    event.preventDefault();
    moveGhost(event.clientX, event.clientY);
  });
  home.addEventListener('pointerup', event => {
    if (!press || press.pointerId !== event.pointerId) return;
    if (ghost) {
      const source = press.button;
      if (target) reorder(source.dataset.app, target.dataset.app);
      suppressClickUntil = performance.now() + 350;
      source.focus({preventScroll:true});
    }
    resetDrag();
  });
  home.addEventListener('pointercancel', resetDrag);
  home.addEventListener('click', event => {
    if (event.target.closest('.app[data-app]') && (editing || performance.now() < suppressClickUntil)) {
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
  home.addEventListener('contextmenu', event => {
    if (event.target.closest('.app[data-app]')) { event.preventDefault(); setEditing(true); }
  });
  home.addEventListener('keydown', event => {
    const button = event.target.closest('.app[data-app]');
    if (event.key === 'Escape' && editing) {
      event.preventDefault(); event.stopPropagation(); suppressClickUntil = performance.now() + 350; resetDrag(); setEditing(false); return;
    }
    if (!button) return;
    if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
      event.preventDefault(); setEditing(true); return;
    }
    if (!editing || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const offset = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' ? -4 : 4;
    const index = order.indexOf(button.dataset.app);
    const destination = Math.max(0, Math.min(order.length - 1, index + offset));
    reorder(button.dataset.app, order[destination]);
    button.focus({preventScroll:true});
  });
  done.addEventListener('click', () => { resetDrag(); setEditing(false); buttons[0].focus({preventScroll:true}); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { resetDrag(); setEditing(false); } });
})();
