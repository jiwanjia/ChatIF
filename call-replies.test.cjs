const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
const {test} = require('node:test');

function setup(send) {
  const data = new Map();
  let failWrites = false;
  const context = vm.createContext({crypto: webcrypto, AbortController, console,
    localStorage: {getItem: key => data.get(key) ?? null, setItem(key, value) {
      if (failWrites) throw Error('Storage full');
      data.set(key, value);
    }}});
  context.window = context;
  context.IFToolSettings = {settings: () => ({})};
  context.IFBuiltinTools = {definitions: {}};
  context.IFSessionMemory = {prepare: async (_, history) => ({history}), estimate: () => 0};
  context.IFChatAPI = {send};
  const events = [];
  context.IFAndroidCallModel = {event: (id, revision, type, json) => events.push({id, revision, type, payload: JSON.parse(json)})};
  for (const file of ['contacts-store.js', 'chat-tools.js', 'chat-context.js', 'call-replies.js', 'call-runtime.js']) {
    vm.runInContext(fs.readFileSync(`${__dirname}/${file}`, 'utf8'), context, {filename: file});
  }
  const profile = context.IFContactsStore.save({name: 'Companion', prompt: 'Existing character'});
  return {context, profile, events, session: context.IFCallReplies.create(profile.id),
    history: () => context.IFContactsStore.thread(profile.id), fail(value) { failWrites = value; }};
}

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return {promise, resolve};
}

test('interruption immediately saves all generated text and fences late model callbacks', async () => {
  const ready = deferred();
  const release = deferred();
  let options;
  const env = setup(async (profile, history, prompt, supplied) => {
    assert.equal(profile.prompt, 'Existing character');
    assert.equal(history.at(-1).text, 'Hello');
    options = supplied;
    supplied.onUpdate({text: 'Heard sentence. Unheard sentence.'});
    ready.resolve();
    await release.promise;
    supplied.onUpdate({text: 'Heard sentence. Unheard sentence. Late text'});
    return {text: 'Heard sentence. Unheard sentence. Late text'};
  });
  const running = env.session.start(1, 'Hello');
  await ready.promise;
  env.session.played(1, 15);
  await env.session.interrupt(1);
  assert.equal(options.signal.aborted, true);
  assert.equal(env.history()[1].text, 'Heard sentence. Unheard sentence.');
  assert.equal(env.history()[1].call.spokenCharacters, 15);
  assert.equal(env.history()[1].call.interrupted, true);
  release.resolve();
  await running;
  assert.equal(env.history().length, 2);
  assert.equal(env.history()[1].text, 'Heard sentence. Unheard sentence.');
});

test('generation completion waits for playback completion before committing the heard boundary', async () => {
  const env = setup(async () => ({text: 'Hello there.'}));
  await env.session.start(1, 'Hi');
  assert.equal(env.history().length, 1);
  assert.equal(env.session.busy(), true);
  await env.session.finish(1, 12);
  assert.equal(env.history()[1].call.spokenCharacters, 12);
  assert.equal(env.history()[1].call.interrupted, false);
  assert.equal(env.session.busy(), false);
});

test('failed saves retain the same message and block new turns until retry succeeds', async () => {
  const env = setup(async () => ({text: 'Keep this text.'}));
  await env.session.start(1, 'Hi');
  env.fail(true);
  await assert.rejects(env.session.interrupt(1), /Not saved/);
  await assert.rejects(env.session.start(2, 'Next'), /Not saved/);
  assert.equal(env.history().length, 1);
  env.fail(false);
  await env.session.retrySave();
  await env.session.retrySave();
  assert.equal(env.history().length, 2);
  assert.equal(env.history()[1].text, 'Keep this text.');
  await env.session.start(2, 'Next');
  await env.session.finish(2, 0);
  assert.equal(env.history().length, 4);
});

test('generation failure still preserves partial text, and close forbids future turns', async () => {
  const env = setup(async (_, history, prompt, options) => {
    options.onUpdate({text: 'Partial reply'});
    throw Error('Connection lost');
  });
  await assert.rejects(env.session.start(1, 'Hi'), /Connection lost/);
  assert.equal(env.history()[1].text, 'Partial reply');
  await env.session.close();
  await assert.rejects(env.session.start(2, 'Next'), /closed/);
  assert.equal(env.history().length, 2);
});

test('context keeps complete stored prose and projects playback status exactly once', () => {
  const env = setup(async () => ({text: ''}));
  const original = {from: 'them', text: 'All generated text', call: {spokenCharacters: 4, interrupted: true}};
  const projected = env.context.IFChatContext.resolve([original]);
  assert.match(projected[0].text, /All generated text/);
  assert.match(projected[0].text, /first 4 of 18/);
  assert.match(projected[0].text, /unconfirmed/);
  assert.equal(env.context.IFChatContext.resolve(projected)[0].text, projected[0].text);
  assert.equal(original.text, 'All generated text');
});

