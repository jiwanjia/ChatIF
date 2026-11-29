const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture(names, extras = {}) {
  const storage = new Map();
  const window = {};
  const context = vm.createContext({window, localStorage: {getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key)},
  crypto: webcrypto, TextEncoder, URL, Blob, AbortController, setTimeout, clearTimeout, setInterval: () => {},
  document: {addEventListener() {}, hidden: true}, navigator: {}, console, ...extras});
  for (const name of names) vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  return {window, storage, context};
}
const base = ['chat-context', 'contacts-store', 'tool-settings', 'session-memory', 'builtin-tools', 'pomodoro', 'chat-tools'];

test('current time uses one device instant and reports default, Seoul and daylight-saving zones', async () => {
  const instant = '2026-03-08T07:01:02.000Z';
  class DeviceDate extends Date { constructor(value) { super(value ?? instant); } }
  const {window: w} = fixture(base, {Date: DeviceDate});
  const profile = w.IFContactsStore.save({name: 'Clock companion'});
  const turn = await w.IFChatTools.createTurn(profile.id, {profile});
  const local = await turn.execute('current_time', {});
  assert.equal(local.ok, true);
  assert.equal(local.data.timezone, new Intl.DateTimeFormat().resolvedOptions().timeZone);
  assert.equal(local.data.utc, instant);
  assert.equal(local.data.unix_ms, Date.parse(instant));
  assert.equal(local.data.source, 'device_clock');
  const seoul = (await turn.execute('current_time', {timezone: 'Asia/Seoul'})).data;
  assert.equal(seoul.date, '2026-03-08');
  assert.equal(seoul.time, '16:01:02');
  assert.equal(seoul.weekday, 'Sunday');
  assert.equal(seoul.utc_offset, '+09:00');
  const newYork = (await turn.execute('current_time', {timezone: 'America/New_York'})).data;
  assert.equal(newYork.time, '03:01:02');
  assert.equal(newYork.utc_offset, '-04:00');
  assert.equal((await turn.execute('current_time', {timezone: 'UTC'})).data.utc_offset, '+00:00');
});

test('current time validates arguments and rechecks per-profile permission in private and group chats', async () => {
  const {window: w} = fixture(base);
  const profile = w.IFContactsStore.save({name: 'Clock companion', toolSettings: {timer: false}});
  const turn = await w.IFChatTools.createTurn(profile.id, {profile});
  assert.equal(turn.tools.some(tool => tool.function.name === 'current_time'), true);
  for (const args of [{timezone: 'Not/AZone'}, {timezone: ''}, {timezone: 9}, {surprise: true}]) {
    assert.equal((await turn.execute('current_time', args)).ok, false);
  }
  const group = await w.IFChatTools.createTurn('fixture-group', {profile, group: true});
  assert.equal((await group.execute('current_time', {})).ok, true);
  w.IFContactsStore.save({...profile, toolSettings: {time: false}});
  assert.equal((await turn.execute('current_time', {})).ok, false);
  assert.equal((await group.execute('current_time', {})).ok, false);
  const disabled = await w.IFChatTools.createTurn(profile.id);
  assert.equal(disabled.tools.some(tool => tool.function.name === 'current_time'), false);
});

test('one registry enforces current permissions, known names, parameter bounds and timer ownership', async () => {
  const {window: w} = fixture(base);
  const profile = w.IFContactsStore.save({name: 'One'});
  const turn = await w.IFChatTools.createTurn(profile.id, {profile});
  assert.deepEqual(Array.from(turn.tools, tool => tool.function.name).sort(),
    ['ask_questions','chat_files','conversation_search','create_component','current_time','music','stickers','tomato_clock']);
  assert.equal((await turn.execute('tomato_clock', {action: 'start', minutes: 2})).data.remaining_seconds, 120);
  assert.equal((await turn.execute('tomato_clock', {action: 'start', minutes: 5})).ok, false);
  assert.equal((await turn.execute('tomato_clock', {action: 'status', surprise: true})).ok, false);
  assert.equal((await turn.execute('tomato_clock', {action: 'start', minutes: -1})).ok, false);
  assert.equal((await turn.execute('unadvertised', {})).ok, false);
  w.IFContactsStore.save({...profile, toolSettings: {timer: false}});
  assert.equal((await turn.execute('tomato_clock', {action: 'cancel'})).ok, false);
  assert.equal(w.IFPomodoro.tool({action: 'status'}).status, 'running');
  w.IFPomodoro.tool({action: 'cancel'});
  assert.equal(w.IFPomodoro.tool({action: 'status'}).status, 'ready');
});

