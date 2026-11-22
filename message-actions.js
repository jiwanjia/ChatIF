/* Message gestures and unsent quote selections, scoped to each conversation. */
(() => {
  const quotes = new Map();
  let dispose = () => {};
  function selected(id, history) {
    const quote = quotes.get(id);
    if (quote && JSON.stringify(history[quote.index]) === quote.snapshot) return quote.index;
    quotes.delete(id);
    return undefined;
  }
  function removed(id, index, history) {
    const quote = quotes.get(id);
    if (!quote) return;
    if (quote.index === index) quotes.delete(id);
    else {
      if (quote.index > index) quote.index--;
      quote.snapshot = JSON.stringify(history[quote.index]);
    }
  }
  function bind(root, {id, history, onQuote, onDelete, onSave, isSaved}) {
    dispose();
    const controller = new AbortController();
    const listen = (target, name, callback, options = {}) => target.addEventListener(name, callback, {...options, signal: controller.signal});
    let press;
    let timer;
    let menu;
    let origin;
    let suppressClick = false;
    const cancelPress = () => { clearTimeout(timer); press = undefined; };
    function close(restore = false) {
      menu?.remove();
      menu = undefined;
      if (restore) origin?.focus({preventScroll: true});
    }
    function open(bubble) {
      cancelPress();
      close();
      origin = bubble;
      const index = Number(bubble.dataset.messageIndex);
      const message = history[index];
      if (!message) return;
      menu = document.createElement('div');
      menu.className = 'chat-message-menu';
      menu.setAttribute('role', 'dialog');
      menu.setAttribute('aria-label', 'Message actions');
      const saved = isSaved?.(index) === true;
      menu.innerHTML = '<button type="button" data-message-quote>Quote</button>' + (onSave ? `<button type="button" data-message-save aria-label="${saved ? 'Remove from saved moments' : 'Save this moment'}">${saved ? '♥' : '♡'}</button>` : '') + '<button type="button" data-message-delete>Delete</button><button type="button" data-message-cancel>Cancel</button>';
      root.querySelector('.chat-thread').append(menu);
      menu.querySelector('[data-message-quote]').onclick = () => {
        quotes.set(id, {index, snapshot: JSON.stringify(message)});
        close();
        onQuote();
      };
      menu.querySelector('[data-message-delete]').onclick = () => { close(); onDelete(index, message); };
      menu.querySelector('[data-message-save]')?.addEventListener('click', () => { close(); onSave(index); });
      menu.querySelector('[data-message-cancel]').onclick = () => close(true);
      menu.querySelector('button').focus({preventScroll: true});
    }
    listen(root, 'pointerdown', event => {
      if (event.button !== 0 || menu || event.target.closest('button, a, input, textarea, details')) return;
      const bubble = event.target.closest('[data-message-index]');
      if (!bubble) return;
      press = {x: event.clientX, y: event.clientY, pointer: event.pointerId};
      timer = setTimeout(() => { suppressClick = true; open(bubble); }, 500);
    });
    listen(root, 'pointermove', event => {
      if (press && (event.pointerId !== press.pointer || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10)) cancelPress();
    });
    listen(root, 'pointerup', cancelPress);
    listen(root, 'pointercancel', cancelPress);
    listen(root, 'scroll', cancelPress, {capture: true});
    listen(root, 'click', event => {
      if (suppressClick && event.target.closest('[data-message-index]')) { suppressClick = false; event.preventDefault(); event.stopPropagation(); return; }
      suppressClick = false;
      if (menu && !menu.contains(event.target)) close();
    }, {capture: true});
    listen(root, 'contextmenu', event => {
      if (event.target.closest('details')) return;
      const bubble = event.target.closest('[data-message-index]');
      if (bubble) { event.preventDefault(); open(bubble); }
    });
    listen(root, 'keydown', event => {
      if (event.key === 'Escape') { cancelPress(); close(true); }
      if (event.target.closest('details')) return;
      const bubble = event.target.closest('[data-message-index]');
      if (bubble && (event.key === 'ContextMenu' || event.key === 'Enter' || event.key === ' ' || (event.shiftKey && event.key === 'F10'))) {
        event.preventDefault(); open(bubble);
      }
      if (menu && event.key === 'Tab') {
        const buttons = [...menu.querySelectorAll('button')];
        const index = buttons.indexOf(document.activeElement);
        event.preventDefault();
        buttons[(index + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length].focus();
      }
    });
    root.querySelector('[data-quote-clear]')?.addEventListener('click', () => { quotes.delete(id); onQuote(); }, {signal: controller.signal});
    dispose = () => { cancelPress(); close(); controller.abort(); };
  }
  window.IFMessageActions = {bind, selected, removed, clear: id => quotes.delete(id), close: () => dispose()};
})();
