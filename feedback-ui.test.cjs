const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function load(file, extra = {}) {
  const window = {IFMessagesView:{escapeText:value=>String(value).replaceAll('<','&lt;')}};
  const context = vm.createContext({window,...extra});
  if (file === 'chat-appearance') vm.runInContext(fs.readFileSync('chat-speaker-style.js','utf8'),context);
  vm.runInContext(fs.readFileSync(file+'.js','utf8'),context);
  return {window,context};
}

test('one thinking label survives streaming updates and a remount; a group member starts fresh', () => {
  const {window:w}=load('chat-response-view');
  w.IFChatResponseView.update(null,'chat',{author:'A',thinking:'Reason'});
  const label=w.IFChatResponseView.label('chat');
  w.IFChatResponseView.update(null,'chat',{thinking:'More reason',text:'Answer'});
  assert.equal(w.IFChatResponseView.label('chat'),label);
  assert.match(w.IFChatResponseView.thinking('Reason',false,label),new RegExp('<summary>'+label+'</summary>'));
  w.IFChatResponseView.update(null,'chat',{start:true,author:'A',thinking:''});
  assert.notEqual(w.IFChatResponseView.label('chat'),label);
  assert.doesNotMatch(w.IFChatResponseView.thinking('Reason',false,'<script>'),/<script>/);
  w.IFChatResponseView.clear(null,'chat');
  assert.equal(w.IFChatResponseView.label('chat'),'thinking');
});

test('avatar frame validation accepts bounded PNG data and leaves legacy backgrounds intact', () => {
  const data={mode:'chatty',avatarFrame:'data:image/png;base64,YQ==',background:'data:image/jpeg;base64,Yg=='};
  const {window:w}=load('chat-appearance',{localStorage:{getItem:()=>JSON.stringify(data)}});
  assert.equal(w.IFChatAppearance.get('chat').avatarFrame,data.avatarFrame);
  assert.equal(w.IFChatAppearance.get('chat').background,data.background);
  for(const invalid of ['https://outside.test/frame.png','data:image/svg+xml;base64,YQ==','data:image/png;base64,'+'a'.repeat(2100000)]) {
    data.avatarFrame=invalid;
    assert.equal(w.IFChatAppearance.get('chat').avatarFrame,null);
  }
});

test('Copy uses the clipboard API without modifying the message', async () => {
  let copied;
  const {window:w}=load('message-actions',{navigator:{clipboard:{writeText:async text=>{copied=text;}}}});
  await w.IFMessageActions.copy('Exact words\n第二行');
  assert.equal(copied,'Exact words\n第二行');
});

test('Copy fallback removes temporary input and restores focus even on failure', async () => {
  let removed=0,focused=0,selected=0,allowed=true;
  const input={style:{},select:()=>{selected++;},remove:()=>{removed++;}};
  const document={activeElement:{focus:()=>{focused++;}},createElement:()=>input,body:{append(){}},execCommand:()=>allowed};
  const {window:w}=load('message-actions',{document,navigator:{clipboard:{writeText:async()=>{throw Error('denied');}}}});
  await w.IFMessageActions.copy('Keep this');
  assert.equal(input.value,'Keep this');
  allowed=false;
  await assert.rejects(w.IFMessageActions.copy('Keep this'),/Copy unavailable/);
  assert.equal(removed,2); assert.equal(focused,2); assert.equal(selected,2);
});

test('browser music errors identify the service without claiming the key is invalid', async () => {
  const {window:w}=load('music-network',{URL,AbortController,setTimeout,clearTimeout,TextDecoder,Uint8Array,TypeError,
    fetch:async()=>{throw new TypeError('Failed to fetch');}});
  await assert.rejects(w.IFMusicNetwork.request('https://openapi.music.163.com/openapi/music/basic/oauth2/login/anonymous'),/NetEase.*browser preview.*does not confirm a key error/);
  await assert.rejects(w.IFMusicNetwork.request('https://api.audius.co/v1/tracks/trending'),/Audius.*browser preview/);
});
