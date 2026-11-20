const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture(fetch) {
  const storage = new Map();
  const window = {};
  const context = vm.createContext({window, crypto: webcrypto, URL, AbortController, TextDecoder, Uint8Array,
    atob, setTimeout, clearTimeout, fetch, TypeError, localStorage: {getItem: key => storage.get(key) || null,
      setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key)}});
  for (const name of ['credential-store', 'tool-settings', 'mcp-client']) vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  const server = window.IFToolSettings.save({name: 'Memory', url: 'https://example.test/mcp'});
  return {window, server, storage};
}
const tool = name => ({name, description: 'Find memories', inputSchema: {type: 'object', properties: {query: {type: 'string'}}}});

test('initialization, negotiated version, session headers, pagination and exact tool grant work together', async () => {
  const requests = [];
  const {window: w, server, storage} = fixture(async (url, options) => {
    const payload = JSON.parse(options.body);
    requests.push(payload);
    assert.equal(url, 'https://example.test/mcp');
    assert.equal(options.headers.Authorization, 'Bearer ephemeral-secret');
    assert.equal(options.redirect, 'error');
    if (payload.method !== 'initialize') {
      assert.equal(options.headers['Mcp-Session-Id'], 'session-one');
      assert.equal(options.headers['MCP-Protocol-Version'], '2025-06-18');
    }
    if (payload.method === 'notifications/initialized') return new Response(null, {status: 202});
    let result;
    if (payload.method === 'initialize') result = {protocolVersion: '2025-06-18', capabilities: {tools: {}}};
    if (payload.method === 'tools/list') result = payload.params.cursor ? {tools: [tool('read')]} : {tools: [tool('search')], nextCursor: 'next'};
    if (payload.method === 'tools/call') { assert.equal(payload.params.name, 'search'); result = {content: [{type: 'text', text: 'found'}, {type: 'audio', data: 'not-forwarded'}]}; }
    return new Response(JSON.stringify({jsonrpc: '2.0', id: payload.id, result}), {headers: {'Content-Type': 'application/json', 'Mcp-Session-Id': 'session-one'}});
  });
  w.IFMCP.setKey(server.id, 'ephemeral-secret');
  assert.equal((await w.IFMCP.connect(server)).length, 2);
  await assert.rejects(w.IFMCP.call(server, 'search', {}), /permission/);
  w.IFToolSettings.grant(server.id, ['search']);
  const result = await w.IFMCP.call(server, 'search', {query: 'hello'});
  assert.equal(result.data.content.length, 1);
  assert.equal(result.data.content[0].text, 'found');
  assert.equal(storage.get('if.credentials.v1.mcp.' + server.id), 'ephemeral-secret');
  assert.ok(!storage.get('if.mcp.servers.v1').includes('ephemeral-secret'));
  assert.equal(w.IFMCP.key(server.id), 'ephemeral-secret');
  w.IFToolSettings.grant(server.id, []);
  await assert.rejects(w.IFMCP.call(server, 'search', {}), /permission/);
  assert.equal(requests.filter(item => item.method === 'tools/call').length, 1);
});

test('SSE replies tolerate notifications and split UTF-8 frames and finish without waiting for stream close', async () => {
  const {window: w, server} = fixture(async (url, options) => {
    const payload = JSON.parse(options.body);
    if (!payload.id) return new Response(null, {status: 202});
    const result = payload.method === 'initialize' ? {protocolVersion: '2025-11-25', capabilities: {tools: {}}} : {tools: [tool('记忆')]};
    // Tool names must be ASCII; a Chinese description exercises split UTF-8.
    if (result.tools) result.tools = [{...tool('search'), description: '记忆'}];
    const frame = ': keepalive\r\n\r\ndata: {"jsonrpc":"2.0","method":"notifications/progress"}\r\n\r\ndata: ' + JSON.stringify({jsonrpc: '2.0', id: payload.id, result}) + '\r\n\r\n';
    const bytes = new TextEncoder().encode(frame);
    let cancelled = false;
    const stream = new ReadableStream({start(controller) { for (let i = 0; i < bytes.length; i += 3) controller.enqueue(bytes.slice(i, i + 3)); }, cancel() { cancelled = true; }});
    const response = new Response(stream, {headers: {'Content-Type': 'text/event-stream'}});
    const reader = response.body.getReader.bind(response.body);
    response.body.getReader = () => {
      const instance = reader();
      const original = instance.cancel.bind(instance);
      instance.cancel = async () => { await original(); assert.equal(cancelled, true); };
      return instance;
    };
    return response;
  });
  const catalog = await w.IFMCP.connect(server);
  assert.equal(catalog[0].description, '记忆');
});

