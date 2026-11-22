const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture(provider = 'compatible') {
  const values = new Map(), notes = new Map(), requests = [];
  const window = {IFCredentials: {get: () => 'fixture'}, IFOurProfiles: {get: () => ({name: 'User'})},
    IFFileStore: {read: async (_table, id) => id ? notes.get(id) : [...notes.values()],
      put: async (_table, note) => { notes.set(note.id, structuredClone(note)); return note; }}};
  const storage = {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key), key: index => [...values.keys()][index], get length() { return values.size; }};
  const context = vm.createContext({window, localStorage: storage, crypto: webcrypto, TextEncoder, URL, AbortController, setTimeout, clearTimeout,
    fetch: async (_url, options) => {
      requests.push(JSON.parse(options.body));
      const text = JSON.stringify({title: 'A promise', text: 'Selected original words.'});
      const data = provider === 'compatible' ? {choices: [{message: {content: text}}]} : provider === 'anthropic'
        ? {content: [{type: 'text', text}]} : {candidates: [{content: {parts: [{text}]}}]};
      return {ok: true, json: async () => data};
    }});
  for (const name of ['contacts-store', 'chat-context', 'tool-settings', 'notebook-store', 'session-memory', 'history-window', 'builtin-tools', 'chat-tools', 'chat-images', 'chat-api', 'note-summary', 'group-chat']) {
    vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  }
  const profile = window.IFContactsStore.save({name: 'First', provider, model: 'fixture', baseUrl: 'https://fixture.test/v1'});
  return {w: window, profile, values, notes, requests, storage};
}
for (const provider of ['compatible', 'anthropic', 'gemini']) {
  test(`${provider}: selected notes use text only with stickers on or off, even with notebook tools off`, async () => {
    const {w, profile, requests} = fixture(provider);
    w.IFContactsStore.append(profile.id, {from: 'me', text: 'Outside selection'});
    w.IFContactsStore.append(profile.id, {from: 'them', text: 'Chosen words [sticker:Hug]',
      stickers: [{id: 'SECRET_STICKER', name: 'Hug'}], files: [{id: 'SECRET_FILE', name: 'private.txt'}]});
    w.IFContactsStore.append(profile.id, {from: 'me', text: 'I agree', quoteIndex: 1});
    for (const enabled of [true, false]) {
      const current = w.IFContactsStore.save({...profile, stickerTools: enabled, toolSettings: {notebook: false}});
      const note = await w.IFNoteSummary.create(current, current, 1, 3);
      assert.equal(note.text, 'Selected original words.');
      const body = requests.at(-1), text = JSON.stringify(body);
      for (const forbidden of ['SECRET_STICKER', 'SECRET_FILE', 'private.txt', '[sticker:', 'Outside selection', 'image_url', 'inlineData']) assert.ok(!text.includes(forbidden), forbidden);
      assert.ok(text.includes('Chosen words') && text.includes('I agree'));
      assert.equal(body.tools, undefined);
      assert.equal(body.tool_choice, undefined);
      assert.equal(body.toolConfig, undefined);
    }
    assert.equal(w.IFContactsStore.thread(profile.id).length, 3);
  });
}

test('manual summary cancellation, API failure and changed selection publish no partial note or compression checkpoint', async () => {
  for (const mode of ['cancel', 'failure', 'changed']) {
    const {w, profile, notes, values} = fixture();
    for (let i = 0; i < 8; i++) w.IFContactsStore.append(profile.id, {from: 'me', text: 'Original '.repeat(2000)});
    const controller = new AbortController();
    let calls = 0;
    w.IFChatAPI.send = async () => {
      if (++calls === 2) {
        if (mode === 'cancel') controller.abort();
        if (mode === 'failure') throw Error('fixture HTTP400');
        if (mode === 'changed') w.IFContactsStore.removeMessage(profile.id, 0, w.IFContactsStore.thread(profile.id)[0]);
      }
      return {text: JSON.stringify({title: 'Draft', text: 'Draft note.'})};
    };
    await assert.rejects(w.IFNoteSummary.create(profile, profile, 0, 8, {signal: controller.signal}), mode === 'cancel' ? /stopped/ : mode === 'failure' ? /HTTP400/ : /changed/);
    assert.equal(notes.size, 0);
    assert.equal([...values.keys()].some(key => key.startsWith('if.context.v1.')), false);
  }
});

