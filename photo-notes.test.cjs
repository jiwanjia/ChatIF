const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture() {
  const values = new Map(), notes = new Map();
  const files = [{id: 'one', type: 'image/png'}, {id: 'two', type: 'image/jpeg'}];
  let fail = false;
  const window = {IFContactsStore: {get: id => id === 'companion' ? {name: 'Companion'} : null},
    IFFileStore: {
      get: async id => { const file = files.find(item => item.id === id); if (!file) throw Error('Missing file'); return file; },
      list: async () => files,
      read: async (table, id) => table === 'catalog' ? [{active: true, fileId: 'two'}, {active: false, fileId: 'one'}] : id ? notes.get(id) : [...notes.values()],
      put: async (_table, note) => { if (fail) throw Error('Not saved'); notes.set(note.id, structuredClone(note)); return note; },
    }};
  const localStorage = {getItem: key => values.get(key) ?? null, setItem: (key, value) => { if (fail) throw Error('Full'); values.set(key, value); }};
  const context = vm.createContext({window, localStorage, crypto: webcrypto, setInterval() {}, document: {addEventListener() {}, hidden: false}});
  for (const name of ['collection-store', 'notebook-store', 'pomodoro']) vm.runInContext(fs.readFileSync(name + '.js', 'utf8'), context);
  return {window, notes, values, fail: value => { fail = value; }};
}

test('legacy private notes appear only in chat; category changes retain source, revisions and companion isolation', async () => {
  const {window: w, notes} = fixture();
  notes.set('old', {id: 'old', author: 'user', title: 'Old', text: 'Kept', at: '2026-12-05', source: {messageId: 'original'}, revisions: []});
  notes.set('ai', {id: 'ai', author: 'companion', profileId: 'companion', title: 'Private to companion', text: 'Kept', at: '2026-12-05'});
  assert.equal((await w.IFNotebookStore.userNotes({categoryId: 'chat'})).length, 1);
  assert.equal((await w.IFNotebookStore.userNotes({categoryId: 'life'})).length, 0);
  assert.equal(notes.get('old').categoryId, undefined);
  const edited = await w.IFNotebookStore.editUser('old', 'Renamed', 'Updated', 'work');
  assert.equal(edited.source.messageId, 'original');
  assert.equal(edited.revisions[0].text, 'Kept');
  assert.equal((await w.IFNotebookStore.userNotes({categoryId: 'work'})).length, 1);
  assert.equal((await w.IFNotebookStore.list('companion')).notes.length, 1);
});

test('custom books reference files, defaults remain live, and failed metadata writes preserve saved indexes', async () => {
  const f = fixture(), c = f.window.IFCollections;
  const book = c.addBook('A book', 'meal');
  await c.addFiles(book.id, ['one', 'one']);
  const saved = c.books().find(item => item.id === book.id);
  assert.equal(saved.fileIds.length, 1);
  assert.equal(saved.categoryId, 'meal');
  assert.equal((await c.photos(saved))[0].id, 'one');
  assert.equal((await c.photos(c.books()[0])).length, 2);
  assert.equal((await c.photos(c.books()[1]))[0].id, 'two');
  f.fail(true);
  assert.throws(() => c.saveCategory('meal', 'Lost'), /Not saved/);
  assert.equal(c.category('meal').name, 'meal');
  await assert.rejects(c.addFiles(book.id, ['absent']), /Missing/);
  assert.equal(c.books().find(item => item.id === book.id).fileIds.length, 1);
});

test('note save failure preserves the previous record and revisions', async () => {
  const f = fixture();
  const note = await f.window.IFNotebookStore.add('', {author: 'user', title: 'Original', text: 'Saved', categoryId: 'life'});
  f.fail(true);
  await assert.rejects(f.window.IFNotebookStore.editUser(note.id, 'Draft', 'Typed draft', 'meal'), /Not saved/);
  assert.equal(f.notes.get(note.id).title, 'Original');
  assert.equal(f.notes.get(note.id).revisions.length, 0);
});

test('Start Tomato uses the note title, rejects active timers and never changes the note', () => {
  const f = fixture(), p = f.window.IFPomodoro;
  const note = {author: 'user', title: 'Read a chapter'};
  assert.equal(p.startNote(note).title, note.title);
  note.title = 'A changed note';
  assert.equal(p.tool({action: 'status'}).title, 'Read a chapter');
  assert.throws(() => p.startNote(note), /Reset/);
  p.tool({action: 'cancel'});
  assert.equal(p.startNote(note).title, 'A changed note');
  assert.throws(() => p.startNote({author: 'companion', title: 'Hidden'}), /private note/);
});
