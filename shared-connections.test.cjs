const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture(fetch) {
  const values = new Map();
  const window = {};
  const context = vm.createContext({window, crypto: webcrypto, URL, AbortController, setTimeout, clearTimeout,
    fetch, FormData, Blob, TypeError, localStorage: {getItem: key => values.get(key) || null,
      setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key)}});
  for (const name of ['credential-store', 'contacts-store', 'model-presets', 'connection-bindings',
    'chat-context', 'chat-images', 'chat-stream', 'chat-tool-protocol', 'contact-usage', 'chat-api', 'voice-api']) {
    vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  }
  return {w: window, values};
}
const defaults = {name: 'Shared gateway', provider: 'compatible', baseUrl: 'https://gateway.invalid/v1',
  model: 'chat-default', voiceProvider: 'compatible', voiceModel: 'speech-default', voiceAsrModel: 'asr-default'};

test('shared keys and current URL resolve for both companions while model choices and usage stay independent', async () => {
  const requests = [];
  const {w, values} = fixture(async (url, options) => {
    requests.push({url, authorization: options.headers.Authorization, body: JSON.parse(options.body)});
    return Response.json({choices: [{message: {content: 'Hello'}}], usage: {prompt_tokens: 10, completion_tokens: 2}});
  });
  const connection = w.IFModelPresets.saveConnection(defaults, 'fixture-first');
  const a = w.IFContactsStore.save({name: 'A', chatConnectionId: connection.id, model: 'a-model'});
  const b = w.IFContactsStore.save({name: 'B', chatConnectionId: connection.id, model: 'b-model'});
  await w.IFChatAPI.send(a, [{from: 'me', text: 'Hi'}]);
  w.IFModelPresets.saveConnection({...connection, baseUrl: 'https://updated.invalid/v1'}, 'fixture-updated');
  await w.IFChatAPI.send(b, [{from: 'me', text: 'Hi'}]);
  assert.equal(requests[0].body.model, 'a-model');
  assert.equal(requests[1].body.model, 'b-model');
  assert.equal(requests[1].authorization, 'Bearer fixture-updated');
  assert.equal(requests[1].url, 'https://updated.invalid/v1/chat/completions');
  assert.equal(JSON.parse(values.get(`if.usage.v1.${a.id}`)).input.tokens, 10);
  assert.equal(JSON.parse(values.get(`if.usage.v1.${b.id}`)).input.tokens, 10);
  assert.equal(w.IFCredentials.get('chat', a.id), '');
  w.IFContactsStore.append(a.id, {from: 'me', text: 'Keep this conversation', time: '12:00'});
  w.IFCredentials.set('chat', a.id, 'legacy-key-must-not-be-used');
  w.IFModelPresets.removeConnection(connection.id);
  assert.equal(w.IFModelPresets.list().length, 0);
  assert.equal(w.IFCredentials.get('model', connection.id), '');
  assert.equal(w.IFContactsStore.get(a.id).model, 'a-model');
  assert.equal(w.IFContactsStore.thread(a.id)[0].text, 'Keep this conversation');
  assert.throws(() => w.IFConnections.resolve(w.IFContactsStore.get(a.id), 'chat'), /deleted.*Choose another/);
  assert.throws(() => w.IFConnections.key('chat', a.id), /deleted.*Choose another/);
  assert.ok(w.IFModelPresets.markup(value => String(value), connection.id).includes('Deleted connection'));
});

test('compatible voice uses the same account with model/voice overrides and leaves chat counters unchanged', async () => {
  const requests = [];
  const {w, values} = fixture(async (url, options) => {
    requests.push({url, options});
    return url.endsWith('/audio/speech') ? new Response(new Blob(['audio'], {type: 'audio/mpeg'})) : Response.json({text: 'Transcript'});
  });
  const connection = w.IFModelPresets.saveConnection(defaults, 'fixture-shared');
  const profile = w.IFContactsStore.save({name: 'Voice', voiceConnectionId: connection.id, voiceId: 'my-voice', voiceModel: 'my-model'});
  await w.IFVoiceAPI.speak(profile, 'Hello');
  assert.equal(requests[0].url, defaults.baseUrl + '/audio/speech');
  assert.deepEqual(JSON.parse(requests[0].options.body), {input: 'Hello', model: 'my-model', voice: 'my-voice', response_format: 'mp3'});
  assert.equal(requests[0].options.headers.Authorization, 'Bearer fixture-shared');
  w.IFModelPresets.saveConnection({...connection, voiceFormat: 'wav'}, 'fixture-shared');
  await w.IFVoiceAPI.speak(profile, 'WAV please');
  assert.equal(JSON.parse(requests[1].options.body).response_format, 'wav');
  assert.equal(await w.IFVoiceAPI.transcribe(profile, new Blob(['audio'])), 'Transcript');
  assert.equal(requests[2].options.body.get('model'), 'asr-default');
  assert.equal(values.has(`if.usage.v1.${profile.id}`), false);
  assert.throws(() => w.IFModelPresets.saveConnection({...connection, voiceProvider: ''}, 'fixture-shared'), /Unlink/);
});