test('a cancelled start cannot wake up after the initial save await', async () => {
  let requests = 0;
  const env = setup(async () => { requests++; return {text: 'Late reply'}; });
  const running = env.session.start(1, 'Hi');
  await env.session.interrupt(1);
  await running;
  assert.equal(requests, 0);
  assert.equal(env.history().length, 0);
});

test('native bridge acknowledges playback save and close only after real persistence', async () => {
  const env = setup(async () => ({text: 'Spoken'}));
  const bridge = env.context.IFCallRuntime;
  bridge.open('call-one', env.profile.id);
  await bridge.command('call-one', 1, 'start', 'Hi');
  assert.equal(env.events.at(-1).type, 'generated');
  assert.equal(env.history().length, 1);
  await bridge.command('call-one', 1, 'finish', 6);
  assert.equal(env.events.at(-1).type, 'saved');
  assert.equal(env.history()[1].call.spokenCharacters, 6);
  await bridge.command('call-one', 0, 'close', null);
  assert.equal(env.events.at(-1).type, 'closed');
});

test('failed native close retains its object, retries once and ignores old session commands', async () => {
  const env = setup(async () => ({text: 'Keep all of this'}));
  const bridge = env.context.IFCallRuntime;
  bridge.open('call-one', env.profile.id);
  await bridge.command('call-one', 1, 'start', 'Hi');
  env.fail(true);
  await bridge.command('call-one', 0, 'close', null);
  assert.equal(env.events.at(-1).type, 'failed');
  assert.equal(env.events.at(-1).payload.operation, 'close');
  assert.equal(env.events.some(item => item.type === 'closed'), false);
  bridge.open('call-two', env.profile.id);
  assert.equal(env.events.at(-1).type, 'failed');
  assert.equal(env.history().length, 1);
  env.fail(false);
  await bridge.command('call-one', 0, 'close', null);
  assert.equal(env.events.at(-1).type, 'closed');
  assert.equal(env.history()[1].text, 'Keep all of this');
  bridge.open('call-two', env.profile.id);
  assert.equal(env.events.at(-1).type, 'ready');
  const count = env.events.length;
  await bridge.command('call-one', 2, 'start', 'Old command');
  assert.equal(env.events.length, count);
  assert.equal(env.history().length, 2);
});

test('native transcript acceptance follows durable user storage and is absent on write failure', async () => {
  const env = setup(async () => ({text: 'Reply'}));
  const bridge = env.context.IFCallRuntime;
  bridge.open('call-one', env.profile.id);
  env.fail(true);
  await bridge.command('call-one', 1, 'start', 'Keep this input');
  assert.equal(env.events.some(item => item.type === 'accepted'), false);
  assert.equal(env.events.at(-1).type, 'failed');
  assert.equal(env.history().length, 0);
  env.fail(false);
  await bridge.command('call-one', 2, 'start', 'Keep this input');
  const accepted = env.events.find(item => item.type === 'accepted');
  assert.equal(accepted.revision, 2);
  assert.equal(env.history()[0].text, 'Keep this input');
  await bridge.command('call-one', 0, 'close', null);
});

test('close saves recognized pending input and does not duplicate an accepted revision', async () => {
  const env = setup(async () => ({text: 'Reply'}));
  const bridge = env.context.IFCallRuntime;
  bridge.open('call-one', env.profile.id);
  await bridge.command('call-one', 1, 'start', 'Already accepted');
  await bridge.command('call-one', 0, 'close', {revision: 1, unacceptedTranscript: 'Already accepted', pendingTranscript: 'Recognized later'});
  assert.equal(env.history().filter(item => item.text === 'Already accepted').length, 1);
  assert.equal(env.history().at(-1).text, 'Recognized later');
  assert.equal(env.events.at(-1).type, 'closed');
});

test('close retains unsubmitted recognized input across a failed save and retries once', async () => {
  const env = setup(async () => ({text: ''}));
  const bridge = env.context.IFCallRuntime;
  bridge.open('call-one', env.profile.id);
  env.fail(true);
  const remaining = {revision: 1, unacceptedTranscript: 'Unsubmitted', pendingTranscript: 'Next phrase'};
  await bridge.command('call-one', 0, 'close', remaining);
  assert.equal(env.events.at(-1).type, 'failed');
  env.fail(false);
  await bridge.command('call-one', 0, 'close', remaining);
  assert.equal(env.history().length, 1);
  assert.equal(env.history()[0].text, 'Unsubmitted\nNext phrase');
  assert.equal(env.events.at(-1).type, 'closed');
});
