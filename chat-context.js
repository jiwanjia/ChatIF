/* Project chat text for model input while leaving stored messages untouched. */
(() => {
  function clean(text) {
    return String(text || '')
      .replace(/^[\t ]*\[attach[a-z]*\s+sticker\s+metadata\s*\(not message text\)\s*:[^\r\n]*\][\t ]*(?:\r?\n|$)/gim, '')
      .replace(/\[\s*sticker\s*:[^\]\r\n]*\]/gi, '');
  }
  function quoteText(message) {
    return [message.text, ...(message.files || []).map(file => file.name), ...(message.stickers || []).map(sticker => sticker.name)].filter(Boolean).join('\n');
  }
  function text(message, history = []) {
    const body = message.from === 'them' ? clean(message.text) : String(message.text || '');
    const quoted = Number.isInteger(message.quoteIndex) ? history[message.quoteIndex] : null;
    if (!quoted) return body;
    const speaker = quoted.author || (quoted.from === 'me' ? 'You' : 'Companion');
    const quotedText = [quoted.text, ...(quoted.files || []).map(file => file.name)].filter(Boolean).join('\n');
    const quotation = quoted.from === 'them' ? clean(quotedText) : quotedText;
    return `Replying to ${speaker}:\n${quotation.split('\n').map(line => '> ' + line).join('\n')}\n\n${body}`;
  }
  function resolve(history) {
    return history.map(message => {
      const projected = {...message, text: text(message, history)};
      delete projected.quoteIndex;
      return projected;
    });
  }
  window.IFChatContext = {text, clean, quoteText, resolve};
})();
