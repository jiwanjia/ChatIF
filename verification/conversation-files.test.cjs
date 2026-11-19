const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

function context() {
  const saved = new Map();
  const window = {};
  let id = 0;
  const runtime = vm.createContext({ window, crypto: { randomUUID: () => `fixture-${++id}` }, localStorage: {
    getItem: key => saved.get(key) || null, setItem: (key, value) => saved.set(key, value)
  } });
  for (const name of ['contacts-store.js', 'conversation-files.js']) vm.runInContext(fs.readFileSync(name, 'utf8'), runtime);
  return { store: window.IFContactsStore, validate: window.IFConversationFiles.validate, saved };
}

test('conversation roundtrip preserves names/messages without exporting profile settings', () => {
  const { store, validate, saved } = context();
  const contact = store.save({ name: 'Original', prompt: 'private-prompt', provider: 'compatible', baseUrl: 'https://api.test', model: 'private-model' });
  store.saveGlobal('private-global');
  store.append(contact.id, { from: 'me', text: 'A message\nwith a line break', time: '12:34' });
  store.append(contact.id, { from: 'them', text: '<b>plain text</b>', time: '12:35', stickers: [{id: 'a'.repeat(32), name: 'Hug', description: 'A warm hug'}] });
  const data = { format: 'if-conversations', version: 1, conversations: store.exportConversations() };
  assert.equal(JSON.stringify(data).includes('private-'), false);
  const validated = validate(JSON.parse(JSON.stringify(data)));
  store.importConversations(validated);
  const contacts = store.list();
  assert.equal(contacts.length, 2);
  assert.notEqual(contacts[0].id, contacts[1].id);
  assert.equal(contacts[1].name, 'Original');
  assert.deepEqual(store.thread(contacts[1].id), store.thread(contact.id));
  assert.equal(store.get(contact.id).prompt, 'private-prompt');
  assert.equal(store.get(contacts[1].id).prompt, '');
  assert.equal(store.get(contacts[1].id).useGlobal, false);
  assert.equal(store.global(), 'private-global');
  assert.equal(saved.has('if-contacts-v1'), true);
});

test('invalid JSON contracts reject the whole file before importing any contact', () => {
  const { store, validate } = context();
  const message = { from: 'me', text: 'Hello', time: '12:34' };
  const conversation = { name: 'Valid', messages: [message] };
  const data = { format: 'if-conversations', version: 1, conversations: [conversation] };
  for (const invalid of [null, {}, { ...data, version: 2 }, { ...data, conversations: [null] }, { ...data, conversations: [conversation, { name: 'Invalid', messages: [{ ...message, from: 'system' }] }] }]) {
    assert.throws(() => store.importConversations(validate(invalid)));
    assert.equal(store.list().length, 0);
  }
});

test('unknown imported fields are discarded and never become profile configuration', () => {
  const { store, validate } = context();
  const messages = [{ from: 'them', text: 'Hello', time: '', apiKey: 'not-imported' }];
  store.importConversations(validate({ format: 'if-conversations', version: 1, conversations: [{ name: 'Friend', messages, prompt: 'not-imported' }] }));
  assert.equal(JSON.stringify(store.exportConversations()).includes('not-imported'), false);
});

test('contact export contains only the requested contact even when names match', () => {
  const { store } = context();
  const first = store.save({ name: 'Same name' });
  const second = store.save({ name: 'Same name' });
  store.append(first.id, { from: 'me', text: 'First history', time: '' });
  store.append(second.id, { from: 'them', text: 'Second history', time: '' });
  const exported = store.exportConversations(second.id);
  assert.equal(exported.length, 1);
  assert.equal(exported[0].messages[0].text, 'Second history');
  assert.equal(store.exportConversations('missing-id').length, 0);
});
