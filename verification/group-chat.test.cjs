const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

function runtime(fetch, saved = new Map()) {
  let sequence = 0;
  const window = {IFChatTools: {createTurn: async () => null}, IFOurProfiles: {get: () => ({name: 'Yueyue'})}};
  const context = vm.createContext({window, URL, AbortController, setTimeout, clearTimeout, TypeError, fetch,
    crypto: {randomUUID: () => 'fixture-' + ++sequence}, localStorage: {
      getItem: key => saved.get(key) || null, setItem: (key, value) => saved.set(key, value),
    }});
  for (const name of ['contacts-store.js', 'chat-tool-protocol.js', 'chat-api.js', 'group-chat.js']) vm.runInContext(fs.readFileSync(name, 'utf8'), context);
  return {window, store: window.IFContactsStore, saved};
}
function contacts(instance, names) {
  return names.map(name => {
    const contact = instance.store.save({name, model: name, baseUrl: 'https://example.test/v1'});
    instance.window.IFChatAPI.setKey(contact.id, 'fixture-key');
    return contact;
  });
}
test('groups and their completion markers survive reload without changing direct threads', () => {
  const first = runtime();
  const members = contacts(first, ['A', 'B']);
  const group = first.store.saveGroup('Our group', members.map(member => member.id));
  first.store.append(group.id, {from: 'me', text: 'Hello', time: ''});
  first.store.completeGroupRound(group.id);
  const second = runtime(undefined, first.saved);
  assert.equal(second.store.getGroup(group.id).lastRoundMessageCount, 1);
  assert.equal(second.store.thread(group.id)[0].text, 'Hello');
  assert.equal(second.store.thread(members[0].id).length, 0);
  assert.throws(() => second.store.saveGroup('Bad', [members[0].id, members[0].id]));
});
test('ordered round allows silence, then shares only this group context with later speakers', async () => {
  const calls = [];
  const instance = runtime(async (_url, options) => {
    const body = JSON.parse(options.body);
    calls.push(body.model);
    if (body.model === 'A') return {ok: true, json: async () => ({choices: [{message: {role: 'assistant', content: null,
      tool_calls: [{id: 'quiet', type: 'function', function: {name: 'group_silence', arguments: '{}'}}],
    }}]})};
    if (body.model === 'C') assert.ok(body.messages.some(message => message.content.includes('[B] Hello from B')));
    assert.ok(!JSON.stringify(body).includes('private direct thread'));
    return {ok: true, json: async () => ({choices: [{message: {content: 'Hello from ' + body.model}}]})};
  });
  const members = contacts(instance, ['A', 'B', 'C']);
  instance.store.append(members[0].id, {from: 'me', text: 'private direct thread'});
  const group = instance.store.saveGroup('Group', members.map(member => member.id));
  instance.store.append(group.id, {from: 'me', text: 'Hello', time: ''});
  const result = await instance.window.IFGroupChat.reply(group, {signal: new AbortController().signal, onStatus() {}});
  assert.equal(result.complete, true);
  assert.match(result.text, /A chose to stay quiet/);
  assert.deepEqual(calls, ['A', 'B', 'C']);
  assert.equal(instance.store.thread(group.id).length, 3);
  assert.equal(instance.store.thread(group.id)[1].author, 'B');
});
test('Stop prevents later group members from receiving another request', async () => {
  const controller = new AbortController();
  let count = 0;
  const instance = runtime(async () => {
    count++;
    controller.abort();
    return {ok: true, json: async () => ({choices: [{message: {content: 'Late reply'}}]})};
  });
  const members = contacts(instance, ['A', 'B']);
  const group = instance.store.saveGroup('Group', members.map(member => member.id));
  instance.store.append(group.id, {from: 'me', text: 'Hello', time: ''});
  await instance.window.IFGroupChat.reply(group, {signal: controller.signal, onStatus() {}});
  assert.equal(count, 1);
  assert.equal(instance.store.thread(group.id).length, 1);
});
