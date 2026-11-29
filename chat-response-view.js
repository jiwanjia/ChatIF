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
      element.innerHTML = '<span class="chat-message-face"></span><div class="chat-message-content"><strong class="chat-message-author"></strong>' + thinking('', true, state.label) + '</div>';
      const details = element.querySelector('details');
      details.open = !!state.expanded;
      details.addEventListener('toggle', () => { const current = previews.get(id); if (current) current.expanded = details.open; });
      root.querySelector('.chat-message-list').append(element);
    }
    const author = element.querySelector('strong');
    author.textContent = state.author || '';
    author.hidden = !state.author;
    const profile = window.IFContactsStore.get(state.authorId || id) || {name:state.author || 'Companion', custom:true, portrait:'chat-portrait-custom'};
    const face = element.querySelector('.chat-message-face');
    const avatar = window.IFMessagesView.avatar(profile,true);
    if (face.innerHTML !== avatar) face.innerHTML = avatar;
    const details = element.querySelector('details');
    details.querySelector('summary').textContent = state.label;
    const content = element.querySelector('.chat-message-content');
    const chatty = root.querySelector('.chat-thread')?.dataset.mode === 'chatty';
    const chunks = window.IFChatRichText.messageParts(state.text || '',chatty).map(part => part.text ?? part.html);
    if (!chatty && !chunks.length) chunks.push('');
    const bubbles = [...element.querySelectorAll('[data-stream-chunk]')];
    chunks.forEach((text,index) => {
      let bubble = bubbles[index];
      if (!bubble) {
        bubble = document.createElement('div');
        bubble.className = 'chat-bubble';
        bubble.dataset.streamChunk = '';
        bubble.innerHTML = '<div class="chat-response-text chat-rich-text"></div>';
        content.append(bubble);
      }
      const target = bubble.querySelector('.chat-response-text');
      const markup = window.IFChatRichText.render(text);
      if (target.innerHTML !== markup) target.innerHTML = markup;
    });
    if (chatty) content.insertBefore(details,content.querySelector('[data-stream-chunk]'));
    else {
      const bubble = content.querySelector('[data-stream-chunk]');
      bubble.insertBefore(details,bubble.firstChild);
    }
    bubbles.slice(chunks.length).forEach(bubble => bubble.remove());
    element.querySelector('.chat-thinking-text').textContent = state.thinking || '';
    element.querySelector('details').hidden = !!state.text && !state.thinking;
    element.querySelector('details').classList.toggle('is-thinking', !state.text);
    if (follow) scroller.scrollTop = scroller.scrollHeight;
  }
  function update(root, id, update) {
    const previous = update.start ? {} : previews.get(id) || {};
    if (!previous.label) previous.label = moods[mood++ % moods.length];
    previews.set(id, Object.assign(previous, update));
    if (update.start) {
      const details = root?.querySelector('[data-response-preview] details');
      if (details) details.open = false;
    }
    show(root, id);
  }
  function clear(root, id) { previews.delete(id); show(root, id); }
  window.IFChatResponseView = {thinking, usage, show, update, clear, label: id => previews.get(id)?.label || 'thinking'};
})();
