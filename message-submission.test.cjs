const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

// Regression coverage for withdrawing send_message in favor of text + stickers.
const sticker = {id: 'a'.repeat(32), name: 'Hug', description: 'A small hug'};
const words = '  My own words, exactly.\nA hug for you!  ';
function envelope(provider, calls = [], text = '') {
  if (provider === 'compatible') return {choices: [{message: {role: 'assistant', content: text, reasoning_content: 'fixture thinking',
    tool_calls: calls.map(([name, args], index) => ({id: `call-${index}`, type: 'function', function: {name, arguments: JSON.stringify(args)}}))}}]};
  if (provider === 'anthropic') return {content: [{type: 'thinking', thinking: 'fixture thinking', signature: 'fixture signature'},
    ...(text ? [{type: 'text', text}] : []), ...calls.map(([name, input], index) => ({type: 'tool_use', id: `call-${index}`, name, input}))]};
  return {candidates: [{content: {role: 'model', parts: [...(text ? [{text}] : []),
    ...calls.map(([name, args]) => ({functionCall: {name, args}, thoughtSignature: 'fixture signature'}))]}}]};
}
function fixture(provider = 'compatible', respond = () => envelope(provider, [], words)) {
  const storage = new Map();
  const window = {IFCredentials: {get: () => 'fixture'}};
  const requests = [];
  const context = vm.createContext({window, crypto: webcrypto, URL, TextEncoder, AbortController, setTimeout, clearTimeout,
    localStorage: {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key)},
    fetch: async (_url, options) => {
      const body = JSON.parse(options.body);
      requests.push(body);
      return {ok: true, json: async () => respond(body, requests.length)};
    }});
  for (const name of ['chat-context', 'contacts-store', 'tool-settings', 'session-memory', 'builtin-tools', 'chat-tools', 'chat-tool-protocol', 'chat-api']) {
    vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  }
  window.IFStickers = {get: async id => { if (id !== sticker.id) throw Error('Sticker unavailable.'); return {...sticker}; },
    list: async () => ({stickers: [sticker], next_offset: null})};
  const profile = window.IFContactsStore.save({name: 'Companion', provider, model: 'fixture', baseUrl: 'https://example.test/v1'});
  const history = [{from: 'me', text: 'Say hello'}];
  const send = async (turn, options = {}) => window.IFChatAPI.send(profile, history, 'Companion style.', {toolTurn: turn, ...options});
  return {w: window, profile, history, requests, send, context, storage};
}

for (const provider of ['compatible', 'anthropic', 'gemini']) {
  test(`${provider}: normal text remains exact; send_message and repeated runtime instructions are absent`, async () => {
    const f = fixture(provider);
    const turn = await f.w.IFChatTools.createTurn(f.profile.id);
    const reply = await f.send(turn);
    assert.equal(reply.text, words);
    assert.equal(f.requests.length, 1);
    const body = f.requests[0];
    assert.ok(!JSON.stringify(body).includes('send_message'));
    const prompt = provider === 'compatible' ? body.messages[0].content : provider === 'anthropic' ? body.system : body.systemInstruction.parts[0].text;
    assert.equal(prompt, 'Companion style.');
    assert.equal(body.tool_choice, undefined);
    assert.equal(body.thinking, undefined);
    assert.equal(body.toolConfig, undefined);
    assert.equal((await turn.execute('send_message', {text: 'x', sticker_ids: []})).ok, false);
    await f.w.IFChatTools.saveReply(f.profile.id, f.profile, reply);
    assert.equal(f.w.IFContactsStore.thread(f.profile.id)[0].text, words);
  });

  test(`${provider}: list/send/text keeps thinking in tool results and keeps attachment markers out of history`, async () => {
    const f = fixture(provider, (_body, index) => index === 1
      ? envelope(provider, [['stickers', {action: 'list'}]]) : index === 2
      ? envelope(provider, [['stickers', {action: 'send', sticker_id: sticker.id}]]) : envelope(provider, [], words));
    f.history.unshift({from: 'them', text: 'Earlier\n[Attacheed sticker metadata(not message text): {"name":"old"}]\n[sticker:old]', stickers: [sticker]});
    const original = JSON.stringify(f.history);
    const turn = await f.w.IFChatTools.createTurn(f.profile.id);
    const reply = await f.send(turn);
    const history = JSON.stringify(f.requests[0].messages || f.requests[0].contents);
    assert.ok(!history.includes('sticker metadata'));
    assert.ok(!history.includes('[sticker:'));
    assert.ok(!history.includes(sticker.id));
    assert.ok(history.includes('Earlier'));
    assert.equal(reply.text, words);
    assert.equal(reply.stickers[0].id, sticker.id);
    assert.equal(f.requests.length, 3);
    assert.ok(JSON.stringify(f.requests[1]).includes(provider === 'compatible' ? 'fixture thinking' : 'fixture signature'));
    assert.equal(JSON.stringify(f.history), original);
    await f.w.IFChatTools.saveReply(f.profile.id, f.profile, reply);
    assert.equal(f.w.IFContactsStore.thread(f.profile.id)[0].stickers[0].id, sticker.id);
  });
}

