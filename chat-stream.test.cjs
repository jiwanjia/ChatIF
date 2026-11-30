const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture(fetch) {
  const window = {IFCredentials: {get: () => 'fixture'}, IFStickers: {modelImage: async () => ({type: 'image/png', url: 'data:image/png;base64,YQ==', data: 'YQ=='})}};
  const storage = new Map();
  const localStorage = {getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value)};
  const context = vm.createContext({window, localStorage, crypto: webcrypto, TextEncoder, TextDecoder, URL, AbortController, setTimeout, clearTimeout, fetch});
  for (const file of ['chat-context', 'chat-images', 'chat-stream', 'chat-tool-protocol', 'chat-api', 'contacts-store', 'conversation-files']) {
    vm.runInContext(fs.readFileSync(file + '.js', 'utf8'), context);
  }
  return window;
}
function sse(chunks, split = 3) {
  const bytes = new TextEncoder().encode(chunks.map(chunk => 'data: ' + JSON.stringify(chunk) + '\r\n\r\n').join(''));
  let offset = 0;
  return new Response(new ReadableStream({pull(controller) {
    if (offset >= bytes.length) { controller.close(); return; }
    controller.enqueue(bytes.slice(offset, offset += split));
  }}), {headers: {'content-type': 'text/event-stream'}});
}
const profile = provider => ({id: 'fixture', provider, baseUrl: 'https://example.test/v1', model: 'fixture'});
const sticker = {id: 'a'.repeat(32), name: 'secret sticker', description: 'a wave'};

test('compatible streams split UTF-8, reasoning and tool JSON; complete envelope preserves reasoning for continuation', async () => {
  const w = fixture();
  const updates = [];
  const data = await w.IFChatStream.read(sse([
    {choices: [{delta: {reasoning_content: '想一想'}}]},
    {choices: [{delta: {content: '你好'}}]},
    {choices: [{delta: {tool_calls: [{index: 0, id: 'call1', function: {name: 'stickers', arguments: '{"action":'}}]}}]},
    {choices: [{delta: {tool_calls: [{index: 0, function: {arguments: '"list"}'}}]}, finish_reason: 'tool_calls'}]}
  ]), 'compatible', update => updates.push(update));
  assert.equal(data.choices[0].message.content, '你好');
  assert.equal(data.choices[0].message.reasoning_content, '想一想');
  const calls = w.IFChatToolProtocol.calls('compatible', data);
  assert.equal(calls[0].args.action, 'list');
  const body = {messages: []};
  w.IFChatToolProtocol.continueWith(body, 'compatible', data, calls, [{ok: true}]);
  assert.equal(body.messages[0].reasoning_content, '想一想');
  assert.ok(updates.some(update => update.thinking && !update.text));
});

test('Anthropic streams keep thinking signature and assemble tool input only at block completion', async () => {
  const w = fixture();
  const data = await w.IFChatStream.read(sse([
    {type: 'message_start', message: {role: 'assistant'}},
    {type: 'content_block_start', index: 0, content_block: {type: 'thinking', thinking: '', signature: ''}},
    {type: 'content_block_delta', index: 0, delta: {type: 'thinking_delta', thinking: 'Consider'}},
    {type: 'content_block_delta', index: 0, delta: {type: 'signature_delta', signature: 'signed'}},
    {type: 'content_block_start', index: 1, content_block: {type: 'tool_use', id: 'one', name: 'stickers', input: {}}},
    {type: 'content_block_delta', index: 1, delta: {type: 'input_json_delta', partial_json: '{"action":"list"}'}},
    {type: 'content_block_stop', index: 1}, {type: 'message_delta', delta: {stop_reason: 'tool_use'}}, {type: 'message_stop'}
  ]), 'anthropic');
  assert.equal(data.content[0].signature, 'signed');
  assert.equal(w.IFChatToolProtocol.calls('anthropic', data)[0].args.action, 'list');
  assert.equal(w.IFChatStream.texts('anthropic', data).thinking, 'Consider');
});

