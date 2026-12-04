(() => {
  const view = window.IFMessagesView;
  const sampleContacts = window.IFEdition.personal ? [
    { id: 'yan', name: 'Yan', portrait: 'chat-portrait-yan', caption: 'A little corner of our own.' },
    { id: 'yueyue', name: 'Yueyue', portrait: 'chat-portrait-yueyue', caption: 'Notes to yourself.' },
    { id: 'our-room', name: 'Our little room', portrait: 'chat-portrait-group', kind: 'group', caption: 'A shared space · 2 members' }
  ] : [];
  const messages = {
    yan: [
      { from: 'them', text: '给今天的小事，留一个柔软的位置。', time: '09:41' },
      { from: 'me', text: '那就从一句早安开始吧。♡', time: '09:42' },
      { from: 'them', text: 'Good morning, little world.', time: '09:42' }
    ],
    yueyue: [{ from: 'them', text: 'A thought, a daydream, a little note to keep.', time: '09:41' }],
    'our-room': [{ from: 'them', author: window.IFEdition.personal ? 'Yan' : 'Companion', text: 'A place for all our little moments.', time: '09:41' }]
  };
  const drafts = {};
  const pending = new Map();
  const outcomes = new Map();
  const selectedStickers = new Map();
  const selectedFiles = new Map();
  const selectedSaved = new Map();
  const saving = new Set();
  let root;
  let openContacts = () => {};
  let activeContact;
  let filter = 'chats';
  let search = '';
  const store = window.IFContactsStore;
  const allContacts = () => [...sampleContacts.map(contact => ['yan', 'yueyue'].includes(contact.id)
    ? { ...contact, name: window.IFOurProfiles.get(contact.id).name } : contact), ...store.list(), ...store.groups()]
    .map(contact => ({...contact, favorite: store.isFavorite(contact.id)}));
  function historyFor(contact) { return contact.custom || contact.savedGroup ? store.thread(contact.id) : messages[contact.id]; }
  function draftFor(contact) { return contact.custom || contact.savedGroup ? store.draft(contact.id) : drafts[contact.id] || ''; }

  function updateGreeting() {
    const heading = root?.querySelector('.chat-greeting');
    if (!heading) return;
    const hour = new Date().getHours();
    const greeting = hour >= 5 && hour < 11 ? '早上好' : hour >= 11 && hour < 14 ? '中午好' : hour >= 14 && hour < 18 ? '下午好' : '晚上好';
    heading.textContent = `${greeting}，${window.IFOurProfiles.get('yueyue').name}`;
  }

  function filterRows(query) {
    const normalized = query.trim().toLocaleLowerCase();
    const rows = [...root.querySelectorAll('.chat-conversations .conversation-row')];
    rows.forEach(row => { row.hidden = !row.textContent.toLocaleLowerCase().includes(normalized); });
    root.querySelector('.chat-empty').hidden = rows.some(row => !row.hidden);
  }

  function render(autoVoice = []) {
    if (!root) return;
    window.IFChatChoices?.close();
    window.IFChatAppearance.close();
    window.IFMessageActions.close();
    window.IFChatNoteSelection.detach();
    window.IFChatCollections.detach();
    window.IFNoteRange.close();
    window.IFHistoryWindow.close();
    window.IFStickerPicker.close();
    window.IFGroupComposer.close();
    window.IFChatAttachments.close();
    window.IFChatVoice.close();
    window.IFFiles.unmount();
    window.IFStickers.releaseImages();
    window.IFChatImages.release();
    if (activeContact) {
      const contact = allContacts().find(item => item.id === activeContact);
      const history = historyFor(contact);
      root.innerHTML = view.conversation(contact, history, draftFor(contact), selectedStickers.get(contact.id) || [], selectedFiles.get(contact.id) || [], window.IFMessageActions.selected(contact.id, history), window.IFHistoryWindow.range(contact.id, history.length), selectedSaved.get(contact.id) || [], historyMarkers(contact));
      if (!window.IFChatNoteSelection.active(contact.id)) window.IFMessageActions.bind(root, {id: contact.id, history,
        onQuote() { render(); root.querySelector('.chat-message-input').focus({preventScroll: true}); },
        onDelete(index, expected) { deleteMessage(contact, index, expected); },
        onEdit(index, expected, text) {
          if (saving.has(contact.id) || pending.has(contact.id)) throw Error('Wait for this reply to finish or stop it first.');
          if (contact.custom || contact.savedGroup) {
            if (!store.editMessage(contact.id,index,expected,text)) throw Error(store.notice() || 'Message changed. Open its actions again.');
            window.IFSessionMemory.resetConversation(contact.id);
          } else messages[contact.id][index] = {...expected,text};
          window.IFMessageActions.clear(contact.id);
          renderKeepingPosition();
        },
        onSave: contact.custom || contact.savedGroup ? index => window.IFChatCollections.toggle(index) : undefined,
        isSaved: index => window.IFChatCollections.isCollected(index)});
      window.IFChatAppearance.apply(root, contact.id);
      bindConversation();
      if (window.IFChatNoteSelection.active(contact.id)) {
        window.IFChatNoteSelection.attach(root, {conversation: contact, busy: pending.has(contact.id),
          onCancel() { window.IFChatNoteSelection.cancel(); renderKeepingPosition(); },
          onSummarize: range => requestNote(contact, range)});
      } else if (contact.custom || contact.savedGroup) {
        window.IFChatCollections.bind(root, {conversation: contact, history, onStatus(text) {
          outcomes.set(contact.id, {text});
          if (root && activeContact === contact.id) updateRequestState(contact);
        }});
      }
      window.IFHistoryWindow.bind(root, loadEarlier);
      if (contact.custom && window.IFSessionMemory.estimate(history) >= 200000) {
        const entry = window.IFSessionMemory.saved(contact.id, contact.id);
        const active = entry ? history.slice(entry.count) : history;
        if (window.IFSessionMemory.estimate(active) + window.IFSessionMemory.estimate(entry?.text || '') >= 200000) {
          const banner = document.createElement('p');
          banner.className = 'chat-context-notice';
          banner.textContent = 'Context is above ~200,000 tokens. Compression is recommended; configure it in Contacts → Profile.';
          root.querySelector('.chat-thread-header').after(banner);
        }
      }
      updateRequestState(contact);
      window.IFChatResponseView.show(root, contact.id);
      scrollToLatest();
      window.IFStickers.showImages(root);
      window.IFChatImages.show(root);
      window.IFChatComponents.showInlineFiles(root);
      window.IFChatVoice.showMessages(root, autoVoice);
      return;
    }
    window.IFChatNoteSelection.cancel();
    window.IFChatAppearance.pageBackground(root);
    const contacts = allContacts();
    const previews = Object.fromEntries(contacts.map(contact => [contact.id, historyFor(contact).length ? historyFor(contact) : [{ text: contact.caption || 'A new conversation awaits.', time: '' }]]));
    root.innerHTML = view.home(contacts, previews, filter);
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

  function renderKeepingPosition() {
    const scroller = root?.querySelector('.chat-message-scroll');
    if (!scroller) { render(); return; }
    const top = scroller.scrollTop;
    const anchor = [...scroller.querySelectorAll('[data-message-index]')].find(node => node.getBoundingClientRect().bottom > scroller.getBoundingClientRect().top);
    const index = anchor?.dataset.messageIndex;
    const offset = anchor?.getBoundingClientRect().top;
    render();
    const next = root.querySelector('.chat-message-scroll');
    next.scrollTop = top;
    const restored = root.querySelector(`[data-message-index="${index}"]`);
    if (restored && offset !== undefined) next.scrollTop += restored.getBoundingClientRect().top - offset;
  }

  async function selectForNote(contact) {
    try {
      const container = root;
      const profile = window.IFNoteSummary.profileFor(contact);
      if (!profile) throw Error('Add a summary companion before making a note.');
      const history = store.thread(contact.id);
      const start = await window.IFSessionMemory.boundary(contact.id, profile.id, history, contact.savedGroup);
      if (root !== container || activeContact !== contact.id || pending.has(contact.id) || window.IFChatNoteSelection.active(contact.id)) return;
      window.IFChatNoteSelection.start(contact, history, start);
      renderKeepingPosition();
    } catch (error) { outcomes.set(contact.id, {text: error.message}); if (root && activeContact === contact.id) updateRequestState(contact); }
  }

  function historyMarkers(contact) {
    return window.IFSessionMemory.markers(contact.id, contact.id, historyFor(contact).length, contact.savedGroup);
  }

  function loadEarlier() {
    const contact = allContacts().find(item => item.id === activeContact);
    const scroller = root.querySelector('.chat-message-scroll');
    const previousHeight = scroller.scrollHeight;
    const previousTop = scroller.scrollTop;
    window.IFHistoryWindow.earlier(contact.id, historyFor(contact).length, historyMarkers(contact));
    render();
    const next = root.querySelector('.chat-message-scroll');
    next.scrollTop = previousTop + next.scrollHeight - previousHeight;
  }

  function deleteMessage(contact, index, expected) {
    if (saving.has(contact.id)) { root.querySelector('.chat-status-text').textContent = 'Wait for the message to finish saving.'; return; }
    const controller = pending.get(contact.id);
    if (controller) { controller.messageDeleted = true; controller.abort(); }
    if (contact.custom || contact.savedGroup) {
      if (!store.removeMessage(contact.id, index, expected)) {
        outcomes.set(contact.id, {text: store.notice() || 'Message changed. Open its actions again.'});
        render(); return;
      }
      window.IFSessionMemory.resetConversation(contact.id);
    } else {
      const history = messages[contact.id];
      history.splice(index, 1);
      for (const message of history) {
        if (message.quoteIndex === index) delete message.quoteIndex;
        else if (message.quoteIndex > index) message.quoteIndex--;
      }
    }
    window.IFMessageActions.removed(contact.id, index, historyFor(contact));
    outcomes.set(contact.id, {text: 'Message deleted.'});
    const scroller = root.querySelector('.chat-message-scroll');
    const top = scroller.scrollTop;
    render();
    root.querySelector('.chat-message-scroll').scrollTop = top;
  }

  function updateRequestState(contact) {
    if (!contact.custom && !contact.savedGroup) return;
    const waiting = pending.has(contact.id) || saving.has(contact.id);
    const history = store.thread(contact.id);
    const roundComplete = contact.savedGroup && contact.lastRoundMessageCount === history.length;
    const retry = !waiting && (contact.savedGroup ? history.length > 0 && !roundComplete : history.at(-1)?.from === 'me');
    const hasDraft = Boolean(draftFor(contact).trim() || selectedStickers.get(contact.id)?.length || selectedFiles.get(contact.id)?.length || selectedSaved.get(contact.id)?.length);
    root.querySelector('.chat-message-input').disabled = waiting;
    const send = root.querySelector('.chat-send[type=submit]');
    send.hidden = waiting || (retry && !hasDraft);
    send.disabled = waiting || !hasDraft;
    root.querySelector('[data-open-attachments]').disabled = waiting;
    root.querySelector('[data-open-stickers]').disabled = waiting;
    root.querySelector('[data-chat-stop]').hidden = !waiting;
    root.querySelector('[data-chat-retry]').hidden = waiting || !retry || hasDraft;
    const remember = root.querySelector('[data-remember]');
    if (remember) remember.disabled = waiting || !history.length;
    root.querySelector('.chat-status-text').textContent = store.notice() || (waiting ? outcomes.get(contact.id)?.text || 'Waiting for a reply…' : outcomes.get(contact.id)?.text || (retry ? (contact.savedGroup ? 'Group round unfinished. Retry starts a new pass.' : 'Your last message has no reply yet. Retry when ready.') : contact.savedGroup ? (roundComplete ? 'Group round complete.' : 'Companions may reply or stay quiet.') : 'Messages go directly to your configured API.'));
  }

  function newVoiceFiles(id, start) {
    return store.thread(id).slice(start).filter(message => message.from === 'them')
      .flatMap(message => (message.files || []).filter(file => file.type.startsWith('audio/')).map(file => file.id));
  }

  async function requestGroupReply(group) {
    if (pending.has(group.id)) return;
    const startIndex = store.thread(group.id).length;
    const controller = new AbortController();
    pending.set(group.id, controller);
    window.IFBackgroundReplies?.begin(group.id);
    outcomes.delete(group.id);
    if (root && activeContact === group.id) render();
    try {
      const result = await window.IFGroupChat.reply(group, {
        signal: controller.signal,
        onUpdate(update) {
          if (controller.signal.aborted) return;
          window.IFChatResponseView.update(root && activeContact === group.id ? root : null, group.id, update);
        },
        onSaved() {
          window.IFChatResponseView.clear(root && activeContact === group.id ? root : null, group.id);
          if (root && activeContact === group.id) render();
        },
        onStatus(text) {
          if (controller.signal.aborted) return;
          outcomes.set(group.id, {text});
          if (root && activeContact === group.id) render();
        },
      });
      if (result.complete && !controller.signal.aborted) store.completeGroupRound(group.id);
      if (!controller.messageDeleted) outcomes.set(group.id, {text: result.text});
    } catch (error) { if (!controller.messageDeleted) outcomes.set(group.id, {text: error.message}); }
    finally {
      window.IFChatResponseView.clear(root && activeContact === group.id ? root : null, group.id);
      pending.delete(group.id);
      window.IFBackgroundReplies?.end(group.id);
      if (root && activeContact === group.id) render(newVoiceFiles(group.id, startIndex));
    }
  }
  async function requestNote(conversation, {profile, start, end, indices}) {
    if (pending.has(conversation.id)) return;
    if (!profile || (conversation.savedGroup && !store.setSummaryProfile(conversation.id, profile.id))) {
      outcomes.set(conversation.id, {text: store.notice() || 'Choose an available summary companion.'});
      updateRequestState(conversation);
      return;
    }
    const controller = new AbortController();
    pending.set(conversation.id, controller);
    outcomes.set(conversation.id, {text: 'Preparing text summary…'});
    renderKeepingPosition();
    try {
      await window.IFNoteSummary.create(profile, conversation, start, end, {signal: controller.signal, indices, onStatus(text) {
        outcomes.set(conversation.id, {text});
        if (root && activeContact === conversation.id) updateRequestState(conversation);
      }});
      if (window.IFChatNoteSelection.active(conversation.id)) window.IFChatNoteSelection.cancel();
      outcomes.set(conversation.id, {text: 'Note saved in Notes. Original messages kept.'});
    } catch (error) { outcomes.set(conversation.id, {text: error.message}); }
    finally {
      pending.delete(conversation.id);
      if (root && activeContact === conversation.id) renderKeepingPosition();
    }
  }

  async function requestReply(contact) {
    if (window.IFCallClient?.owns(contact.id)) {
      outcomes.set(contact.id, {failed: true, text: 'Finish the voice call and save its text before starting a chat reply.'});
      if (root && activeContact === contact.id) updateRequestState(contact);
      return;
    }
    if (pending.has(contact.id)) return;
    const startIndex = store.thread(contact.id).length;
    const controller = new AbortController();
    pending.set(contact.id, controller);
    window.IFBackgroundReplies?.begin(contact.id);
    outcomes.delete(contact.id);
    if (root && activeContact === contact.id) render();
    try {
      const showStatus = text => { if (controller.signal.aborted) return; outcomes.set(contact.id, {text}); if (root && activeContact === contact.id) updateRequestState(contact); };
      const toolTurn = await window.IFChatTools.createTurn(contact.id, {profile: contact, signal: controller.signal, stickersEnabled: contact.stickerTools !== false});
      const notes = window.IFToolSettings.settings(contact).notebook && window.IFNotebookStore ? await window.IFNotebookStore.overview(contact.id) : '';
      const instructions = window.IFWorldbookRuntime?.build(contact, store.thread(contact.id)).text ?? store.combined(contact);
      const prompt = [instructions, notes].filter(Boolean).join('\n\n');
      const context = await window.IFSessionMemory.prepare(contact, store.thread(contact.id), prompt, {signal: controller.signal, onStatus: showStatus, overheadTokens: window.IFSessionMemory.estimate(toolTurn.tools) + 2048});
      if (controller.signal.aborted) throw Error('Stopped. You can retry when ready.');
      const currentMessageId = store.thread(contact.id).findLast(message => message.from === 'me')?.id;
      const reply = await window.IFChatAPI.send(contact, context.history, prompt, {signal: controller.signal, toolTurn, currentMessageId,
        onUpdate(update) {
          if (controller.signal.aborted) return;
          window.IFChatResponseView.update(root && activeContact === contact.id ? root : null, contact.id, {...update, author:contact.name,authorId:contact.id});
        }});
      if (controller.messageDeleted || (controller.signal.aborted && !reply.incomplete)) throw Error('Stopped.');
      await window.IFChatTools.saveReply(contact.id, contact, reply, {}, reply.incomplete ? undefined : controller.signal);
      outcomes.set(contact.id, { text: [context.warning, reply.warning,
        reply.truncated ? 'Reply saved · output limit reached.' : reply.incomplete ? 'Completed attachments are visible below.' : 'Reply saved on this device.'].filter(Boolean).join(' · ') });
    } catch (error) { if (!controller.messageDeleted) outcomes.set(contact.id, { failed: true, text: error.message }); }
    finally {
      window.IFChatResponseView.clear(root && activeContact === contact.id ? root : null, contact.id);
      pending.delete(contact.id);
      window.IFBackgroundReplies?.end(contact.id);
      if (root && activeContact === contact.id) render(newVoiceFiles(contact.id, startIndex));
    }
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
      if (store.get(activeContact) || store.getGroup(activeContact)) store.saveDraft(activeContact, input.value);
      const contact = store.get(activeContact) || store.getGroup(activeContact);
      if (contact) updateRequestState(contact);
      else send.disabled = !input.value.trim() && !selectedStickers.get(activeContact)?.length && !selectedFiles.get(activeContact)?.length && !selectedSaved.get(activeContact)?.length;
      resizeInput();
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (!send.disabled) root.querySelector('.chat-composer').requestSubmit();
      }
    });
    const submitMessage = async (choiceText) => {
      const choice = typeof choiceText === 'string';
      const contactId = activeContact;
      if (window.IFCallClient?.owns(contactId)) {
        root.querySelector('.chat-status-text').textContent = 'Finish the voice call and save its text before sending here. Your draft is kept.';
        return false;
      }
      const text = choice ? choiceText : input.value.trim();
      const stickers = choice ? [] : selectedStickers.get(activeContact) || [];
      const files = choice ? [] : selectedFiles.get(activeContact) || [];
      const saved = choice ? [] : selectedSaved.get(activeContact) || [];
      if (pending.has(contactId) || saving.has(contactId) || (!text && !stickers.length && !files.length && !saved.length)) return false;
      const sharedText = window.IFNotebookStore.attachmentText(saved, window.IFOurProfiles.get('yueyue').name);
      const message = {id: crypto.randomUUID(), createdAt: new Date().toISOString(), from: 'me', text: [text, sharedText].filter(Boolean).join('\n\n'),
        ...(files.length ? {files} : {}), ...(stickers.length ? {stickers} : {}), time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) };
      const contact = store.get(activeContact) || store.getGroup(activeContact);
      const quoteIndex = window.IFMessageActions.selected(contactId, historyFor(contact || allContacts().find(item => item.id === contactId)));
      if (!choice && Number.isInteger(quoteIndex)) message.quoteIndex = quoteIndex;
      if (contact && !store.append(activeContact, message)) { root.querySelector('.chat-status-text').textContent = store.notice(); return false; }
      if (!choice) { selectedSaved.delete(contactId); window.IFMessageActions.clear(contactId); }
      window.IFHistoryWindow?.reset(contactId);
      if (contact && (files.length || stickers.length)) {
        saving.add(contactId);
        send.disabled = true;
        try {
          const sharedFiles = [...files, ...await window.IFStickers.files(stickers)];
          await window.IFFileStore.share(sharedFiles, {conversationId: contact.id, chatName: contact.name, messageId: message.id,
            senderId: 'user', senderName: window.IFOurProfiles.get('yueyue').name, at: message.createdAt});
        } catch (error) {
          saving.delete(contactId);
          selectedFiles.delete(contact.id);
          selectedStickers.delete(contact.id);
          store.saveDraft(contact.id, '');
          outcomes.set(contact.id, {text: `Message saved, but files were not shared with the model. ${error.message}`});
          if (root && activeContact === contact.id) render();
          return;
        }
        saving.delete(contactId);
      }
      if (!contact) messages[contactId].push(message);
      if (!choice) {
        drafts[contactId] = '';
        selectedStickers.delete(contactId);
        selectedFiles.delete(contactId);
      }
      if (contact) {
        if (!choice) store.saveDraft(contactId, '');
        if (!text && stickers.length && !files.length && !saved.length) {
          if (contact.savedGroup) store.completeGroupRound(contactId);
          outcomes.set(contactId, {text: 'Sticker sent.'});
          if (root && activeContact === contactId) {
            render();
            root.querySelector('.chat-message-input').focus({preventScroll: true});
          }
          return;
        }
        if (contact.savedGroup) requestGroupReply(contact);
        else requestReply(contact);
        return true;
      }
      input.value = '';
      resizeInput();
      send.disabled = true;
      root.querySelector('.chat-status-text').textContent = 'Added to preview · not sent.';
      render();
      root.querySelector('.chat-message-input').focus({ preventScroll: true });
      return true;
    };
    root.querySelector('.chat-composer').addEventListener('submit', event => {
      event.preventDefault(); submitMessage();
    });
    const choiceContact = activeContact;
    const contact = allContacts().find(item => item.id === choiceContact);
    if (contact) window.IFChatChoices?.bind(root,{id:choiceContact,history:historyFor(contact),
      busy:() => activeContact !== choiceContact || pending.has(choiceContact) || saving.has(choiceContact),
      send:text => activeContact === choiceContact ? submitMessage(text) : false});
  }

  function back() {
    if (!root || !activeContact) return false;
    const contactId = activeContact;
    activeContact = undefined;
    render();
    root.querySelector(`[data-conversation="${contactId}"]`)?.focus({ preventScroll: true });
    return true;
  }

  function onClick(event) {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.hasAttribute('data-history-earlier') || button.hasAttribute('data-history-latest')) {
      if (button.hasAttribute('data-history-earlier')) loadEarlier();
      else { window.IFHistoryWindow.reset(activeContact); render(); }
      return;
    }
    if (button.hasAttribute('data-chat-appearance')) {
      const contact = allContacts().find(item => item.id === activeContact);
      window.IFChatAppearance.mount(root, contact, renderKeepingPosition);
      return;
    }
    if (button.hasAttribute('data-remember')) {
      const contact = store.get(activeContact) || store.getGroup(activeContact);
      if (contact && !pending.has(contact.id)) selectForNote(contact);
      return;
    }
    if (button.dataset.removeSaved) {
      selectedSaved.set(activeContact, (selectedSaved.get(activeContact) || []).filter(item => item.id !== button.dataset.removeSaved));
      render(); return;
    }
    if (button.dataset.removeFile) {
      selectedFiles.set(activeContact, (selectedFiles.get(activeContact) || []).filter(file => file.id !== button.dataset.removeFile));
      render(); return;
    }
    if (button.dataset.viewFile) {
      window.IFFilePreview.open(root.querySelector('.chat-thread'), button.dataset.viewFile);
      return;
    }
    if (button.hasAttribute('data-open-attachments')) {
      const contact = allContacts().find(item => item.id === activeContact);
      if (pending.has(contact.id)) return;
      window.IFChatAttachments.mount(root.querySelector('.chat-thread'), {
        contact,
        onSaved(items) {
          if (!root || activeContact !== contact.id || pending.has(contact.id)) return;
          const combined = [...new Map([...(selectedSaved.get(contact.id) || []), ...items].map(item => [item.id, item])).values()];
          if (combined.length > 4 || combined.reduce((sum, item) => sum + item.excerpt.length, 0) > 60000) {
            outcomes.set(contact.id, {text: 'Attach up to four excerpts and 60,000 characters in total.'});
          } else selectedSaved.set(contact.id, combined);
          render();
        },
        onStickers() { openStickers(contact.id); },
        onSelect(files, transcript) {
          if (!root || activeContact !== contact.id || pending.has(contact.id)) return;
          if (transcript) {
            const previous = draftFor(contact);
            if (previous.length + transcript.length + 1 > 4000) {
              outcomes.set(contact.id, {text: 'Transcript was saved as audio in Files. Clear the current draft before transcribing into this message.'});
              render(); return;
            }
            const text = [previous, transcript].filter(Boolean).join('\n');
            drafts[contact.id] = text;
            if (contact.custom || contact.savedGroup) store.saveDraft(contact.id, text);
          }
          selectedFiles.set(contact.id, [...new Map([...(selectedFiles.get(contact.id) || []), ...files].map(file => [file.id, file])).values()].slice(0, 8));
          render();
        },
      });
      return;
    }
    if (button.hasAttribute('data-sticker-clear')) { selectedStickers.delete(activeContact); render(); return; }
    if (button.hasAttribute('data-open-stickers')) {
      openStickers(activeContact); return;
    }
    handleNavigation(button);
  }

  function openStickers(contactId) {
      if (pending.has(contactId)) return;
      const contact = store.get(contactId);
      window.IFStickerPicker.mount(root.querySelector('.chat-thread'), {
        custom: !!contact, enabled: contact?.stickerTools !== false,
        onTools(enabled) { if (contact) store.save({...contact, stickerTools: enabled}); },
        onSelect(sticker) {
          if (root && activeContact === contactId && !pending.has(contactId)) {
            selectedStickers.set(contactId, [sticker]);
            render();
          }
        },
      });
  }

  function handleNavigation(button) {
    if (button.hasAttribute('data-favorite-id')) {
      const id = button.dataset.favoriteId;
      const favorite = !store.isFavorite(id);
      if (!store.setFavorite(id, favorite)) {
        root.querySelector('.chat-list-status').textContent = store.notice() || 'Favorite could not be saved.';
        return;
      }
      const name = allContacts().find(contact => contact.id === id).name;
      button.setAttribute('aria-pressed', String(favorite));
      button.setAttribute('aria-label', `${favorite ? 'Remove from favorites' : 'Add to favorites'}: ${name}`);
      root.querySelector('.chat-list-status').textContent = '';
      if (filter === 'favorites') {
        render();
        root.querySelector('[data-chat-filter=favorites]').focus({preventScroll: true});
      }
      return;
    }
    if (button.hasAttribute('data-chat-stop')) { pending.get(activeContact)?.abort(); return; }
    if (button.hasAttribute('data-chat-retry')) { const contact = store.get(activeContact) || store.getGroup(activeContact); if (contact?.savedGroup) requestGroupReply(contact); else if (contact) requestReply(contact); return; }
    if (button.hasAttribute('data-chat-back')) { back(); return; }
    if (button.hasAttribute('data-open-contacts')) { openContacts(); return; }
    if (button.hasAttribute('data-create-group')) {
      window.IFGroupComposer.mount(root, group => {
        activeContact = group.id;
        filter = 'groups';
        render();
      });
      return;
    }
    if (button.dataset.chatFilter) {
      filter = button.dataset.chatFilter;
      render();
      root.querySelector(`[data-chat-filter="${filter}"]`).focus({ preventScroll: true });
    }
    if (button.dataset.conversation) {
      activeContact = button.dataset.conversation;
      render();
      root.querySelector('[data-chat-back]').focus({ preventScroll: true });
    }
  }

  function unmount() {
    window.IFChatChoices?.close();
    window.IFChatAppearance.pageBackground(root);
    window.IFChatNoteSelection.cancel();
    window.IFChatCollections.detach();
    window.IFNoteRange.close();
    window.IFHistoryWindow.close();
    window.IFChatAppearance.close();
    window.IFMessageActions.close();
    window.IFChatVoice.close();
    window.IFChatAttachments.close();
    window.IFFiles.unmount();
    window.IFStickerPicker.close();
    window.IFGroupComposer.close();
    window.IFStickers.releaseImages();
    window.IFChatImages.release();
    root?.removeEventListener('click', onClick);
    root = undefined;
    activeContact = undefined;
  }

  function mount(container, contactId, options = {}) {
    unmount();
    root = container;
    openContacts = options.openContacts || (() => {});
    if (store.get(contactId) || store.getGroup(contactId)) activeContact = contactId;
    if (options.messageId && activeContact) {
      const history = store.thread(activeContact);
      const index = history.findIndex(message => message.id === options.messageId);
      window.IFHistoryWindow.reveal(activeContact, history.length, index);
    }
    search = '';
    render();
    root.addEventListener('click', onClick);
    if (options.messageId) {
      const index = store.thread(activeContact).findIndex(message => message.id === options.messageId);
      root.querySelector(`[data-message-index="${index}"]`)?.scrollIntoView({block: 'center'});
    }
  }

  window.IFMessages = {mount, unmount, back, updateGreeting, isReplying: id => pending.has(id) || saving.has(id)};
})();
