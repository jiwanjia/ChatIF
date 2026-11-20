/* Validate and stage a complete reply; persistence stays with chat-tools. */
(() => {
  const definition = {type: 'function', function: {
    name: 'send_message',
    description: 'Submit your complete final reply exactly as the user should read it. Put your full natural wording in text and actual sticker IDs in sticker_ids (or [] for text only). For stickers, first use stickers action=list to find available IDs. Previously attached voice/files/stickers are kept. Call this tool alone after other tools finish. Success ends the reply immediately; no additional text or rewriting is needed.',
    parameters: {type: 'object', properties: {
      text: {type: 'string', maxLength: 30000, description: 'Your complete final message, preserving your own wording and style.'},
      sticker_ids: {type: 'array', items: {type: 'string'}, maxItems: 8, description: 'IDs from the active sticker catalog; [] when no sticker is wanted.'},
    }, required: ['text', 'sticker_ids'], additionalProperties: false},
  }};
  function checkBatch(calls) {
    if (calls.length > 1 && calls.some(call => ['send_message', 'group_silence'].includes(call.name))) {
      throw Error('Send the final message or choose silence in a separate tool call, after other tools finish. No actions from this batch were run.');
    }
  }
  function checkTurn(turn, withStickers) {
    if (turn.signal?.aborted) throw Error('Stopped.');
    if (turn.finalReply) throw Error('This reply was already submitted.');
    const profile = window.IFContactsStore.get(turn.profile.id);
    if (!profile) throw Error('This companion is no longer available.');
    if (withStickers && (!turn.stickersAllowed || profile.stickerTools === false || !window.IFToolSettings.settings(profile).stickers)) {
      throw Error('Sticker permission was removed.');
    }
  }
  async function submit(turn, args) {
    if (!args || typeof args !== 'object' || Array.isArray(args) || JSON.stringify(args).length > 64000
        || Object.keys(args).some(key => !['text', 'sticker_ids'].includes(key))
        || typeof args.text !== 'string' || args.text.length > 30000 || !Array.isArray(args.sticker_ids)
        || args.sticker_ids.length > 8 || args.sticker_ids.some(id => typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id))) {
      throw Error('Use text and up to eight actual sticker_ids for the final message.');
    }
    const ids = [...new Set([...turn.stickers.map(item => item.id), ...args.sticker_ids])];
    if (ids.length > 8) throw Error('This reply already has eight stickers.');
    checkTurn(turn, ids.length > 0);
    const text = window.IFChatAPI.guardText(args.text);
    const stickers = [];
    for (const id of ids) stickers.push(await window.IFStickers.get(id));
    checkTurn(turn, ids.length > 0);
    if (!text.trim() && !stickers.length && !turn.files.length) throw Error('The final message is empty.');
    turn.finalReply = {text, stickers, files: turn.files.slice(), truncated: false};
    return {state: 'message_submitted'};
  }
  window.IFMessageSubmission = {definition, checkBatch, submit};
})();
