/* Render a bounded part of history without changing original message indices. */
(() => {
  const windows = new Map();
  const pageSize = 20;
  function range(id, length) {
    const saved = windows.get(id);
    if (!saved) return {start: Math.max(0, length - pageSize), end: length};
    const end = saved.latest ? length : Math.min(saved.end, length);
    return {start: Math.max(0, Math.min(saved.start, end)), end};
  }
  function earlier(id, length) {
    const current = range(id, length);
    windows.set(id, {start: Math.max(0, current.start - pageSize), end: current.end, latest: current.end === length});
  }
  function reveal(id, length, index) {
    if (!Number.isInteger(index) || index < 0 || index >= length) return false;
    const end = Math.min(length, index + 11);
    windows.set(id, {start: Math.max(0, index - 9), end, latest: end === length});
    return true;
  }
  window.IFHistoryWindow = {range, earlier, reveal, reset: id => windows.delete(id)};
})();
