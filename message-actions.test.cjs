const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture(storage = new Map()) {
  const requests = [];
  let failWrites = false;
  const window = {IFCredentials: {get: () => 'fixture'}, IFFileStore: {snapshot: file => file}};
  const localStorage = {
    get length() { return storage.size; }, key: index => [...storage.keys()][index],
    getItem: key => storage.get(key) ?? null, removeItem: key => storage.delete(key),
    setItem(key, value) { if (failWrites) throw Error('Full'); storage.set(key, value); }
  };
  const context = vm.createContext({window, localStorage, crypto: webcrypto, URL, TextEncoder, AbortController, setTimeout, clearTimeout,
    fetch: async (_url, options) => {
      requests.push(JSON.parse(options.body));
      return {ok: true, json: async () => ({choices: [{message: {content: 'Reply'}}]})};
    }});
  for (const file of ['contacts-store', 'conversation-files', 'chat-context', 'tool-settings', 'session-memory', 'chat-api']) {
    vm.runInContext(fs.readFileSync(file + '.js', 'utf8'), context);
  }
  const store = window.IFContactsStore;
  const profile = store.list()[0] || store.save({name: 'Friend', provider: 'compatible', model: 'fixture', baseUrl: 'https://example.test/v1'});
  const append = (text, fields = {}) => store.append(profile.id, {from: 'me', text, time: '12:00', ...fields});
  return {w: window, store, profile, append, storage, requests, fail: () => { failWrites = true; }};
}

test('delete removes originals and quote references, shifts later references and persists across reopen', () => {
  const f = fixture();
  f.append('delete me'); f.append('keep me'); f.append('answer', {quoteIndex: 0}); f.append('other answer', {quoteIndex: 1});
  assert.equal(f.store.removeMessage(f.profile.id, 0, f.store.thread(f.profile.id)[0]), true);
  const history = fixture(f.storage).store.thread(f.profile.id);
  assert.equal(history.length, 3);
  assert.equal(history[1].quoteIndex, undefined);
  assert.equal(history[2].quoteIndex, 0);
  assert.ok(!JSON.stringify(history).includes('delete me'));
});

test('failed writes roll back messages and group completion; stale snapshot cannot delete a different message', () => {
  const f = fixture();
  const other = f.store.save({name: 'Other'});
  const group = f.store.saveGroup('Group', [f.profile.id, other.id]);
  f.store.append(group.id, {from: 'me', text: 'keep', time: '12:00'});
  f.store.completeGroupRound(group.id);
  const expected = f.store.thread(group.id)[0];
  assert.equal(f.store.removeMessage(group.id, 0, {...expected, text: 'wrong'}), false);
  f.fail();
  assert.equal(f.store.removeMessage(group.id, 0, expected), false);
  assert.equal(f.store.thread(group.id)[0].text, 'keep');
  assert.equal(f.store.getGroup(group.id).lastRoundMessageCount, 1);
});

test('ID-less legacy imports support quote export/import and deletion without migrating existing records', () => {
  const f = fixture();
  const legacy = {format: 'if-conversations', version: 1, conversations: [{name: 'Legacy', messages: [
    {from: 'them', text: 'old words', time: ''}, {from: 'me', text: 'reply', time: '', quoteIndex: 0}
  ]}]};
  f.store.importConversations(f.w.IFConversationFiles.validate(legacy));
  const profile = f.store.list().find(item => item.name === 'Legacy');
  const exported = f.store.exportConversations(profile.id);
  assert.equal(exported[0].messages[1].quoteIndex, 0);
  assert.equal(exported[0].messages[0].id, undefined);
  assert.equal(f.w.IFConversationFiles.validate({...legacy, conversations: exported})[0].messages[1].quoteIndex, 0);
  assert.equal(f.store.removeMessage(profile.id, 0, f.store.thread(profile.id)[0]), true);
  assert.equal(f.store.thread(profile.id)[0].quoteIndex, undefined);
});

test('quote import rejects forward, self, negative and non-integer references', () => {
  const f = fixture();
  for (const quoteIndex of [1, 2, -1, 0.5, '0']) {
    assert.throws(() => f.w.IFConversationFiles.validate({format: 'if-conversations', version: 1, conversations: [{name: 'Bad', messages: [
      {from: 'me', text: 'original', time: ''}, {from: 'me', text: 'reply', time: '', quoteIndex}
    ]}]}), /Invalid message quote/);
  }
});

for (const provider of ['compatible', 'anthropic', 'gemini']) {
  test(`${provider}: quote reaches native API text and disappears after deletion`, async () => {
    const f = fixture();
    f.append('original quotation', {from: 'them'}); f.append('my answer', {quoteIndex: 0});
    // Inspect each native request; the fixture response shape is immaterial here.
    const send = () => f.w.IFChatAPI.send({...f.profile, provider}, f.store.thread(f.profile.id));
    await send().catch(() => {});
    assert.match(JSON.stringify(f.requests[0]), /Replying to Companion/);
    assert.match(JSON.stringify(f.requests[0]), /> original quotation/);
    f.store.removeMessage(f.profile.id, 0, f.store.thread(f.profile.id)[0]);
    await send().catch(() => {});
    assert.ok(!JSON.stringify(f.requests[1]).includes('original quotation'));
    assert.ok(!JSON.stringify(f.requests[1]).includes('quoteIndex'));
  });
}

test('compacted tail resolves quotes against original positions and deletion resets every member summary only in this chat', async () => {
  const f = fixture();
  for (let i = 0; i < 7; i++) f.append('message ' + i);
  f.append('tail answer', {quoteIndex: 0});
  const history = f.store.thread(f.profile.id);
  const prefix = history.slice(0, 4);
  const hash = Buffer.from(await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(prefix)))).toString('hex');
  const key = `if.context.v1.${f.profile.id}:`;
  f.storage.set(key + f.profile.id, JSON.stringify({count: 4, hash, text: 'short summary'}));
  f.storage.set(key + 'other-member', '{}');
  f.storage.set('if.context.v1.another-chat:friend', '{}');
  const context = await f.w.IFSessionMemory.prepare(f.profile, history, '');
  assert.match(context.history.at(-1).text, /> message 0/);
  assert.equal(context.history.at(-1).quoteIndex, undefined);
  f.store.removeMessage(f.profile.id, 0, history[0]);
  f.w.IFSessionMemory.resetConversation(f.profile.id);
  assert.equal(f.storage.has(key + f.profile.id), false);
  assert.equal(f.storage.has(key + 'other-member'), false);
  assert.equal(f.storage.has('if.context.v1.another-chat:friend'), true);
  assert.equal(f.w.IFSessionMemory.search(f.profile.id, {action: 'search', query: 'message 0'}).matches.length, 0);
});
