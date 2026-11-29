const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

function context() {
  const saved = new Map();
  const window = {};
  let id = 0;
  let failWrites = false;
  const runtime = vm.createContext({ window, crypto: { randomUUID: () => `fixture-${++id}` }, localStorage: {
    getItem: key => saved.get(key) || null, setItem: (key, value) => { if (failWrites) throw Error('Full'); saved.set(key, value); }
  } });
  for (const name of ['contacts-store.js', 'conversation-import.js', 'conversation-files.js']) vm.runInContext(fs.readFileSync(name, 'utf8'), runtime);
  return {store: window.IFContactsStore, validate: window.IFConversationFiles.validate, saved, window, fail: value => { failWrites = value; }};
}

test('conversation roundtrip preserves names/messages without exporting profile settings', () => {
  const { store, validate, saved } = context();
  const contact = store.save({ name: 'Original', prompt: 'private-prompt', provider: 'compatible', baseUrl: 'https://api.test', model: 'private-model' });
  store.saveGlobal('private-global');
  store.append(contact.id, { from: 'me', text: 'A message\nwith a line break', time: '12:34' });
  store.append(contact.id, { from: 'them', text: '<b>plain text</b>', time: '12:35', stickers: [{id: 'a'.repeat(32), name: 'Hug', description: 'A warm hug'}] });
  const data = { format: 'if-conversations', version: 1, conversations: store.exportConversations() };
  assert.equal(JSON.stringify(data).includes('private-'), false);
  const validated = validate(JSON.parse(JSON.stringify(data)));
  store.importConversations(validated);
  const contacts = store.list();
  assert.equal(contacts.length, 2);
  assert.notEqual(contacts[0].id, contacts[1].id);
  assert.equal(contacts[1].name, 'Original');
  assert.deepEqual(store.thread(contacts[1].id), store.thread(contact.id));
  assert.equal(store.get(contact.id).prompt, 'private-prompt');
  assert.equal(store.get(contacts[1].id).prompt, '');
  assert.equal(store.get(contacts[1].id).useGlobal, false);
  assert.equal(store.global(), 'private-global');
  assert.equal(saved.has('if-contacts-v1'), true);
});

test('invalid JSON contracts reject the whole file before importing any contact', () => {
  const { store, validate } = context();
  const message = { from: 'me', text: 'Hello', time: '12:34' };
  const conversation = { name: 'Valid', messages: [message] };
  const data = { format: 'if-conversations', version: 1, conversations: [conversation] };
  for (const invalid of [null, {}, { ...data, version: 2 }, { ...data, conversations: [null] }, { ...data, conversations: [conversation, { name: 'Invalid', messages: [{ ...message, from: 'system' }] }] }]) {
    assert.throws(() => store.importConversations(validate(invalid)));
    assert.equal(store.list().length, 0);
  }
});

test('unknown imported fields are discarded and never become profile configuration', () => {
  const { store, validate } = context();
  const messages = [{ from: 'them', text: 'Hello', time: '', apiKey: 'not-imported' }];
  store.importConversations(validate({ format: 'if-conversations', version: 1, conversations: [{ name: 'Friend', messages, prompt: 'not-imported' }] }));
  assert.equal(JSON.stringify(store.exportConversations()).includes('not-imported'), false);
});

test('contact export contains only the requested contact even when names match', () => {
  const { store } = context();
  const first = store.save({ name: 'Same name' });
  const second = store.save({ name: 'Same name' });
  store.append(first.id, { from: 'me', text: 'First history', time: '' });
  store.append(second.id, { from: 'them', text: 'Second history', time: '' });
  const exported = store.exportConversations(second.id);
  assert.equal(exported.length, 1);
  assert.equal(exported[0].messages[0].text, 'Second history');
  assert.equal(store.exportConversations('missing-id').length, 0);
});

test('existing target keeps all settings and drafts, skips verified duplicates, and remaps imported quotes', () => {
  const {store, validate} = context();
  const contact = store.save({name: 'Friend', prompt: 'Keep this prompt', model: 'keep-model', baseUrl: 'https://keep.test',
    voiceId: 'keep-voice', toolSettings: {stickers: false}, avatar: 'data:image/png;base64,aA=='});
  store.saveDraft(contact.id, 'Keep my draft');
  store.append(contact.id, {from: 'them', text: 'First', time: '12:00', thinking: 'Saved thinking'});
  store.append(contact.id, {from: 'me', text: 'Second', time: '12:01'});
  const original = store.thread(contact.id);
  const conversation = {name: 'Different imported name', messages: [original[0],
    {id: 'incoming', from: 'me', text: 'Imported answer', time: '12:02', quoteIndex: 0}]};
  const incoming = validate({format: 'if-conversations', version: 1, conversations: [conversation]});
  const result = store.importConversations(incoming, [contact.id]);
  assert.equal(result.added, 1);
  assert.equal(result.skipped, 1);
  assert.equal(result.created, 0);
  assert.deepEqual(store.get(contact.id), contact);
  assert.equal(store.draft(contact.id), 'Keep my draft');
  assert.equal(store.thread(contact.id).length, 3);
  assert.equal(store.thread(contact.id)[2].quoteIndex, 0);
  assert.deepEqual(store.thread(contact.id).slice(0, 2), original);
  const again = store.importConversations(incoming, [contact.id]);
  assert.equal(again.added, 0);
  assert.equal(again.skipped, 2);
  assert.equal(store.thread(contact.id).length, 3);
});

