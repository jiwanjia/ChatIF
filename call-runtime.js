/* Native call commands share the existing JS companion loop and save acknowledgements. */
(() => {
  let current = null;
  function event(id, revision, type, payload = {}) {
    window.IFAndroidCallModel?.event(id, revision, type, JSON.stringify(payload));
  }
  function selected(id) { return current?.id === id ? current : null; }
  function failed(item, revision, operation, error) {
    if (current === item && (!item.closing || operation === 'close')) {
      event(item.id, revision, 'failed', {operation, message: error.message || 'Call operation failed.'});
    }
  }
  function open(id, contactId) {
    if (current) {
      event(id, 0, 'failed', {operation: 'open', message: 'Save or close the previous call before starting another.'});
      return;
    }
    try {
      const item = {id, closing: false};
      item.session = window.IFCallReplies.create(contactId, update => {
        if (current === item && !item.closing) event(id, update.revision, update.type, {text: update.text});
      });
      current = item;
      event(id, 0, 'ready');
    } catch (error) {
      event(id, 0, 'failed', {operation: 'open', message: error.message});
    }
  }
  async function command(id, revision, operation, value) {
    const item = selected(id);
    if (!item || item.closing && operation !== 'close') return;
    try {
      if (operation === 'start') await item.session.start(revision, value);
      else if (operation === 'played') item.session.played(revision, value);
      else if (operation === 'interrupt' || operation === 'finish') {
        await item.session[operation](revision, value);
        if (current === item && !item.closing) event(id, revision, 'saved', {operation});
      } else if (operation === 'close') {
        item.closing = true;
        await item.session.close(value || {});
        if (current === item) {
          current = null;
          event(id, 0, 'closed');
        }
      } else throw Error('Unknown call command.');
    } catch (error) {
      failed(item, revision, operation, error);
    }
  }
  window.IFCallRuntime = {open, command};
})();
