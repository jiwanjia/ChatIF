/* Project chat text for model input while leaving stored messages untouched. */
(() => {
  function clean(text) {
    return String(text || '')
      .replace(/^[\t ]*\[attach[a-z]*\s+sticker\s+metadata\s*\(not message text\)\s*:[^\r\n]*\][\t ]*(?:\r?\n|$)/gim, '')
      .replace(/\[\s*sticker\s*:[^\]\r\n]*\]/gi, '');
  }
  function text(message) {
    return message.from === 'them' ? clean(message.text) : String(message.text || '');
  }
  window.IFChatContext = {text, clean};
})();
