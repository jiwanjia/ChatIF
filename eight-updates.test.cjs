const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
function fixture() {
  const saved = new Map();
  const window = {};
  const context = vm.createContext({window,crypto:webcrypto,TextEncoder,Blob,File,URL,
    localStorage:{getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)}});
  for (const name of ['contacts-store','conversation-files','messages-view','chat-rich-text','chat-components','builtin-tools']) vm.runInContext(fs.readFileSync(name+'.js','utf8'),context);
  return window;
}
test('ISO import time renders compactly without changing stored source time', () => {
  const host = fixture();
  const iso = '2026-11-29T08:37:58.774Z';
  assert.match(host.IFMessagesView.displayTime(iso), /^\d{2}:\d{2}$/);
  assert.equal(host.IFMessagesView.displayTime('22:25'),'22:25');
  assert.equal(host.IFMessagesView.displayTime('invalid'),'');
  const profile = host.IFContactsStore.save({name:'Shared Conversation'});
  host.IFContactsStore.append(profile.id,{from:'them',text:'Hello',time:iso});
  assert.equal(host.IFContactsStore.thread(profile.id)[0].time,iso);
});
test('tool positions divide text in sequence and group adjacent calls', () => {
  const host = fixture();
  host.IFChatAppearance = {sentences:text=>text.trim()?[text]:[]};
  for (const chatty of [false,true]) {
    const parts = host.IFChatRichText.orderedParts('Before\n\nAfter',chatty,['time: done','music: done'],[6,6]);
    assert.equal(parts[0].text.trim(),'Before');
    assert.equal(parts[1].tools.join(','),'time: done,music: done');
    assert.equal(parts[2].text,'After');
  }
  assert.equal(host.IFChatRichText.orderedParts('Hello',false,['x'],[99])[0].text,'Hello');
});
test('tool offsets roundtrip; invalid positions reject and message edits discard stale offsets', () => {
  const host = fixture();
  const profile = host.IFContactsStore.save({name:'Tools'});
  host.IFContactsStore.append(profile.id,{from:'them',text:'BeforeAfter',time:'12:34',toolTrace:['music: done'],toolOffsets:[6]});
  const data = {format:'if-conversations',version:1,conversations:host.IFContactsStore.exportConversations(profile.id)};
  assert.equal(host.IFConversationFiles.validate(data)[0].messages[0].toolOffsets[0],6);
  data.conversations[0].messages[0].toolOffsets = [999];
  assert.throws(()=>host.IFConversationFiles.validate(data),/tool positions/);
  const message = host.IFContactsStore.thread(profile.id)[0];
  host.IFContactsStore.editMessage(profile.id,0,message,'Edited');
  assert.equal(host.IFContactsStore.thread(profile.id)[0].toolOffsets,undefined);
});
test('system music routes only to the media bridge and reports missing permission honestly', async () => {
  const host = fixture();
  const commands = [];
  let granted = false;
  host.IFMusicExternal = {available:()=>true,state:()=>({available:true,granted,playing:true,title:'System song',duration:180000,position:12}),control:action=>{commands.push(action);return true;}};
  host.IFMusicPlayer = {snapshot:()=>{throw Error('Wrong player');}};
  await assert.rejects(host.IFBuiltinTools.execute('music',{source:'system',action:'pause'},{}),/Allow system/);
  granted = true;
  for (const action of ['play','pause','previous','next']) await host.IFBuiltinTools.execute('music',{source:'system',action},{});
  assert.equal(commands.join(','),'play,pause,prev,next');
  const current = await host.IFBuiltinTools.execute('music',{source:'system',action:'current'},{});
  assert.equal(current.duration,180);
  assert.equal(current.title,'System song');
  await assert.rejects(host.IFBuiltinTools.execute('music',{source:'system',action:'search'},{}),/does not expose/);
});
test('HTML ignores conflicting viewport metadata and uses one shared native size reporter', () => {
  const host = fixture();
  const html = host.IFChatComponents.inlineSource('<html><head><meta name="viewport" content="width=1080"></head><body><button>Try</button></body></html>','key',true);
  assert.equal((html.match(/name="viewport"/g)||[]).length,1);
  assert.match(html,/text-size-adjust:100%/);
  assert.match(html,/IF_HEIGHT:/);
  assert.match(html,/MutationObserver/);
  assert.match(html,/connect-src 'none'/);
});