test('legacy migration merges identical credentials across chat/voice but keeps separate accounts and original keys', () => {
  const {w} = fixture();
  const a = w.IFContactsStore.save({...defaults, name: 'A', voiceBaseUrl: defaults.baseUrl});
  const b = w.IFContactsStore.save({...defaults, name: 'B'});
  w.IFCredentials.set('chat', a.id, 'same-key');
  w.IFCredentials.set('voice', a.id, 'same-key');
  w.IFCredentials.set('chat', b.id, 'different-key');
  w.IFModelPresets.save(a, 'same-key');
  assert.equal(w.IFConnections.migrate(), '');
  const migrated = w.IFContactsStore.get(a.id);
  assert.equal(migrated.chatConnectionId, migrated.voiceConnectionId);
  assert.notEqual(migrated.chatConnectionId, w.IFContactsStore.get(b.id).chatConnectionId);
  assert.equal(w.IFCredentials.get('voice', a.id), 'same-key');
  assert.equal(w.IFModelPresets.list().length, 2);
  w.IFConnections.migrate();
  assert.equal(w.IFModelPresets.list().length, 2);
});

test('saving a direct contact promotes only that contact immediately and is idempotent', () => {
  const {w} = fixture();
  const a = w.IFContactsStore.save({...defaults, name: 'Direct A', voiceBaseUrl: defaults.baseUrl});
  const b = w.IFContactsStore.save({...defaults, name: 'Direct B'});
  w.IFCredentials.set('chat', a.id, 'fixture-direct');
  w.IFCredentials.set('voice', a.id, 'fixture-direct');
  w.IFCredentials.set('chat', b.id, 'fixture-other');
  assert.equal(w.IFConnections.migrate(a), '');
  const saved = w.IFContactsStore.get(a.id);
  assert.ok(saved.chatConnectionId);
  assert.equal(saved.chatConnectionId, saved.voiceConnectionId);
  assert.equal(w.IFConnections.key('voice', a.id), 'fixture-direct');
  assert.equal(saved.model, a.model);
  assert.equal(saved.voiceModel, a.voiceModel);
  assert.equal(w.IFContactsStore.get(b.id).chatConnectionId, '');
  assert.equal(w.IFModelPresets.list().length, 1);
  w.IFConnections.migrate(saved);
  assert.equal(w.IFModelPresets.list().length, 1);
});

test('voice-only accounts need no chat model; legacy adapters retain their exact speech protocol', async () => {
  for (const provider of ['elevenlabs', 'deepseek']) {
    let request;
    const {w} = fixture(async (url, options) => {
      request = {url, options};
      return new Response(new Blob(['audio'], {type: 'audio/mpeg'}));
    });
    const connection = w.IFModelPresets.saveConnection({...defaults, model: '', chatEnabled: false, voiceProvider: provider}, 'fixture-voice');
    const profile = w.IFContactsStore.save({name: provider, voiceConnectionId: connection.id, voiceId: 'voice'});
    await w.IFVoiceAPI.speak(profile, 'Hi');
    assert.ok(request.url.endsWith(provider === 'elevenlabs' ? '/text-to-speech/voice' : '/tools/tts'));
    assert.equal(request.options.headers[provider === 'elevenlabs' ? 'xi-api-key' : 'Authorization'], provider === 'elevenlabs' ? 'fixture-voice' : 'Bearer fixture-voice');
  }
});

test('an account edit during image preparation cannot pair a new key with an old host', async () => {
  let request;
  const {w} = fixture(async (url, options) => {
    request = {url, key: options.headers.Authorization};
    return Response.json({choices: [{message: {content: 'Done'}}]});
  });
  const connection = w.IFModelPresets.saveConnection(defaults, 'old-key');
  const profile = w.IFContactsStore.save({name: 'A', chatConnectionId: connection.id});
  w.IFChatImages.prepare = async () => {
    w.IFModelPresets.saveConnection({...connection, baseUrl: 'https://new-host.invalid/v1'}, 'new-key');
  };
  await w.IFChatAPI.send(profile, [{from: 'me', text: 'Hi'}]);
  assert.equal(request.url, defaults.baseUrl + '/chat/completions');
  assert.equal(request.key, 'Bearer old-key');
});