test('sticker mutation uses shared image scope; file tool cannot mutate or read another chat', async () => {
  const {window: w} = fixture(base);
  const profile = w.IFContactsStore.save({name: 'One'});
  const changes = [];
  w.IFFileStore = {allowed: async (id, chat) => { assert.equal(chat, profile.id); if (id !== 'shared') throw Error('outside'); },
    list: async () => [{id: 'shared'}], readText: async (id, chat) => { await w.IFFileStore.allowed(id, chat); return {text: 'hello'}; }};
  w.IFStickers = {get: async id => ({id}), list: async () => ({stickers: []}), collect: async () => ({id: 'new'}),
    edit: async (...args) => changes.push(['edit', ...args]), remove: async id => changes.push(['remove', id])};
  const turn = await w.IFChatTools.createTurn(profile.id, {profile});
  assert.equal((await turn.execute('stickers', {action: 'add', file_id: 'private', name: 'x', description: 'x'})).ok, false);
  assert.equal((await turn.execute('stickers', {action: 'add', file_id: 'shared', name: 'x', description: 'x'})).ok, true);
  assert.equal((await turn.execute('stickers', {action: 'edit', sticker_id: 's', name: 'new', description: 'new'})).ok, true);
  assert.equal((await turn.execute('stickers', {action: 'remove', sticker_id: 's'})).ok, true);
  assert.equal(changes.length, 2);
  assert.equal((await turn.execute('chat_files', {action: 'collect_sticker', file_id: 'shared'})).ok, false);
  assert.equal((await turn.execute('chat_files', {action: 'read', file_id: 'private'})).ok, false);
  assert.equal((await turn.execute('chat_files', {action: 'read', file_id: 'shared'})).data.text, 'hello');
});

test('voice is opt-in, generated once and committed with scoped sharing; activity omits arguments', async () => {
  const {window: w} = fixture(base);
  const profile = w.IFContactsStore.save({name: 'One', toolSettings: {voice: true}});
  let calls = 0;
  let shared;
  w.IFVoiceAPI = {speak: async () => { calls++; return new Blob(['audio'], {type: 'audio/mpeg'}); }};
  w.IFFileStore = {addSpeech: async () => ({id: 'audio'}), snapshot: file => file, share: async (files, source) => { shared = source; }};
  const turn = await w.IFChatTools.createTurn(profile.id, {profile});
  assert.equal((await turn.execute('voice_message', {text: 'private spoken content'})).ok, true);
  assert.equal((await turn.execute('voice_message', {text: 'again'})).ok, false);
  assert.equal(calls, 1);
  await w.IFChatTools.saveReply(profile.id, profile, {text: '', files: turn.files});
  assert.equal(w.IFContactsStore.thread(profile.id)[0].files[0].id, 'audio');
  assert.equal(shared.conversationId, profile.id);
  assert.ok(!JSON.stringify(w.IFChatTools.recent()).includes('private spoken content'));
});

test('summary reduces active history while originals stay searchable, and reopen reuses the checkpoint', async () => {
  const {window: w, storage} = fixture([...base, 'notebook-store']);
  const notes = new Map();
  w.IFFileStore = {read: async (table, id) => id ? notes.get(id) : [...notes.values()],
    put: async (table, note) => { notes.set(note.id, structuredClone(note)); return note; }};
  const profile = w.IFContactsStore.save({name: 'One', toolSettings: {threshold: 4000}});
  for (let i = 0; i < 38; i++) w.IFContactsStore.append(profile.id, {from: i % 2 ? 'them' : 'me', text: `unique-${i} ` + '原文'.repeat(700)});
  let calls = 0;
  w.IFChatAPI = {send: async () => { calls++; return {text: 'A short summary of earlier events.'}; }};
  const original = w.IFContactsStore.thread(profile.id);
  const context = await w.IFSessionMemory.prepare(profile, original, '', {force: true});
  assert.ok(context.history.length < original.length);
  assert.equal(w.IFContactsStore.thread(profile.id).length, 38);
  const match = w.IFSessionMemory.search(profile.id, {action: 'search', query: 'unique-0'});
  assert.equal(match.matches[0].message_index, 0);
  assert.match(w.IFSessionMemory.search(profile.id, {action: 'read', message_index: 0}).text, /unique-0/);
  const checkpoint = storage.get('if.context.v1.' + profile.id + ':' + profile.id);
  assert.ok(checkpoint);
  const before = calls;
  await w.IFSessionMemory.prepare({...profile, toolSettings: {autoCompact: false}}, original, '');
  assert.equal(calls, before);
  assert.equal(notes.size, 1);
  assert.equal(storage.get('if.context.v1.' + profile.id + ':' + profile.id), checkpoint);
});

