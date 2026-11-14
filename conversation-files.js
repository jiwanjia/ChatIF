/* One portable conversation format, with imports added as new contacts. */
(() => {
  const maxBytes = 8 * 1024 * 1024;
  function validate(data) {
    if (data?.format !== 'if-conversations' || data.version !== 1 || !Array.isArray(data.conversations) || !data.conversations.length || data.conversations.length > 200) {
      throw Error('Choose an IF conversations JSON file (version 1).');
    }
    let count = 0;
    return data.conversations.map(conversation => {
      if (!conversation || typeof conversation.name !== 'string' || !conversation.name.trim() || conversation.name.length > 60 || !Array.isArray(conversation.messages)) {
        throw Error('The file contains an invalid conversation. Nothing was imported.');
      }
      const messages = conversation.messages.map(message => {
        count++;
        if (count > 10000 || !['me', 'them'].includes(message?.from) || typeof message.text !== 'string' || message.text.length > 200000 || typeof message.time !== 'string' || message.time.length > 80 || (message.author !== undefined && (typeof message.author !== 'string' || message.author.length > 120))) {
          throw Error('The file contains invalid or too many messages. Nothing was imported.');
        }
        return { from: message.from, text: message.text, time: message.time, ...(message.author ? { author: message.author } : {}) };
      });
      return { name: conversation.name.trim(), messages };
    });
  }
  function markup() {
    return `<section class="conversation-files"><h3>Conversation files</h3><p>Keep a copy of your conversations as JSON. Includes contact names and messages, without API keys, connection settings, prompts or photos.</p><button type="button" data-conversation-export>Export JSON</button><label class="conversation-import">Import JSON<input type="file" data-conversation-import accept="application/json,.json" aria-label="Import conversations JSON"></label><p>Import adds new contacts and keeps your existing conversations. Set their API connection and personality separately.</p><p class="conversation-file-status" role="status"></p></section>`;
  }
  function bind(panel) {
    const status = panel.querySelector('.conversation-file-status');
    const store = window.IFContactsStore;
    panel.querySelector('[data-conversation-export]').addEventListener('click', () => {
      const conversations = store.exportConversations();
      if (!conversations.length) { status.textContent = 'No saved conversations to export yet.'; return; }
      const json = JSON.stringify({ format: 'if-conversations', version: 1, conversations }, null, 2);
      if (new Blob([json]).size > maxBytes) { status.textContent = 'This export exceeds the current 8 MB file limit.'; return; }
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `if-conversations-${new Date().toISOString().slice(0, 10)}.json`;
      link.hidden = true;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'JSON download requested. Keep the file somewhere safe.';
    });
    panel.querySelector('[data-conversation-import]').addEventListener('change', async event => {
      const file = event.target.files[0];
      event.target.value = '';
      if (!file) return;
      if (file.size > maxBytes) { status.textContent = 'Choose a JSON file under 8 MB.'; return; }
      try {
        let data;
        try { data = JSON.parse(await file.text()); }
        catch { throw Error('This file could not be read as JSON. Nothing was imported.'); }
        const conversations = validate(data);
        if (!status.isConnected) return;
        store.importConversations(conversations);
        status.textContent = store.notice() || `Imported ${conversations.length} conversation(s) as new contacts. Your existing conversations are kept.`;
      } catch (error) { if (status.isConnected) status.textContent = error.message; }
    });
  }
  window.IFConversationFiles = { markup, bind, validate };
})();
