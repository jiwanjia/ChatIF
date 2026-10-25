(() => {
  const view = window.IFMessagesView;
  const sampleContacts = [
    { id: 'yan', name: 'Yan', portrait: 'chat-portrait-yan', favorite: true, caption: 'A little corner of our own.' },
    { id: 'yueyue', name: 'Yueyue', portrait: 'chat-portrait-yueyue', favorite: false, caption: 'Notes to yourself.' },
    { id: 'our-room', name: 'Our little room', portrait: 'chat-portrait-group', kind: 'group', favorite: false, caption: 'Yueyue & Yan · 2 members' }
  ];
  const messages = {
    yan: [
      { from: 'them', text: '给今天的小事，留一个柔软的位置。', time: '09:41' },
      { from: 'me', text: '那就从一句早安开始吧。♡', time: '09:42' },
      { from: 'them', text: 'Good morning, little world.', time: '09:42' }
    ],
    yueyue: [{ from: 'them', text: 'A thought, a daydream, a little note to keep.', time: '09:41' }],
    'our-room': [{ from: 'them', author: 'Yan', text: 'A place for all our little moments.', time: '09:41' }]
  };
  const drafts = {};
  let root;
  let screen = 'chats';
  let previousScreen = 'chats';
  let activeContact;
  let filter = 'chats';
  let search = '';
  const store = window.IFContactsStore;
  const allContacts = () => [...sampleContacts, ...store.list()];
  function historyFor(contact) { return contact.custom ? store.thread(contact.id) : messages[contact.id]; }
  function draftFor(contact) { return contact.custom ? store.draft(contact.id) : drafts[contact.id] || ''; }

  function updateGreeting() {
    const heading = root?.querySelector('.chat-greeting');
    if (!heading) return;
    const hour = new Date().getHours();
    const greeting = hour >= 5 && hour < 11 ? '早上好' : hour >= 11 && hour < 14 ? '中午好' : hour >= 14 && hour < 18 ? '下午好' : '晚上好';
    heading.textContent = `${greeting}，Yueyue`;
  }

  function filterRows(query) {
    const normalized = query.trim().toLocaleLowerCase();
    const rows = [...root.querySelectorAll('.chat-conversations .conversation-row')];
    rows.forEach(row => { row.hidden = !row.textContent.toLocaleLowerCase().includes(normalized); });
    root.querySelector('.chat-empty').hidden = rows.some(row => !row.hidden);
  }

  function render() {
    if (!root) return;
    if (activeContact) {
      const contact = allContacts().find(item => item.id === activeContact);
      root.innerHTML = view.conversation(contact, historyFor(contact), draftFor(contact));
      bindConversation();
      scrollToLatest();
      return;
    }
    const contacts = allContacts();
    const previews = Object.fromEntries(contacts.map(contact => [contact.id, historyFor(contact).length ? historyFor(contact) : [{ text: contact.caption || 'A new conversation awaits.', time: '' }]]));
    root.innerHTML = screen === 'chats' ? view.home(contacts, previews, filter) : view.contactsPage(contacts.filter(contact => contact.kind !== 'group'));
    updateGreeting();
    const input = root.querySelector('.chat-search-input');
    input.value = search;
    filterRows(search);
    input.addEventListener('input', () => { search = input.value; filterRows(search); });
  }

  function scrollToLatest() {
    const scroller = root.querySelector('.chat-message-scroll');
    scroller.scrollTop = scroller.scrollHeight;
  }

  function bindConversation() {
    const input = root.querySelector('.chat-message-input');
    const send = root.querySelector('.chat-send');
    const resizeInput = () => {
      input.style.height = '23px';
      input.style.height = `${Math.min(input.scrollHeight, 85)}px`;
    };
    resizeInput();
    input.addEventListener('input', () => {
      drafts[activeContact] = input.value;
      if (store.get(activeContact)) store.saveDraft(activeContact, input.value);
      send.disabled = !input.value.trim();
      resizeInput();
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (!send.disabled) root.querySelector('.chat-composer').requestSubmit();
      }
    });
    root.querySelector('.chat-composer').addEventListener('submit', event => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      const message = { from: 'me', text, time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) };
      const contact = store.get(activeContact);
      if (contact) store.append(activeContact, message);
      else messages[activeContact].push(message);
      drafts[activeContact] = '';
      root.querySelector('.chat-message-list').insertAdjacentHTML('beforeend', view.messageBubble(message));
      if (contact) {
        const simulated = { from: 'them', text: 'Preview reply · Your message has its own place here. No model is connected yet.', time: message.time };
        store.append(activeContact, simulated);
        store.saveDraft(activeContact, '');
        root.querySelector('.chat-message-list').insertAdjacentHTML('beforeend', view.messageBubble(simulated));
      }
      input.value = '';
      resizeInput();
      send.disabled = true;
      root.querySelector('.chat-compose-status').textContent = store.notice() || (contact ? 'Saved locally · simulated reply · no API request.' : 'Added to preview · not sent.');
      scrollToLatest();
      input.focus({ preventScroll: true });
    });
  }

  function back() {
    if (!root || !activeContact) return false;
    const contactId = activeContact;
    activeContact = undefined;
    screen = previousScreen;
    render();
    root.querySelector(`[data-conversation="${contactId}"]`)?.focus({ preventScroll: true });
    return true;
  }

  function onClick(event) {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.hasAttribute('data-chat-back')) { back(); return; }
    if (button.dataset.chatTab) {
      screen = button.dataset.chatTab;
      search = '';
      render();
      root.querySelector('.chat-search-input')?.focus({ preventScroll: true });
    }
    if (button.dataset.chatFilter) {
      filter = button.dataset.chatFilter;
      render();
      root.querySelector(`[data-chat-filter="${filter}"]`).focus({ preventScroll: true });
    }
    if (button.dataset.conversation) {
      previousScreen = screen;
      activeContact = button.dataset.conversation;
      render();
      root.querySelector('[data-chat-back]').focus({ preventScroll: true });
    }
  }

  function unmount() {
    root?.removeEventListener('click', onClick);
    root = undefined;
    activeContact = undefined;
  }

  function mount(container, contactId) {
    unmount();
    root = container;
    screen = 'chats';
    previousScreen = 'chats';
    if (store.get(contactId)) activeContact = contactId;
    search = '';
    render();
    root.addEventListener('click', onClick);
  }

  window.IFMessages = { mount, unmount, back, updateGreeting };
})();
