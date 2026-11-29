/* A user message triggers one bounded, ordered pass over the group's members. */
(() => {
  function historyForMember(history, member, userName) {
    return history.map(message => message.derivedSummary ? {...message, userTurn: false} : ({
      id: message.id, createdAt: message.createdAt, userTurn: message.from === 'me',
      from: message.from === 'them' && message.authorId === member.id ? 'them' : 'me',
      text: `[${message.from === 'me' ? userName : message.author || 'Companion'}] ${window.IFChatContext.text(message, history)}`,
      ...(message.stickers?.length ? {stickers: message.stickers} : {}),
      ...(message.files?.length ? {files: message.files} : {}),
    }));
  }
  async function createTurn(member, conversationId, signal) {
    const base = await window.IFChatTools.createTurn(conversationId, {profile: member, signal, group: true, stickersEnabled: member.stickerTools !== false});
    const turn = {
      tools: [...(base?.tools || []), {type: 'function', function: {
        name: 'group_silence', description: 'Choose not to speak this round when you have nothing to add. No chat message will be sent.',
        parameters: {type: 'object', properties: {}, required: []},
      }}],
      stickers: base?.stickers || [], files: base?.files || [], trace: base?.trace || [], silent: false, group: true,
      get questions() { return base?.questions; },
      setSignal(signal) { base?.setSignal(signal); },
      async execute(name, args) {
        if (name === 'group_silence') {
          if (!args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).length) return {ok: false, error: 'Silence takes an empty object.'};
          turn.silent = true;
          return {ok: true, data: {state: 'silent'}};
        }
        return base ? base.execute(name, args) : {ok: false, error: 'Unknown group tool.'};
      },
    };
    return turn;
  }
  async function reply(group, {signal, onStatus, onUpdate, onSaved}) {
    const store = window.IFContactsStore;
    const errors = [];
    const quiet = [];
    const currentMessageId = store.thread(group.id).findLast(message => message.from === 'me')?.id;
    const compressor = window.IFNoteSummary?.profileFor(group);
    if (!compressor) throw Error('Choose a summary companion for this group.');
    const common = store.thread(group.id);
    const commonContext = await window.IFSessionMemory.prepare(compressor, common, '', {signal, conversationId: group.id, shared: true, onStatus, overheadTokens: 4096});
    const summaryCount = commonContext.history[0]?.derivedSummary ? common.length - (commonContext.history.length - 1) : 0;
    for (const id of group.members) {
      if (signal.aborted) break;
      const member = store.get(id);
      if (!member) { errors.push('A group member is unavailable.'); continue; }
      onStatus(`${member.name} is replying…`);
      onUpdate?.({author: member.name, authorId:member.id, text: '', thinking: '', expanded: false, start:true});
      try {
        if (!window.IFChatAPI.hasKey(id)) throw Error('Choose this companion’s API connection in Contacts; manage its key in Settings.');
        const toolTurn = await createTurn(member, group.id, signal);
        const userName = window.IFOurProfiles.get('yueyue').name;
        const currentHistory = store.thread(group.id);
        const projected = window.IFChatContext.resolve(currentHistory);
        const activeHistory = summaryCount ? [commonContext.history[0], ...projected.slice(summaryCount)] : projected;
        const history = historyForMember(activeHistory, member, userName);
        const notes = window.IFToolSettings.settings(member).notebook && window.IFNotebookStore ? await window.IFNotebookStore.overview(member.id) : '';
        const instructions = window.IFWorldbookRuntime?.build(member, currentHistory).text ?? store.combined(member);
        const prompt = [instructions, notes, `You are ${member.name}, replying in the group ${group.name}. `
          + 'Messages are labelled with their speakers. Reply only as yourself.'].filter(Boolean).join('\n\n');
        const limit = window.IFToolSettings.settings(member).contextWindow;
        if (limit > 0 && window.IFSessionMemory.estimate(history) + window.IFSessionMemory.estimate(prompt) + window.IFSessionMemory.estimate(toolTurn.tools) + 2048 >= limit) throw Error('The shared group context exceeds this companion’s configured window. Lower the summary threshold or choose a larger-window model.');
        const result = await window.IFChatAPI.send(member, history, prompt, {signal, toolTurn, currentMessageId,
          onUpdate: update => onUpdate?.({...update, author: member.name,authorId:member.id})});
        if (signal.aborted && !result.incomplete) break;
        if (result.silent) { quiet.push(member.name); onSaved?.(); continue; }
        await window.IFChatTools.saveReply(group.id, member, result, {author: member.name, authorId: id}, result.incomplete ? undefined : signal);
        if (result.warning) errors.push(`${member.name}: ${result.warning}`);
        onSaved?.();
      } catch (error) {
        if (signal.aborted) break;
        errors.push(`${member.name}: ${error.message}`);
        onSaved?.();
      }
    }
    return {
      complete: !signal.aborted && !errors.length,
      text: signal.aborted ? 'Group replies stopped. Saved replies remain.'
        : [commonContext.warning, ...errors, ...(quiet.length ? [quiet.join(', ') + ' chose to stay quiet.'] : [])].filter(Boolean).join(' · ') || 'Group round complete. Saved on this device.',
    };
  }
  window.IFGroupChat = {reply};
})();
