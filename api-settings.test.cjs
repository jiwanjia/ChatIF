const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
function fixture(fetch = async () => { throw Error('Unexpected network request'); }, contacts = []) {
  const values = new Map();
  values.set('if-contacts-v1', JSON.stringify({version: 1, contacts, threads: {}, drafts: {}}));
  let failMetadata = false, failCredentials = false;
  const localStorage = {getItem: key => values.get(key) ?? null, setItem(key, value) {
    if (failMetadata && key === 'if.model-presets.v1') throw Error('fixture metadata quota');
    if (failCredentials && key.startsWith('if.credentials.')) throw Error('fixture key storage');
    values.set(key, value);
  }, removeItem: key => values.delete(key)};
  const window = {};
  const context = vm.createContext({window, localStorage, URL, crypto: webcrypto, AbortController, setTimeout, clearTimeout, fetch});
  for (const name of ['credential-store', 'contacts-store', 'model-presets']) vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  return {w: window, values, failMetadata: () => { failMetadata = true; }, failCredentials: () => { failCredentials = true; }};
}
const connection = {name: 'My platform', provider: 'compatible', baseUrl: 'https://example.test/v1/', model: 'chat-model'};

test('new Mind and Voice connections save with legacy contacts missing connection IDs', () => {
  const {w} = fixture(undefined, [{id: 'legacy-companion', name: 'Legacy companion'}]);
  const mind = w.IFModelPresets.saveConnection(connection, 'fixture-mind');
  const voice = w.IFModelPresets.saveConnection({...connection, name: 'Voice platform',
    model: '', chatEnabled: false, voiceProvider: 'compatible'}, 'fixture-voice');
  assert.notEqual(mind.id, voice.id);
  assert.equal(w.IFModelPresets.get(mind.id).key, 'fixture-mind');
  assert.equal(w.IFModelPresets.get(voice.id).key, 'fixture-voice');
  assert.equal(w.IFContactsStore.get('legacy-companion').name, 'Legacy companion');
  w.IFContactsStore.save({name: 'Linked companion', chatConnectionId: mind.id, voiceConnectionId: voice.id});
  assert.throws(() => w.IFModelPresets.saveConnection({...mind, chatEnabled: false,
    voiceProvider: 'compatible'}, 'fixture-mind'), /Unlink/);
  assert.throws(() => w.IFModelPresets.saveConnection({...voice, chatEnabled: true,
    model: 'chat-model', voiceProvider: ''}, 'fixture-voice'), /Unlink/);
});

test('named API accounts retain distinct keys; editing and profile auto-save never replace another named account', () => {
  const {w, values} = fixture();
  const first = w.IFModelPresets.saveConnection(connection, 'fixture-first');
  const second = w.IFModelPresets.saveConnection({...connection, name: 'My other account'}, 'fixture-second');
  assert.notEqual(first.id, second.id);
  w.IFModelPresets.save({...connection, name: 'Profile name'}, 'fixture-auto');
  assert.equal(w.IFModelPresets.get(first.id).key, 'fixture-first');
  assert.equal(w.IFModelPresets.get(second.id).key, 'fixture-second');
  const edited = w.IFModelPresets.saveConnection({...first, name: 'Renamed', model: 'other-model'}, 'fixture-replacement');
  assert.equal(edited.id, first.id);
  assert.equal(w.IFModelPresets.get(first.id).model, 'other-model');
  assert.equal(w.IFModelPresets.get(first.id).key, 'fixture-replacement');
  assert.ok(!values.get('if.model-presets.v1').includes('fixture-'));
  assert.ok(w.IFModelPresets.markup(value => String(value)).includes('My other account'));
});

test('existing automatic presets can be named without migration or lost keys; deleting one leaves contact copies intact', () => {
  const {w} = fixture();
  w.IFModelPresets.save(connection, 'fixture-original');
  const old = w.IFModelPresets.list()[0];
  const named = w.IFModelPresets.saveConnection({...old, name: 'Existing connection'}, w.IFModelPresets.get(old.id).key);
  assert.equal(named.id, old.id);
  const profile = w.IFContactsStore.save({name: 'Companion', ...w.IFModelPresets.get(named.id), id: undefined});
  w.IFCredentials.set('chat', profile.id, w.IFModelPresets.get(named.id).key);
  w.IFContactsStore.append(profile.id, {from: 'me', text: 'Original conversation', time: '12:00'});
  w.IFModelPresets.removeConnection(named.id);
  assert.equal(w.IFModelPresets.list().length, 0);
  assert.equal(w.IFCredentials.get('model', named.id), '');
  assert.equal(w.IFCredentials.get('chat', profile.id), 'fixture-original');
  assert.equal(w.IFContactsStore.get(profile.id).model, connection.model);
  assert.ok(!JSON.stringify(w.IFContactsStore.exportConversations()).includes('fixture-original'));
});

