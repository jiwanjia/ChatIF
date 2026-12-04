/* A call uses the existing companion, tool loop and durable conversation store. */
(() => {
  function create(contactId, notify = () => {}) {
    const store = window.IFContactsStore;
    if (!store.get(contactId)) throw Error('Choose a saved companion for this call.');
    const callId = crypto.randomUUID();
    let active = null;
    let lastRevision = 0;
    let cancelledThrough = 0;
    let closed = false;
    let pendingSave = null;
    let saving = null;
    let closingInput = null;
    const owns = turn => active === turn && !turn.controller.signal.aborted;
    const emit = (type, turn, extra = {}) => notify({type, revision: turn.revision, ...extra});

    async function retrySave() {
      if (saving) return saving;
      if (!pendingSave) return;
      const item = pendingSave;
      saving = Promise.resolve().then(async () => {
        // A notification failure after append must not duplicate the saved message on retry.
        if (!store.thread(contactId).some(message => message.id === item.extra.id)) {
          await window.IFChatTools.saveReply(contactId, item.profile, item.reply, item.extra);
        }
        if (pendingSave === item) pendingSave = null;
      }).finally(() => { saving = null; });
      return saving;
    }

    function retain(turn, interrupted) {
      if (active !== turn) return Promise.resolve();
      active = null;
      turn.controller.abort();
      const reply = {...turn.reply, text: turn.text,
        files: [...(turn.reply.files || turn.toolTurn?.files || [])],
        stickers: [...(turn.reply.stickers || turn.toolTurn?.stickers || [])],
        trace: [...(turn.reply.trace || turn.toolTurn?.trace || [])],
        toolOffsets: [...(turn.reply.toolOffsets || turn.toolTurn?.toolOffsets || [])]};
      if (!reply.text && !reply.files.length && !reply.stickers.length && !reply.questions) return Promise.resolve();
      pendingSave = {profile: turn.profile, reply, extra: {id: turn.messageId,
        call: {id: callId, revision: turn.revision, spokenCharacters: turn.spoken, interrupted}}};
      return retrySave();
    }

    async function start(revision, transcript) {
      await retrySave();
      if (closed || active) throw Error('The call is closed or still has an active reply.');
      if (!Number.isSafeInteger(revision) || revision <= lastRevision) throw Error('A new call reply revision is required.');
      if (revision <= cancelledThrough) return;
      if (typeof transcript !== 'string' || !transcript.trim() || transcript.length > 20000) throw Error('No valid call transcript is ready.');
      if (window.IFMessages?.isReplying(contactId)) throw Error('Finish or stop this companion’s chat reply before speaking.');
      const profile = store.get(contactId);
      if (!profile) throw Error('This companion is no longer available.');
      const userId = crypto.randomUUID();
      if (!store.append(contactId, {id: userId, from: 'me', text: transcript,
        time: new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}), call: {id: callId}})) {
        throw Error(store.notice() || 'The transcript could not be saved.');
      }
      const turn = {revision, profile, messageId: crypto.randomUUID(), controller: new AbortController(),
        text: '', spoken: 0, generated: false, reply: {}};
      active = turn;
      lastRevision = revision;
      const signal = turn.controller.signal;
      try {
        emit('accepted', turn);
        turn.toolTurn = await window.IFChatTools.createTurn(contactId, {profile, signal, stickersEnabled: profile.stickerTools !== false});
        if (!owns(turn)) return;
        const notes = window.IFToolSettings.settings(profile).notebook && window.IFNotebookStore
          ? await window.IFNotebookStore.overview(contactId) : '';
        if (!owns(turn)) return;
        const instructions = window.IFWorldbookRuntime?.build(profile, store.thread(contactId)).text ?? store.combined(profile);
        const prompt = [instructions, notes].filter(Boolean).join('\n\n');
        const context = await window.IFSessionMemory.prepare(profile, store.thread(contactId), prompt, {signal,
          overheadTokens: window.IFSessionMemory.estimate(turn.toolTurn.tools) + 2048});
        if (!owns(turn)) return;
        const reply = await window.IFChatAPI.send(profile, context.history, prompt, {signal,
          toolTurn: turn.toolTurn, currentMessageId: userId,
          onUpdate(update) {
            if (!owns(turn)) return;
            if (typeof update.text !== 'string' || !update.text.startsWith(turn.text)) {
              throw Error('The call reply changed previously generated text.');
            }
            turn.text = update.text;
            turn.reply = {...turn.reply, thinking: update.thinking};
            emit('text', turn, {text: turn.text});
          }});
        if (!owns(turn)) return;
        if (typeof reply.text !== 'string' || !reply.text.startsWith(turn.text)) {
          throw Error('The final call reply changed previously generated text.');
        }
        turn.reply = reply;
        turn.text = reply.text;
        turn.generated = true;
        emit('generated', turn, {text: turn.text});
      } catch (error) {
        if (!owns(turn)) return;
        // Network/tool failure has the same text-retention requirement as an interruption.
        await retain(turn, true);
        throw error;
      }
    }

    function played(revision, end) {
      if (!active || active.revision !== revision) return false;
      if (!Number.isInteger(end) || end < active.spoken || end > active.text.length) throw Error('Invalid call playback boundary.');
      active.spoken = end;
      return true;
    }

    function interrupt(revision, end) {
      if (Number.isSafeInteger(revision)) cancelledThrough = Math.max(cancelledThrough, revision);
      if (!active || active.revision !== revision) return retrySave();
      if (end !== undefined) played(revision, end);
      return retain(active, true);
    }

    function finish(revision, end) {
      if (!active || active.revision !== revision) return retrySave();
      if (!active.generated) throw Error('The companion is still generating this reply.');
      played(revision, end);
      return retain(active, false);
    }

    async function close(input = {}) {
      if (!closed) {
        const pending = typeof input.pendingTranscript === 'string' ? input.pendingTranscript : '';
        const unaccepted = lastRevision < input.revision && typeof input.unacceptedTranscript === 'string'
          ? input.unacceptedTranscript : '';
        const text = [unaccepted, pending].filter(Boolean).join('\n');
        if (text.length > 40000) throw Error('Pending call input is too long to save. Keep IF open.');
        if (text) closingInput = {id: crypto.randomUUID(), from: 'me', text,
          time: new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}), call: {id: callId}};
      }
      closed = true;
      await (active ? retain(active, true) : retrySave());
      if (closingInput) {
        if (!store.thread(contactId).some(message => message.id === closingInput.id) && !store.append(contactId, closingInput)) {
          throw Error(store.notice() || 'Pending call input could not be saved.');
        }
        closingInput = null;
      }
    }

    return {start, played, interrupt, finish, close, retrySave,
      busy: () => !!active || !!pendingSave || !!saving || !!closingInput};
  }
  window.IFCallReplies = {create};
})();
