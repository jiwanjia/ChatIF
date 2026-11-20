/* Bounded Streamable HTTP client. No local process or server-initiated execution. */
(() => {
  const tokens = {
    get: id => window.IFCredentials?.get('mcp', id) || '',
    has: id => !!window.IFCredentials?.get('mcp', id),
    set: (id, value) => window.IFCredentials.set('mcp', id, value),
    delete: id => window.IFCredentials.set('mcp', id, '')
  };
  const connections = new Map();
  const pending = new Map();
  let serial = 0;
  window.IFMCPNativeResult = (id, encoded) => {
    const callback = pending.get(id);
    if (callback) { pending.delete(id); callback(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0))))); }
  };
  async function transport(server, payload, connection, signal) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted) abort();
    signal?.addEventListener('abort', abort, {once: true});
    const timer = setTimeout(abort, 30000);
    try {
      let response;
      const headers = {'Content-Type': 'application/json', Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': connection.version || '2025-11-25'};
      if (tokens.get(server.id)) headers.Authorization = `Bearer ${tokens.get(server.id)}`;
      if (connection.session) headers['Mcp-Session-Id'] = connection.session;
      if (window.IFAndroidMCP) {
        const id = String(++serial);
        response = await new Promise((resolve, reject) => {
          const cancel = () => { pending.delete(id); window.IFAndroidMCP.cancel(id); reject(Error('MCP request stopped or timed out.')); };
          if (controller.signal.aborted) { cancel(); return; }
          controller.signal.addEventListener('abort', cancel, {once: true});
          pending.set(id, result => { controller.signal.removeEventListener('abort', cancel); result.error ? reject(Error(result.error)) : resolve(result); });
          window.IFAndroidMCP.request(JSON.stringify({id, url: server.url, headers, body: JSON.stringify(payload)}));
        });
      } else {
        const result = await fetch(server.url, {method: 'POST', headers, body: JSON.stringify(payload), signal: controller.signal,
          credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'});
        const reader = result.body?.getReader();
        const decoder = new TextDecoder();
        let body = '', size = 0;
        try {
          while (reader) {
            const part = await reader.read();
            if (part.done) break;
            size += part.value.byteLength;
            if (size > 1024 * 1024) throw Error('MCP response exceeds 1 MiB.');
            body += decoder.decode(part.value, {stream: true});
            if (result.headers.get('Content-Type')?.includes('text/event-stream') && findReply(body, payload.id)) break;
          }
          body += decoder.decode();
        } finally { if (reader) await reader.cancel().catch(() => {}); }
        response = {status: result.status, body, session: result.headers.get('Mcp-Session-Id'), contentType: result.headers.get('Content-Type') || ''};
      }
      if (controller.signal.aborted) throw Error('MCP request stopped or timed out.');
      if ([401, 403].includes(response.status)) throw Error('MCP authentication failed. Enter a Bearer token; browser OAuth login is not supported in this version.');
      if (response.status < 200 || response.status >= 300) throw Error(`MCP HTTP ${response.status}. Check endpoint and server access.`);
      if (response.session) connection.session = response.session;
      if (payload.id === undefined) return null;
      const reply = response.contentType.includes('text/event-stream') ? findReply(response.body, payload.id) : JSON.parse(response.body);
      if (!reply || reply.jsonrpc !== '2.0' || reply.id !== payload.id) throw Error('MCP returned no matching JSON-RPC response.');
      if (reply.error) throw Error(`MCP request failed (${reply.error.code}).`);
      return reply.result;
    } catch (error) {
      if (controller.signal.aborted) throw Error('MCP request stopped or timed out.');
      if (error.name === 'SyntaxError') throw Error('MCP returned malformed JSON or SSE data.');
      if (error instanceof TypeError) throw Error('MCP connection failed. Check HTTPS, network and browser CORS; Android uses its native MCP transport.');
      throw error;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
  }
  function findReply(body, id) {
    for (const event of body.replaceAll('\r\n', '\n').split('\n\n').slice(0, -1)) {
      const data = event.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
      if (!data) continue;
      const item = JSON.parse(data);
      if (item.id === id && (Object.hasOwn(item, 'result') || item.error)) return item;
    }
    return null;
  }
  const rpc = (server, connection, method, params, signal) => transport(server, {jsonrpc: '2.0', id: ++serial, method, params}, connection, signal);
  async function connect(server, signal) {
    connections.delete(server.id);
    const connection = {};
    const hello = await rpc(server, connection, 'initialize', {protocolVersion: '2025-11-25', capabilities: {}, clientInfo: {name: 'IF', version: '0.6-test'}}, signal);
    if (!['2025-11-25', '2025-06-18', '2025-03-26'].includes(hello?.protocolVersion)) throw Error('Unsupported MCP protocol version.');
    if (!hello.capabilities?.tools) throw Error('This MCP server does not expose tools.');
    connection.version = hello.protocolVersion;
    await transport(server, {jsonrpc: '2.0', method: 'notifications/initialized'}, connection, signal);
    const tools = [];
    let cursor;
    for (let page = 0; page < 10; page++) {
      const result = await rpc(server, connection, 'tools/list', cursor ? {cursor} : {}, signal);
      if (!Array.isArray(result?.tools)) throw Error('Invalid MCP tool catalog.');
      for (const tool of result.tools) {
        if (!/^[\w.-]{1,128}$/.test(tool.name) || !tool.inputSchema || tool.inputSchema.type !== 'object') throw Error('Unsupported MCP tool schema.');
        if (JSON.stringify(tool).length > 20000 || tools.some(item => item.name === tool.name)) throw Error('MCP catalog contains an oversized or duplicate tool.');
        tools.push(tool);
      }
      if (tools.length > 200) throw Error('This version supports up to 200 discovered tools per server.');
      cursor = result.nextCursor;
      if (!cursor) { connection.tools = tools; connections.set(server.id, connection); return tools; }
    }
    throw Error('MCP catalog pagination limit reached.');
  }
  async function catalog(server, signal) { return connections.get(server.id)?.tools || connect(server, signal); }
  async function call(server, name, args, signal) {
    const current = window.IFToolSettings.get(server.id);
    if (!current?.enabled || !current.allowed.includes(name) || current.url !== server.url) throw Error('MCP tool permission was removed.');
    await catalog(current, signal);
    if (!connections.get(server.id).tools.some(tool => tool.name === name)) throw Error('MCP tool is unavailable. Refresh its catalog.');
    const result = await rpc(current, connections.get(server.id), 'tools/call', {name, arguments: args}, signal);
    return {ok: !result.isError, data: {content: (result.content || []).filter(item => item.type === 'text').map(item => ({type: 'text', text: String(item.text).slice(0, 16000)})),
      ...(result.structuredContent ? {structuredContent: JSON.stringify(result.structuredContent).slice(0, 16000)} : {})}};
  }
  window.IFMCP = {connect, catalog, call, findReply, key: id => tokens.get(id) || '',
    setKey(id, value) { tokens.set(id, value.trim()); connections.delete(id); },
    clear(id) { tokens.delete(id); connections.delete(id); }};
})();
