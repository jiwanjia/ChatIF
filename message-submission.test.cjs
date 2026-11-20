const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

const sticker = {id: 'a'.repeat(32), name: 'Hug', description: 'A small hug'};
const words = '  月月过来，抱一下♡\nMy own words, exactly.  ';
function envelope(provider, calls = [], text = '') {
  if (provider === 'compatible') return {choices: [{message: {role: 'assistant', content: text, reasoning_content: 'fixture thinking',
    tool_calls: calls.map(([name, args], index) => ({id: `call-${index}`, type: 'function', function: {name, arguments: JSON.stringify(args)}}))}}]};
  if (provider === 'anthropic') return {content: [{type: 'thinking', thinking: 'fixture thinking', signature: 'fixture signature'},
    ...(text ? [{type: 'text', text}] : []), ...calls.map(([name, input], index) => ({type: 'tool_use', id: `call-${index}`, name, input}))]};
  return {candidates: [{content: {role: 'model', parts: [...(text ? [{text}] : []),
    ...calls.map(([name, args]) => ({functionCall: {name, args}, thoughtSignature: 'fixture signature'}))]}}]};
}
function fixture(provider = 'compatible', respond = () => envelope(provider, [['send_message', {text: words, sticker_ids: []}]])) {
  const storage = new Map();
  const window = {IFCredentials: {get: () => 'fixture'}};
  const requests = [];
  const context = vm.createContext({window, crypto: webcrypto, URL, TextEncoder, AbortController, setTimeout, clearTimeout,
    localStorage: {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value)},
    fetch: async (_url, options) => {
      const body = JSON.parse(options.body);
      requests.push(body);
      return {ok: true, json: async () => respond(body, requests.length)};
    }});
  for (const name of ['contacts-store', 'tool-settings', 'builtin-tools', 'message-submission', 'chat-tools', 'chat-tool-protocol', 'chat-api']) {
    vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  }
  window.IFStickers = {get: async id => { if (id !== sticker.id) throw Error('Sticker unavailable.'); return {...sticker}; },
    list: async () => ({stickers: [sticker], next_offset: null})};
  const profile = window.IFContactsStore.save({name: 'Companion', provider, model: 'fixture', baseUrl: 'https://example.test/v1'});
  const history = [{from: 'me', text: 'Say hello'}];
  const send = async (turn, options = {}) => window.IFChatAPI.send(profile, history, 'Companion style.', {toolTurn: turn, ...options});
  return {w: window, profile, history, requests, send, context};
}

for (const provider of ['compatible', 'anthropic', 'gemini']) {
  test(`${provider}: first request advertises optional submission; final text is exact and needs one request`, async () => {
    const f = fixture(provider);
    const turn = await f.w.IFChatTools.createTurn(f.profile.id);
    const reply = await f.send(turn);
    assert.equal(reply.text, words);
    assert.equal(f.requests.length, 1);
    const body = f.requests[0];
    assert.ok(JSON.stringify(body).includes('send_message'));
    assert.equal(body.tool_choice, undefined);
    assert.equal(body.thinking, undefined);
    assert.equal(body.toolConfig, undefined);
    assert.equal(reply.trace.join(','), 'send_message: done');
    assert.equal(f.w.IFContactsStore.thread(f.profile.id).length, 0);
    await f.w.IFChatTools.saveReply(f.profile.id, f.profile, reply);
    assert.equal(f.w.IFContactsStore.thread(f.profile.id)[0].text, words);
    assert.equal((await turn.execute('send_message', {text: 'duplicate', sticker_ids: []})).ok, false);
  });

  test(`${provider}: list then submit keeps thinking/tool results, attaches a sticker and skips rewriting`, async () => {
    const f = fixture(provider, (_body, index) => index === 1
      ? envelope(provider, [['stickers', {action: 'list'}]], 'Intermediate narration')
      : envelope(provider, [['send_message', {text: words, sticker_ids: [sticker.id, sticker.id]}]], 'Not the final message'));
    const turn = await f.w.IFChatTools.createTurn(f.profile.id);
    const reply = await f.send(turn);
    assert.equal(reply.text, words);
    assert.equal(reply.stickers.length, 1);
    assert.equal(reply.stickers[0].id, sticker.id);
    assert.equal(f.requests.length, 2);
    assert.ok(JSON.stringify(f.requests[1]).includes(provider === 'compatible' ? 'fixture thinking' : 'fixture signature'));
    await f.w.IFChatTools.saveReply(f.profile.id, f.profile, reply);
    assert.equal(f.w.IFContactsStore.thread(f.profile.id)[0].stickers[0].id, sticker.id);
  });

  test(`${provider}: ordinary replies and no-turn API probes keep working without forced tools`, async () => {
    const f = fixture(provider, () => envelope(provider, [], words));
    const turn = await f.w.IFChatTools.createTurn(f.profile.id);
    assert.equal((await f.send(turn)).text, words);
    assert.equal((await f.send(undefined)).text, words);
    assert.equal(f.requests[1].tools, undefined);
    assert.equal(f.requests[1].tool_choice, undefined);
    assert.ok(!JSON.stringify(f.requests[1]).includes('send_message'));
  });
}

