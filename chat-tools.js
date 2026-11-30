/* One registry for advertised local and explicitly granted remote tools. */
(() => {
  const recent = [];
  async function createTurn(conversationId, {profile, stickersEnabled = true, signal, group = false} = {}) {
    profile = profile || window.IFContactsStore.get(conversationId);
    if (!profile) throw Error('Save a companion before using tools.');
    const settings = window.IFToolSettings.settings(profile);
    const registry = new Map();
    const turn = {profile, signal, conversationId, chatName: window.IFContactsStore.getGroup(conversationId)?.name || profile.name,
      tools: [], stickers: [], files: [], trace: [], group,
      stickersAllowed: stickersEnabled && profile.stickerTools !== false};
    for (const [kind, definition] of Object.entries(window.IFBuiltinTools.definitions)) {
      if (!settings[kind] || (kind === 'notebook' && !window.IFNotebookStore) || (kind === 'stickers' && !turn.stickersAllowed)) continue;
      turn.tools.push(definition);
      registry.set(definition.function.name, {kind, definition});
    }
    if (!group) for (const id of settings.servers || []) {
      const server = window.IFToolSettings.get(id);
      if (!server?.enabled || !server.allowed.length) continue;
      try {
        const catalog = await window.IFMCP.catalog(server, signal);
        for (const [index, definition] of catalog.entries()) {
          if (!server.allowed.includes(definition.name)) continue;
          if (turn.tools.length >= 64) throw Error('At most 64 tools may be enabled for one companion.');
          const alias = `mcp_${id.slice(0, 12)}_${index}`;
          const tool = {type: 'function', function: {name: alias, description: `${server.name}: ${definition.name}. ${definition.description || ''}`.slice(0, 2000), parameters: definition.inputSchema}};
          registry.set(alias, {server, original: definition.name});
          turn.tools.push(tool);
        }
      } catch (error) {
        if (signal?.aborted) throw error;
        throw Error(`MCP ${server.name} is unavailable. ${error.message} Disable or reconnect it in Tools.`);
      }
    }
    turn.execute = async (name, args) => {
      let ok = false;
      const selected = registry.get(name);
      try {
        if (turn.signal?.aborted) throw Error('Stopped.');
        if (!selected) throw Error('Tool was not advertised or authorized.');
        const currentProfile = window.IFContactsStore.get(profile.id);
        const current = window.IFToolSettings.settings(currentProfile);
        let result;
        if (selected.kind) {
          if (!currentProfile || !current[selected.kind] || (selected.kind === 'stickers' && currentProfile.stickerTools === false)) throw Error('Tool permission was removed.');
          window.IFBuiltinTools.validate(selected.definition.function.parameters, args, selected.kind);
          result = {ok: true, data: await window.IFBuiltinTools.execute(selected.kind, args, turn)};
        } else {
          if (!current.servers?.includes(selected.server.id)) throw Error('MCP binding was removed.');
          if (!args || typeof args !== 'object' || Array.isArray(args) || JSON.stringify(args).length > 12000) throw Error('Invalid MCP arguments.');
          result = await window.IFMCP.call(selected.server, selected.original, args, turn.signal);
        }
        ok = result.ok;
        return result;
      } catch (error) { return {ok: false, error: error.message || 'Tool failed.'}; }
      finally {
        const label = selected?.original || (selected ? name : 'unrecognized_tool');
        turn.trace.push(`${label}: ${ok ? 'done' : 'failed'}`);
        recent.push({name: label, ok, at: new Date().toISOString()});
        if (recent.length > 30) recent.shift();
      }
    };
    turn.setSignal = value => { turn.signal = value; };
    return turn;
  }
  async function saveReply(conversationId, profile, reply, extra = {}, signal) {
    if (signal?.aborted) throw Error('Stopped.');
    const message = {id: crypto.randomUUID(), createdAt: new Date().toISOString(), from: 'them', text: reply.text,
      ...(reply.stickers?.length ? {stickers: reply.stickers} : {}), ...(reply.files?.length ? {files: reply.files} : {}),
      ...(reply.thinking ? {thinking: reply.thinking, thinkingLabel:window.IFChatResponseView?.label(conversationId) || 'thinking'} : {}),
      ...(reply.usage ? {usage: reply.usage} : {}),
      ...(reply.trace?.length ? {toolTrace:reply.trace.slice()} : {}),
      ...(reply.toolOffsets?.length ? {toolOffsets:reply.toolOffsets.slice()} : {}),
      ...(reply.questions ? {questions:window.IFChatChoices.validate(reply.questions)} : {}),
      time: new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}), ...extra};
    if (message.files?.length) await window.IFFileStore.share(message.files, {conversationId, chatName: window.IFContactsStore.getGroup(conversationId)?.name || profile.name,
      messageId: message.id, senderId: profile.id, senderName: profile.name, at: message.createdAt});
    if (signal?.aborted) throw Error('Stopped.');
    if (!window.IFContactsStore.append(conversationId, message)) throw Error(window.IFContactsStore.notice());
    window.IFBackgroundReplies?.saved(profile.name);
  }
  window.IFChatTools = {createTurn, saveReply, recent: () => recent.slice()};
})();
