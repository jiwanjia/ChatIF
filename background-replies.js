/* One native foreground lifetime per pending conversation, including group rounds. */
(() => {
  const active = new Set();
  function begin(id) {
    active.add(id);
    window.IFAndroidReplies?.begin(id);
  }
  function end(id) {
    active.delete(id);
    window.IFAndroidReplies?.end(id);
  }
  function saved(name) { window.IFAndroidReplies?.saved(name); }
  window.IFBackgroundReplies = {begin,end,saved,active:() => active.size > 0};
})();