test('per-conversation destinations support shared existing targets and new companions; ID-less messages are preserved', () => {
  const {store} = context();
  const contact = store.save({name: 'Same name'});
  const legacy = {from: 'me', text: 'Hello', time: ''};
  store.append(contact.id, legacy);
  const result = store.importConversations([
    {name: 'Same name', messages: [legacy, {from: 'them', text: 'Reply', time: '', quoteIndex: 0}]},
    {name: 'Another file section', messages: [{id: 'new-id', from: 'them', text: 'Third', time: ''}]},
    {name: 'Same name', messages: [legacy]}
  ], [contact.id, contact.id, '']);
  assert.equal(result.created, 1);
  assert.equal(result.added, 4);
  assert.equal(store.list().length, 2);
  const history = store.thread(contact.id);
  assert.equal(history.length, 4);
  assert.equal(history[2].quoteIndex, 1);
  assert.equal(store.thread(store.list()[1].id).length, 1);
});

test('conflicting IDs, stale targets and busy companions reject the entire batch without writes', () => {
  const {store, saved, window} = context();
  const contact = store.save({name: 'Friend'});
  store.append(contact.id, {id: 'shared-id', from: 'them', text: 'Original', time: ''});
  const before = saved.get('if-contacts-v1');
  const conversations = [{name: 'New', messages: []},
    {name: 'Old', messages: [{id: 'shared-id', from: 'them', text: 'Changed', time: ''}]}];
  assert.throws(() => store.importConversations(conversations, ['', contact.id]), /conflicting copy/);
  assert.throws(() => store.importConversations(conversations, ['', 'missing']), /unavailable/);
  assert.throws(() => store.importConversations(conversations, ['']), /every conversation/);
  window.IFMessages = {isReplying: () => true};
  assert.throws(() => store.importConversations(conversations, ['', contact.id]), /Finish or stop/);
  assert.equal(saved.get('if-contacts-v1'), before);
  assert.equal(store.list().length, 1);
  assert.equal(store.thread(contact.id)[0].text, 'Original');
});

test('storage failure rolls back new contacts and appended history; retry commits once', () => {
  const {store, saved, fail} = context();
  const contact = store.save({name: 'Friend'});
  store.append(contact.id, {from: 'me', text: 'Original', time: ''});
  const before = saved.get('if-contacts-v1');
  const conversations = [{name: 'Existing', messages: [{id: 'append', from: 'them', text: 'Append', time: ''}]}, {name: 'New', messages: []}];
  fail(true);
  assert.equal(store.importConversations(conversations, [contact.id, '']), false);
  assert.equal(store.list().length, 1);
  assert.equal(store.thread(contact.id).length, 1);
  assert.equal(saved.get('if-contacts-v1'), before);
  fail(false);
  assert.equal(store.importConversations(conversations, [contact.id, '']).added, 1);
  assert.equal(store.list().length, 2);
  assert.equal(store.thread(contact.id).length, 2);
});

test('Claude windows preserve text, thinking, dates and isolated IDs; reimport skips duplicates', () => {
  const {window,validate,store} = context();
  const messages = [
    {uuid:'a',sender:'human',text:'Original text',content:[{type:'text',text:'Different projection'}],created_at:'2026-01-01T00:00:00Z'},
    {uuid:'b',sender:'assistant',text:'Reply',parent_message_uuid:'a',content:[{type:'thinking',thinking:'Thought'},{type:'tool_use',name:'do-not-execute'}],files:[{file_name:'missing.png'}]},
    {uuid:'c',sender:'assistant',text:'Alternate',parent_message_uuid:'a',content:[]}
  ];
  const source = [{uuid:'window-1',name:'First',account:{private:'not imported'},chat_messages:messages},
    {uuid:'window-2',name:'',chat_messages:[{uuid:'a',sender:'human',content:[{type:'text',text:'Fallback'}]}]}];
  const before=JSON.stringify(source);
  const parsed=window.IFConversationImport.parse(source);
  const conversations=validate(parsed.data);
  assert.equal(conversations.length,2);
  assert.equal(conversations[0].messages[0].text,'Original text');
  assert.equal(conversations[0].messages[1].thinking,'Thought');
  assert.equal(conversations[0].messages[0].createdAt,messages[0].created_at);
  assert.equal(conversations[1].messages[0].text,'Fallback');
  assert.notEqual(conversations[0].messages[0].id,conversations[1].messages[0].id);
  assert.match(parsed.notices.join(' '),/retry branch|tool activity|file reference/);
  assert.doesNotMatch(JSON.stringify(parsed.data),/not imported|do-not-execute|missing.png/);
  assert.equal(JSON.stringify(source),before);
  const contact=store.save({name:'Existing'});
  assert.equal(store.importConversations(conversations,[contact.id,contact.id]).added,4);
  assert.equal(store.importConversations(conversations,[contact.id,contact.id]).skipped,4);
});

test('Claude unknown roles and content reject before any import', () => {
  const {window,validate,store} = context();
  const convert=message=>validate(window.IFConversationImport.parse([{uuid:'a',name:'Test',chat_messages:[message]}]).data);
  assert.throws(()=>convert({uuid:'b',sender:'system',text:'No'}),/unsupported message/);
  assert.throws(()=>convert({uuid:'b',sender:'human',content:[{type:'unknown'}]}),/unsupported content/);
  assert.equal(store.list().length,0);
});
