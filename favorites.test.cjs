const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
function fixture() {
  const storage = new Map();
  const localStorage = {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value)};
  const window = {};
  const context = vm.createContext({window, localStorage, crypto:webcrypto});
  const reload = () => {vm.runInContext(fs.readFileSync('contacts-store.js','utf8'),context); return window.IFContactsStore;};
  return {reload, storage, localStorage};
}
test('favorites persist independently for companions, groups and previews through profile edits and reload', () => {
  const f=fixture();
  let store=f.reload();
  const a=store.save({name:'A',prompt:'Only personality'});
  const b=store.save({name:'B'});
  const group=store.saveGroup('Together',[a.id,b.id]);
  assert.equal(store.isFavorite('yan'),true);
  assert.equal(store.isFavorite(a.id),false);
  assert.equal(store.setFavorite(a.id,true),true);
  assert.equal(store.setFavorite(group.id,true),true);
  assert.equal(store.setFavorite('yan',false),true);
  store.save({...a,name:'Renamed'});
  store=f.reload();
  assert.equal(store.isFavorite(a.id),true);
  assert.equal(store.isFavorite(group.id),true);
  assert.equal(store.isFavorite('yan'),false);
  assert.equal(store.isFavorite(b.id),false);
  assert.equal(store.combined(store.get(a.id)),'Only personality');
  store.append(a.id,{from:'me',text:'Hi',time:''});
  assert.ok(!JSON.stringify(store.exportConversations(a.id)).includes('favorite'));
  store.setFavorite(group.id,false);
  assert.equal(f.reload().isFavorite(group.id),false);
});
test('favorite write failure rolls back without changing other contact data', () => {
  const f=fixture();
  const store=f.reload();
  const a=store.save({name:'A'});
  const before=f.storage.get('if-contacts-v1');
  f.localStorage.setItem=()=>{throw Error('full');};
  assert.equal(store.setFavorite(a.id,true),false);
  assert.equal(store.isFavorite(a.id),false);
  assert.equal(f.storage.get('if-contacts-v1'),before);
  assert.equal(store.setFavorite('missing',true),false);
  assert.equal(store.get(a.id).name,'A');
});
