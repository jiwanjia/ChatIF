/* Project chat text for model input while leaving stored messages untouched. */
(() => {
  function clean(text) {
    return String(text || '')
      .replace(/^[\t ]*\[attach[a-z]*\s+sticker\s+metadata\s*\(not message text\)\s*:[^\r\n]*\][\t ]*(?:\r?\n|$)/gim, '')
      .replace(/\[\s*sticker\s*:[^\]\r\n]*\]/gi, '');
  }
  function quoteText(message) {
    return [message.text, ...(message.questions || []).map(item => item.question), ...(message.files || []).map(file => file.name), ...(message.stickers || []).map(sticker => sticker.name)].filter(Boolean).join('\n');
  }
  function text(message, history = []) {
    const prose = message.from === 'them' ? clean(message.text) : String(message.text || '');
    const call = message.call;
    const playback = message.from === 'them' && call && Number.isInteger(call.spokenCharacters)
      && call.spokenCharacters >= 0 && call.spokenCharacters <= String(message.text || '').length
      ? `[Call audio: the first ${call.spokenCharacters} of ${String(message.text || '').length} text characters were fully played. Hearing the remaining generated text is unconfirmed.${call.interrupted ? ' This reply was interrupted.' : ''}]` : '';
    const questions = (message.questions || []).map(item => `${item.question}\n${item.options.map((option,index) => `${index + 1}. ${option}`).join('\n')}`).join('\n\n');
    const body = [prose,questions,playback].filter(Boolean).join('\n\n');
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
      delete projected.questions;
      delete projected.call;
      return projected;
    });
  }
  window.IFChatContext = {text, clean, quoteText, resolve};
})();