test('Gemini separates thought parts from body and preserves thought signatures for tool continuation', async () => {
  const w = fixture();
  const data = await w.IFChatStream.read(sse([
    {candidates: [{content: {parts: [{text: 'Reason', thought: true}]}}]},
    {candidates: [{content: {parts: [{text: 'Hello'}, {functionCall: {name: 'stickers', args: {action: 'list'}}, thoughtSignature: 'signature'}]}, finishReason: 'STOP'}]}
  ]), 'gemini');
  assert.equal(w.IFChatStream.texts('gemini', data).text, 'Hello');
  assert.equal(data.candidates[0].content.parts[2].thoughtSignature, 'signature');
});

test('incomplete streams, stream errors and cancellation reject before tool execution', async () => {
  const w = fixture();
  await assert.rejects(w.IFChatStream.read(sse([{choices: [{delta: {content: 'Partial'}}]}]), 'compatible'), /ended early/);
  await assert.rejects(w.IFChatStream.read(sse([{type: 'error', error: {message: 'failure'}}]), 'anthropic'), /interrupted/);
  const controller = new AbortController();
  await assert.rejects(w.IFChatStream.read(sse([{choices: [{delta: {content: 'Partial'}, finish_reason: 'stop'}]}]), 'compatible', () => controller.abort(), controller.signal), /Stopped/);
});

test('all providers receive only current user sticker pixels; later messages, history, thinking and quoted stickers stay out', async () => {
  for (const provider of ['compatible', 'anthropic', 'gemini']) {
    const requests = [];
    const w = fixture(async (url, options) => {
      requests.push({url, body: JSON.parse(options.body)});
      const data = provider === 'compatible' ? {choices: [{message: {content: 'Hello'}}]}
        : provider === 'anthropic' ? {content: [{type: 'text', text: 'Hello'}]} : {candidates: [{content: {parts: [{text: 'Hello'}]}}]};
      return Response.json(data);
    });
    const history = [{id: 'old', from: 'them', text: 'Earlier', thinking: 'PRIVATE THOUGHT', stickers: [sticker]},
      {id: 'current', from: 'me', text: 'Look', stickers: [sticker], quoteIndex: 0}];
    await w.IFChatAPI.send(profile(provider), history, 'Prompt', {currentMessageId: 'current', onUpdate() {}});
    assert.match(JSON.stringify(requests[0].body), provider === 'compatible' ? /image_url/ : provider === 'anthropic' ? /base64/ : /inlineData/);
    assert.ok(!JSON.stringify(requests[0].body).includes('secret sticker'));
    assert.ok(!JSON.stringify(requests[0].body).includes('PRIVATE THOUGHT'));
    history.push({id: 'next', from: 'me', text: 'Next'});
    await w.IFChatAPI.send(profile(provider), history, '', {currentMessageId: 'next'});
    assert.ok(!JSON.stringify(requests[1].body).includes('YQ=='));
    assert.ok(!JSON.stringify(requests[1].body).includes('secret sticker'));
    assert.ok(requests[0].url.includes(provider === 'gemini' ? 'streamGenerateContent?alt=sse' : '/'));
  }
});

test('explicit image rejection falls back once to honest current description; authentication failures never retry', async () => {
  const requests = [];
  const w = fixture(async (_url, options) => {
    requests.push(JSON.parse(options.body));
    return requests.length === 1 ? new Response('This model does not support image_url input', {status: 400})
      : Response.json({choices: [{message: {content: 'I have the description.'}}]});
  });
  const history = [{id: 'current', from: 'me', text: 'Look', stickers: [sticker]}];
  await w.IFChatAPI.send(profile('compatible'), history, '', {currentMessageId: 'current'});
  assert.equal(requests.length, 2);
  assert.ok(!JSON.stringify(requests[1]).includes('YQ=='));
  assert.match(requests[1].messages[0].content, /API rejected image input/);
  assert.match(requests[1].messages[0].content, /a wave/);
  let count = 0;
  const denied = fixture(async () => { count++; return new Response('Unauthorized', {status: 401}); });
  await assert.rejects(denied.IFChatAPI.send(profile('compatible'), history, '', {currentMessageId: 'current'}), /HTTP 401/);
  assert.equal(count, 1);
});

