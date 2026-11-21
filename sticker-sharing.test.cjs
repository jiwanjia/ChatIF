const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture() {
  const tables = Object.fromEntries(['catalog', 'images', 'files', 'shares'].map(name => [name, new Map()]));
  let writes = 0;
  function request(value) {
    const operation = {};
    queueMicrotask(() => { operation.result = structuredClone(value); operation.onsuccess?.(); });
    return operation;
  }
  const db = {objectStoreNames: {contains: () => true}, transaction(_names, mode) {
    const transaction = {objectStore(name) {
      return {get: id => request(tables[name].get(id)), getAll: () => request([...tables[name].values()]),
        put(value) {
          tables[name].set(value.id, structuredClone(value));
          queueMicrotask(() => transaction.oncomplete?.());
        }};
    }};
    if (mode === 'readwrite') writes++;
    return transaction;
  }};
  const window = {IFOurProfiles: {get: () => ({name: 'User'})}};
  const local = new Map();
  const context = vm.createContext({window, crypto: webcrypto, URL, Blob, Date, TextEncoder,
    indexedDB: {open() {const operation = {}; queueMicrotask(() => {operation.result = db; operation.onsuccess();}); return operation;}},
    localStorage: {getItem: key => local.get(key) || null, setItem: (key, value) => local.set(key, value)}});
  for (const file of ['contacts-store', 'file-store', 'sticker-catalog', 'chat-context', 'builtin-tools']) {
    vm.runInContext(fs.readFileSync(file + '.js', 'utf8'), context);
  }
  const profile = window.IFContactsStore.save({name: 'Friend'});
  function seed(stickerId = 'a'.repeat(32), fileId = 'b'.repeat(32)) {
    const sticker = {id: stickerId, fileId, name: 'Wave', description: 'A friendly wave', active: true, created: 1};
    tables.catalog.set(stickerId, sticker);
    tables.files.set(fileId, {id: fileId, name: 'wave.png', type: 'image/png', size: 20, active: true, created: '2026-11-21T10:00:00Z', source: {senderName: 'On this device'}});
    return sticker;
  }
  return {w: window, tables, profile, seed, writes: () => writes};
}

test('sent sticker resolves its original file, appears in chat_files, and add/edit reuse the catalog entry', async () => {
  const f = fixture(), sticker = f.seed();
  const files = await f.w.IFStickers.files([sticker]);
  assert.equal(files[0].id, sticker.fileId);
  const source = {conversationId: f.profile.id, chatName: f.profile.name, messageId: 'sent', at: '2026-11-21T10:01:00Z'};
  await f.w.IFFileStore.share(files, source);
  const turn = {conversationId: f.profile.id};
  const listed = await f.w.IFBuiltinTools.execute('files', {action: 'list'}, turn);
  assert.equal(listed.files.length, 1);
  assert.equal(listed.files[0].id, sticker.fileId);
  const result = await f.w.IFBuiltinTools.execute('stickers', {action: 'add', file_id: sticker.fileId, name: 'New name', description: 'New description'}, turn);
  assert.equal(result.id, sticker.id);
  assert.equal(f.tables.catalog.size, 1);
  await f.w.IFBuiltinTools.execute('stickers', {action: 'edit', sticker_id: result.id, name: 'Updated name', description: 'Updated description'}, turn);
  assert.equal((await f.w.IFStickers.get(sticker.id)).name, 'Updated name');
  assert.equal(f.tables.files.size, 1);
});

test('explicit file listing recovers only actual user sticker references in this chat and preserves original timestamps', async () => {
  const f = fixture(), sticker = f.seed();
  const other = f.w.IFContactsStore.save({name: 'Other'});
  const privateSticker = f.seed('c'.repeat(32), 'd'.repeat(32));
  const at = '2026-11-21T09:00:00Z';
  f.w.IFContactsStore.append(f.profile.id, {id: 'old-message', createdAt: at, from: 'me', text: '', stickers: [sticker], time: ''});
  f.w.IFContactsStore.append(other.id, {from: 'me', text: '', stickers: [privateSticker], time: ''});
  f.w.IFContactsStore.append(f.profile.id, {from: 'them', text: '', stickers: [privateSticker], time: ''});
  const listed = await f.w.IFBuiltinTools.execute('files', {action: 'list'}, {conversationId: f.profile.id});
  assert.equal(listed.files.length, 1);
  assert.equal(listed.files[0].id, sticker.fileId);
  assert.equal([...f.tables.shares.values()][0].at, at);
  await assert.rejects(f.w.IFFileStore.allowed(privateSticker.fileId, f.profile.id), /not shared/);
  await assert.rejects(f.w.IFFileStore.allowed(sticker.fileId, other.id), /not shared/);
  assert.equal(f.w.IFContactsStore.thread(f.profile.id)[0].files, undefined);
  assert.equal(f.w.IFChatContext.text(f.w.IFContactsStore.thread(f.profile.id)[0]), '');
});

test('repeated listing does not rewrite receipts, missing images and undated legacy records do not fabricate shares', async () => {
  const f = fixture(), sticker = f.seed();
  f.w.IFContactsStore.append(f.profile.id, {from: 'me', text: '', stickers: [sticker], time: ''});
  f.w.IFContactsStore.append(f.profile.id, {from: 'me', text: '', stickers: [{...sticker, id: 'e'.repeat(32)}], time: ''});
  f.w.IFContactsStore.append(f.profile.id, {id: '', createdAt: '', from: 'me', text: '', stickers: [sticker], time: ''});
  await f.w.IFStickers.shareHistory(f.profile.id);
  const writes = f.writes();
  await f.w.IFStickers.shareHistory(f.profile.id);
  assert.equal(f.writes(), writes);
  assert.equal(f.tables.shares.size, 1);
  await assert.rejects(f.w.IFStickers.files([{id: 'e'.repeat(32)}]), /unavailable/);
});

test('cancellation prevents registration before and after file lookup; group listing registers against the group only', async () => {
  const f = fixture(), sticker = f.seed();
  const other = f.w.IFContactsStore.save({name: 'Other'});
  const group = f.w.IFContactsStore.saveGroup('Group', [f.profile.id, other.id]);
  f.w.IFContactsStore.append(group.id, {from: 'me', text: '', stickers: [sticker], time: ''});
  const stopped = new AbortController(); stopped.abort();
  await assert.rejects(f.w.IFStickers.shareHistory(group.id, stopped.signal), /Stopped/);
  const controller = new AbortController();
  const get = f.w.IFFileStore.get;
  f.w.IFFileStore.get = async id => {const item = await get(id); controller.abort(); return item;};
  await assert.rejects(f.w.IFStickers.shareHistory(group.id, controller.signal), /Stopped/);
  assert.equal(f.tables.shares.size, 0);
  f.w.IFFileStore.get = get;
  const listed = await f.w.IFBuiltinTools.execute('files', {action: 'list'}, {conversationId: group.id});
  assert.equal(listed.files.length, 1);
  await assert.rejects(f.w.IFFileStore.allowed(sticker.fileId, f.profile.id), /not shared/);
});
