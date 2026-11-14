const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

function adapter(fetch, timers = {}) {
  const window = {};
  vm.runInNewContext(fs.readFileSync('chat-api.js', 'utf8'), {
    window, URL, AbortController, setTimeout, clearTimeout, fetch, TypeError, ...timers
  });
  return window.IFChatAPI;
}
const profile = { id: 'one', provider: 'compatible', baseUrl: 'https://example.test/v1/', model: 'model-one' };
const history = [{ from: 'me', text: 'Hello' }, { from: 'them', text: 'Earlier reply' }, { from: 'me', text: 'Continue' }];

test('compatible requests preserve system/history order and strip only the known preview reply', async () => {
  let request;
  const api = adapter(async (url, options) => {
    request = { url, ...options, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ choices: [{ message: { content: '<script>plain text</script>' }, finish_reason: 'length' }] }) };
  });
  api.setKey('one', 'fixture-key');
  const reply = await api.send(profile, [...history, { from: 'them', text: 'Preview reply · Your message has its own place here. No model is connected yet.' }], 'Global\n\nContact');
  assert.equal(request.url, 'https://example.test/v1/chat/completions');
  assert.deepEqual(request.body.messages.map(item => item.role), ['system', 'user', 'assistant', 'user']);
  assert.equal(request.body.messages[0].content, 'Global\n\nContact');
  assert.equal(request.headers.Authorization, 'Bearer fixture-key');
  assert.equal(request.credentials, 'omit');
  assert.equal(request.redirect, 'error');
  assert.equal(reply.text, '<script>plain text</script>');
  assert.equal(reply.truncated, true);
  await assert.rejects(api.send({ ...profile, id: 'two' }, history), /Enter an API key/);
  assert.equal(api.hasKey('two'), false);
});

test('Anthropic has a separate system field and extracts text blocks', async () => {
  const api = adapter(async (url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(url, 'https://example.test/v1/messages');
    assert.equal(options.headers['x-api-key'], 'fixture-key');
    assert.equal(options.headers['anthropic-dangerous-direct-browser-access'], 'true');
    assert.equal(body.system, 'Instructions');
    assert.equal(body.messages.length, 3);
    return { ok: true, json: async () => ({ content: [{ type: 'thinking', thinking: 'private' }, { type: 'text', text: 'Hello' }] }) };
  });
  assert.equal((await api.send({ ...profile, provider: 'anthropic' }, history, 'Instructions', { key: 'fixture-key' })).text, 'Hello');
});

test('Gemini maps model roles and keeps credentials out of the URL', async () => {
  const api = adapter(async (url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(url, 'https://example.test/v1/models/model-one:generateContent');
    assert.equal(options.headers['x-goog-api-key'], 'fixture-key');
    assert.deepEqual(body.contents.map(item => item.role), ['user', 'model', 'user']);
    assert.equal(body.systemInstruction.parts[0].text, 'Instructions');
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ thought: true, text: 'private' }, { text: 'Hello' }] } }] }) };
  });
  assert.equal((await api.send({ ...profile, provider: 'gemini' }, history, 'Instructions', { key: 'fixture-key' })).text, 'Hello');
});

test('HTTP/network errors do not surface upstream bodies or retry automatically', async () => {
  let requests = 0;
  const api = adapter(async () => { requests++; return { ok: false, status: 401, json: async () => ({ secret: 'fixture-key' }) }; });
  await assert.rejects(api.send(profile, history, '', { key: 'fixture-key' }), error => /HTTP 401/.test(error.message) && !error.message.includes('fixture-key'));
  assert.equal(requests, 1);
  const offline = adapter(async () => { throw new TypeError('fixture-key'); });
  await assert.rejects(offline.send(profile, history, '', { key: 'fixture-key' }), /CORS/);
});

test('empty/malformed output and unsafe URLs fail explicitly', async () => {
  const api = adapter(async () => ({ ok: true, json: async () => ({ choices: [] }) }));
  await assert.rejects(api.send(profile, history, '', { key: 'fixture-key' }), /no text reply/);
  for (const baseUrl of ['http://example.test/v1', 'https://user:pass@example.test', 'https://example.test/v1?key=x']) {
    await assert.rejects(api.send({ ...profile, baseUrl }, history, '', { key: 'fixture-key' }), /HTTPS base URL/);
  }
});

test('explicit cancellation cannot persist a late reply', async () => {
  const controller = new AbortController();
  const api = adapter(async () => {
    controller.abort();
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'late' } }] }) };
  });
  await assert.rejects(api.send(profile, history, '', { key: 'fixture-key', signal: controller.signal }), /Stopped/);
});

test('timeout aborts one request without automatic retries', async () => {
  let expire;
  let requests = 0;
  const api = adapter(async (_url, options) => {
    requests++;
    return new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(Error('aborted'))));
  }, { setTimeout: callback => { expire = callback; return 1; }, clearTimeout() {} });
  const result = api.send(profile, history, '', { key: 'fixture-key' });
  expire();
  await assert.rejects(result, /timed out/);
  assert.equal(requests, 1);
});
