(() => {
  const icons = {
    chats: '<path d="M4 5h16v12H9l-5 4z"/>',
    contacts: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M18 15a5 5 0 0 1 3 5"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    send: '<path d="m4 12 16-8-6 16-3-6-7-2zM11 14l9-10"/>',
    heart: '<path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 5 4 10 8 14 4-4 12-9 8-14z"/>',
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
    const face = contact.custom ? (contact.avatar ? `<img src="${escapeText(contact.avatar)}" alt="">` : escapeText(Array.from(contact.name)[0])) : contact.kind === 'group' ? icon('heart') : '';
    return `<span class="chat-avatar ${contact.portrait}${small ? ' chat-avatar-small' : ''}" aria-hidden="true">${face}</span>`;
  }

  function navigation(screen) {
    return `<nav class="chat-navigation" aria-label="Messages navigation">${['chats', 'contacts'].map(tab =>
      `<button type="button" data-chat-tab="${tab}" ${screen === tab ? 'aria-current="page"' : ''}>${icon(tab)}<span>${tab === 'chats' ? 'Chats' : 'Contacts'}</span></button>`
    ).join('')}</nav>`;
  }

  function conversationRow(contact, message) {
    return `<button class="conversation-row" type="button" data-conversation="${contact.id}">
      ${avatar(contact)}<span class="conversation-copy"><strong>${escapeText(contact.name)}</strong><span>${escapeText(message.text || (message.stickers?.length ? 'Sticker: '+message.stickers[0].name : ''))}</span></span>
      <span class="conversation-meta"><time>${escapeText(message.time)}</time>${contact.favorite ? '<span class="chat-star" aria-label="Favorite">✧</span>' : ''}</span>
    </button>`;
  }

  function home(contacts, messages, filter) {
    const visible = contacts.filter(contact => filter === 'favorites' ? contact.favorite : (contact.kind === 'group') === (filter === 'groups'));
    return `<section class="chat-shell" aria-label="Messages">
      <div class="chat-page-scroll">
        <header class="chat-welcome"><span class="chat-eyebrow">A LITTLE CLOSER</span><div class="chat-welcome-row"><h2 class="chat-greeting"></h2><button class="chat-icon-button" type="button" data-chat-tab="contacts" aria-label="New conversation">${icon('plus')}</button></div><p>今天的小事，也想听你慢慢说。</p></header>
        <div class="chat-cover" aria-hidden="true"><span>some words<br><i>feel like home.</i></span><span class="chat-cover-heart">♡</span></div>
        <div class="chat-section-heading"><h3>Our conversations</h3><span>${visible.length.toString().padStart(2, '0')}</span></div>
        <div class="chat-filters" aria-label="Conversation filters"><button type="button" data-chat-filter="chats" aria-pressed="${filter === 'chats'}">Chats</button><button type="button" data-chat-filter="groups" aria-pressed="${filter === 'groups'}">Groups</button><button type="button" data-chat-filter="favorites" aria-pressed="${filter === 'favorites'}">${icon('heart')} Favorites</button></div>
        <label class="chat-search">${icon('search')}<input type="search" class="chat-search-input" placeholder="Find a conversation" aria-label="Search conversations" autocomplete="off"></label>
        <div class="chat-conversations">${visible.map(contact => conversationRow(contact, messages[contact.id].at(-1))).join('')}</div>
        <p class="chat-empty" hidden>No conversations found.</p>
        <p class="chat-preview-note">A little preview of the conversations to come.</p>
      </div>${navigation('chats')}</section>`;
  }

  function contactsPage(contacts) {
    return `<section class="chat-shell" aria-label="Contacts"><div class="chat-page-scroll">
      <header class="chat-contacts-heading"><span class="chat-eyebrow">PEOPLE & LITTLE WORLDS</span><h2>Close to you.</h2><p>A familiar name. A place to begin.</p></header>
      <div class="chat-contact-orbit">${contacts.map(contact => `<button type="button" data-conversation="${contact.id}">${avatar(contact)}<span>${escapeText(contact.name)}</span></button>`).join('')}</div>
      <label class="chat-search">${icon('search')}<input type="search" class="chat-search-input" placeholder="Find someone" aria-label="Search contacts" autocomplete="off"></label>
      <div class="chat-section-heading"><h3>Your circle</h3><span>${contacts.length} CONTACTS</span></div>
      <div class="chat-conversations">${contacts.map(contact => `<button class="conversation-row" type="button" data-conversation="${contact.id}">${avatar(contact)}<span class="conversation-copy"><strong>${escapeText(contact.name)}</strong><span>${escapeText(contact.caption)}</span></span><span class="contact-arrow" aria-hidden="true">›</span></button>`).join('')}</div>
      <p class="chat-empty" hidden>No contacts found.</p><p class="chat-preview-note">Your circle has room to grow.</p>
    </div>${navigation('contacts')}</section>`;
  }

  function messageBubble(message) {
    const stickers = (message.stickers || []).filter(item => window.IFStickers?.validId(item.id)).slice(0, 8);
    return `<article class="chat-message ${message.from === 'me' ? 'chat-message-mine' : ''}">${message.author ? `<strong class="chat-message-author">${escapeText(message.author)}</strong>` : ''}${message.text ? `<p>${escapeText(message.text)}</p>` : ''}${stickers.length ? `<div class="chat-message-stickers">${stickers.map(window.IFStickerPicker.image).join('')}</div>` : ''}<time>${escapeText(message.time)}</time></article>`;
  }

  function conversation(contact, messages, draft, selected = []) {
    return `<section class="chat-thread" aria-label="Conversation with ${escapeText(contact.name)}">
      <header class="chat-thread-header"><button class="chat-icon-button" type="button" data-chat-back aria-label="Back to conversations">${icon('back')}</button>${avatar(contact, true)}<div><h2>${escapeText(contact.name)}</h2><span>${contact.custom ? 'Private conversation' : contact.kind === 'group' ? 'Sample group · 2 members' : 'Sample conversation'}</span></div><span class="chat-thread-flower" aria-hidden="true">✧</span></header>
      <div class="chat-message-scroll" tabindex="0" aria-label="Conversation messages"><p class="chat-day-divider">A little beginning</p><div class="chat-message-list" role="log" aria-label="Messages">${messages.map(messageBubble).join('')}</div><p class="chat-thread-footnote">${contact.custom ? 'Saved on this device.' : 'Only a preview. Your words stay on this page.'}</p></div>
      ${selected.length ? `<div class="if-sticker-draft">${selected.map(window.IFStickerPicker.image).join('')}<button type="button" data-sticker-clear>Clear sticker</button></div>` : ''}
      <form class="chat-composer"><button class="if-sticker-toggle" type="button" data-open-stickers aria-label="Open stickers">☺</button><label class="chat-input-wrap"><span class="visually-hidden">Message</span><textarea class="chat-message-input" rows="1" maxlength="4000" placeholder="Write a little something…">${escapeText(draft)}</textarea></label><button class="chat-send" type="submit" aria-label="${contact.custom ? 'Send message' : 'Send preview'}" ${draft.trim() || selected.length ? '' : 'disabled'}>${icon('send')}</button></form>
      <div class="chat-compose-status"><span class="chat-status-text" role="status">${contact.custom ? 'Messages go directly to your configured API.' : 'Preview only · no message will be sent.'}</span>${contact.custom ? '<button type="button" data-chat-stop hidden>Stop</button><button type="button" data-chat-retry hidden>Retry</button>' : ''}</div>
    </section>`;
  }

  window.IFMessagesView = { home, contactsPage, conversation, messageBubble, escapeText };
})();