test('failed or cancelled summary batches never publish partial checkpoints', async () => {
  for (const cancel of [false, true]) {
    const {window: w, storage} = fixture(base);
    const profile = w.IFContactsStore.save({name: 'One', toolSettings: {threshold: 4000}});
    const history = Array.from({length: 30}, (_, i) => ({from: i % 2 ? 'me' : 'them', text: 'old'.repeat(4000)}));
    const controller = new AbortController();
    let calls = 0;
    w.IFChatAPI = {send: async () => { if (++calls === 2) { if (cancel) controller.abort(); else throw Error('fixture failure'); } return {text: 'summary'}; }};
    await assert.rejects(w.IFSessionMemory.prepare(profile, history, '', {signal: controller.signal, force: true}), cancel ? /Stopped/ : /fixture failure/);
    assert.equal(storage.has('if.context.v1.' + profile.id + ':' + profile.id), false);
    assert.equal(history.length, 30);
  }
});

test('changed prefixes invalidate summaries and group/member keys remain independent', async () => {
  const {window: w, storage} = fixture(base);
  const profile = w.IFContactsStore.save({name: 'One', toolSettings: {threshold: 4000}});
  const history = Array.from({length: 32}, (_, i) => ({from: 'me', text: 'old'.repeat(1000) + i}));
  w.IFChatAPI = {send: async () => ({text: 'summary'})};
  await w.IFSessionMemory.prepare(profile, history, '', {conversationId: 'group', force: true});
  assert.ok(storage.has('if.context.v1.group:' + profile.id));
  assert.equal(w.IFSessionMemory.saved(profile.id, profile.id), null);
  const changed = history.map(item => ({...item}));
  changed[0].text = 'changed';
  const result = await w.IFSessionMemory.prepare({...profile, toolSettings: {autoCompact: false}}, changed, '', {conversationId: 'group'});
  assert.equal(result.history.length, history.length);
  const other = w.IFContactsStore.save({name: 'Other'});
  w.IFContactsStore.append(other.id, {from: 'me', text: 'hidden unique phrase'});
  assert.equal(w.IFSessionMemory.search(profile.id, {action: 'search', query: 'hidden unique phrase'}).matches.length, 0);
});

test('200k recommendation remains visible with automatic compression disabled', async () => {
  const {window: w} = fixture(base);
  const profile = w.IFContactsStore.save({name: 'One', toolSettings: {autoCompact: false}});
  w.IFChatAPI = {send: async () => { throw Error('Disabled compression must not call the API'); }};
  const history = [{from: 'me', text: '字'.repeat(200001)}];
  const result = await w.IFSessionMemory.prepare(profile, history, '');
  assert.match(result.warning, /200,000/);
  assert.equal(result.history[0].text.length, 200001);
});

