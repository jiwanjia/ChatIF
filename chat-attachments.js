/* Plus opens the system text picker directly; Send grants chat access. */
(() => {
  let picker;
  let generation = 0;
  function close() { generation++; picker?.remove(); picker = undefined; }
  function mount(container, {contact, onSelect}) {
    close();
    const current = generation;
    const input = document.createElement('input');
    picker = input;
    input.type = 'file';
    input.accept = '.txt,.md,text/plain,text/markdown';
    input.multiple = true;
    input.hidden = true;
    container.append(input);
    input.addEventListener('cancel', close);
    input.addEventListener('change', async () => {
      const selected = [];
      try {
        for (const file of [...input.files].slice(0, 8)) {
          if (!/\.(txt|md)$/i.test(file.name)) throw Error('Choose TXT or MD text files.');
          selected.push(await window.IFFileStore.add(file, {conversationId: contact.id, chatName: contact.name,
            senderName: window.IFOurProfiles.get('yueyue').name, at: new Date().toISOString()}));
        }
        if (current === generation) onSelect(selected);
      } catch (error) {
        if (current === generation) {
          if (selected.length) onSelect(selected);
          window.IFHomeLayoutNotice(error.message, true);
        }
      } finally { if (current === generation) close(); }
    });
    input.click();
  }
  window.IFChatAttachments = {mount, close};
})();
