/* Long-press, empty-slot placement and edge paging over one saved home layout. */
(() => {
  const home = document.querySelector('.phone-home');
  const grid = home.querySelector('.app-grid');
  const dock = home.querySelector('.dock');
  const done = home.querySelector('.app-layout-done');
  const status = home.querySelector('.app-layout-status');
  const allButtons = [...home.querySelectorAll('.app[data-app]')];
  const buttons = allButtons.filter(button => window.IFEdition.personal || button.dataset.app !== 'playtogether');
  const byId = new Map(buttons.map(button => [button.dataset.app, button]));
  const stash = document.createElement('div');
  stash.hidden = true;
  home.append(stash);
  const pages = document.createElement('nav');
  pages.className = 'home-pages';
  pages.setAttribute('aria-label', 'App pages');
  const area = document.createElement('div');
  area.className = 'home-page-area';
  const card = home.querySelector('.companion-card');
  card.before(area);
  const viewport = document.createElement('div');
  viewport.className = 'home-page-viewport';
  const panel = document.createElement('div');
  panel.className = 'home-page-panel';
  panel.append(card, grid);
  area.append(viewport, pages);
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  const layout = window.IFAppLayoutState.create([...byId.keys()], read('if.appLayout.v2'), read('if.appOrder'), read('if.dockCount'));
  let page = 0;
  let pageSize = window.innerHeight <= 680 ? 4 : 8;
  let secondarySize = 8;
  let editing = false;
  let press, pressTimer, ghost, target, pageTimer, pendingPage;
  let suppressClickUntil = 0;
  let noticeTimer;
  let pager;
  function announce(message, visible = false) {
    status.textContent = message;
    status.classList.toggle('home-layout-notice', visible);
    clearTimeout(noticeTimer);
    if (visible) noticeTimer = setTimeout(() => status.classList.remove('home-layout-notice'), 4500);
  }
  window.IFHomeLayoutNotice = announce;
  function laterSize() {
    return secondarySize;
  }
  const startFor = index => index === 0 ? 0 : pageSize + (index - 1) * laterSize();
  const sizeFor = index => index === 0 ? pageSize : laterSize();
  const pageFor = index => index < pageSize ? 0 : 1 + Math.floor((index - pageSize) / laterSize());
  function pageCount() {
    return Math.max(2, 1 + Math.ceil(Math.max(0,layout.snapshot().slots.length - pageSize) / laterSize()));
  }
  function fillGrid(container, pageIndex, preview = false) {
    const state = layout.snapshot();
    container.replaceChildren();
    let occupiedRows = 0;
    for (let index = 0; index < sizeFor(pageIndex); index++) {
      const position = startFor(pageIndex) + index;
      const id = state.slots[position];
      const slot = document.createElement('div');
      slot.className = 'app-slot';
      slot.dataset.appSlot = position;
      slot.style.gridColumn = index % 4 + 1;
      slot.style.gridRow = Math.floor(index / 4) + 1;
      slot.hidden = !editing && !id;
      if (id) { slot.append(preview ? byId.get(id).cloneNode(true) : byId.get(id)); occupiedRows = Math.floor(index / 4) + 1; }
      container.append(slot);
    }
    container.style.setProperty('--home-app-rows', editing ? sizeFor(pageIndex) / 4 : occupiedRows);
  }
  function previewPage(index) {
    const preview = panel.cloneNode(false);
    preview.classList.add('home-page-preview');
    const previewCard = card.cloneNode(true);
    previewCard.hidden = index !== 0;
    const previewGrid = grid.cloneNode(false);
    fillGrid(previewGrid, index, true);
    preview.append(previewCard, previewGrid);
    return preview;
  }
  function render() {
    pager?.cancel();
    const row = (home.querySelector('.dock .app-icon')?.offsetHeight || 58) + 32;
    secondarySize = Math.max(pageSize, Math.min(24, Math.floor((area.clientHeight - 40) / row) * 4));
    const state = layout.snapshot();
    if (!editing) page = Math.min(page, pageCount() - 1);
    allButtons.forEach(button => { button.hidden = !byId.has(button.dataset.app); stash.append(button); });
    home.dataset.homePage = page;
    card.hidden = page !== 0;
    fillGrid(grid, page);
    state.dock.forEach(id => dock.insertBefore(byId.get(id), dock.querySelector('.dock-star-last')));
    dock.style.setProperty('--dock-count', state.dock.length);
    const count = Math.min(160 / pageSize, Math.max(pageCount(), page + 1) + (editing ? 1 : 0));
    pages.innerHTML = Array.from({length:count}, (_, index) => `<button type="button" data-home-page="${index}" aria-label="App page ${index + 1}" aria-current="${index === page ? 'page' : 'false'}"></button>`).join('');
    home.dispatchEvent(new CustomEvent('if-home-layout-change', {bubbles:true}));
  }
  function showPage(value) {
    const max = editing ? Math.min(160 / pageSize - 1, Math.max(pageCount(), page + 1)) : pageCount() - 1;
    page = Math.max(0, Math.min(max, value));
    render();
  }
  function save() {
    try { localStorage.setItem('if.appLayout.v2', JSON.stringify(layout.snapshot())); announce('App positions saved on this device.'); }
    catch { announce('Positions changed for now. This browser could not save them.', true); }
  }
  function setEditing(value) {
    editing = value;
    home.classList.toggle('is-editing-apps', value);
    done.hidden = !value;
    if (value) status.textContent = 'Drag into or out of the dock. Hold at a side edge to change pages. Done finishes.';
    render();
  }
  function clearPageTimer() { clearTimeout(pageTimer); pageTimer = undefined; pendingPage = undefined; }
  function resetDrag() {
    clearTimeout(pressTimer); clearPageTimer();
    ghost?.remove(); ghost = undefined;
    target?.node.classList.remove('app-drop-target'); target = undefined;
    press?.button.classList.remove('app-drag-source'); press = undefined;
  }
  function contains(rect, x, y) { return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom; }
  function moveGhost(x, y) {
    ghost.style.left = `${x}px`; ghost.style.top = `${y}px`;
    target?.node.classList.remove('app-drop-target'); target = undefined;
    const dockRect = pager.rect(dock);
    if (contains(dockRect, x, y)) {
      const items = [...dock.querySelectorAll('.app')];
      if (items.length === 4 && layout.locate(press.button.dataset.app).area === 'grid') {
        const distances = items.map(button => { const rect = pager.rect(button); return Math.abs(x - rect.left - rect.width / 2); });
        const index = distances.indexOf(Math.min(...distances));
        target = {area:'dock', index, node:items[index]};
      } else {
        const index = items.findIndex(button => { const rect = pager.rect(button); return x < rect.left + rect.width / 2; });
        target = {area:'dock', index:index < 0 ? items.length : index, node:dock};
      }
    } else {
      for (const slot of grid.children) if (contains(pager.rect(slot), x, y)) {
        target = {area:'grid', index:Number(slot.dataset.appSlot), node:slot}; break;
      }
    }
    target?.node.classList.add('app-drop-target');
    const bounds = pager.rect(home);
    const nearPages = [...pages.children].find(button => contains(pager.rect(button), x, y));
    const next = nearPages ? Number(nearPages.dataset.homePage) : x < bounds.left + 25 ? page - 1 : x > bounds.right - 25 ? page + 1 : page;
    if (next === page || next < 0 || next >= 160 / pageSize) { clearPageTimer(); return; }
    if (pendingPage === next) return;
    clearPageTimer(); pendingPage = next;
    pageTimer = setTimeout(() => { clearPageTimer(); showPage(next); moveGhost(x, y); }, 650);
  }
  function startDrag() {
    if (!press || home.classList.contains('is-app-open')) return;
    pager.cancel();
    home.setPointerCapture(press.pointerId);
    setEditing(true);
    press.button.classList.add('app-drag-source');
    ghost = press.button.cloneNode(true);
    ghost.className = 'app app-drag-ghost';
    ghost.removeAttribute('data-app'); ghost.removeAttribute('hidden');
    ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true;
    ghost.style.setProperty('--app-size', getComputedStyle(home).getPropertyValue('--app-size'));
    ghost.dataset.iconTheme = document.querySelector('.little-room').dataset.iconTheme;
    document.body.append(ghost);
    moveGhost(press.x, press.y);
  }
  pages.addEventListener('click', event => {
    const button = event.target.closest('[data-home-page]');
    if (button) showPage(Number(button.dataset.homePage));
  });
  pager = window.IFHomePaging.create({home, viewport, panel, getPage:() => page,
    getCount:pageCount, previewPage, selectPage:showPage,
    canSwipe:() => !editing && !home.classList.contains('is-app-open'),
    onSwipe:() => { resetDrag(); suppressClickUntil = performance.now() + 400; }});
  home.addEventListener('pointerdown', event => {
    const button = event.target.closest('.app[data-app]');
    if (!button || event.button !== 0 || home.classList.contains('is-app-open')) return;
    resetDrag();
    press = {button,x:event.clientX,y:event.clientY,pointerId:event.pointerId};
    if (editing) startDrag(); else pressTimer = setTimeout(startDrag, 480);
  });
  home.addEventListener('pointermove', event => {
    if (!press || press.pointerId !== event.pointerId) return;
    if (!ghost) { if (Math.hypot(event.clientX - press.x,event.clientY - press.y) > 10) resetDrag(); return; }
    event.preventDefault(); moveGhost(event.clientX,event.clientY);
  });
  home.addEventListener('pointerup', event => {
    if (ghost && press) {
      const id = press.button.dataset.app;
      if (target && layout.move(id,target.area,target.index)) { render(); save(); }
      else if (target) announce('Keep at least one app in the dock. Swap it with another app to replace it.',true);
      suppressClickUntil = performance.now() + 350;
      resetDrag(); byId.get(id).focus({preventScroll:true});
    } else resetDrag();
  });
  home.addEventListener('pointercancel', resetDrag);
  home.addEventListener('click', event => {
    if (event.target.closest('.app[data-app]') && (editing || performance.now()<suppressClickUntil)) { event.preventDefault(); event.stopImmediatePropagation(); }
  },true);
  home.addEventListener('contextmenu', event => { if (event.target.closest('.app[data-app]')) { event.preventDefault(); if (!editing) setEditing(true); } });
  home.addEventListener('keydown', event => {
    const button = event.target.closest('.app[data-app]');
    if (event.key==='Escape' && editing) { event.preventDefault(); event.stopPropagation(); resetDrag(); setEditing(false); return; }
    if (!button) return;
    if (event.key==='ContextMenu' || (event.key==='F10' && event.shiftKey)) { event.preventDefault(); setEditing(true); return; }
    if (!editing || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const id=button.dataset.app; const source=layout.locate(id);
    let area=source.area; let index=source.index;
    if (event.key==='ArrowLeft') index--;
    if (event.key==='ArrowRight') index++;
    if (event.key==='ArrowUp') { if (area==='dock') {area='grid';index=startFor(page);} else index-=4; }
    if (event.key==='ArrowDown') { if (area==='grid' && index-startFor(page)>=sizeFor(page)-4) {area='dock';index=layout.snapshot().dock.length;} else index+=4; }
    if (layout.move(id,area,index)) { if (area==='grid') page=pageFor(index); render(); save(); byId.get(id).focus({preventScroll:true}); }
  });
  done.addEventListener('click', () => { resetDrag(); setEditing(false); home.querySelector('.dock .app')?.focus({preventScroll:true}); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { resetDrag(); setEditing(false); } });
  window.addEventListener('resize', () => { pageSize=window.innerHeight<=680?4:8; render(); });
  render();
})();
