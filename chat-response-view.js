/* Transient response previews never become stored messages until API completion. */
(() => {
  const previews = new Map();
  const moods = ['thinking', 'dreaming', 'sleeping', 'swimming', 'playing'];
  let mood = 0;
  function thinking(text, busy = false, label = 'thinking') {
    if (!text && !busy) return '';
    return `<details class="chat-thinking${busy ? ' is-thinking' : ''}"><summary>${moods.includes(label) ? label : 'thinking'}</summary><div class="chat-thinking-text">${window.IFMessagesView.escapeText(text || '')}</div></details>`;
  }
  function usage(value) {
    if (!value || !Number.isSafeInteger(value.total) || value.total < 0) return '';
    const format = count => Number.isSafeInteger(count) && count >= 0 ? count.toLocaleString('en-US') : 'Unavailable';
    const detail = `Input: ${format(value.input)} · Output: ${format(value.output)}`;
    return `<details class="chat-token-usage"><summary title="${detail}">${format(value.total)} tokens</summary><span>${detail}</span></details>`;
  }
  function show(root, id) {
    if (!root) return;
    const state = previews.get(id);
    let element = root.querySelector('[data-response-preview]');
    if (!state) { element?.remove(); return; }
    const scroller = root.querySelector('.chat-message-scroll');
    if (!scroller) return;
    const follow = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop < 72;
    if (!element) {
      element = document.createElement('article');
      element.className = 'chat-message chat-response-preview';
      element.dataset.responsePreview = '';
      element.innerHTML = '<div class="chat-message-content"><div class="chat-bubble"><strong class="chat-message-author"></strong>' + thinking('', true, state.label) + '<p class="chat-response-text"></p></div></div>';
      const details = element.querySelector('details');
      details.open = !!state.expanded;
      details.addEventListener('toggle', () => { state.expanded = details.open; });
      root.querySelector('.chat-message-list').append(element);
    }
    const author = element.querySelector('strong');
    author.textContent = state.author || '';
    author.hidden = !state.author;
    const details = element.querySelector('details');
    details.querySelector('summary').textContent = state.label;
    const bubble = element.querySelector('.chat-bubble');
    if (root.querySelector('.chat-thread')?.dataset.mode === 'chatty') {
      element.querySelector('.chat-message-content').insertBefore(details,bubble);
    } else if (details.parentElement !== bubble) bubble.insertBefore(details,bubble.querySelector('p'));
    element.querySelector('.chat-thinking-text').textContent = state.thinking || '';
    element.querySelector('.chat-response-text').textContent = state.text || '';
    element.querySelector('.chat-response-text').hidden = !state.text;
    element.querySelector('details').hidden = !!state.text && !state.thinking;
    element.querySelector('details').classList.toggle('is-thinking', !state.text);
    if (follow) scroller.scrollTop = scroller.scrollHeight;
  }
  function update(root, id, update) {
    const previous = update.start ? {} : previews.get(id) || {};
    if (!previous.label) previous.label = moods[mood++ % moods.length];
    previews.set(id, Object.assign(previous, update));
    show(root, id);
  }
  function clear(root, id) { previews.delete(id); show(root, id); }
  window.IFChatResponseView = {thinking, usage, show, update, clear, label: id => previews.get(id)?.label || 'thinking'};
})();