test('human notes from private and group chats stay private; explicit attachments contain originals only and preserve snapshots', async () => {
  const {w, profile} = fixture();
  const other = w.IFContactsStore.save({name: 'Second'});
  const group = w.IFContactsStore.saveGroup('Shared room', [other.id, profile.id]);
  w.IFContactsStore.append(group.id, {from: 'them', author: 'Second', text: '  Original group words\nKeep my spacing.  ', time: '12:00'});
  const saved = await w.IFNotebookStore.saveExcerpt(group, 0, 1, 'PRIVATE annotation');
  const old = await w.IFNotebookStore.add(profile.id, {title: 'PRIVATE title', text: 'PRIVATE old note', author: 'user'});
  await w.IFNotebookStore.editUser(saved.id, 'PRIVATE edited title', 'PRIVATE revision');
  const turn = await w.IFChatTools.createTurn(profile.id, {profile});
  for (const id of [saved.id, old.id]) assert.equal((await turn.execute('notebook', {action: 'read', note_id: id})).ok, false);
  assert.equal((await turn.execute('notebook', {action: 'search', query: 'PRIVATE'})).data.notes.length, 0);
  assert.ok(!(await w.IFNotebookStore.overview(profile.id)).includes('PRIVATE'));
  assert.equal((await w.IFNotebookStore.userNotes()).length, 2);
  const shared = await w.IFNotebookStore.sharedExcerpt(saved.id);
  assert.ok(shared.excerpt.includes('  Original group words\nKeep my spacing.  '));
  const outgoing = w.IFNotebookStore.attachmentText([shared], 'User');
  assert.ok(outgoing.includes('Original group words') && outgoing.includes('Second') && outgoing.includes(w.IFContactsStore.thread(group.id)[0].createdAt));
  assert.ok(!outgoing.includes('PRIVATE'));
  w.IFContactsStore.removeMessage(group.id, 0, w.IFContactsStore.thread(group.id)[0]);
  assert.equal((await w.IFNotebookStore.sharedExcerpt(saved.id)).excerpt, shared.excerpt);
  assert.equal((await w.IFNotebookStore.readUser(saved.id)).revisions[0].text, 'PRIVATE annotation');
});

test('group summary defaults to earliest created member, persists selection with rollback, and prepares shared context once per round', async () => {
  const {w, profile, storage} = fixture();
  const other = w.IFContactsStore.save({name: 'Second'});
  const group = w.IFContactsStore.saveGroup('Group', [other.id, profile.id]);
  w.IFContactsStore.append(group.id, {from: 'me', text: 'Original user turn'});
  assert.equal(w.IFNoteSummary.profileFor(group).id, profile.id);
  assert.equal(w.IFContactsStore.setSummaryProfile(group.id, other.id), true);
  const write = storage.setItem;
  storage.setItem = () => { throw Error('quota'); };
  assert.equal(w.IFContactsStore.setSummaryProfile(group.id, profile.id), false);
  storage.setItem = write;
  assert.equal(w.IFNoteSummary.profileFor(w.IFContactsStore.getGroup(group.id)).id, other.id);
  const prepare = [], replies = [];
  w.IFSessionMemory.prepare = async (selected, history, _prompt, options) => { prepare.push({selected, options}); return {history}; };
  w.IFChatAPI.send = async (member, history) => { replies.push({member, history}); return {text: 'Reply'}; };
  const result = await w.IFGroupChat.reply(w.IFContactsStore.getGroup(group.id), {signal: new AbortController().signal, onStatus() {}});
  assert.equal(result.complete, true);
  assert.equal(prepare.length, 1);
  assert.equal(prepare[0].selected.id, other.id);
  assert.equal(prepare[0].options.shared, true);
  assert.equal(prepare[0].options.conversationId, group.id);
  assert.equal(replies.length, 2);
  assert.ok(replies[1].history.some(message => message.text.includes('[Second] Reply')));
});

test('shared checkpoints preserve real boundaries, defaults validate prefix, and earlier paging stops at each boundary', async () => {
  const {w, profile, values} = fixture();
  const history = Array.from({length: 40}, (_, index) => ({from: 'me', text: 'Long original '.repeat(500) + index}));
  w.IFChatAPI.send = async () => ({text: 'Short summary.'});
  await w.IFSessionMemory.prepare(profile, history, '', {conversationId: 'group', shared: true, force: true});
  const first = JSON.parse(values.get('if.context.v1.group:shared')).count;
  const next = [...history, ...history];
  await w.IFSessionMemory.prepare(profile, next, '', {conversationId: 'group', shared: true, force: true});
  const entry = JSON.parse(values.get('if.context.v1.group:shared'));
  assert.deepEqual(Array.from(w.IFSessionMemory.markers('group', profile.id, next.length, true)), [first, entry.count]);
  assert.equal(await w.IFSessionMemory.boundary('group', profile.id, next, true), entry.count);
  const changed = structuredClone(next); changed[0].text = 'Changed prefix';
  assert.equal(await w.IFSessionMemory.boundary('group', profile.id, changed, true), 0);
  const paging = w.IFHistoryWindow;
  paging.earlier('ui', 75, [30, 50]); assert.equal(paging.range('ui', 75).start, 50);
  paging.earlier('ui', 75, [30, 50]); assert.equal(paging.range('ui', 75).start, 30);
  paging.earlier('ui', 75, [30, 50]); assert.equal(paging.range('ui', 75).start, 10);
});
