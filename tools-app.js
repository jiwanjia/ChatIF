/* Shared tool inventory and explicit remote catalog grants. Profile owns bindings. */
(() => {
  let root;
  let request;
  let editing;
  let notice = '';
  let revision = 0;
  const catalogs = new Map();
  const expanded = new Set();
  const esc = value => window.IFContactsView.escape(value);
  function render() {
    if (!root) return;
    root.querySelectorAll('details[data-tool-card]').forEach(card => {
      if (card.open) expanded.add(card.dataset.toolCard);
      else expanded.delete(card.dataset.toolCard);
    });
    const servers = window.IFToolSettings.list();
    root.innerHTML = `<section class="tools-shell"><header><p class="contacts-kicker">A LITTLE HELP, IN ONE PLACE</p><h2>Tools<span>.</span></h2><p>One doorway to their abilities.</p></header>
      <div class="tools-scroll">      <section class="tools-card tools-mcp"><div class="tools-heading"><h3>MCP Servers</h3><button type="button" data-add-server>Add server</button></div>
      <p class="contacts-footnote">HTTPS Streamable HTTP · JSON/SSE responses · optional Bearer token. No stdio or browser OAuth login in this test version. Connecting sends this device’s IF client identity, not your chats.</p>
      <div class="mcp-server-list">${servers.map(server => `<details class="mcp-server" data-tool-card="${esc(server.id)}" data-server="${esc(server.id)}"><summary><span class="tool-card-icon">↗</span><span><strong>${esc(server.name)}</strong><small>${esc(server.url)}</small></span><i>＋</i></summary><div class="tool-card-body">
      <label class="contacts-switch"><span>Server enabled</span><input type="checkbox" data-server-enabled ${server.enabled ? 'checked' : ''}></label>
      <label class="contacts-field"><span>Bearer token · saved on this device</span><input type="password" data-server-token autocomplete="off" placeholder="Optional; stored locally"></label>
      <div class="tools-actions"><button type="button" data-connect-server>Connect / Refresh tools</button><button type="button" data-edit-server>Edit</button><button type="button" data-remove-server>Remove</button></div>
      <p class="contacts-footnote"><span data-grant-count>${server.allowed.length}</span> granted tool(s). ${catalogs.has(server.id) ? 'Check tools below, then bind this server in a companion’s Profile.' : 'Connect to review its catalog and grants.'}</p>
      ${(catalogs.get(server.id) || []).map(tool => `<label class="contacts-switch mcp-tool"><span><b>${esc(tool.name)}</b><small>${esc((tool.description || '').slice(0, 180))}</small></span><input type="checkbox" data-grant-tool="${esc(tool.name)}" ${server.allowed.includes(tool.name) ? 'checked' : ''}></label>`).join('')}</div></details>`).join('') || '<p>No servers yet.</p>'}</div></section>
      <details class="tools-card" data-tool-card="builtin"><summary><span class="tool-card-icon">✧</span><span><strong>Built-in Tools</strong><small>Tap to explore</small></span><i>＋</i></summary><div class="tool-card-body">${Object.values(window.IFProfileTools.labels).map(label => `<p class="tool-inventory">${esc(label)}</p>`).join('')}
      <p class="contacts-footnote">Choose each companion’s permissions, memory connections and compression settings in Contacts → Profile → Edit → Tools &amp; Memory.</p>
      <p class="contacts-footnote">Phone control · planned<br>Live calls · planned</p></div></details>
      <details class="tools-card" data-tool-card="context"><summary><span class="tool-card-icon">◷</span><span><strong>Context &amp; Memory</strong><small>Tap to explore</small></span><i>＋</i></summary><div class="tool-card-body"><p>Original conversations stay on this device. A rolling summary reduces active context; history search can retrieve the originals.</p><p class="contacts-footnote">Automatic compression and its threshold belong to each Profile. Default: 250,000 estimated tokens; recommendation: 200,000. Summaries and voice generation may use paid APIs. External memory only receives arguments when its granted tools are called. Local data currently has no full-device backup; export important conversations from Contacts.</p></div></details>
      <details class="tools-card" data-tool-card="activity"><summary><span class="tool-card-icon">≡</span><span><strong>Recent tool activity</strong><small>Tap to explore</small></span><i>＋</i></summary><div class="tool-card-body">${window.IFChatTools.recent().slice(-10).reverse().map(item => `<p>${esc(item.name)} · ${item.ok ? 'done' : 'failed'}<small> ${esc(new Date(item.at).toLocaleTimeString())}</small></p>`).join('') || '<p>No tool calls in this session.</p>'}<p class="contacts-footnote">Names and outcomes only. Tool results and arguments are not shown as chat messages.</p></div></details></div>
      <p class="tools-status" role="status">${esc(notice)}</p>${editing !== undefined ? editor() : ''}</section>`;
    root.querySelectorAll('details[data-tool-card]').forEach(card => { card.open = expanded.has(card.dataset.toolCard); });
    for (const input of root.querySelectorAll('[data-server-token]')) input.value = window.IFMCP.key(input.closest('[data-server]').dataset.server);
  }
  function editor() {
    const server = editing || {};
    return `<div class="tools-overlay"><form class="tools-card mcp-editor"><h3>${server.id ? 'Edit server' : 'Add MCP server'}</h3>
      <label class="contacts-field"><span>Name</span><input name="name" maxlength="60" value="${esc(server.name || '')}" required></label>
      <label class="contacts-field"><span>HTTPS MCP endpoint</span><input name="url" type="url" value="${esc(server.url || '')}" placeholder="https://example.com/mcp" required></label>
      <p class="contacts-footnote">Use the full Streamable HTTP endpoint. Changing its address clears previous grants and credentials.</p>
      <div class="tools-actions"><button type="submit">Save server</button><button type="button" data-cancel-server>Cancel</button></div></form></div>`;
  }
  async function click(event) {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-add-server')) { editing = null; render(); return; }
    if (button.hasAttribute('data-cancel-server')) { editing = undefined; render(); return; }
    const id = button.closest('[data-server]')?.dataset.server;
    if (!id) return;
    if (button.hasAttribute('data-edit-server')) { editing = window.IFToolSettings.get(id); render(); return; }
    if (button.hasAttribute('data-remove-server')) {
      window.IFToolSettings.remove(id); catalogs.delete(id); notice = 'Server removed. Its tools are no longer available.'; render(); return;
    }
    if (!button.hasAttribute('data-connect-server')) return;
    request?.abort();
    request = new AbortController();
    const current = ++revision;
    button.disabled = true;
    root.querySelector('.tools-status').textContent = 'Connecting and reading tool catalog…';
    try {
      const catalog = await window.IFMCP.connect(window.IFToolSettings.get(id), request.signal);
      if (current !== revision || !root) return;
      catalogs.set(id, catalog);
      notice = `Connected · ${catalog.length} tool(s). Grant only the tools you want this companion to use.`;
    } catch (error) { if (current === revision) notice = error.message; }
    finally { if (current === revision) render(); }
  }
  function change(event) {
    const input = event.target;
    const id = input.closest('[data-server]')?.dataset.server;
    if (!id) return;
    try {
      if (input.hasAttribute('data-server-token')) { window.IFMCP.setKey(id, input.value); notice = 'Token saved on this device. Reconnect to test it.'; }
      if (input.hasAttribute('data-server-enabled')) window.IFToolSettings.save({...window.IFToolSettings.get(id), enabled: input.checked});
      if (input.hasAttribute('data-grant-tool')) {
        const selected = [...input.closest('[data-server]').querySelectorAll('[data-grant-tool]:checked')].map(item => item.dataset.grantTool);
        if (selected.length > 59) { input.checked = false; throw Error('Grant up to 59 remote tools per server in this version.'); }
        window.IFToolSettings.grant(id, selected);
        input.closest('[data-server]').querySelector('[data-grant-count]').textContent = selected.length;
        notice = 'Grants saved. Bind this server in Contacts → Profile.';
      }
      root.querySelector('.tools-status').textContent = notice || 'Saved on this device.';
    } catch (error) { root.querySelector('.tools-status').textContent = error.message; }
  }
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.target);
    try {
      const item = window.IFToolSettings.save({...editing, name: data.get('name'), url: data.get('url')});
      catalogs.delete(item.id);
      editing = undefined; notice = 'Server saved. Enter its token if needed, then connect.'; render();
    } catch (error) { root.querySelector('.tools-status').textContent = error.message; }
  }
  function unmount() {
    revision++; request?.abort();
    if (root) for (const [name, handler] of [['click', click], ['change', change], ['submit', submit]]) root.removeEventListener(name, handler);
    root = undefined;
    editing = undefined;
  }
  window.IFToolsApp = {mount(container) {
    unmount(); root = container; render();
    for (const [name, handler] of [['click', click], ['change', change], ['submit', submit]]) root.addEventListener(name, handler);
  }, unmount};
})();
