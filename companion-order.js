/* Five-column member order writes the existing group's actual reply sequence. */
(() => {
  function portrait(profile) {
    const esc = window.IFMessagesView.escapeText;
    return `<span class="companion-face">${profile.avatar ? `<img src="${esc(profile.avatar)}" alt="">` : esc(Array.from(profile.name)[0] || '✧')}</span><span>${esc(profile.name)}</span>`;
  }
  function bind(root, group, status, signal) {
    let members = [...group.members];
    let drag;
    function render() {
      root.innerHTML = members.map(id => {
        const profile = window.IFContactsStore.get(id);
        return `<button type="button" data-order-id="${id}" aria-label="${window.IFMessagesView.escapeText(profile.name)} · speaking position ${members.indexOf(id)+1}">${portrait(profile)}</button>`;
      }).join('');
    }
    function move(from, to) {
      if (from === to || from < 0 || to < 0 || to >= members.length) return;
      const next = [...members];
      next.splice(to,0,next.splice(from,1)[0]);
      try {
        if (!window.IFContactsStore.reorderGroup(group.id,next)) throw Error(window.IFContactsStore.notice());
        members = next; render(); status('Speaking order saved.');
      } catch (error) { status(error.message); }
    }
    root.addEventListener('pointerdown', event => {
      const button = event.target.closest('[data-order-id]');
      if (!button || event.button !== 0) return;
      drag = {id:button.dataset.orderId,x:event.clientX,y:event.clientY};
      root.setPointerCapture(event.pointerId);
    }, {signal});
    root.addEventListener('pointermove', event => {
      if (!drag || Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8) return;
      root.classList.add('is-reordering');
      root.querySelectorAll('button').forEach(button => {
        const box = button.getBoundingClientRect();
        button.classList.toggle('is-order-target',event.clientX>=box.left && event.clientX<=box.right && event.clientY>=box.top && event.clientY<=box.bottom);
      });
    }, {signal});
    root.addEventListener('pointerup', () => {
      const target = root.querySelector('.is-order-target');
      if (drag && target) move(members.indexOf(drag.id),members.indexOf(target.dataset.orderId));
      drag = undefined; root.classList.remove('is-reordering');
      root.querySelectorAll('.is-order-target').forEach(node => node.classList.remove('is-order-target'));
    }, {signal});
    root.addEventListener('pointercancel', () => { drag = undefined; root.classList.remove('is-reordering'); }, {signal});
    root.addEventListener('keydown', event => {
      const button = event.target.closest('[data-order-id]');
      const delta = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[event.key];
      if (!button || !delta) return;
      event.preventDefault();
      const id = button.dataset.orderId;
      move(members.indexOf(id),members.indexOf(id)+delta);
      root.querySelector(`[data-order-id="${id}"]`)?.focus();
    }, {signal});
    render();
  }
  window.IFCompanionOrder = {portrait, bind};
})();