test('submission rejects malformed, unknown, archived and unauthorized stickers without partial staging', async () => {
  const f = fixture();
  const turn = await f.w.IFChatTools.createTurn(f.profile.id);
  for (const args of [null, [], {}, {text: 'x'}, {text: 1, sticker_ids: []}, {text: 'x', sticker_ids: 'bad'},
    {text: 'x', sticker_ids: ['bad']}, {text: 'x', sticker_ids: Array(9).fill(sticker.id)},
    {text: 'x', sticker_ids: [], extra: true}, {text: 'x'.repeat(30001), sticker_ids: []},
    {text: ' ', sticker_ids: []}, {text: '<tool_call>', sticker_ids: []},
    {text: 'x', sticker_ids: [sticker.id, 'b'.repeat(32)]}]) {
    assert.equal((await turn.execute('send_message', args)).ok, false);
    assert.equal(turn.finalReply, null);
  }
  f.w.IFStickers.get = async () => { throw Error('Sticker archived.'); };
  assert.equal((await turn.execute('send_message', {text: 'x', sticker_ids: [sticker.id]})).ok, false);
  f.w.IFContactsStore.save({...f.profile, stickerTools: false});
  assert.equal((await turn.execute('send_message', {text: 'x', sticker_ids: [sticker.id]})).ok, false);
  assert.equal((await turn.execute('send_message', {text: words, sticker_ids: []})).ok, true);
});

test('pending sticker sends are deduplicated, files preserved and permission/cancellation rechecked after reads', async () => {
  const f = fixture();
  const turn = await f.w.IFChatTools.createTurn(f.profile.id);
  turn.stickers.push(sticker);
  turn.files.push({id: 'voice-fixture'});
  assert.equal((await turn.execute('send_message', {text: '', sticker_ids: [sticker.id]})).ok, true);
  assert.equal(turn.finalReply.stickers.length, 1);
  assert.equal(turn.finalReply.files[0].id, 'voice-fixture');
  for (const operation of ['revoke', 'cancel']) {
    const controller = new AbortController();
    const pending = await f.w.IFChatTools.createTurn(f.profile.id, {signal: controller.signal});
    f.w.IFStickers.get = async () => {
      if (operation === 'revoke') f.w.IFContactsStore.save({...f.profile, toolSettings: {stickers: false}});
      else controller.abort();
      return sticker;
    };
    f.w.IFContactsStore.save({...f.profile, toolSettings: {stickers: true}});
    assert.equal((await pending.execute('send_message', {text: words, sticker_ids: [sticker.id]})).ok, false);
    assert.equal(pending.finalReply, null);
  }
});

test('mixed terminal/action batches and invalid final submissions fail without extra requests or saved messages', async () => {
  for (const calls of [
    [['send_message', {text: words, sticker_ids: []}], ['stickers', {action: 'list'}]],
    [['group_silence', {}], ['send_message', {text: words, sticker_ids: []}]],
    [['send_message', {text: words, sticker_ids: ['missing']}]],
  ]) {
    const f = fixture('compatible', () => envelope('compatible', calls));
    const turn = await f.w.IFChatTools.createTurn(f.profile.id);
    let executed = 0;
    const execute = turn.execute;
    turn.execute = async (...args) => { executed++; return execute(...args); };
    await assert.rejects(f.send(turn), /separate tool call|not submitted/);
    assert.equal(executed, calls.length > 1 ? 0 : 1);
    assert.equal(f.requests.length, 1);
    assert.equal(f.w.IFContactsStore.thread(f.profile.id).length, 0);
  }
});

test('final submission can use the last bounded request and preserves messages larger than the old tool-argument limit', async () => {
  const text = '原样答复♡'.repeat(2500);
  const f = fixture('compatible', (_body, index) => envelope('compatible', index < 5
    ? [['stickers', {action: 'list'}]] : [['send_message', {text, sticker_ids: []}]]));
  const turn = await f.w.IFChatTools.createTurn(f.profile.id);
  assert.equal((await f.send(turn)).text, text);
  assert.equal(f.requests.length, 5);
});

test('group submission commits one member reply while another chooses silence', async () => {
  const f = fixture('compatible', body => envelope('compatible', body.model === 'quiet'
    ? [['group_silence', {}]] : [['send_message', {text: words, sticker_ids: [sticker.id]}]]));
  const quiet = f.w.IFContactsStore.save({...f.profile, id: undefined, name: 'Quiet', model: 'quiet'});
  const group = f.w.IFContactsStore.saveGroup('Fixture group', [f.profile.id, quiet.id]);
  f.w.IFContactsStore.append(group.id, {from: 'me', text: 'Hello everyone'});
  f.w.IFSessionMemory = {estimate: () => 0, prepare: async (_profile, history) => ({history})};
  f.w.IFOurProfiles = {get: () => ({name: 'User'})};
  vm.runInContext(fs.readFileSync('group-chat.js', 'utf8'), f.context);
  const result = await f.w.IFGroupChat.reply(group, {signal: new AbortController().signal, onStatus() {}});
  assert.equal(result.complete, true);
  assert.equal(f.requests.length, 2);
  const history = f.w.IFContactsStore.thread(group.id);
  assert.equal(history.length, 2);
  assert.equal(history[1].text, words);
  assert.equal(history[1].authorId, f.profile.id);
  assert.equal(history[1].stickers[0].id, sticker.id);
  assert.match(result.text, /Quiet chose to stay quiet/);
});
