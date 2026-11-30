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
      const messages = conversation.messages.map((message, index) => {
        count++;
        if (count > 10000 || !['me', 'them'].includes(message?.from) || typeof message.text !== 'string' || message.text.length > 200000 || typeof message.time !== 'string' || message.time.length > 80 || (message.author !== undefined && (typeof message.author !== 'string' || message.author.length > 120))) {
          throw Error('The file contains invalid or too many messages. Nothing was imported.');
        }
        let stickers;
        if (message.usage !== undefined && (!message.usage || typeof message.usage !== 'object'
            || !Number.isSafeInteger(message.usage.total) || message.usage.total < 0
            || ['input', 'output', ...(message.usage.cache !== undefined ? ['cache'] : [])].some(key => message.usage[key] !== null && (!Number.isSafeInteger(message.usage[key]) || message.usage[key] < 0)))) throw Error('Invalid token usage. Nothing was imported.');
        if (message.thinking !== undefined && (typeof message.thinking !== 'string' || message.thinking.length > 200000)) throw Error('Invalid thinking text. Nothing was imported.');
        if (message.toolTrace !== undefined && (!Array.isArray(message.toolTrace) || message.toolTrace.length > 256 || message.toolTrace.some(item => typeof item !== 'string' || item.length > 300))) throw Error('Invalid tool history. Nothing was imported.');
        if (message.toolOffsets !== undefined && (!Array.isArray(message.toolOffsets) || !Array.isArray(message.toolTrace)
            || message.toolOffsets.length !== message.toolTrace.length || message.toolOffsets.some((offset,index) => !Number.isInteger(offset) || offset < 0 || offset > message.text.length || (index > 0 && offset < message.toolOffsets[index - 1])))) throw Error('Invalid tool positions. Nothing was imported.');
        if (message.thinkingLabel !== undefined && !['thinking','dreaming','sleeping','swimming','playing'].includes(message.thinkingLabel)) throw Error('Invalid thinking label. Nothing was imported.');
        if (message.stickers !== undefined) {
          if (!Array.isArray(message.stickers) || message.stickers.length > 8) throw Error('Invalid sticker references. Nothing was imported.');
          stickers = message.stickers.map(item => {
            if (!item || !/^[a-f0-9]{32}$/.test(item.id) || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 80
                || typeof item.description !== 'string' || !item.description.trim() || item.description.length > 500) throw Error('Invalid sticker references. Nothing was imported.');
            return {id: item.id, name: item.name, description: item.description};
          });
        }
        let files;
        if (message.files !== undefined) {
          if (!Array.isArray(message.files) || message.files.length > 8) throw Error('Invalid file references. Nothing was imported.');
          files = message.files.map(window.IFFileStore.snapshot);
        }
        const identity = {};
        if (message.questions !== undefined) {
          if (message.from !== 'them') throw Error('Question cards must belong to a companion reply.');
          identity.questions = window.IFChatChoices.validate(message.questions);
        }
        if (message.quoteIndex !== undefined) {
          if (!Number.isInteger(message.quoteIndex) || message.quoteIndex < 0 || message.quoteIndex >= index) throw Error('Invalid message quote. Nothing was imported.');
          identity.quoteIndex = message.quoteIndex;
        }
        for (const key of ['id', 'createdAt']) {
          if (message[key] === undefined) continue;
          if (typeof message[key] !== 'string' || message[key].length > 100) throw Error('Invalid message identity. Nothing was imported.');
          identity[key] = message[key];
        }
        return { ...identity, ...(message.toolTrace?.length ? {toolTrace:message.toolTrace.slice()} : {}), ...(message.toolOffsets?.length ? {toolOffsets:message.toolOffsets.slice()} : {}), from: message.from, text: message.text, time: message.time, ...(message.from === 'them' && message.thinking ? {thinking: message.thinking, ...(message.thinkingLabel ? {thinkingLabel:message.thinkingLabel} : {})} : {}),
          ...(message.from === 'them' && message.usage ? {usage: {input: message.usage.input, output: message.usage.output, total: message.usage.total, ...(message.usage.cache !== undefined ? {cache: message.usage.cache} : {})}} : {}),
          ...(message.author ? { author: message.author } : {}), ...(stickers?.length ? {stickers} : {}), ...(files?.length ? {files} : {}) };
      });
      return { name: conversation.name.trim(), messages };
    });
  }
  function markup(contact) {
    if (contact) return `<section class="contacts-paper conversation-files"><span class="contacts-section-label">CONVERSATION</span><button type="button" class="contacts-file-action" data-conversation-export><span aria-hidden="true">↓</span> Export conversation</button><p class="contacts-file-note">JSON includes this contact’s name and messages only, without API settings, prompts or photos. Sticker references are included; their images stay on this device.</p><p class="conversation-file-status" role="status"></p></section>`;
    return `<section class="conversation-files contacts-import"><label class="contacts-file-action"><span aria-hidden="true">↑</span> Import conversations<input type="file" data-conversation-import accept="application/json,.json" aria-label="Import conversations JSON"></label><div class="conversation-share-import"><label>DeepSeek share link<input type="url" data-share-link placeholder="https://chat.deepseek.com/share/…"></label><button type="button" class="contacts-file-action" data-read-share>Read link</button></div><div class="conversation-import-preview contacts-paper" hidden><h3>Before you bring them in.</h3><ul class="conversation-import-summary"></ul><p>Choose a new or existing companion for each conversation. Imported messages are appended; existing history and companion settings are kept. Confirmed duplicates are skipped.</p><div class="contacts-import-actions"><button type="button" class="contacts-primary" data-import-confirm>Confirm import</button><button type="button" class="contacts-text-button" data-import-cancel>Cancel</button></div></div><p class="conversation-file-status" role="status"></p></section>`;
  }
  function bind(panel, contact, onImported) {
    const status = panel.querySelector('.conversation-file-status');
    const store = window.IFContactsStore;
    panel.querySelector('[data-conversation-export]')?.addEventListener('click', () => {
      const conversations = store.exportConversations(contact.id);
      if (!conversations.length) { status.textContent = 'No saved conversations to export yet.'; return; }
      const json = JSON.stringify({ format: 'if-conversations', version: 1, conversations }, null, 2);
      if (new Blob([json]).size > maxBytes) { status.textContent = 'This export exceeds the current 8 MB file limit.'; return; }
      if (window.IFAndroidFiles?.exportConversation) {
        window.IFAndroidFiles.exportConversation(json);
        status.textContent = 'Choose where to save your JSON file.';
        return;
      }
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
    let pending;
    let revision = 0;
    const preview = panel.querySelector('.conversation-import-preview');
    panel.querySelector('[data-import-cancel]')?.addEventListener('click', () => {
      revision++; pending = undefined; preview.hidden = true; status.textContent = 'Import cancelled. Nothing was changed.';
    });
    panel.querySelector('[data-import-confirm]')?.addEventListener('click', () => {
      if (!pending) return;
      try {
        const rows = [...preview.querySelectorAll('.conversation-import-summary > li')];
        const selected = rows.map((row,index) => ({row,index})).filter(({row}) => row.querySelector('[data-import-selected]').checked);
        if (!selected.length) throw Error('Select at least one conversation to import.');
        const targets = selected.map(({row}) => row.querySelector('[data-import-target]').value);
        const result = store.importConversations(selected.map(({index}) => pending[index]), targets);
        if (!result) { status.textContent = store.notice(); return; }
        pending = undefined;
        preview.hidden = true;
        onImported(`Added ${result.added} message(s) · ${result.skipped} duplicate(s) skipped · ${result.created} new companion(s).`);
      } catch (error) { status.textContent = error.message; }
    });
    function showPreview(parsed, current) {
        const conversations = validate(parsed.data);
        if (!status.isConnected || current !== revision) return;
        pending = conversations;
        const summary = panel.querySelector('.conversation-import-summary');
        const contacts = store.list();
        summary.replaceChildren(...conversations.map(item => {
          const row = document.createElement('li');
          const name = document.createElement('strong');
          name.textContent = item.name;
          const choice = document.createElement('input');
          choice.type = 'checkbox';
          choice.checked = true;
          choice.dataset.importSelected = '';
          choice.setAttribute('aria-label', `Select ${item.name}`);
          const count = document.createElement('span');
          count.textContent = `${item.messages.length} ${item.messages.length === 1 ? 'message' : 'messages'}`;
          const heading = document.createElement('div');
          heading.className = 'conversation-import-heading';
          heading.append(choice, name, count);
          const label = document.createElement('label');
          label.className = 'conversation-import-target';
          label.textContent = 'Import into';
          const select = document.createElement('select');
          select.dataset.importTarget = '';
          select.setAttribute('aria-label', `Import ${item.name} into`);
          const option = document.createElement('option');
          option.value = '';
          option.textContent = 'New companion';
          select.append(option);
          for (const [index, profile] of contacts.entries()) {
            const option = document.createElement('option');
            option.value = profile.id;
            option.textContent = `${profile.name} · ${index + 1}`;
            select.append(option);
          }
          label.append(select);
          row.append(heading, label);
          return row;
        }));
        preview.hidden = false;
        status.textContent = [...parsed.notices,'Select windows and destinations, then confirm.'].join('\n');
        panel.querySelector('[data-import-confirm]').focus();
    }
    panel.querySelector('[data-conversation-import]')?.addEventListener('change', async event => {
      const file = event.target.files[0];
      event.target.value = '';
      if (!file) return;
      const current = ++revision;
      pending = undefined;
      preview.hidden = true;
      if (file.size > maxBytes) { status.textContent = 'Choose a JSON file under 8 MB.'; return; }
      try {
        let data;
        try { data = JSON.parse(await file.text()); }
        catch { throw Error('This file could not be read as JSON. Nothing was imported.'); }
        showPreview(window.IFConversationImport.parse(data),current);
      } catch (error) { if (status.isConnected && current === revision) status.textContent = error.message; }
    });
    const readShare = panel.querySelector('[data-read-share]');
    readShare?.addEventListener('click', async () => {
      const current = ++revision;
      pending = undefined;
      preview.hidden = true;
      readShare.disabled = true;
      status.textContent = 'Reading the public share…';
      try { showPreview(await window.IFShareImport.read(panel.querySelector('[data-share-link]').value),current); }
      catch (error) { if (status.isConnected && current === revision) status.textContent = error.message; }
      finally { readShare.disabled = false; }
    });
  }
  window.IFConversationFiles = { markup, bind, validate };
})();
