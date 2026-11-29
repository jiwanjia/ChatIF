const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture() {
  const values = new Map();
  const notes = new Map();
  const window = {IFFileStore: {read: async (table, id) => id ? notes.get(id) : [...notes.values()], put: async (table, note) => { notes.set(note.id, structuredClone(note)); return note; }}};
  const context = vm.createContext({window, crypto: webcrypto, TextEncoder, localStorage: {
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key),
    key: index => [...values.keys()][index], get length() { return values.size; }}});
  for (const name of ['contacts-store', 'chat-context', 'tool-settings', 'notebook-store', 'session-memory', 'history-window', 'builtin-tools', 'chat-tools']) vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  return {w: window, values, notes};
}

test('history pages preserve original indices, reveal one source page and return to latest', () => {
  const {w} = fixture();
  assert.equal(JSON.stringify(w.IFHistoryWindow.range('one', 100)), '{"start":80,"end":100}');
  w.IFHistoryWindow.earlier('one', 100);
  assert.equal(w.IFHistoryWindow.range('one', 100).start, 60);
  assert.equal(w.IFHistoryWindow.range('other', 100).start, 80);
  w.IFHistoryWindow.reveal('one', 100, 4);
  assert.equal(w.IFHistoryWindow.range('one', 100).start, 0);
  assert.equal(w.IFHistoryWindow.range('one', 100).end, 15);
  w.IFHistoryWindow.reset('one');
  assert.equal(w.IFHistoryWindow.range('one', 101).start, 81);
});

test('compression waits five user turns and keeps twenty recent messages plus searchable originals', async () => {
  const {w} = fixture();
  const profile = w.IFContactsStore.save({name: 'One', toolSettings: {threshold: 4000}});
  for (let index = 0; index < 40; index++) w.IFContactsStore.append(profile.id, {from: index % 2 ? 'them' : 'me', text: 'Original-' + index + '字'.repeat(2000)});
  let calls = 0;
  w.IFChatAPI = {send: async () => { calls++; return {text: JSON.stringify({summary: 'Earlier conversation summary.', note: null})}; }};
  await w.IFSessionMemory.prepare(profile, w.IFContactsStore.thread(profile.id), '');
  assert.equal(calls, 0);
  for (let index = 1; index <= 5; index++) {
    w.IFContactsStore.append(profile.id, {from: 'me', text: 'new user turn ' + index});
    w.IFContactsStore.append(profile.id, {from: 'them', text: 'new reply ' + index});
    const history = w.IFContactsStore.thread(profile.id);
    const result = await w.IFSessionMemory.prepare(profile, history, '');
    if (index < 5) assert.equal(calls, 0);
    else {
      assert.ok(calls > 0);
      assert.equal(JSON.stringify(result.history.slice(-20)), JSON.stringify(history.slice(-20)));
      assert.ok(result.history.length < history.length);
    }
  }
  assert.equal(w.IFContactsStore.thread(profile.id).length, 50);
  assert.equal(w.IFSessionMemory.search(profile.id, {action: 'search', query: 'Original-0'}).matches[0].message_index, 0);
});

test('known model window bypasses grace even below soft threshold, while twenty recent messages remain full', async () => {
  const {w} = fixture();
  const profile = w.IFContactsStore.save({name: 'Window', toolSettings: {threshold: 999000, contextWindow: 50000}});
  let calls = 0;
  w.IFChatAPI = {send: async () => { calls++; return {text: 'Short summary'}; }};
  const history = Array.from({length: 40}, (_, index) => ({from: index % 2 ? 'them' : 'me', text: 'word'.repeat(1500) + index}));
  const result = await w.IFSessionMemory.prepare(profile, history, '');
  assert.ok(calls > 0);
  assert.equal(JSON.stringify(result.history.slice(-20)), JSON.stringify(history.slice(-20)));
  await assert.rejects(w.IFSessionMemory.prepare({...profile, toolSettings: {threshold: 999000, contextWindow: 4000}}, history.slice(-20), ''), /latest messages exceed/);
});

test('notebook keeps authors, source membership, revisions and archived data separate', async () => {
  const {w} = fixture();
  const one = w.IFContactsStore.save({name: 'One'});
  const two = w.IFContactsStore.save({name: 'Two'});
  w.IFContactsStore.append(one.id, {from: 'me', text: 'source'});
  const source = {conversationId: one.id, messageId: w.IFContactsStore.thread(one.id)[0].id};
  const note = await w.IFNotebookStore.add(one.id, {title: 'A promise', text: 'Remember this.', source});
  await assert.rejects(w.IFNotebookStore.read(two.id, note.id), /outside/);
  await assert.rejects(w.IFNotebookStore.add(two.id, {title: 'bad', text: 'bad', source}), /conversation/);
  await assert.rejects(w.IFNotebookStore.edit(one.id, note.id, 'changed', 'changed'), /author/);
  const userNote = await w.IFNotebookStore.add(one.id, {title: 'Mine', text: 'First', author: 'user'});
  await w.IFNotebookStore.edit(one.id, userNote.id, 'Mine', 'Second');
  assert.equal((await w.IFNotebookStore.read(one.id, userNote.id)).revisions[0].text, 'First');
  w.IFContactsStore.remove(one.id);
  assert.equal((await w.IFNotebookStore.read(one.id, note.id)).text, 'Remember this.');
  await assert.rejects(w.IFNotebookStore.edit(one.id, userNote.id, 'Mine', 'Third'), /read-only/);
});