for (const provider of ['compatible', 'anthropic', 'gemini']) {
  test(`${provider} distinguishes sticker metadata from text and sends only through the authorized tool`, async () => {
    const bodies = [];
    let nativeCalls = true;
    const sticker = {id: 'a'.repeat(32), name: 'Happy', description: 'A happy wave'};
    const response = (action, text) => {
      const args = {action, ...(action === 'send' ? {sticker_id: sticker.id} : {})};
      if (provider === 'compatible') return {choices: [{message: {content: action ? null : text, ...(action ? {tool_calls: [{id: action, type: 'function', function: {name: 'stickers', arguments: JSON.stringify(args)}}]} : {})}}]};
      if (provider === 'anthropic') return {content: action ? [{type: 'tool_use', id: action, name: 'stickers', input: args}] : [{type: 'text', text}]};
      return {candidates: [{content: {role: 'model', parts: action ? [{functionCall: {name: 'stickers', args}}] : [{text}]}}]};
    };
    const {window: w} = fixture([...base, 'chat-tool-protocol', 'chat-api'], {
      fetch: async (_url, options) => {
        bodies.push(JSON.parse(options.body));
        const action = nativeCalls ? (bodies.length === 1 ? 'list' : bodies.length === 2 ? 'send' : null) : null;
        return {ok: true, json: async () => response(action, 'Hello!')};
      },
    });
    w.IFStickers = {list: async () => ({stickers: [sticker], next_offset: null}), get: async id => {
      assert.equal(id, sticker.id);
      return sticker;
    }};
    const profile = w.IFContactsStore.save({name: 'One', provider, baseUrl: 'https://example.test/v1', model: 'fixture'});
    const history = [{from: 'them', text: 'Earlier', stickers: [sticker]}, {from: 'me', text: 'Wave hello'}];
    const original = JSON.stringify(history);
    const turn = await w.IFChatTools.createTurn(profile.id, {profile});
    const reply = await w.IFChatAPI.send(profile, history, 'Keep the companion prompt.', {key: 'fixture', toolTurn: turn});
    const first = bodies[0];
    const prompt = provider === 'compatible' ? first.messages[0].content : provider === 'anthropic' ? first.system : first.systemInstruction.parts[0].text;
    assert.match(prompt, /Keep the companion prompt/);
    assert.equal(prompt, 'Keep the companion prompt.');
    const encoded = JSON.stringify(first);
    assert.ok(!encoded.includes('Attached sticker metadata'));
    assert.ok(!JSON.stringify(first.messages || first.contents).includes(sticker.id));
    assert.ok(!encoded.includes('[Sticker: Happy'));
    assert.match(turn.tools.find(tool => tool.function.name === 'stickers').function.description, /list available stickers, then send/);
    assert.equal(bodies.length, 3);
    assert.equal(reply.text, 'Hello!');
    assert.equal(reply.stickers[0].id, sticker.id);
    assert.equal(reply.trace.join(','), 'stickers: done,stickers: done');
    await w.IFChatTools.saveReply(profile.id, profile, reply);
    assert.equal(w.IFContactsStore.thread(profile.id)[0].stickers[0].id, sticker.id);
    assert.equal(JSON.stringify(history), original);

    nativeCalls = false;
    const disabled = await w.IFChatTools.createTurn(profile.id, {profile, stickersEnabled: false});
    await w.IFChatAPI.send(profile, history, 'Keep the companion prompt.', {key: 'fixture', toolTurn: disabled});
    const last = bodies.at(-1);
    const lastPrompt = provider === 'compatible' ? last.messages[0].content : provider === 'anthropic' ? last.system : last.systemInstruction.parts[0].text;
    assert.equal(lastPrompt, 'Keep the companion prompt.');
    assert.equal(disabled.tools.some(tool => tool.function.name === 'stickers'), false);
    assert.equal((await disabled.execute('stickers', {action: 'send', sticker_id: sticker.id})).ok, false);
  });

  test(`${provider} uses native calls, keeps results out of reply and blocks XML before execution`, async () => {
    let requests = 0;
    let executed = 0;
    const response = (tool, text) => provider === 'compatible' ? {choices: [{message: {content: text, ...(tool ? {tool_calls: [{id: 't', function: {name: 'x', arguments: '{}'}}]} : {})}}]}
      : provider === 'anthropic' ? {content: [...(text ? [{type: 'text', text}] : []), ...(tool ? [{type: 'tool_use', id: 't', name: 'x', input: {}}] : [])]}
      : {candidates: [{content: {parts: [...(text ? [{text}] : []), ...(tool ? [{functionCall: {name: 'x', args: {}}}] : [])]}}]};
    let xml = false;
    const {window: w} = fixture(['chat-context', 'chat-tool-protocol', 'chat-api'], {fetch: async () => ({ok: true, json: async () => response(++requests % 2 === 1, xml ? '<antml:invoke name="x">' : requests % 2 ? '' : 'done')})});
    const profile = {id: 'one', provider, baseUrl: 'https://example.test/v1', model: 'model'};
    const turn = {tools: [{type: 'function', function: {name: 'x', parameters: {type: 'object'}}}], stickers: [], files: [],
      execute: async () => { executed++; return {ok: true, data: 'secret tool result'}; }};
    const result = await w.IFChatAPI.send(profile, [{from: 'me', text: 'hi'}], '', {key: 'fixture', toolTurn: turn});
    assert.equal(result.text, 'done'); assert.equal(executed, 1); assert.equal(requests, 2);
    xml = true;
    await assert.rejects(w.IFChatAPI.send(profile, [{from: 'me', text: 'hi'}], '', {key: 'fixture', toolTurn: turn}), /protocol text was blocked/);
    assert.equal(executed, 1);
    for (const text of ['<｜DSML｜function_calls>', '&lt;tool_call>', '<function=x>']) assert.throws(() => w.IFChatAPI.guardText(text), /blocked/);
  });
}

