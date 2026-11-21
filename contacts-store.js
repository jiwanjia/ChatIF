/* Device-local profiles and isolated preview threads. No transport or credentials. */
(() => {
  const key = 'if-contacts-v1';
  let state = { version: 1, globalPrompt: '', contacts: [], threads: {}, drafts: {} };
  let notice = '';
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.version !== 1 || !Array.isArray(saved.contacts) || !saved.threads || !saved.drafts) throw Error('Invalid profiles');
      state = saved;
    }
  } catch { notice = 'Saved data could not be read. This session still works; the original data is kept.'; }
  state.groups = Array.isArray(state.groups) ? state.groups : [];
  const clone = value => JSON.parse(JSON.stringify(value));
  function persist() {
    try { localStorage.setItem(key, JSON.stringify(state)); notice = ''; }
    catch { notice = 'Not saved to this device. Keep this page open and try saving again.'; }
    return !notice;
  }
  function save(profile) {
    const id = profile.id || crypto.randomUUID();
    const previous = state.contacts.find(item => item.id === id);
    const contact = {
      id, name: String(profile.name).trim().slice(0, 60), caption: String(profile.caption || '').slice(0, 180),
      avatar: /^data:image\/(png|jpeg|webp);base64,/.test(profile.avatar || '') ? profile.avatar : '',
      prompt: String(profile.prompt || '').slice(0, 20000), useGlobal: profile.useGlobal !== false,
      provider: String(profile.provider || 'compatible'), baseUrl: String(profile.baseUrl || '').slice(0, 500),
      voiceProvider: String(profile.voiceProvider ?? previous?.voiceProvider ?? ''),
      voiceBaseUrl: String(profile.voiceBaseUrl ?? previous?.voiceBaseUrl ?? '').slice(0, 500),
      voiceId: String(profile.voiceId ?? previous?.voiceId ?? '').slice(0, 150),
      voiceModel: String(profile.voiceModel ?? previous?.voiceModel ?? '').slice(0, 150),
      voiceAsrModel: String(profile.voiceAsrModel ?? previous?.voiceAsrModel ?? '').slice(0, 150),
      toolSettings: clone(profile.toolSettings ?? previous?.toolSettings ?? {}),
      model: String(profile.model || '').slice(0, 150), stickerTools: profile.stickerTools ?? previous?.stickerTools ?? true, custom: true, portrait: 'chat-portrait-custom'
    };
    if (!contact.name) throw Error('Please give your contact a name.');
    const index = state.contacts.findIndex(item => item.id === id);
    if (index < 0) state.contacts.push(contact);
    else state.contacts[index] = contact;
    if (!Object.hasOwn(state.threads, id)) state.threads[id] = [];
    persist();
    return clone(contact);
  }
  function thread(id) { return clone(state.threads[id] || []); }
  function append(id, message) {
    if (![...state.contacts, ...state.groups].some(item => item.id === id)) return false;
    state.threads[id].push({id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...message});
    if (persist()) return true;
    state.threads[id].pop();
    return false;
  }
  function saveGroup(name, members) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 60) throw Error('Give the group a name up to 60 characters.');
    if (!Array.isArray(members) || members.length < 2 || members.length > 8 || new Set(members).size !== members.length
        || members.some(id => !state.contacts.some(contact => contact.id === id))) throw Error('Choose 2–8 different saved contacts.');
    const group = {id: crypto.randomUUID(), name: name.trim(), members: [...members], kind: 'group', savedGroup: true,
      portrait: 'chat-portrait-group', caption: 'Group conversation'};
    state.groups.push(group);
    state.threads[group.id] = [];
    if (!persist()) {
      state.groups.pop();
      delete state.threads[group.id];
      throw Error(notice);
    }
    return clone(group);
  }
  function removeMessage(id, index, expected) {
    const history = state.threads[id];
    if (!Number.isInteger(index) || !history?.[index] || JSON.stringify(history[index]) !== JSON.stringify(expected)) return false;
    const previous = history;
    const group = state.groups.find(item => item.id === id);
    const previousCount = group?.lastRoundMessageCount;
    state.threads[id] = history.filter((_, position) => position !== index).map(message => {
      const next = {...message};
      if (next.quoteIndex === index) delete next.quoteIndex;
      else if (next.quoteIndex > index) next.quoteIndex--;
      return next;
    });
    if (group && previousCount > index) group.lastRoundMessageCount--;
    if (persist()) return true;
    state.threads[id] = previous;
    if (group) group.lastRoundMessageCount = previousCount;
    return false;
  }
  window.IFContactsStore = {
    list: () => clone(state.contacts), get: id => clone(state.contacts.find(item => item.id === id) || null),
    completeGroupRound(id) {
      const group = state.groups.find(item => item.id === id);
      if (group) { group.lastRoundMessageCount = state.threads[id].length; persist(); }
    },
    groups: () => clone(state.groups), getGroup: id => clone(state.groups.find(group => group.id === id) || null), saveGroup,
    save, thread, append, removeMessage, notice: () => notice,
    exportConversations(contactId) {
      return state.contacts.filter(contact => (!contactId || contact.id === contactId) && state.threads[contact.id]?.length).map(contact => ({ name: contact.name, messages: thread(contact.id).map(message => ({ ...(message.id ? {id: message.id} : {}), ...(message.createdAt ? {createdAt: message.createdAt} : {}), ...(Number.isInteger(message.quoteIndex) ? {quoteIndex: message.quoteIndex} : {}), from: message.from, text: message.text, time: message.time, ...(message.from === 'them' && message.thinking ? {thinking: message.thinking} : {}), ...(message.author ? { author: message.author } : {}), ...(message.stickers?.length ? {stickers: clone(message.stickers)} : {}), ...(message.files?.length ? {files: message.files.map(window.IFFileStore.snapshot)} : {}) })) }));
    },
    importConversations(conversations) {
      const imported = conversations.map(conversation => ({
        id: crypto.randomUUID(), name: conversation.name, caption: 'Imported conversation', avatar: '', prompt: '', useGlobal: false,
        provider: 'compatible', baseUrl: '', model: '', custom: true, portrait: 'chat-portrait-custom', messages: clone(conversation.messages)
      }));
      for (const { messages, ...contact } of imported) {
        state.contacts.push(contact);
        state.threads[contact.id] = messages;
        state.drafts[contact.id] = '';
      }
      return persist();
    },
    global: () => state.globalPrompt,
    saveGlobal(text) { state.globalPrompt = text.slice(0, 20000); return persist(); },
    draft: id => state.drafts[id] || '',
    saveDraft(id, text) { state.drafts[id] = text; persist(); },
    combined(profile) { return [profile.useGlobal !== false ? state.globalPrompt : '', profile.prompt].filter(Boolean).join('\n\n'); }
  };
})();
