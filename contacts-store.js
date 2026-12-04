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
  state.favorites = state.favorites && typeof state.favorites === 'object' && !Array.isArray(state.favorites) ? state.favorites : {};
  const clone = value => JSON.parse(JSON.stringify(value));
  function persist() {
    try { localStorage.setItem(key, JSON.stringify(state)); notice = ''; }
    catch { notice = 'Not saved to this device. Keep this page open and try saving again.'; }
    return !notice;
  }
  function save(profile) {
    window.IFWorldbooks?.validateSelection(profile);
    const before = clone(state);
    const id = profile.id || crypto.randomUUID();
    const previous = state.contacts.find(item => item.id === id);
    const contact = {
      id, name: String(profile.name).trim().slice(0, 60), caption: String(profile.caption || '').slice(0, 180),
      avatar: /^data:image\/(png|jpeg|webp);base64,/.test(profile.avatar || '') ? profile.avatar : '',
      prompt: String(profile.prompt || '').slice(0, 20000), useGlobal: profile.useGlobal !== false,
      lorebookIds: [...new Set(profile.lorebookIds ?? previous?.lorebookIds ?? [])].filter(id => typeof id === 'string'),
      provider: String(profile.provider || 'compatible'), baseUrl: String(profile.baseUrl || '').slice(0, 500),
      chatConnectionId: String(profile.chatConnectionId ?? previous?.chatConnectionId ?? ''),
      voiceConnectionId: String(profile.voiceConnectionId ?? previous?.voiceConnectionId ?? ''),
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
    if (!persist()) {
      state = before;
      throw Error(notice);
    }
    return clone(contact);
  }
  function thread(id) { return clone(state.threads[id] || []); }
  function remove(id) {
    if (!state.contacts.some(contact => contact.id === id)) throw Error('This profile is unavailable.');
    const groups = state.groups.filter(group => group.members.includes(id));
    if ([id, ...groups.map(group => group.id)].some(chat => window.IFMessages?.isReplying?.(chat) || window.IFCallClient?.owns(chat) || window.IFScheduledCalls?.owns(chat))) {
      throw Error('Finish replies/calls and cancel this companion’s appointment before deleting this profile.');
    }
    const previous = state;
    state = {...state, contacts: state.contacts.filter(contact => contact.id !== id),
      threads: {...state.threads}, drafts: {...state.drafts}, favorites: {...state.favorites},
      groups: state.groups.map(group => group.members.includes(id) ? {...group, members: group.members.filter(member => member !== id)} : group)};
    delete state.threads[id];
    delete state.drafts[id];
    delete state.favorites[id];
    if (persist()) return true;
    state = previous;
    return false;
  }
  function isFavorite(id) { return Object.hasOwn(state.favorites, id) ? state.favorites[id] === true : id === 'yan'; }
  function setFavorite(id, favorite) {
    if (!['yan', 'yueyue', 'our-room'].includes(id) && ![...state.contacts, ...state.groups].some(item => item.id === id)) return false;
    const previous = state.favorites;
    state.favorites = {...previous, [id]: favorite === true};
    if (persist()) return true;
    state.favorites = previous;
    return false;
  }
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
  function editMessage(id, index, expected, text) {
    const history = state.threads[id];
    if (typeof text !== 'string' || text.length > 60000 || !Number.isInteger(index)
      || !history?.[index] || JSON.stringify(history[index]) !== JSON.stringify(expected)) return false;
    if (!text.trim() && !expected.files?.length && !expected.stickers?.length) throw Error('Keep text or an attachment.');
    history[index] = {...expected, text};
    if (text !== expected.text) delete history[index].toolOffsets;
    if (persist()) return true;
    history[index] = expected;
    return false;
  }
  function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
    return value;
  }
  function messageContent(message) {
    return JSON.stringify(canonical({from: message.from, text: message.text, time: message.time, ...(message.toolTrace?.length ? {toolTrace:clone(message.toolTrace)} : {}), ...(message.toolOffsets?.length ? {toolOffsets:clone(message.toolOffsets)} : {}),
      createdAt: message.createdAt || '', thinking: message.thinking || '', usage: message.usage || null, author: message.author || '',
      quoteIndex: message.quoteIndex ?? null, stickers: message.stickers || [], files: message.files || [],questions:message.questions || []}));
  }
  function appendImported(history, incoming, counts) {
    const merged = [...history];
    const positions = new Map();
    const importedPositions = [];
    merged.forEach((message, index) => {
      if (message.id) positions.set(message.id, [...(positions.get(message.id) || []), index]);
    });
    for (const original of incoming) {
      const message = clone(original);
      if (Number.isInteger(message.quoteIndex)) message.quoteIndex = importedPositions[message.quoteIndex];
      const candidates = message.id ? positions.get(message.id) : null;
      if (candidates) {
        const match = candidates.find(index => messageContent(merged[index]) === messageContent(message));
        if (match === undefined) throw Error('This file contains a conflicting copy of a saved message. Nothing was imported.');
        importedPositions.push(match);
        counts.skipped++;
        continue;
      }
      importedPositions.push(merged.length);
      if (message.id) positions.set(message.id, [merged.length]);
      merged.push(message);
      counts.added++;
    }
    return merged;
  }
  function importConversations(conversations, targets = conversations.map(() => '')) {
    if (!Array.isArray(targets) || targets.length !== conversations.length || targets.some(id => typeof id !== 'string')) throw Error('Choose an import destination for every conversation.');
    const previous = state;
    const next = {...state, contacts: [...state.contacts], threads: {...state.threads}, drafts: {...state.drafts}};
    const counts = {created: 0, added: 0, skipped: 0};
    conversations.forEach((conversation, index) => {
      let id = targets[index];
      if (id) {
        if (!state.contacts.some(contact => contact.id === id)) throw Error('The selected companion is unavailable. Choose another destination.');
        if (window.IFMessages?.isReplying?.(id) || window.IFCallClient?.owns(id) || window.IFScheduledCalls?.owns(id)) throw Error('Finish replies/calls and cancel this companion’s appointment before importing. Nothing was imported.');
      } else {
        id = crypto.randomUUID();
        next.contacts.push({id, name: conversation.name, caption: 'Imported conversation', avatar: '', prompt: '', useGlobal: false,
          provider: 'compatible', baseUrl: '', model: '', custom: true, portrait: 'chat-portrait-custom'});
        next.threads[id] = [];
        next.drafts[id] = '';
        counts.created++;
      }
      next.threads[id] = appendImported(next.threads[id] || [], conversation.messages, counts);
    });
    state = next;
    if (persist()) return counts;
    state = previous;
    return false;
  }
  window.IFContactsStore = {
    list: () => clone(state.contacts), get: id => clone(state.contacts.find(item => item.id === id) || null),
    completeGroupRound(id) {
      const group = state.groups.find(item => item.id === id);
      if (group) { group.lastRoundMessageCount = state.threads[id].length; persist(); }
    },
    groups: () => clone(state.groups), getGroup: id => clone(state.groups.find(group => group.id === id) || null), saveGroup,
    reorderGroup(id, members) {
      const group = state.groups.find(item => item.id === id);
      if (!group || !Array.isArray(members) || members.length !== group.members.length || new Set(members).size !== members.length || members.some(member => !group.members.includes(member))) throw Error('Keep the current group members.');
      if (window.IFMessages?.isReplying?.(id)) throw Error('Finish or stop the group reply before changing its order.');
      const previous = group.members;
      group.members = [...members];
      if (persist()) return true;
      group.members = previous;
      return false;
    },
    setSummaryProfile(id, profileId) {
      const group = state.groups.find(item => item.id === id);
      if (!group?.members.includes(profileId) || !state.contacts.some(profile => profile.id === profileId)) throw Error('Choose a current group companion.');
      const previous = group.summaryProfileId;
      group.summaryProfileId = profileId;
      if (persist()) return true;
      group.summaryProfileId = previous;
      return false;
    },
    save, remove, thread, append, removeMessage, editMessage, isFavorite, setFavorite, notice: () => notice,
    exportConversations(contactId) {
      return state.contacts.filter(contact => (!contactId || contact.id === contactId) && state.threads[contact.id]?.length).map(contact => ({ name: contact.name, messages: thread(contact.id).map(message => ({...(message.questions ? {questions: clone(message.questions)} : {}), ...(message.id ? {id: message.id} : {}), ...(message.createdAt ? {createdAt: message.createdAt} : {}), ...(Number.isInteger(message.quoteIndex) ? {quoteIndex: message.quoteIndex} : {}), from: message.from, text: message.text, time: message.time, ...(message.toolTrace?.length ? {toolTrace:clone(message.toolTrace)} : {}), ...(message.toolOffsets?.length ? {toolOffsets:clone(message.toolOffsets)} : {}), ...(message.from === 'them' && message.thinking ? {thinking: message.thinking, ...(message.thinkingLabel ? {thinkingLabel:message.thinkingLabel} : {})} : {}), ...(message.from === 'them' && message.usage ? {usage: clone(message.usage)} : {}), ...(message.author ? { author: message.author } : {}), ...(message.stickers?.length ? {stickers: clone(message.stickers)} : {}), ...(message.files?.length ? {files: message.files.map(window.IFFileStore.snapshot)} : {}) })) }));
    },
    importConversations,
    global: () => state.globalPrompt,
    saveGlobal(text) {
      const previous = state.globalPrompt;
      state.globalPrompt = text.slice(0, 20000);
      if (persist()) return true;
      state.globalPrompt = previous;
      return false;
    },
    draft: id => state.drafts[id] || '',
    saveDraft(id, text) { state.drafts[id] = text; persist(); },
    combined(profile) { return [profile.useGlobal !== false ? state.globalPrompt : '', profile.prompt].filter(Boolean).join('\n\n'); }
  };
})();
