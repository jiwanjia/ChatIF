(() => {
  const icons = {
    chats: '<path d="M4 5h16v12H9l-5 4z"/>',
    contacts: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M18 15a5 5 0 0 1 3 5"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14.5c1 1.5 2.3 2.2 4 2.2s3-.7 4-2.2M8.5 8.5v1M15.5 8.5v1"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    send: '<path d="m4 12 16-8-6 16-3-6-7-2zM11 14l9-10"/>',
    retry: '<path d="M19 8a8 8 0 1 0 1 7M19 3v5h-5"/>',
    heart: '<path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 5 4 10 8 14 4-4 12-9 8-14z"/>',
    clothing: '<path d="M8 5 3 8l2 4 2-1v9h10v-9l2 1 2-4-5-3c0 4-8 4-8 0z"/>',
    note: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/>'
  };

  function icon(name) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
  }

  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function avatar(contact, small = false) {
    const photo = contact.kind === 'group' ? window.IFChatAppearance?.get(contact.id).groupAvatar : contact.avatar;
    const face = photo ? `<img src="${escapeText(photo)}" alt="">`
      : contact.custom ? escapeText(Array.from(contact.name)[0]) : contact.kind === 'group' ? icon('heart') : '';
    return `<span class="chat-avatar ${contact.portrait}${small ? ' chat-avatar-small' : ''}" aria-hidden="true">${face}</span>`;
  }

  function displayTime(value) {
    if (typeof value !== 'string') return '';
    if (/^\d{2}:\d{2}$/.test(value)) return value;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toLocaleTimeString('en-GB', {hour:'2-digit',minute:'2-digit'}) : '';
  }

  function conversationRow(contact, message) {
    return `<div class="conversation-row conversation-entry"><button class="conversation-open" type="button" data-conversation="${contact.id}">
      ${avatar(contact)}<span class="conversation-copy"><strong>${escapeText(contact.name)}</strong><span>${escapeText(message.text || message.questions?.[0]?.question || (message.stickers?.length ? 'Sticker: '+message.stickers[0].name : ''))}</span></span></button>
      <span class="conversation-meta"><button class="chat-favorite" type="button" data-favorite-id="${contact.id}" aria-pressed="${contact.favorite === true}" aria-label="${contact.favorite ? 'Remove from favorites' : 'Add to favorites'}: ${escapeText(contact.name)}">${icon('heart')}</button><time>${escapeText(displayTime(message.time))}</time></span>
    </div>`;
  }

  function home(contacts, messages, filter) {
    const visible = contacts.filter(contact => filter === 'favorites' ? contact.favorite : (contact.kind === 'group') === (filter === 'groups'));
    return `<section class="chat-shell" aria-label="Messages">
      <div class="chat-page-scroll">
        <header class="chat-welcome"><span class="chat-eyebrow">A LITTLE CLOSER</span><div class="chat-welcome-row"><h2 class="chat-greeting"></h2><div class="chat-header-actions"><button class="chat-icon-button" type="button" data-create-group aria-label="Create group">${icon('plus')}</button><button class="chat-icon-button" type="button" data-open-contacts aria-label="Open Contacts">${icon('contacts')}</button></div></div><p>今天的小事，也想听你慢慢说。</p></header>
        <button type="button" class="chat-cover" data-change-card="messages" title="Tap to change photo · Hold to restore default" aria-label="Change Messages card photo"><span>some words<br><i>feel like home.</i></span><span class="chat-cover-heart" aria-hidden="true">♡</span><small class="appearance-status" role="status"></small></button>
        <div class="chat-section-heading"><h3>Our conversations</h3><span>${visible.length.toString().padStart(2, '0')}</span></div>
        <div class="chat-filters" aria-label="Conversation filters"><button type="button" data-chat-filter="chats" aria-pressed="${filter === 'chats'}">Chats</button><button type="button" data-chat-filter="groups" aria-pressed="${filter === 'groups'}">Groups</button><button type="button" data-chat-filter="favorites" aria-pressed="${filter === 'favorites'}">${icon('heart')} Favorites</button></div>
        <label class="chat-search">${icon('search')}<input type="search" class="chat-search-input" placeholder="Find a conversation" aria-label="Search conversations" autocomplete="off"></label>
        <div class="chat-conversations">${visible.map(contact => conversationRow(contact, messages[contact.id].at(-1))).join('')}</div>
        <p class="chat-empty" hidden>No conversations found.</p><p class="chat-list-status" role="status"></p>
        <p class="chat-preview-note">A little preview of the conversations to come.</p>
      </div></section>`;
  }

  function quoteCard(message, contact) {
    if (!message) return '';
    const speaker = message.author || (message.from === 'me' ? window.IFOurProfiles.get('yueyue').name : contact.name);
    return `<blockquote class="chat-quote"><strong>${escapeText(speaker)}</strong><span>${escapeText(window.IFChatContext.quoteText(message))}</span></blockquote>`;
  }
  function messageBubble(message, index, history = [], contact = {}) {
    const stickers = (message.stickers || []).filter(item => window.IFStickers?.validId(item.id)).slice(0, 8);
    const files = (message.files || []).filter(item => window.IFFileStore?.validId(item.id)).slice(0, 8);
    const attachments = files.map(file => {
      if (file.type === 'text/html') return `<section class="chat-html-attachment"><div data-inline-html-file="${file.id}" role="group" aria-label="HTML attachment">Loading HTML…</div><button type="button" class="chat-file-reference" data-view-file="${file.id}">${escapeText(file.name)} · Open file</button></section>`;
      if (file.type.startsWith('image/')) return `<div class="chat-bubble"><button type="button" class="chat-photo" data-view-file="${file.id}"><img data-chat-photo="${file.id}" alt="${escapeText(file.name)}"></button></div>`;
      if (file.type.startsWith('audio/')) return `<div class="chat-bubble">${window.IFChatVoiceView.markup(file)}</div>`;
      return `<button type="button" class="chat-file-reference chat-attachment-card" data-view-file="${file.id}"><span class="chat-file-heading"><span aria-hidden="true">▧</span><strong>${escapeText(file.name)}</strong><span aria-hidden="true">↗</span></span><span class="chat-file-action">${file.type === 'text/html' ? 'Open interactive preview' : 'Open file'}</span><small title="${escapeText(window.IFFileStore.sourceLabel(file.source))}">${escapeText(window.IFFileStore.sourceLabel(file.source))}</small></button>`;
    }).join('');
    const style = window.IFChatAppearance.get(contact.id);
    const chatty = style.mode === 'chatty';
    const chunks = window.IFChatRichText.orderedParts(message.text || '', style.mode === 'chatty', message.toolTrace, message.toolOffsets);
    const quote = Number.isInteger(message.quoteIndex) ? quoteCard(history[message.quoteIndex], contact) : '';
    const thinking = message.from === 'them' ? window.IFChatResponseView.thinking(message.thinking,false,message.thinkingLabel) : '';
    const contentIndex = chunks.findIndex(part => !part.tools);
    const text = chunks.map((part, offset) => part.tools ? window.IFChatResponseView.tools(part.tools) : `<div class="${chatty ? 'chat-bubble' : 'chat-normal-part'}${part.html !== undefined ? ' chat-html-bubble' : ''}">${offset === contentIndex ? quote : ''}<div class="chat-rich-text">${part.html !== undefined ? window.IFChatComponents.inlineMarkup(part.html) : window.IFChatRichText.render(part.text)}</div></div>`).join('');
    const extra = contentIndex < 0 ? quote : '';
    const profile = message.from === 'me' ? window.IFOurProfiles.get('yueyue') : message.authorId ? window.IFContactsStore.get(message.authorId) || contact : contact;
    const speaker = message.author || profile.name || contact.name || 'Companion';
    const face = message.from === 'me' ? avatar({id:'yueyue', name:profile.name, portrait:'chat-portrait-yueyue'}, true) : avatar(profile, true);
    const tools = chunks.some(part => part.tools) ? '' : window.IFChatResponseView.tools(message.toolTrace);
    const bodyContent = thinking + text + (extra ? `<div class="${chatty ? 'chat-bubble' : 'chat-normal-part'}">${extra}</div>` : '') + tools;
    const body = !chatty && bodyContent ? `<div class="chat-bubble chat-normal-bubble">${bodyContent}</div>` : bodyContent;
    return `<article class="chat-message ${message.from === 'me' ? 'chat-message-mine' : ''}" ${Number.isInteger(index) ? `data-message-index="${index}" tabindex="0" aria-label="Message actions" aria-haspopup="dialog"` : ''}><span class="chat-message-face">${face}</span><div class="chat-message-content"><strong class="chat-message-author">${escapeText(speaker)}</strong>${body}${attachments}${window.IFChatChoices?.markup(message,index) || ''}${stickers.length ? `<div class="chat-message-stickers">${stickers.map(window.IFStickerPicker.image).join('')}</div>` : ''}<div class="chat-message-meta">${message.from === 'them' ? window.IFChatResponseView.usage(message.usage) : ''}<time>${escapeText(displayTime(message.time))}</time>${message.text?.trim() && (contact.custom || contact.savedGroup) ? `<button type="button" class="chat-message-heart" data-message-heart="${index}" aria-label="Save this moment" aria-pressed="false" disabled>${icon('heart')}</button>` : ''}</div></div></article>`;

  }

  function conversation(contact, messages, draft, selected = [], files = [], quoteIndex, range = {start: 0, end: messages.length}, saved = [], boundaries = []) {
    return `<section class="chat-thread" aria-label="Conversation with ${escapeText(contact.name)}">
      <header class="chat-thread-header"><button class="chat-icon-button" type="button" data-chat-back aria-label="Back to conversations">${icon('back')}</button>${avatar(contact, true)}<div><h2>${escapeText(contact.name)}</h2></div><button type="button" class="chat-icon-button" data-chat-appearance aria-label="Conversation appearance">${icon('clothing')}</button>${contact.custom || contact.savedGroup ? `<button type="button" class="chat-icon-button" data-remember aria-label="Make a note">${icon('note')}</button>` : ''}</header>
      <div class="chat-message-scroll" tabindex="0" aria-label="Conversation messages"><div class="chat-history-controls">${range.start ? `<button type="button" data-history-earlier>${boundaries.includes(range.start) ? 'Earlier summary · pull again to read originals ↑' : `Earlier conversation · ${range.start} messages ↑`}</button>` : '<span>A little beginning</span>'}${range.end - range.start > 20 || range.end < messages.length ? '<button type="button" data-history-latest>Back to latest</button>' : ''}</div><div class="chat-message-list" role="log" aria-label="Messages">${messages.slice(range.start, range.end).map((message, offset) => messageBubble(message, range.start + offset, messages, contact)).join('')}</div><p class="chat-thread-footnote">${contact.custom || contact.savedGroup ? 'Saved on this device.' : 'Only a preview. Your words stay on this page.'}</p></div>
      ${Number.isInteger(quoteIndex) && messages[quoteIndex] ? `<div class="chat-quote-draft">${quoteCard(messages[quoteIndex], contact)}<button type="button" data-quote-clear aria-label="Cancel quote">×</button></div>` : ''}
      ${selected.length ? `<div class="if-sticker-draft">${selected.map(window.IFStickerPicker.image).join('')}<button type="button" data-sticker-clear>Clear sticker</button></div>` : ''}
      ${files.length ? `<div class="chat-file-draft">${files.map(file => `<button type="button" data-remove-file="${file.id}">${escapeText(file.name)} ×</button>`).join('')}</div>` : ''}
      ${saved.length ? `<div class="chat-file-draft">${saved.map(item => `<button type="button" data-remove-saved="${escapeText(item.id)}">♡ ${escapeText(item.title.slice(0, 40))} ×</button>`).join('')}</div>` : ''}
      <form class="chat-composer"><button class="if-sticker-toggle" type="button" data-open-attachments aria-label="Add files or saved moments">${icon('plus')}</button><button class="if-sticker-toggle" type="button" data-open-stickers aria-label="Stickers">${icon('smile')}</button><label class="chat-input-wrap"><span class="visually-hidden">Message</span><textarea class="chat-message-input" rows="1" maxlength="4000" placeholder="Write a little something…">${escapeText(draft)}</textarea></label><button class="chat-send" type="submit" aria-label="${contact.custom || contact.savedGroup ? 'Send message' : 'Send preview'}" ${draft.trim() || selected.length || files.length || saved.length ? '' : 'disabled'}>${icon('send')}</button>${contact.custom || contact.savedGroup ? `<button class="chat-send chat-request-action" type="button" data-chat-stop hidden aria-label="Stop reply"><span aria-hidden="true">■</span></button><button class="chat-send chat-request-action" type="button" data-chat-retry hidden aria-label="Retry reply">${icon('retry')}</button>` : ''}</form>
      <div class="chat-compose-status"><span class="chat-status-text" role="status">${contact.savedGroup ? 'Each companion replies once, in member order.' : contact.custom ? 'Messages go directly to your configured API.' : 'Preview only · no message will be sent.'}</span></div>
    </section>`;
  }

  window.IFMessagesView = { home, conversation, messageBubble, escapeText, icon, avatar, displayTime };
})();