test('streaming tool loop executes complete calls and accumulates body/thinking across rounds', async () => {
  const bodies = [], updates = [];
  let executed = 0;
  const w = fixture(async (_url, options) => {
    bodies.push(JSON.parse(options.body));
    return sse(bodies.length === 1 ? [
      {choices: [{delta: {reasoning_content: 'Check catalog'}}]},
      {choices: [{delta: {tool_calls: [{index: 0, id: 'c', function: {name: 'stickers', arguments: '{"action":"list"}'}}]}, finish_reason: 'tool_calls'}]}
    ] : [{choices: [{delta: {reasoning_content: 'Choose'}, finish_reason: null}]},
      {choices: [{delta: {content: 'Final reply'}, finish_reason: 'stop'}]}]);
  });
  const turn = {tools: [{type: 'function', function: {name: 'stickers'}}], stickers: [], files: [], trace: [], execute: async () => { executed++; return {ok: true}; }};
  const result = await w.IFChatAPI.send(profile('compatible'), [{from: 'me', text: 'Hi'}], '', {toolTurn: turn, onUpdate: update => updates.push(update)});
  assert.equal(executed, 1);
  assert.equal(result.text, 'Final reply');
  assert.equal(result.thinking, 'Check catalog\n\nChoose');
  assert.equal(bodies[1].messages[1].reasoning_content, 'Check catalog');
  assert.equal(updates.at(-1).text, 'Final reply');
});

test('completed HTML attachment survives a failed follow-up and receives a component-sized output budget', async () => {
  const bodies = [];
  const file = {id: 'b'.repeat(32), name: 'Cart.html', type: 'text/html', size: 1200};
  const w = fixture(async (_url, options) => {
    bodies.push(JSON.parse(options.body));
    if (bodies.length === 1) return Response.json({choices: [{message: {tool_calls: [{
      id: 'cart', type: 'function', function: {name: 'create_component', arguments: '{"name":"Cart","html":"<button>Buy</button>"}'}
    }]}, finish_reason: 'tool_calls'}]});
    return new Response('provider failed after tool success', {status: 500});
  });
  const turn = {tools: [{type: 'function', function: {name: 'create_component'}}], stickers: [], files: [], trace: [],
    execute: async () => { turn.files.push(file); turn.trace.push('create_component: done'); return {ok: true}; }};
  const result = await w.IFChatAPI.send(profile('compatible'), [{from: 'me', text: 'Make a cart'}], '', {toolTurn: turn});
  assert.equal(bodies[0].max_tokens, 6144);
  assert.equal(result.incomplete, true);
  assert.equal(result.files[0].name, 'Cart.html');
  assert.match(result.warning, /component was saved/i);
});

test('tool rounds preserve text positions in saved and live replies', async () => {
  let requests = 0;
  const host = fixture(async () => {
    requests++;
    const message = requests === 1 ? {content:'Before',tool_calls:[{id:'clock',type:'function',function:{name:'current_time',arguments:'{}'}}]} : {content:'After'};
    return Response.json({choices:[{message}]});
  });
  const updates = [];
  const turn = {tools:[{type:'function',function:{name:'current_time'}}],stickers:[],files:[],trace:[],execute:async () => {
    turn.trace.push('current_time: done');
    return {ok:true};
  }};
  const reply = await host.IFChatAPI.send(profile('compatible'),[{from:'me',text:'Time?'}],'',{toolTurn:turn,onUpdate:update=>updates.push(update)});
  assert.equal(reply.text,'Before\n\nAfter');
  assert.equal(reply.toolOffsets.join(','),'6');
  assert.equal(reply.trace.join(','),'current_time: done');
  assert.ok(updates.some(update=>update.text==='Before' && update.toolOffsets[0]===6));
});

test('thinking persists in portable messages and stays out of automatic context', () => {
  const w = fixture();
  const contact = w.IFContactsStore.save({name: 'Friend'});
  w.IFContactsStore.append(contact.id, {from: 'them', text: 'Hello', thinking: '<safe thinking>', thinkingLabel:'dreaming', time: ''});
  const conversations = w.IFContactsStore.exportConversations(contact.id);
  assert.equal(conversations[0].messages[0].thinking, '<safe thinking>');
  const imported = w.IFConversationFiles.validate({format: 'if-conversations', version: 1, conversations});
  assert.equal(imported[0].messages[0].thinking, '<safe thinking>');
  assert.equal(imported[0].messages[0].thinkingLabel,'dreaming');
  conversations[0].messages[0].thinkingLabel='<invalid>';
  assert.throws(()=>w.IFConversationFiles.validate({format:'if-conversations',version:1,conversations}),/thinking label/);
});

