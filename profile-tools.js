/* Profile-owned permissions and context policy; server inventory lives in Tools. */
(() => {
  const labels = {time: 'Current time · date / time / time zone', timer: 'Tomato Clock · view / start / cancel', stickers: 'Stickers · read / send / add / edit / remove',
    files: 'Chat files · read only', search: 'Conversation history · search / read', notebook: 'Notebook · own notes / My notes read only',
    music: 'Music · search / play / current song / lyrics', component:'HTML components · create / save in Files', voice: 'Voice messages · paid API generation'};
  labels.questions = 'Choice cards · ask questions';
  labels.calls = 'Companion calls · call now / schedule / cancel';
  const esc = value => window.IFContactsView.escape(value);
  function markup(profile) {
    const settings = window.IFToolSettings.settings(profile);
    const servers = window.IFToolSettings.list();
    const history = profile.id ? window.IFContactsStore.thread(profile.id) : [];
    const entry = profile.id ? window.IFSessionMemory.saved(profile.id, profile.id) : null;
    return `<details class="contacts-paper"><summary>Tools &amp; Memory <span>04</span></summary>
      ${Object.entries(labels).map(([key, label]) => `<label class="contacts-switch"><span>${label}</span><input type="checkbox" name="tool_${key}" ${settings[key] ? 'checked' : ''}></label>`).join('')}
      <p class="contacts-footnote">Enabling Voice messages allows this companion to call your Voice API and incur charges. Choose a Voice connection above; manage its key in Settings. Sticker remove archives the item; chat images remain.</p>
      <h3>Memory MCP servers</h3>${servers.length ? servers.map(server => `<label class="contacts-switch"><span>${esc(server.name)}${server.enabled ? '' : ' · disabled'}</span><input type="checkbox" name="mcp_${esc(server.id)}" ${settings.servers.includes(server.id) ? 'checked' : ''}></label>`).join('') : '<p>Add and test a server in the Tools app first.</p>'}
      <p class="contacts-footnote">Only servers selected here and tools granted in Tools are exposed. Bind a server to the intended companion identity. Remote MCP is private-chat only in this version; group members keep local group history.</p>
      <h3>Context &amp; Memory</h3><label class="contacts-switch"><span>Automatic compression</span><input type="checkbox" name="autoCompact" ${settings.autoCompact ? 'checked' : ''}></label>
      <label class="contacts-field"><span>Compress at · estimated tokens</span><input type="number" name="contextThreshold" min="4000" max="1000000" step="1000" value="${settings.threshold}" required></label>
      <label class="contacts-field"><span>Model context window · tokens</span><input type="number" name="contextWindow" min="0" max="2000000" step="1000" value="${settings.contextWindow || 0}"></label><p class="contacts-footnote">0 means unknown. After the compression threshold, wait five more user turns; compress earlier at 90% of a configured window. Keep the latest 20 messages in full. Notebook entries remain separate from summaries.</p>
      <p class="contacts-footnote">Default 250,000; recommendation at 200,000. Estimate uses UTF-8 bytes / 3 and differs from model tokenizers. Choose a threshold below your model’s actual window, leaving room for prompts, tools and replies. Compression calls your Chat API and may incur charges. Original messages remain searchable.</p>
      <p class="contacts-footnote">Original history: ~${window.IFSessionMemory.estimate(history).toLocaleString('en-US')} tokens · ${history.length} messages.${entry ? ` Summary covers ${entry.count} earlier messages.` : ' No summary yet.'}</p>
      <p class="contacts-footnote">Live calls use Phone and the saved Mind/Voice connections in Android. Scheduling calls requires this separate tool permission and system notification/exact-alarm access. Phone control is planned.</p></details>`;
  }
  function capture(form, profileId) {
    const threshold = Number(form.get('contextThreshold'));
    const contextWindow = Number(form.get('contextWindow') || 0);
    if (!Number.isInteger(contextWindow) || contextWindow < 0 || contextWindow > 2000000) throw Error('Use a context window from 0 to 2,000,000 tokens.');
    if (!Number.isInteger(threshold) || threshold < 4000 || threshold > 1000000) throw Error('Use a compression threshold from 4,000 to 1,000,000 estimated tokens.');
    const selected = window.IFToolSettings.list().filter(server => form.has(`mcp_${server.id}`)).map(server => server.id);
    const conflict = window.IFContactsStore.list().find(profile => profile.id !== profileId && settingsFor(profile).servers.some(id => selected.includes(id)));
    if (conflict) throw Error('This MCP server is already bound to another companion. Add a separate server entry with the intended identity credentials.');
    return {...Object.fromEntries(Object.keys(labels).map(key => [key, form.has(`tool_${key}`)])),
      autoCompact: form.has('autoCompact'), threshold, contextWindow, servers: window.IFToolSettings.list().filter(server => form.has(`mcp_${server.id}`)).map(server => server.id)};
  }
  const settingsFor = profile => window.IFToolSettings.settings(profile);
  window.IFProfileTools = {markup, capture, labels};
})();
