/* Hearts save original text without opening a form or sending a model request. */
(() => {
  let root, conversation, history, onStatus;
  let binding, version = 0;
  let states = new Map();
  const pending = new Set();
  const token = (id, index) => `${id}:${index}`;
  async function refresh() {
    const current = ++version;
    const container = root;
    const chat = conversation;
    if (!container) return;
    try {
      const articles = [...container.querySelectorAll('[data-message-index]')];
      const [keys, entries] = await Promise.all([
        window.IFNotebookStore.collectedKeys(chat.id),
        Promise.all(articles.map(async article => {
          const index = Number(article.dataset.messageIndex);
          return [index, await window.IFNotebookStore.collectionKey(history[index], index)];
        })),
      ]);
      if (current !== version || container !== root) return;
      states = new Map(entries.map(([index, key]) => [index, keys.has(key)]));
      container.querySelectorAll('[data-message-heart]').forEach(button => {
        const index = Number(button.dataset.messageHeart);
        const collected = states.get(index) === true;
        button.setAttribute('aria-pressed', String(collected));
        button.setAttribute('aria-label', collected ? 'Remove from saved moments' : 'Save this moment');
        button.disabled = pending.has(token(chat.id, index));
      });
    } catch (error) { if (current === version && container === root) onStatus(error.message); }
  }
  async function toggle(index) {
    if (!root || pending.has(token(conversation.id, index))) return;
    const chat = conversation;
    const expected = history[index];
    const operation = token(chat.id, index);
    const report = onStatus;
    pending.add(operation);
    root.querySelector(`[data-message-heart="${index}"]`)?.setAttribute('disabled', '');
    try {
      const key = await window.IFNotebookStore.collectionKey(expected, index);
      const collected = !(await window.IFNotebookStore.collectedKeys(chat.id)).has(key);
      await window.IFNotebookStore.setCollected(chat, index, collected, expected);
      if (conversation?.id === chat.id) report(collected ? '♡ Saved in My notes.' : 'Removed from Saved. Private notes are kept.');
    } catch (error) { if (conversation?.id === chat.id) report(error.message); }
    finally { pending.delete(operation); if (conversation?.id === chat.id) refresh(); }
  }
  function detach() { binding?.abort(); version++; root = conversation = history = undefined; states = new Map(); }
  function bind(container, options) {
    detach(); root = container; conversation = options.conversation; history = options.history; onStatus = options.onStatus;
    binding = new AbortController();
    root.addEventListener('click', event => {
      const button = event.target.closest('[data-message-heart]');
      if (button) toggle(Number(button.dataset.messageHeart));
    }, {signal: binding.signal});
    refresh();
  }
  window.IFChatCollections = {bind, detach, toggle, isCollected: index => states.get(index) === true};
})();