test('notebook tool enforces current permission and scopes group notes to their own companion', async () => {
  const {w} = fixture();
  const one = w.IFContactsStore.save({name: 'One'});
  const two = w.IFContactsStore.save({name: 'Two'});
  const group = w.IFContactsStore.saveGroup('Group', [one.id, two.id]);
  w.IFContactsStore.append(group.id, {from: 'me', text: 'Remember the picnic'});
  const turn = await w.IFChatTools.createTurn(group.id, {profile: one, group: true});
  const result = await turn.execute('notebook', {action: 'add', title: 'Picnic', text: 'A shared afternoon', message_index: 0});
  assert.equal(result.ok, true);
  assert.equal(turn.notes, 1);
  const other = await w.IFChatTools.createTurn(group.id, {profile: two, group: true});
  assert.equal((await other.execute('notebook', {action: 'read', note_id: result.data.id})).ok, false);
  w.IFContactsStore.save({...one, toolSettings: {notebook: false}});
  assert.equal((await turn.execute('notebook', {action: 'search'})).ok, false);
});

test('successful compression saves its actual summary once; cancelled work publishes neither note nor checkpoint', async () => {
  const {w, notes, values} = fixture();
  const profile = w.IFContactsStore.save({name: 'One'});
  const history = Array.from({length: 40}, () => ({from: 'me', text: 'Original '.repeat(1000)}));
  w.IFChatAPI = {send: async () => ({text: JSON.stringify({summary: 'Compact summary.', note: {title: 'Worth keeping', text: 'An independent short thought.'}})})};
  await w.IFSessionMemory.prepare(profile, history, '', {force: true});
  assert.equal(notes.size, 1);
  assert.ok((await w.IFNotebookStore.overview(profile.id)).includes('Compact summary.'));
  assert.equal([...notes.values()][0].kind, 'compression');
  const checkpoint = values.get(`if.context.v1.${profile.id}:${profile.id}`);
  await w.IFSessionMemory.prepare(profile, history, '', {force: true});
  assert.equal(notes.size, 1);
  const controller = new AbortController();
  w.IFChatAPI.send = async () => { controller.abort(); return {text: 'Cancelled summary'}; };
  const next = [...history, ...Array.from({length: 30}, () => ({from: 'me', text: 'New '.repeat(2000)}))];
  await assert.rejects(w.IFSessionMemory.prepare(profile, next, '', {force: true, signal: controller.signal}), /Stopped/);
  assert.equal(notes.size, 1);
  assert.equal(values.get(`if.context.v1.${profile.id}:${profile.id}`), checkpoint);
});

function longConversation(w, profile) {
  for (let index = 0; index < 40; index++) w.IFContactsStore.append(profile.id, {from: index % 2 ? 'them' : 'me', text: `${index}:` + 'Original '.repeat(1000)});
  return w.IFContactsStore.thread(profile.id);
}

test('JSON note:null and plain text summaries enter Notes even with the notebook tool disabled', async () => {
  for (const response of [JSON.stringify({summary: 'Saved summary.', note: null}), 'Saved summary.']) {
    const {w, notes} = fixture();
    const profile = w.IFContactsStore.save({name: 'One', toolSettings: {notebook: false}});
    const history = longConversation(w, profile);
    w.IFChatAPI = {send: async () => ({text: response})};
    await w.IFSessionMemory.prepare(profile, history, '', {force: true});
    const note = [...notes.values()][0];
    assert.equal(note.text, 'Saved summary.');
    assert.equal(note.author, 'companion');
    assert.equal(note.profileId, profile.id);
    assert.equal(note.source.conversationId, profile.id);
    assert.ok(history.some(message => message.id === note.source.messageId));
    assert.equal((await w.IFNotebookStore.userNotes()).length, 0);
    assert.equal(JSON.stringify(w.IFContactsStore.thread(profile.id)), JSON.stringify(history));
  }
});

