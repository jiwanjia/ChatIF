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
  for (const file of ['contacts-store.js', 'chat-tools.js', 'chat-context.js', 'call-replies.js']) {
    vm.runInContext(fs.readFileSync(`${__dirname}/${file}`, 'utf8'), context, {filename: file});
  }
  const profile = context.IFContactsStore.save({name: 'Companion', prompt: 'Existing character'});
  return {context, profile, session: context.IFCallReplies.create(profile.id),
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
