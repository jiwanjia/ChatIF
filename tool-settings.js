/* Shared server inventory; companion permissions remain part of each profile. */
(() => {
  const key = 'if.mcp.servers.v1';
  let servers = [];
  try { servers = JSON.parse(localStorage.getItem(key) || '[]'); if (!Array.isArray(servers)) servers = []; } catch { /* Keep storage intact. */ }
  const defaults = {time: true, timer: true, stickers: true, files: true, search: true, notebook: true, music: true, component: true, voice: false, autoCompact: true, threshold: 250000, contextWindow: 0, servers: []};
  defaults.questions = true;
  defaults.calls = false;
  function settings(profile) { return {...defaults, ...profile?.toolSettings}; }
  function persist(next) { localStorage.setItem(key, JSON.stringify(next)); servers = next; }
  function endpoint(value) {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw Error('Use an HTTPS MCP endpoint without credentials, query or fragment.');
    return url.href;
  }
  function save(input) {
    const previous = servers.find(item => item.id === input.id);
    const item = {id: previous?.id || crypto.randomUUID().replaceAll('-', ''), name: String(input.name || '').trim().slice(0, 60),
      url: endpoint(input.url), enabled: input.enabled !== false, allowed: previous?.allowed || []};
    if (!item.name) throw Error('Give this server a name.');
    if (previous && previous.url !== item.url) { item.allowed = []; window.IFMCP?.clear(item.id); }
    persist([...servers.filter(server => server.id !== item.id), item]);
    return item;
  }
  function grant(id, names) {
    persist(servers.map(item => item.id === id ? {...item, allowed: [...new Set(names)].slice(0, 64)} : item));
  }
  window.IFToolSettings = {settings, defaults, endpoint, save, grant,
    list: () => JSON.parse(JSON.stringify(servers)), get: id => servers.find(item => item.id === id),
    remove(id) { persist(servers.filter(item => item.id !== id)); window.IFMCP?.clear(id); }};
})();