test('remote grants are rechecked and remote tools never enter group registries', async () => {
  const {window: w} = fixture(base);
  const server = w.IFToolSettings.save({name: 'Memory', url: 'https://example.test/mcp'});
  w.IFToolSettings.grant(server.id, ['lookup']);
  const profile = w.IFContactsStore.save({name: 'One', toolSettings: {servers: [server.id]}});
  let remoteCalls = 0;
  w.IFMCP = {catalog: async () => [{name: 'lookup', inputSchema: {type: 'object'}}], call: async () => { remoteCalls++; return {ok: true}; }};
  const turn = await w.IFChatTools.createTurn(profile.id, {profile});
  const alias = turn.tools.find(tool => tool.function.name.startsWith('mcp_')).function.name;
  assert.equal((await turn.execute(alias, {})).ok, true);
  w.IFContactsStore.save({...profile, toolSettings: {servers: []}});
  assert.equal((await turn.execute(alias, {})).ok, false);
  assert.equal(remoteCalls, 1);
  const group = await w.IFChatTools.createTurn('group', {profile, group: true});
  assert.equal(group.tools.some(tool => tool.function.name.startsWith('mcp_')), false);
});

test('Profile prevents sharing one credential binding across companions', () => {
  const {window: w} = fixture([...base, 'profile-tools']);
  const server = w.IFToolSettings.save({name: 'Memory', url: 'https://example.test/mcp'});
  const one = w.IFContactsStore.save({name: 'One', toolSettings: {servers: [server.id]}});
  const form = new Map([['contextThreshold', '250000'], ['mcp_' + server.id, 'on']]);
  assert.equal(w.IFProfileTools.capture(form, one.id).servers.length, 1);
  assert.throws(() => w.IFProfileTools.capture(form, 'another-companion'), /already bound/);
});

test('chat timeout aborts tool work and cancelled attachment commits do not save a reply', async () => {
  let timeout;
  let toolSignal;
  const {window: w} = fixture(['chat-context', 'chat-tool-protocol', 'chat-api'], {setTimeout: callback => { timeout = callback; return 1; }, clearTimeout() {},
    fetch: async () => ({ok: true, json: async () => ({choices: [{message: {tool_calls: [{id: 't', function: {name: 'x', arguments: '{}'}}]}}]})})});
  const turn = {tools: [{type: 'function', function: {name: 'x', parameters: {type: 'object'}}}], stickers: [], files: [],
    setSignal: signal => { toolSignal = signal; }, execute: async () => { timeout(); assert.equal(toolSignal.aborted, true); return {ok: false}; }};
  await assert.rejects(w.IFChatAPI.send({provider: 'compatible', baseUrl: 'https://example.test', model: 'm'}, [{from: 'me', text: 'hi'}], '', {key: 'fixture', toolTurn: turn}), /timed out/);
  const {window: other} = fixture(base);
  const profile = other.IFContactsStore.save({name: 'One'});
  const controller = new AbortController();
  other.IFFileStore = {share: async () => controller.abort()};
  await assert.rejects(other.IFChatTools.saveReply(profile.id, profile, {text: 'reply', files: [{id: 'a'}]}, {}, controller.signal), /Stopped/);
  assert.equal(other.IFContactsStore.thread(profile.id).length, 0);
});
