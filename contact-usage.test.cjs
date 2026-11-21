const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
function fixture(fetch) {
  const storage = new Map();
  const localStorage = {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value)};
  const window = {IFCredentials: {get: () => 'fixture'}};
  const context = vm.createContext({window, localStorage, crypto: webcrypto, URL, AbortController, setTimeout, clearTimeout, fetch});
  const load = name => vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  ['chat-context', 'chat-images', 'chat-stream', 'chat-tool-protocol', 'contacts-store', 'conversation-files', 'contact-usage', 'chat-api'].forEach(load);
  return {window, storage, localStorage, load};
}
test('cache normalization preserves zero and avoids adding cache twice for all providers', () => {
  const {window: w} = fixture();
  const cases = [
    ['compatible', {usage: {prompt_tokens: 10, completion_tokens: 2, total_tokens: 12, prompt_cache_hit_tokens: 6}}, 10, 6],
    ['compatible', {usage: {prompt_tokens: 10, completion_tokens: 2, prompt_tokens_details: {cached_tokens: 0}}}, 10, 0],
    ['anthropic', {usage: {input_tokens: 2, cache_read_input_tokens: 6, cache_creation_input_tokens: 2, output_tokens: 2}}, 10, 6],
    ['gemini', {usageMetadata: {promptTokenCount: 10, candidatesTokenCount: 2, totalTokenCount: 12, cachedContentTokenCount: 6}}, 10, 6]
  ];
  for (const [provider, data, input, cache] of cases) {
    const value = w.IFChatStream.usage(provider, data);
    assert.equal(value.input, input);
    assert.equal(value.total, 12);
    assert.equal(value.cache, cache);
  }
  assert.equal(w.IFChatStream.usage('compatible', {usage: {prompt_tokens: 1, completion_tokens: 1}}).cache, null);
  assert.equal(w.IFChatStream.sumUsage([{input: 1, output: 1, total: 2}]).cache, null);
  const partial = w.IFChatStream.usage('compatible', {usage: {prompt_tokens: 5}});
  assert.equal(partial.input, 5);
  assert.equal(partial.output, null);
  assert.equal(w.IFChatStream.sumUsage([partial]), null);
});
test('complete tool responses count once each, separate contacts and never enter model payloads', async () => {
  let requests = 0;
  const f = fixture(async (_url, options) => {
    assert.ok(!options.body.includes('if.usage') && !options.body.includes('Tracked since'));
    requests++;
    const message = requests === 1 ? {tool_calls: [{id: 'c', type: 'function', function: {name: 'stickers', arguments: '{"action":"list"}'}}]} : {content: 'Done'};
    return Response.json({choices: [{message}], usage: {prompt_tokens: 10, completion_tokens: 2, total_tokens: 12, prompt_cache_hit_tokens: 4}});
  });
  const w = f.window;
  const a = w.IFContactsStore.save({name: 'A', provider: 'compatible', baseUrl: 'https://fixture.invalid/v1', model: 'fixture'});
  const b = w.IFContactsStore.save({name: 'B'});
  const turn = {tools: [], stickers: [], files: [], trace: [], execute: async () => ({ok: true})};
  await w.IFChatAPI.send(a, [{from: 'me', text: 'Hi'}], '', {toolTurn: turn});
  let saved = JSON.parse(f.storage.get('if.usage.v1.' + a.id));
  assert.equal(saved.requests, 2);
  assert.equal(saved.input.tokens, 20);
  assert.equal(saved.cache.tokens, 8);
  w.IFContactUsage.record(b.id, {input: 3, output: 1, cache: 0});
  w.IFContactUsage.record('', {input: 99});
  assert.equal(JSON.parse(f.storage.get('if.usage.v1.' + b.id)).input.tokens, 3);
  const before = f.storage.get('if.usage.v1.' + a.id);
  w.IFContactsStore.append(a.id, {from: 'them', text: 'Done', time: '', usage: {input: 10, output: 2, total: 12, cache: 4}});
  const exported = w.IFContactsStore.exportConversations(a.id);
  const validated = w.IFConversationFiles.validate({format: 'if-conversations', version: 1, conversations: exported});
  assert.equal(validated[0].messages[0].usage.cache, 4);
  w.IFContactsStore.removeMessage(a.id, 0);
  w.IFContactsStore.importConversations(validated, [a.id]);
  assert.equal(f.storage.get('if.usage.v1.' + a.id), before);
  f.load('contact-usage');
  assert.match(w.IFContactUsage.markup(a.id), />20</);
});
test('missing counts remain unavailable or reported; corruption and write failures preserve data', () => {
  const f = fixture();
  const w = f.window;
  const a = w.IFContactsStore.save({name: 'A'});
  w.IFContactUsage.record(a.id, null);
  assert.match(w.IFContactUsage.markup(a.id), /Unavailable/);
  w.IFContactUsage.record(a.id, {input: 0, output: 2, cache: 0});
  assert.match(w.IFContactUsage.markup(a.id), /0 \(reported\)/);
  const key = 'if.usage.v1.' + a.id;
  const before = f.storage.get(key);
  f.localStorage.setItem = () => {throw Error('quota');};
  assert.doesNotThrow(() => w.IFContactUsage.record(a.id, {input: 5}));
  assert.equal(f.storage.get(key), before);
  assert.match(w.IFContactUsage.markup(a.id), /could not be saved/);
  f.storage.set(key, '{broken');
  w.IFContactUsage.record(a.id, {input: 5});
  assert.equal(f.storage.get(key), '{broken');
  assert.match(w.IFContactUsage.markup(a.id), /kept unchanged/);
});