test('token usage preserves terminal compatible chunks, cumulative Anthropic counters and Gemini metadata', async () => {
  const w = fixture();
  const compatible = await w.IFChatStream.read(sse([
    {choices: [{delta: {content: 'Hi'}, finish_reason: 'stop'}]},
    {choices: [], usage: {prompt_tokens: 10, completion_tokens: 3, total_tokens: 13}}
  ]), 'compatible');
  assert.equal(w.IFChatStream.usage('compatible', compatible).total, 13);
  const anthropic = await w.IFChatStream.read(sse([
    {type: 'message_start', message: {usage: {input_tokens: 5, cache_read_input_tokens: 8, cache_creation_input_tokens: 4}, content: []}},
    {type: 'message_delta', delta: {}, usage: {output_tokens: 10}},
    {type: 'message_delta', delta: {stop_reason: 'end_turn'}, usage: {output_tokens: 12}}, {type: 'message_stop'}
  ]), 'anthropic');
  const a = w.IFChatStream.usage('anthropic', anthropic);
  assert.equal(a.input, 17);
  assert.equal(a.output, 12);
  assert.equal(a.total, 29);
  const gemini = await w.IFChatStream.read(sse([
    {candidates: [{content: {parts: [{text: 'Hi'}]}, finishReason: 'STOP'}]},
    {usageMetadata: {promptTokenCount: 5, toolUsePromptTokenCount: 4, candidatesTokenCount: 7, thoughtsTokenCount: 3, totalTokenCount: 19}}
  ]), 'gemini');
  const g = w.IFChatStream.usage('gemini', gemini);
  assert.equal(g.input, 9);
  assert.equal(g.output, 10);
  assert.equal(g.total, 19);
});

test('token usage sums successful tool requests once and hides incomplete or unavailable usage', async () => {
  let calls = 0;
  const w = fixture(async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.stream_options.include_usage, true);
    calls++;
    const message = calls === 1 ? {tool_calls: [{id: 'c', type: 'function', function: {name: 'stickers', arguments: '{"action":"list"}'}}]} : {content: 'Done'};
    return Response.json({choices: [{message}], usage: {prompt_tokens: calls * 10, completion_tokens: calls + 1, total_tokens: calls * 10 + calls + 1}});
  });
  const turn = {tools: [{type: 'function', function: {name: 'stickers'}}], stickers: [], files: [], trace: [], execute: async () => ({ok: true})};
  const result = await w.IFChatAPI.send(profile('compatible'), [{from: 'me', text: 'Hi'}], '', {toolTurn: turn, onUpdate() {}});
  assert.equal(result.usage.input, 30);
  assert.equal(result.usage.output, 5);
  assert.equal(result.usage.total, 35);
  assert.equal(w.IFChatStream.usage('compatible', {}), null);
  assert.equal(w.IFChatStream.sumUsage([result.usage, null]), null);
});

test('token usage survives conversation roundtrip, validates counts, and is absent from subsequent model messages', async () => {
  let request;
  const w = fixture(async (_url, options) => {request = JSON.parse(options.body); return Response.json({choices: [{message: {content: 'Hi'}}]});});
  const contact = w.IFContactsStore.save({...profile('compatible'), name: 'Friend'});
  w.IFContactsStore.append(contact.id, {from: 'them', text: 'Hello', thinking:'Private thought',thinkingLabel:'swimming', time: '', usage: {input: 20, output: 5, total: 25}});
  const data = {format: 'if-conversations', version: 1, conversations: w.IFContactsStore.exportConversations(contact.id)};
  assert.equal(w.IFConversationFiles.validate(data)[0].messages[0].usage.total, 25);
  await w.IFChatAPI.send(contact, [...w.IFContactsStore.thread(contact.id), {from: 'me', text: 'Continue'}]);
  assert.ok(!JSON.stringify(request.messages).includes('usage'));
  assert.doesNotMatch(JSON.stringify(request.messages),/Private thought|swimming|thinkingLabel/);
  data.conversations[0].messages[0].usage.total = -1;
  assert.throws(() => w.IFConversationFiles.validate(data), /token usage/);
});