test('failed Notes writes retain pending checkpoint, allow replies without replacement, then retry without generation', async () => {
  const {w, notes, values} = fixture();
  const profile = w.IFContactsStore.save({name: 'One'});
  const history = longConversation(w, profile);
  let calls = 0;
  w.IFChatAPI = {send: async () => { calls++; return {text: 'Keep this summary.'}; }};
  const put = w.IFFileStore.put;
  w.IFFileStore.put = async () => { throw Error('Disk full'); };
  const result = await w.IFSessionMemory.prepare(profile, history, '', {force: true});
  assert.match(result.warning, /could not be saved to Notes/);
  const key = `if.context.v1.${profile.id}:${profile.id}`;
  const pending = values.get(key);
  assert.equal(JSON.parse(pending).noteSaved, false);
  const previousCalls = calls;
  const retry = await w.IFSessionMemory.prepare(profile, [...history, ...history], '', {force: true});
  assert.match(retry.warning, /Disk full/);
  assert.equal(retry.history[0].derivedSummary, true);
  await assert.rejects(w.IFSessionMemory.prepare({...profile, toolSettings: {contextWindow: 4000}}, history, '', {force: true}), /model window/);
  assert.equal(values.get(key), pending);
  assert.equal(calls, previousCalls);
  assert.match(await w.IFSessionMemory.recoverNotes(), /Disk full/);
  w.IFFileStore.put = put;
  assert.equal(await w.IFSessionMemory.recoverNotes(), '');
  assert.equal(notes.size, 1);
  assert.equal(JSON.parse(values.get(key)).noteSaved, true);
  await w.IFSessionMemory.prepare(profile, history, '');
  await w.IFSessionMemory.recoverNotes();
  assert.equal(notes.size, 1);
  assert.equal(calls, previousCalls);
});

test('legacy latest checkpoints recover only validated summaries, preserving original date and long text', async () => {
  const {w, notes, values} = fixture();
  const profile = w.IFContactsStore.save({name: 'One'});
  const history = longConversation(w, profile);
  const summary = '长'.repeat(9000);
  w.IFChatAPI = {send: async () => ({text: JSON.stringify({summary, note: null})})};
  await w.IFSessionMemory.prepare(profile, history, '', {force: true});
  assert.equal([...notes.values()][0].text, summary);
  const key = `if.context.v1.${profile.id}:${profile.id}`;
  const entry = JSON.parse(values.get(key));
  delete entry.noteSaved;
  delete entry.profileId;
  values.set(key, JSON.stringify(entry));
  notes.clear(); // Simulate an old version's checkpoint without its Notes copy.
  w.IFChatAPI.send = async () => { throw Error('Recovery must not call the model'); };
  await Promise.all([w.IFSessionMemory.recoverNotes(), w.IFSessionMemory.recoverNotes()]);
  assert.equal(notes.size, 1);
  const recovered = [...notes.values()][0];
  assert.equal(recovered.title, 'Recovered conversation summary');
  assert.equal(recovered.text, summary);
  assert.equal(recovered.at, entry.at);
  assert.ok((await w.IFNotebookStore.overview(profile.id)).length < 2600);
  await assert.rejects(w.IFNotebookStore.add(profile.id, {title: 'Normal note', text: summary}), /8,000/);
  values.set(key, JSON.stringify({...entry, hash: 'invalid'}));
  assert.equal(await w.IFSessionMemory.recoverNotes(), '');
  assert.equal(notes.size, 1);
});

test('shared checkpoints keep the actual summary author and group source on recovery', async () => {
  const {w, notes, values} = fixture();
  const one = w.IFContactsStore.save({name: 'One'});
  const two = w.IFContactsStore.save({name: 'Two'});
  const group = w.IFContactsStore.saveGroup('Group', [one.id, two.id]);
  for (let index = 0; index < 40; index++) w.IFContactsStore.append(group.id, {from: 'me', text: 'Group '.repeat(1000)});
  const history = w.IFContactsStore.thread(group.id);
  w.IFChatAPI = {send: async () => ({text: 'Shared summary.'})};
  await w.IFSessionMemory.prepare(two, history, '', {force: true, conversationId: group.id, shared: true});
  const key = `if.context.v1.${group.id}:shared`;
  const entry = JSON.parse(values.get(key));
  assert.equal(entry.profileId, two.id);
  assert.equal([...notes.values()][0].source.conversationId, group.id);
  assert.equal((await w.IFNotebookStore.list(one.id)).notes.length, 0);
  notes.clear();
  values.set(key, JSON.stringify({...entry, noteSaved: false}));
  w.IFNoteSummary = {profileFor: () => one};
  await w.IFSessionMemory.recoverNotes();
  assert.equal([...notes.values()][0].profileId, two.id);
  notes.clear();
  delete entry.profileId;
  delete entry.noteSaved;
  values.set(key, JSON.stringify(entry));
  await w.IFSessionMemory.recoverNotes();
  assert.equal([...notes.values()][0].profileId, one.id);
  assert.equal([...notes.values()][0].title, 'Recovered conversation summary');
});
