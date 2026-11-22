const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture(names, extras = {}) {
  const storage = new Map();
  let fail = false;
  const localStorage = {getItem: key => storage.get(key) ?? null, setItem(key, value) {
    if (fail) throw Error('Quota exceeded');
    storage.set(key, value);
  }, removeItem: key => storage.delete(key), key: index => [...storage.keys()][index], get length() { return storage.size; }};
  const window = {};
  const context = vm.createContext({window, localStorage, crypto: webcrypto, TextEncoder, URL, AbortController,
    setTimeout, clearTimeout, ...extras});
  for (const name of names) vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  return {window, storage, fail: () => { fail = true; }};
}

test('profile deletion preserves group messages and unrelated profiles, blocks active groups and rolls back write failures', () => {
  const {window: w, storage, fail} = fixture(['contacts-store']);
  const one = w.IFContactsStore.save({name: 'One'});
  const two = w.IFContactsStore.save({name: 'Two'});
  const group = w.IFContactsStore.saveGroup('Group', [one.id, two.id]);
  w.IFContactsStore.append(one.id, {from: 'me', text: 'private'});
  w.IFContactsStore.append(group.id, {from: 'them', authorId: one.id, text: 'group original'});
  w.IFContactsStore.saveDraft(one.id, 'draft');
  w.IFContactsStore.setFavorite(one.id, true);
  w.IFMessages = {isReplying: id => id === group.id};
  const before = storage.get('if-contacts-v1');
  assert.throws(() => w.IFContactsStore.remove(one.id), /Finish or stop/);
  assert.equal(storage.get('if-contacts-v1'), before);
  w.IFMessages.isReplying = () => false;
  assert.equal(w.IFContactsStore.remove(one.id), true);
  assert.equal(w.IFContactsStore.get(one.id), null);
  assert.equal(w.IFContactsStore.thread(one.id).length, 0);
  assert.equal(w.IFContactsStore.draft(one.id), '');
  assert.equal(w.IFContactsStore.isFavorite(one.id), false);
  assert.equal(w.IFContactsStore.getGroup(group.id).members.join(), two.id);
  assert.equal(w.IFContactsStore.thread(group.id)[0].text, 'group original');
  const saved = storage.get('if-contacts-v1');
  fail();
  assert.equal(w.IFContactsStore.remove(two.id), false);
  assert.equal(w.IFContactsStore.get(two.id).name, 'Two');
  assert.equal(storage.get('if-contacts-v1'), saved);
});

test('model presets reuse connections and credentials without copying personality or permissions', () => {
  const {window: w, storage} = fixture(['credential-store', 'model-presets', 'contacts-store']);
  const profile = w.IFContactsStore.save({name: 'One', provider: 'compatible', baseUrl: 'https://example.test/v1/', model: 'model-a', prompt: 'private personality', toolSettings: {voice: true}});
  w.IFCredentials.set('chat', profile.id, 'old-fixture-key');
  assert.equal(w.IFModelPresets.get('contact:' + profile.id).key, 'old-fixture-key');
  w.IFModelPresets.save(profile, 'fixture-key');
  w.IFModelPresets.save({...profile, name: 'Two'}, 'new-fixture-key');
  const presets = JSON.parse(storage.get('if.model-presets.v1'));
  assert.equal(presets.length, 1);
  assert.equal(w.IFModelPresets.get(presets[0].id).key, 'new-fixture-key');
  assert.equal(Object.hasOwn(presets[0], 'prompt'), false);
  assert.equal(Object.hasOwn(presets[0], 'toolSettings'), false);
  assert.ok(!storage.get('if.model-presets.v1').includes('fixture-key'));
  assert.ok(!JSON.stringify(w.IFContactsStore.exportConversations()).includes('fixture-key'));
});

for (const provider of ['compatible', 'anthropic', 'gemini']) {
  test(`${provider} model directory uses headers and bounded pagination, strips Gemini prefix and preserves manual input`, async () => {
    const requests = [];
    const {window: w} = fixture(['model-presets'], {fetch: async (url, options) => {
      requests.push({url, options});
      return {ok: true, json: async () => provider === 'gemini'
        ? {models: [{name: 'models/chat-model', supportedGenerationMethods: ['generateContent']}, {name: 'models/embed', supportedGenerationMethods: ['embedContent']}], ...(requests.length === 1 ? {nextPageToken: 'next'} : {})}
        : {data: [{id: 'chat-model'}], ...(provider === 'anthropic' && requests.length === 1 ? {has_more: true, last_id: 'chat-model'} : {})}};
    }});
    const profile = {provider, baseUrl: 'https://example.test/v1', model: 'manual-id'};
    const result = await w.IFModelPresets.models(profile, 'fixture-key');
    assert.equal(result.join(), 'chat-model');
    assert.equal(profile.model, 'manual-id');
    assert.equal(requests.length, provider === 'compatible' ? 1 : 2);
    assert.equal(requests[0].url, 'https://example.test/v1/models');
    assert.equal(requests[0].options.headers[provider === 'gemini' ? 'x-goog-api-key' : provider === 'anthropic' ? 'x-api-key' : 'Authorization'], provider === 'compatible' ? 'Bearer fixture-key' : 'fixture-key');
    assert.equal(requests[0].options.credentials, 'omit');
    assert.equal(requests[0].options.redirect, 'error');
    await assert.rejects(w.IFModelPresets.models({...profile, baseUrl: 'https://example.test/v1?key=bad'}, 'fixture-key'), /HTTPS/);
  });
}

test('quota failure keeps stored originals and refuses a new message; summaries can be cleared only for one profile', () => {
  const {window: w, storage, fail} = fixture(['contacts-store', 'session-memory']);
  const one = w.IFContactsStore.save({name: 'One'});
  w.IFContactsStore.append(one.id, {from: 'me', text: 'original'});
  const original = storage.get('if-contacts-v1');
  storage.set(`if.context.v1.${one.id}:${one.id}`, '{}');
  storage.set(`if.context.v1.group:${one.id}`, '{}');
  storage.set('if.context.v1.group:other', '{}');
  w.IFSessionMemory.resetProfile(one.id);
  assert.equal(storage.has(`if.context.v1.group:${one.id}`), false);
  assert.equal(storage.has('if.context.v1.group:other'), true);
  fail();
  assert.equal(w.IFContactsStore.append(one.id, {from: 'me', text: 'not saved'}), false);
  assert.equal(storage.get('if-contacts-v1'), original);
  assert.equal(w.IFContactsStore.thread(one.id).length, 1);
});
