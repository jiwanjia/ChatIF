/* Message gestures and unsent quote selections, scoped to each conversation. */
(() => {
  const quotes = new Map();
  let dispose = () => {};
  async function copy(text) {
    try {
      if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return; }
    } catch { /* Older WebViews and denied clipboard access use a local fallback. */ }
    const active = document.activeElement;
    const input = document.createElement('textarea');
    input.value = text;
    input.style.cssText = 'position:fixed;left:-10000px;top:0;';
    document.body.append(input);
    try {
      input.select();
      if (!document.execCommand('copy')) throw Error('Copy unavailable. Allow clipboard access and try again.');
    } finally { input.remove(); active?.focus({preventScroll:true}); }
  }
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
  function bind(root, {id, history, onQuote, onDelete, onEdit, onSave, isSaved}) {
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
    function open(bubble, point) {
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
      menu.innerHTML = '<button type="button" data-message-copy>Copy</button>' + (onEdit ? '<button type="button" data-message-edit>Edit</button>' : '') + '<button type="button" data-message-quote>Quote</button><button type="button" data-message-delete>Delete</button><button type="button" data-message-cancel>Cancel</button><span role="status"></span>';
      root.querySelector('.chat-thread').append(menu);
      const thread = root.querySelector('.chat-thread');
      const bounds = thread.getBoundingClientRect();
      const anchor = point || bubble.getBoundingClientRect();
      const x = point ? point.x : anchor.left + anchor.width / 2;
      const y = point ? point.y : anchor.top;
      function place() {
        // Pointer/rectangle coordinates include CSS zoom; absolute offsets do not.
        const scaleX = bounds.width / thread.offsetWidth || 1;
        const scaleY = bounds.height / thread.offsetHeight || 1;
        const localX = (x - bounds.left) / scaleX;
        const localY = (y - bounds.top) / scaleY;
        const phone = thread.closest('.phone-home').getBoundingClientRect();
        const left = (Math.max(bounds.left, phone.left, 0) - bounds.left) / scaleX + 8;
        const right = (Math.min(bounds.right, phone.right, window.innerWidth) - bounds.left) / scaleX - 8;
        const top = (Math.max(bounds.top, phone.top, 0) - bounds.top) / scaleY + 8;
        const bottom = (Math.min(bounds.bottom, phone.bottom, window.innerHeight) - bounds.top) / scaleY - 8;
        menu.style.maxWidth = `${Math.max(0, right - left)}px`;
        menu.style.left = `${Math.max(left, Math.min(right - menu.offsetWidth, localX - menu.offsetWidth / 2))}px`;
        menu.style.top = `${Math.max(top, Math.min(bottom - menu.offsetHeight, localY))}px`;
      }
      place();
      const copyButton = menu.querySelector('[data-message-copy]');
      menu.querySelector('[data-message-edit]')?.addEventListener('click', () => {
        const editor = menu;
        editor.classList.add('is-editing');
        editor.innerHTML = '<textarea aria-label="Edit message" maxlength="60000"></textarea><button type="button" data-edit-save>Save</button><button type="button" data-edit-cancel>Cancel</button><span role="status"></span>';
        const input = editor.querySelector('textarea');
        input.value = message.text || '';
        place();
        editor.querySelector('[data-edit-save]').onclick = () => {
          try { onEdit(index,message,input.value); close(); }
          catch (error) { editor.querySelector('[role=status]').textContent = error.message; }
        };
        editor.querySelector('[data-edit-cancel]').onclick = () => close(true);
        input.focus();
      });
      copyButton.disabled = !message.text;
      copyButton.onclick = async () => {
        const currentMenu = menu;
        copyButton.disabled = true;
        try { await copy(message.text); if (menu === currentMenu) close(true); }
        catch (error) { if (menu === currentMenu) { menu.querySelector('[role=status]').textContent = error.message; copyButton.disabled = false; } }
      };
      menu.querySelector('[data-message-quote]').onclick = () => {
        quotes.set(id, {index, snapshot: JSON.stringify(message)});
        close();
        onQuote();
      };
      menu.querySelector('[data-message-delete]').onclick = () => { close(); onDelete(index, message); };
      menu.querySelector('[data-message-save]')?.addEventListener('click', () => { close(); onSave(index); });
      menu.querySelector('[data-message-cancel]').onclick = () => close(true);
      menu.querySelector('button:not(:disabled)').focus({preventScroll: true});
    }
    listen(root, 'pointerdown', event => {
      if (event.button !== 0 || menu || event.target.closest('button, a, input, textarea, details')) return;
      const bubble = event.target.closest('[data-message-index]');
      if (!bubble) return;
      press = {x: event.clientX, y: event.clientY, pointer: event.pointerId};
      const point = {x:event.clientX, y:event.clientY};
      timer = setTimeout(() => { suppressClick = true; open(bubble, point); }, 500);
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
      if (bubble) { event.preventDefault(); open(bubble, {x:event.clientX,y:event.clientY}); }
    });
    listen(root, 'keydown', event => {
      if (event.key === 'Escape') { cancelPress(); close(true); }
      if (event.target.closest('details')) return;
      const bubble = event.target.closest('[data-message-index]');
      if (bubble && (event.key === 'ContextMenu' || event.key === 'Enter' || event.key === ' ' || (event.shiftKey && event.key === 'F10'))) {
        event.preventDefault(); open(bubble);
      }
      if (menu && event.key === 'Tab') {
        const buttons = [...menu.querySelectorAll('button:not(:disabled)')];
        const index = buttons.indexOf(document.activeElement);
        event.preventDefault();
        buttons[(index + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length].focus();
      }
    });
    root.querySelector('[data-quote-clear]')?.addEventListener('click', () => { quotes.delete(id); onQuote(); }, {signal: controller.signal});
    dispose = () => { cancelPress(); close(); controller.abort(); };
  }
  window.IFMessageActions = {bind, selected, removed, copy, clear: id => quotes.delete(id), close: () => dispose()};
})();
