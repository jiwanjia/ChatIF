const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');

function fixture(native = true) {
  const sent = [];
  const context = vm.createContext({Event, document: {dispatchEvent() {}},
    IFContactsStore: {get: id => ({id, name: 'Companion'})},
    IFConnections: {resolve: (profile, kind) => kind === 'chat'
      ? {...profile, model: 'chosen-mind', baseUrl: 'https://mind.example'}
      : {...profile, voiceProvider: 'elevenlabs', voiceBaseUrl: 'https://voice.example/v1', voiceId: 'chosen-voice', voiceModel: 'chosen-speech'}},
    IFChatAPI: {key: () => 'private-mind-key'}, IFVoiceAPI: {key: () => 'private-voice-key'}});
  context.window = context;
  if (native) context.IFAndroidCall = {begin: json => sent.push(JSON.parse(json)), state: () => '{}'};
  vm.runInContext(fs.readFileSync(`${__dirname}/call-client.js`, 'utf8'), context);
  return {client: context.IFCallClient, sent};
}

test('call start uses selected saved connections without retaining keys in view state', () => {
  const {client, sent} = fixture();
  client.begin('companion');
  assert.equal(sent[0].voice, 'chosen-voice');
  assert.equal(sent[0].speechModel, 'chosen-speech');
  assert.equal(sent[0].key, 'private-voice-key');
  assert.equal(JSON.stringify(client.state()).includes('private-voice-key'), false);
  assert.equal(client.owns('companion'), true);
  assert.throws(() => client.begin('other'), /End this call/);
  client.receive({contactId: 'companion', running: false, savePending: true});
  assert.equal(client.owns('companion'), true);
  client.receive({contactId: 'companion', running: false, savePending: false});
  assert.equal(client.owns('companion'), false);
});

test('browser preview cannot start a live call', () => {
  const {client, sent} = fixture(false);
  assert.throws(() => client.begin('companion'), /updated Android app/);
  assert.equal(sent.length, 0);
});