test('auth and JSON-RPC errors do not expose secrets, and unsupported protocol/catalogs fail', async () => {
  for (const mode of ['auth', 'rpc', 'version', 'duplicate', 'oversize']) {
    const {window: w, server} = fixture(async (url, options) => {
      const payload = JSON.parse(options.body);
      if (mode === 'auth') return new Response('private-secret', {status: 401});
      if (!payload.id) return new Response(null, {status: 202});
      let result = payload.method === 'initialize' ? {protocolVersion: mode === 'version' ? 'unsupported' : '2025-11-25', capabilities: {tools: {}}}
        : {tools: mode === 'duplicate' ? [tool('x'), tool('x')] : [{...tool('x'), description: 'x'.repeat(21000)}]};
      const message = mode === 'rpc' ? {error: {code: -32000, message: 'private-secret'}} : {result};
      return new Response(JSON.stringify({jsonrpc: '2.0', id: payload.id, ...message}), {headers: {'Content-Type': 'application/json'}});
    });
    w.IFMCP.setKey(server.id, 'private-secret');
    await assert.rejects(w.IFMCP.connect(server), error => !error.message.includes('private-secret'));
  }
});

test('pre-aborted and in-flight browser MCP operations stop without retry', async () => {
  let calls = 0;
  const {window: w, server} = fixture((url, options) => new Promise((resolve, reject) => {
    calls++;
    if (options.signal.aborted) reject(Error('aborted'));
    options.signal.addEventListener('abort', () => reject(Error('aborted')));
  }));
  const controller = new AbortController();
  const run = w.IFMCP.connect(server, controller.signal);
  controller.abort();
  await assert.rejects(run, /stopped or timed out/);
  assert.equal(calls, 1);
});

test('native bridge resolves UTF-8 response and forwards cancellation to Android', async () => {
  const {window: w, server} = fixture(() => { throw Error('Browser fetch must not be used'); });
  let cancelId;
  let hold = false;
  w.IFAndroidMCP = {cancel: id => { cancelId = id; }, request: encoded => {
    const request = JSON.parse(encoded);
    if (hold) return;
    const payload = JSON.parse(request.body);
    const result = payload.method === 'initialize' ? {protocolVersion: '2025-11-25', capabilities: {tools: {}}} : {tools: [tool('search')]};
    const response = {status: payload.id ? 200 : 202, contentType: 'application/json', body: JSON.stringify({jsonrpc: '2.0', id: payload.id, result})};
    w.IFMCPNativeResult(request.id, Buffer.from(JSON.stringify(response)).toString('base64'));
  }};
  assert.equal((await w.IFMCP.connect(server)).length, 1);
  hold = true;
  const controller = new AbortController();
  const run = w.IFMCP.connect(server, controller.signal);
  controller.abort();
  await assert.rejects(run, /stopped or timed out/);
  assert.match(cancelId, /^\d+$/);
});

test('changing a server endpoint removes grants and credentials, and unsafe URLs are rejected', () => {
  const {window: w, server} = fixture(() => {});
  w.IFToolSettings.grant(server.id, ['search']);
  w.IFMCP.setKey(server.id, 'secret');
  w.IFToolSettings.save({...server, url: 'https://other.test/mcp'});
  assert.equal(w.IFToolSettings.get(server.id).allowed.length, 0);
  assert.equal(w.IFMCP.key(server.id), '');
  for (const url of ['http://example.test', 'https://a:b@example.test', 'https://example.test?token=secret', 'https://example.test/#fragment']) {
    assert.throws(() => w.IFToolSettings.save({name: 'Bad', url}));
  }
});

test('oversized and malformed MCP bodies fail without echoing response text', async () => {
  for (const body of ['secret-malformed-json', 'x'.repeat(1024 * 1024 + 1)]) {
    const {window: w, server} = fixture(async () => new Response(body, {headers: {'Content-Type': 'application/json'}}));
    await assert.rejects(w.IFMCP.connect(server), error => /malformed|1 MiB/.test(error.message) && !error.message.includes('secret-malformed-json'));
  }
});
