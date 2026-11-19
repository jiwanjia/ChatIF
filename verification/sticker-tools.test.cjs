const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const definition = JSON.parse(fs.readFileSync('assets/sticker-tool.json')).tool;
const sticker = {id: 'a'.repeat(32), name: 'Hug', description: 'A warm hug'};

function runtime(fetch, signal) {
  const window = {IFStickers: {
    list: async () => ({stickers: [sticker], next_offset: null}),
    get: async id => { assert.equal(id, sticker.id); return sticker; },
  }};
  const context = vm.createContext({window, URL, AbortController, setTimeout, clearTimeout, TypeError,
    fetch: async (url, options) => url === 'assets/sticker-tool.json'
      ? {ok: true, json: async () => ({tool: definition})} : fetch(url, options),
  });
  for (const name of ['chat-tools.js', 'chat-tool-protocol.js', 'chat-api.js']) vm.runInContext(fs.readFileSync(name, 'utf8'), context);
  return {window, async send(provider) {
    const turn = await window.IFChatTools.createTurn();
    return window.IFChatAPI.send({provider, id: 'fixture', baseUrl: 'https://example.test/v1', model: 'fixture'},
      [{from: 'me', text: '', stickers: [sticker]}], '', {key: 'fixture-key', toolTurn: turn, signal});
  }};
}
for (const provider of ['compatible', 'anthropic', 'gemini']) {
  test(`${provider} completes one real tool envelope and preserves pairing metadata`, async () => {
    let count = 0;
    const api = runtime(async (_url, options) => {
      const body = JSON.parse(options.body);
      count++;
      if (count === 1) {
        assert.ok(body.tools);
        if (provider === 'compatible') return {ok: true, json: async () => ({choices: [{message: {
          role: 'assistant', content: null, reasoning_content: 'kept for this tool round',
          tool_calls: [{id: 'call_one', type: 'function', function: {name: 'stickers', arguments: JSON.stringify({action: 'send', sticker_id: sticker.id})}}],
        }}]})};
        if (provider === 'anthropic') return {ok: true, json: async () => ({content: [
          {type: 'thinking', thinking: 'private', signature: 'keep'},
          {type: 'tool_use', id: 'call_one', name: 'stickers', input: {action: 'send', sticker_id: sticker.id}},
        ]})};
        return {ok: true, json: async () => ({candidates: [{content: {role: 'model', parts: [
          {thoughtSignature: 'keep', functionCall: {id: 'call_one', name: 'stickers', args: {action: 'send', sticker_id: sticker.id}}},
        ]}}]})};
      }
      assert.equal(count, 2);
      if (provider === 'compatible') {
        assert.equal(body.messages.at(-2).reasoning_content, 'kept for this tool round');
        assert.equal(body.messages.at(-1).tool_call_id, 'call_one');
        assert.equal(JSON.parse(body.messages.at(-1).content).ok, true);
        return {ok: true, json: async () => ({choices: [{message: {content: '抱抱'}}]})};
      }
      if (provider === 'anthropic') {
        assert.equal(body.messages.at(-2).content[0].signature, 'keep');
        assert.equal(body.messages.at(-1).content[0].tool_use_id, 'call_one');
        return {ok: true, json: async () => ({content: [{type: 'text', text: '抱抱'}]})};
      }
      assert.equal(body.contents.at(-2).parts[0].thoughtSignature, 'keep');
      assert.equal(body.contents.at(-1).parts[0].functionResponse.id, 'call_one');
      return {ok: true, json: async () => ({candidates: [{content: {parts: [{text: '抱抱'}]}}]})};
    });
    const result = await api.send(provider);
    assert.equal(result.text, '抱抱');
    assert.equal(result.stickers[0].id, sticker.id);
  });
}
test('local tool adapter rejects foreign tools/arguments and isolates reply selections', async () => {
  const {window} = runtime();
  const first = await window.IFChatTools.createTurn();
  const second = await window.IFChatTools.createTurn();
  assert.equal((await first.execute('run_shell', {command: 'anything'})).ok, false);
  assert.equal((await first.execute('stickers', {action: 'send', sticker_id: sticker.id, path: 'other'})).ok, false);
  assert.equal((await first.execute('stickers', null)).ok, false);
  await first.execute('stickers', {action: 'send', sticker_id: sticker.id});
  await first.execute('stickers', {action: 'send', sticker_id: sticker.id});
  assert.equal(first.stickers.length, 1);
  assert.equal(second.stickers.length, 0);
});
test('a repeated tool request stops at the fixed request limit', async () => {
  let count = 0;
  const api = runtime(async () => {
    count++;
    return {ok: true, json: async () => ({choices: [{message: {role: 'assistant', content: null,
      tool_calls: [{id: 'call_' + count, type: 'function', function: {name: 'stickers', arguments: '{}'}}],
    }}]})};
  });
  await assert.rejects(api.send('compatible'), /tool limit/);
  assert.equal(count, 5);
});
