/* One moving capsule follows the existing radio values, including drag gestures. */
(() => {
  const groups = new Set();
  const resize = new ResizeObserver(entries => entries.forEach(entry => position(entry.target)));
  function position(group) {
    const selected = group.querySelector('input:checked')?.closest('label');
    if (!selected || !group.offsetWidth) return;
    group.style.setProperty('--segment-x', selected.offsetLeft + 'px');
    group.style.setProperty('--segment-width', selected.offsetWidth + 'px');
    group.style.setProperty('--segment-height', selected.offsetHeight + 'px');
    group.dataset.animated = 'true';
  }
  function choose(group, x) {
    const labels = [...group.querySelectorAll('label')];
    const label = labels.find(item => { const box = item.getBoundingClientRect(); return x >= box.left && x <= box.right; });
    const input = label?.querySelector('input[type=radio]');
    if (!input || input.disabled || input.checked) return;
    input.checked = true;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    input.dispatchEvent(new Event('change', {bubbles:true}));
  }
  function enhance(group) {
    if (groups.has(group)) { position(group); return; }
    groups.add(group);
    resize.observe(group);
    let drag;
    group.addEventListener('pointerdown', event => {
      if (event.button === 0 && event.isPrimary !== false) drag = {x:event.clientX, id:event.pointerId, moved:false};
    });
    group.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId || Math.abs(event.clientX - drag.x) < 5 && !drag.moved) return;
      drag.moved = true;
      group.setPointerCapture(event.pointerId);
      event.preventDefault();
      choose(group, event.clientX);
    });
    group.addEventListener('pointerup', event => {
      if (drag?.moved) { event.preventDefault(); choose(group,event.clientX); }
      drag = undefined;
    });
    group.addEventListener('pointercancel', () => { drag = undefined; });
    position(group);
  }
  function refresh(root = document) { root.querySelectorAll('.music-segments').forEach(enhance); }
  for (const name of ['input','change']) document.addEventListener(name, event => {
    const group = event.target.closest('.music-segments');
    if (group) position(group);
  });
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType !== 1) continue;
      if (node.matches('.music-segments')) enhance(node);
      refresh(node);
    }
    for (const group of groups) if (!group.isConnected) { resize.unobserve(group); groups.delete(group); }
  }).observe(document.body, {subtree:true,childList:true});
  window.IFSegmentedControls = {refresh};
  refresh();
})();
