/* Convert supported external exports into the existing portable conversation contract. */
(() => {
  function claude(data) {
    if (!Array.isArray(data) || !data.length || !data.every(item => item && Array.isArray(item.chat_messages))) {
      throw Error('Choose an IF conversations or Claude conversations JSON file.');
    }
    let toolBlocks = 0;
    let fileReferences = 0;
    let branches = 0;
    const conversations = data.map((conversation, index) => {
      if (typeof conversation.uuid !== 'string' || !conversation.uuid) throw Error('Claude conversation identity is missing.');
      const parents = new Set();
      const messages = conversation.chat_messages.map(message => {
        if (!message || !['human','assistant'].includes(message.sender) || typeof message.uuid !== 'string' || !message.uuid) {
          throw Error('This Claude export contains an unsupported message. Nothing was imported.');
        }
        const blocks = message.content ?? [];
        if (!Array.isArray(blocks)) throw Error('Invalid Claude message content.');
        if (blocks.some(block => !block || !['text','thinking','tool_use','tool_result'].includes(block.type))) {
          throw Error('This Claude export contains an unsupported content block. Nothing was imported.');
        }
        const textBlocks = blocks.filter(block => block.type === 'text');
        if (textBlocks.some(block => typeof block.text !== 'string')) throw Error('Invalid Claude text block.');
        const text = typeof message.text === 'string' ? message.text : textBlocks.map(block => block.text).join('\n');
        const thinking = blocks.filter(block => block.type === 'thinking' && typeof block.thinking === 'string').map(block => block.thinking).join('\n');
        toolBlocks += blocks.filter(block => ['tool_use','tool_result'].includes(block.type)).length;
        fileReferences += (message.files?.length || 0) + (message.attachments?.length || 0);
        if (message.parent_message_uuid) {
          if (parents.has(message.parent_message_uuid)) branches++;
          parents.add(message.parent_message_uuid);
        }
        const createdAt = typeof message.created_at === 'string' ? message.created_at : '';
        return {id:`claude:${conversation.uuid}:${message.uuid}`,from:message.sender === 'human' ? 'me' : 'them',
          text,time:createdAt, ...(createdAt ? {createdAt} : {}), ...(thinking && message.sender === 'assistant' ? {thinking} : {})};
      });
      const name = typeof conversation.name === 'string' && conversation.name.trim() ? conversation.name.trim() : `Claude conversation ${index + 1}`;
      return {name,messages};
    });
    const notices = ['Claude · Each window is listed separately. All messages keep their export order.'];
    if (branches) notices.push(`${branches} retry branch(es): all exported variants are kept; they are not reduced to one reply path.`);
    if (toolBlocks) notices.push(`${toolBlocks} tool activity block(s): tool metadata is not imported or executed. Saved message text and available thinking are kept.`);
    if (fileReferences) notices.push(`${fileReferences} file reference(s): attachment bytes are not included in this JSON and are not restored.`);
    return {data:{format:'if-conversations',version:1,conversations},notices};
  }
  function parse(data) {
    if (data?.format === 'if-conversations') return {data,notices:[]};
    return claude(data);
  }
  window.IFConversationImport = {parse};
})();