test('metadata failure rolls back edited/new credentials and failed deletion keeps the saved connection', () => {
  const {w, values, failMetadata} = fixture();
  const saved = w.IFModelPresets.saveConnection(connection, 'fixture-original');
  const before = values.get('if.model-presets.v1');
  failMetadata();
  assert.throws(() => w.IFModelPresets.saveConnection({...saved, name: 'Unsaved edit'}, 'fixture-changed'), /previous connection and key are kept/);
  assert.equal(values.get('if.model-presets.v1'), before);
  assert.equal(w.IFModelPresets.get(saved.id).key, 'fixture-original');
  const credentialsBefore = [...values.keys()].filter(key => key.startsWith('if.credentials.')).length;
  assert.throws(() => w.IFModelPresets.saveConnection({...connection, name: 'Unsaved new'}, 'fixture-new'), /previous connection and key are kept/);
  assert.equal([...values.keys()].filter(key => key.startsWith('if.credentials.')).length, credentialsBefore);
  assert.throws(() => w.IFModelPresets.removeConnection(saved.id), /quota/);
  assert.equal(w.IFModelPresets.get(saved.id).key, 'fixture-original');
});

test('credential write failure and invalid named connections do not alter saved metadata', () => {
  const {w, values, failCredentials} = fixture();
  const saved = w.IFModelPresets.saveConnection(connection, 'fixture-original');
  const before = values.get('if.model-presets.v1');
  for (const invalid of [{name: ''}, {model: ''}, {provider: 'unknown'}, {baseUrl: 'https://user:password@example.test/v1'}, {baseUrl: 'https://example.test/v1?key=bad'}]) {
    assert.throws(() => w.IFModelPresets.saveConnection({...connection, ...invalid}, 'fixture'));
  }
  failCredentials();
  assert.throws(() => w.IFModelPresets.saveConnection({...saved, name: 'Unsaved'}, 'fixture-changed'), /save the key/);
  assert.equal(values.get('if.model-presets.v1'), before);
  assert.equal(w.IFModelPresets.get(saved.id).key, 'fixture-original');
});

for (const platform of ['openrouter', 'anthropic', 'deepseek']) {
  const provider = platform === 'anthropic' ? 'anthropic' : 'compatible';
  test(`${platform}: model list uses the documented platform URL/headers and pagination without a generation request`, async () => {
    const requests = [];
    const {w} = fixture(async (url, options) => {
      requests.push({url, options});
      return {ok: true, json: async () => ({data: [{id: requests.length === 1 ? 'model-one' : 'model-two'}], ...(provider === 'anthropic' && requests.length === 1 ? {has_more: true, last_id: 'model-one'} : {})})};
    });
    const baseUrl = platform === 'anthropic' ? 'https://api.anthropic.com/v1' : platform === 'deepseek' ? 'https://api.deepseek.com' : 'https://openrouter.ai/api/v1';
    const result = await w.IFModelPresets.models({provider, baseUrl}, 'fixture-key');
    assert.equal(requests[0].url, baseUrl + '/models');
    assert.equal(requests[0].options.body, undefined);
    assert.equal(requests[0].options.headers[provider === 'anthropic' ? 'x-api-key' : 'Authorization'], provider === 'anthropic' ? 'fixture-key' : 'Bearer fixture-key');
    assert.equal(requests[0].options.referrerPolicy, 'no-referrer');
    if (provider === 'anthropic') {
      assert.equal(requests[1].url, baseUrl + '/models?after_id=model-one');
      assert.equal(result.join(), 'model-one,model-two');
    } else assert.equal(result.join(), 'model-one');
  });
}

test('directory failure or cancellation keeps the saved selection unchanged and refuses late results', async () => {
  for (const mode of ['failure', 'cancel']) {
    const controller = new AbortController();
    const {w, values} = fixture(async () => {
      if (mode === 'cancel') controller.abort();
      return {ok: mode !== 'failure', status: 401, json: async () => ({data: [{id: 'late'}]})};
    });
    const saved = w.IFModelPresets.saveConnection(connection, 'fixture-original');
    const before = values.get('if.model-presets.v1');
    await assert.rejects(w.IFModelPresets.models(saved, 'fixture-original', controller.signal), mode === 'failure' ? /HTTP 401/ : /stopped/);
    assert.equal(values.get('if.model-presets.v1'), before);
    assert.equal(w.IFModelPresets.get(saved.id).model, connection.model);
  }
});