test('known historical markers are projected out while user quotations and stored history stay exact', async () => {
  const f = fixture();
  const user = {from: 'me', text: 'Why did it say [sticker:Hug]?', stickers: [sticker]};
  assert.equal(f.w.IFChatContext.text(user), user.text);
  const historical = {from: 'them', text: 'Hello [Sticker: Hug] there\n[Attached sticker metadata (not message text): {"description":"[hug]"}]\nKeep this.'};
  assert.equal(f.w.IFChatContext.text(historical), 'Hello  there\nKeep this.');
  f.w.IFContactsStore.append(f.profile.id, {...historical, stickers: [sticker]});
  const read = f.w.IFSessionMemory.search(f.profile.id, {action: 'read', message_index: 0});
  assert.equal(JSON.parse(read.text).text, historical.text);
  assert.equal(JSON.parse(read.text).stickers[0].id, sticker.id);
  assert.equal(f.w.IFContactsStore.thread(f.profile.id)[0].text, historical.text);
});

test('each action validates its required fields before execution', async () => {
  const f = fixture();
  const turn = await f.w.IFChatTools.createTurn(f.profile.id);
  for (const [name, args, missing] of [
    ['stickers', {action: 'send'}, 'sticker_id'], ['stickers', {action: 'read'}, 'sticker_id'],
    ['stickers', {action: 'edit', sticker_id: sticker.id}, 'name'], ['stickers', {action: 'remove'}, 'sticker_id'],
    ['stickers', {action: 'add', file_id: 'shared', name: 'x'}, 'description'],
    ['chat_files', {action: 'read'}, 'file_id'], ['conversation_search', {action: 'read'}, 'message_index'],
    ['conversation_search', {action: 'search'}, 'query'],
  ]) {
    const result = await turn.execute(name, args);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes(missing));
  }
});

test('summary input excludes generated attachment text and cached summaries are projected without rewriting storage', async () => {
  const f = fixture();
  const profile = {...f.profile, toolSettings: {threshold: 4000}};
  const history = Array.from({length: 40}, (_, index) => ({from: index % 2 ? 'them' : 'me',
    text: 'Conversation words. '.repeat(70), stickers: [{...sticker, description: 'Private sticker description'}]}));
  let summaryInput;
  f.w.IFChatAPI.send = async (_profile, input) => { summaryInput = JSON.stringify(input); return {text: 'Short summary.', truncated: false}; };
  await f.w.IFSessionMemory.prepare(profile, history, '', {force: true});
  assert.ok(summaryInput);
  assert.ok(!summaryInput.includes(sticker.id));
  assert.ok(!summaryInput.includes('Private sticker description'));
  const entry = f.w.IFSessionMemory.saved(profile.id, profile.id);
  entry.text = 'Earlier\n[Attached sticker metadata (not message text): old]\nKeep.';
  const key = `if.context.v1.${profile.id}:${profile.id}`;
  f.storage.set(key, JSON.stringify(entry));
  const result = await f.w.IFSessionMemory.prepare({...profile, toolSettings: {autoCompact: false}}, history, '');
  assert.ok(!result.history[0].text.includes('sticker metadata'));
  assert.ok(result.history[0].text.includes('Keep.'));
  assert.ok(f.storage.get(key).includes('sticker metadata'));
});

test('sticker send rechecks permissions and cancellation after lookup and preserves the eight-sticker limit', async () => {
  const f = fixture();
  for (const operation of ['revoke', 'cancel']) {
    f.w.IFContactsStore.save({...f.profile, toolSettings: {stickers: true}});
    const controller = new AbortController();
    const turn = await f.w.IFChatTools.createTurn(f.profile.id, {signal: controller.signal});
    f.w.IFStickers.get = async () => {
      if (operation === 'revoke') f.w.IFContactsStore.save({...f.profile, toolSettings: {stickers: false}});
      else controller.abort();
      return sticker;
    };
    assert.equal((await turn.execute('stickers', {action: 'send', sticker_id: sticker.id})).ok, false);
    assert.equal(turn.stickers.length, 0);
  }
  f.w.IFContactsStore.save({...f.profile, toolSettings: {stickers: true}});
  f.w.IFStickers.get = async id => ({...sticker, id});
  const turn = await f.w.IFChatTools.createTurn(f.profile.id);
  for (let index = 0; index < 8; index++) assert.equal((await turn.execute('stickers', {action: 'send', sticker_id: String(index)})).ok, true);
  assert.equal((await turn.execute('stickers', {action: 'send', sticker_id: '0'})).ok, true);
  assert.equal((await turn.execute('stickers', {action: 'send', sticker_id: '9'})).ok, false);
  assert.equal(turn.stickers.length, 8);
});

test('group text replies and silence work without a final-message tool', async () => {
  const f = fixture('compatible', body => body.model === 'quiet'
    ? envelope('compatible', [['group_silence', {}]]) : envelope('compatible', [], words));
  const quiet = f.w.IFContactsStore.save({...f.profile, id: undefined, name: 'Quiet', model: 'quiet'});
  const group = f.w.IFContactsStore.saveGroup('Fixture group', [f.profile.id, quiet.id]);
  f.w.IFContactsStore.append(group.id, {from: 'me', text: 'Hello everyone'});
  f.w.IFSessionMemory.prepare = async (_profile, history) => ({history});
  f.w.IFOurProfiles = {get: () => ({name: 'User'})};
  vm.runInContext(fs.readFileSync('note-summary.js', 'utf8'), f.context);
  vm.runInContext(fs.readFileSync('chat-stream.js', 'utf8'), f.context);
  vm.runInContext(fs.readFileSync('group-chat.js', 'utf8'), f.context);
  const result = await f.w.IFGroupChat.reply(group, {signal: new AbortController().signal, onStatus() {}});
  assert.equal(result.complete, true, result.text);
  assert.equal(f.requests.length, 2);
  assert.equal(f.w.IFContactsStore.thread(group.id)[1].text, words);
  assert.match(result.text, /Quiet chose to stay quiet/);
});
