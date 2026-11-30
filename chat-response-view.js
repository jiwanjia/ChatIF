/* Transient response previews never become stored messages until API completion. */
(() => {
  const previews = new Map();
  const moods = ['thinking', 'dreaming', 'sleeping', 'swimming', 'playing'];
  let mood = 0;
  function tools(trace) {
    if (!Array.isArray(trace) || !trace.length) return '';
    const esc = window.IFMessagesView.escapeText;
    return `<details class="chat-used-tools"><summary><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="m14 6 4 4 3-3a6 6 0 0 1-7 8l-7 7a2.1 2.1 0 0 1-3-3l7-7a6 6 0 0 1 8-7z"/></svg><span>Used ${trace.length} ${trace.length === 1 ? 'tool' : 'tools'}</span><span class="chat-tools-chevron">›</span></summary>${trace.map(item => `<p>${esc(item)}</p>`).join('')}</details>`;
  }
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
      const details = element.querySelector('.chat-thinking');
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
    const details = element.querySelector('.chat-thinking');
    details.querySelector('summary').textContent = state.label;
    const content = element.querySelector('.chat-message-content');
    const chatty = root.querySelector('.chat-thread')?.dataset.mode === 'chatty';
    let normalBubble = content.querySelector('.chat-normal-bubble');
    if (!chatty && !normalBubble) {
      normalBubble = document.createElement('div');
      normalBubble.className = 'chat-bubble chat-normal-bubble';
      content.append(normalBubble);
    }
    const body = chatty ? content : normalBubble;
    const chunks = window.IFChatRichText.orderedParts(state.text || '',chatty,state.toolTrace,state.toolOffsets);
    if (!chatty && !chunks.length) chunks.push({text:''});
    const bubbles = [...element.querySelectorAll('[data-stream-chunk]')];
    chunks.forEach((part,index) => {
      let bubble = bubbles[index];
      if (!bubble) {
        bubble = document.createElement('div');
        bubble.className = 'chat-bubble';
        bubble.dataset.streamChunk = '';
        bubble.innerHTML = '<div class="chat-response-text chat-rich-text"></div>';
      }
      body.append(bubble);
      bubble.classList.toggle('chat-bubble',chatty && !part.tools);
      bubble.classList.toggle('chat-normal-part',!chatty && !part.tools);
      bubble.classList.toggle('chat-tool-chunk',!!part.tools);
      const target = bubble.querySelector('.chat-response-text');
      bubble.classList.toggle('chat-html-bubble',part.html !== undefined);
      const source = part.tools ? JSON.stringify(part.tools) : part.html ?? part.text;
      if (target.dataset.source === source) return;
      target.dataset.source = source;
      const markup = part.tools ? tools(part.tools) : part.html !== undefined ? window.IFChatComponents.inlineMarkup(part.html) : window.IFChatRichText.render(part.text);
      if (target.innerHTML !== markup) target.innerHTML = markup;
    });
    body.insertBefore(details,body.querySelector('[data-stream-chunk]'));
    bubbles.slice(chunks.length).forEach(bubble => bubble.remove());
    if (chatty) normalBubble?.remove();
    let toolLog = element.querySelector('.chat-live-tools');
    if (!toolLog) {
      toolLog = document.createElement('div');
      toolLog.className = 'chat-live-tools';
    }
    body.append(toolLog);
    const toolMarkup = chunks.some(part => part.tools) ? '' : tools(state.toolTrace);
    if (toolLog.innerHTML !== toolMarkup) toolLog.innerHTML = toolMarkup;
    window.IFChatComponents.bindInline?.(element);
    element.querySelector('.chat-thinking-text').textContent = state.thinking || '';
    details.hidden = !!state.text && !state.thinking;
    details.classList.toggle('is-thinking', !state.text);
    if (follow) scroller.scrollTop = scroller.scrollHeight;
  }
  function update(root, id, update) {
    const previous = update.start ? {} : previews.get(id) || {};
    if (!previous.label) previous.label = moods[mood++ % moods.length];
    previews.set(id, Object.assign(previous, update));
    if (update.start) {
      const details = root?.querySelector('[data-response-preview] .chat-thinking');
      if (details) details.open = false;
    }
    show(root, id);
  }
  function clear(root, id) { previews.delete(id); show(root, id); }
  window.IFChatResponseView = {thinking, tools, usage, show, update, clear, label: id => previews.get(id)?.label || 'thinking'};
})();
