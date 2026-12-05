const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture() {
  const values = new Map();
  let quota = false;
  const window = {};
  const context = vm.createContext({window, crypto:webcrypto, Intl, localStorage:{
    getItem:key => values.get(key) || null,
    setItem(key,value) { if (quota) throw Error('quota'); values.set(key,value); },
  }});
  for (const name of ['contacts-store','chat-speaker-style','chat-appearance']) vm.runInContext(fs.readFileSync(name+'.js','utf8'),context);
  return {window,values,context,failWrites:() => { quota = true; }};
}

test('appearance is scoped to one conversation and validates malformed local values', () => {
  const {window:w,values} = fixture();
  w.IFChatAppearance.save('one',{mode:'chatty',alignment:'faceless',mine:false,showNames:false,showAvatars:false,shape:'imessage',opacity:0,color:'#123456'});
  assert.equal(w.IFChatAppearance.get('one').mode,'chatty');
  assert.equal(w.IFChatAppearance.get('two').mode,'normal');
  assert.equal(w.IFChatAppearance.get('one').opacity,0);
  assert.equal(w.IFChatAppearance.get('one').showNames,false);
  assert.equal(w.IFChatAppearance.get('two').showNames,true);
  assert.equal(w.IFChatAppearance.get('one').showAvatars,false);
  assert.equal(w.IFChatAppearance.get('two').showAvatars,true);
  assert.equal(w.IFChatAppearance.get('one').shape,'default');
  assert.equal(JSON.parse(values.get('if.chatAppearance.v1.one')).shape,'imessage');
  values.set('if.chatAppearance.v1.bad',JSON.stringify({color:'url(x)',background:'https://private',mode:'bad',opacity:200,mine:'false'}));
  const safe = w.IFChatAppearance.get('bad');
  assert.equal(safe.color,'#e5eadf');
  assert.equal(safe.background,null);
  assert.equal(safe.mode,'normal');
  assert.equal(safe.opacity,100);
  assert.equal(safe.mine,true);
});

test('chatty projection handles Chinese and English sentences without mutating originals', () => {
  const {window:w} = fixture();
  const message = {text:'Hello there. Come along!\n好呀。我们走吧！',id:'source'};
  const before = JSON.stringify(message);
  const parts = w.IFChatAppearance.sentences(message.text);
  assert.equal(parts.length,4);
  assert.equal(parts.map(part => part.trim()).join(''),'Hello there.Come along!好呀。我们走吧！');
  assert.equal(JSON.stringify(message),before);
});

test('chatty keeps punctuation inside kaomoji while splitting surrounding sentences', () => {
  const {window:w} = fixture();
  for (const face of ['(。・ω・。)ﾉ','(｡•́︿•̀｡)','（。﹏。*）','(T.T)','[。_。]','。_。','(・∀・?)','(* ￣3)(ε￣ *)']) {
    const original = `抱抱${face} 好啦。下一句。`;
    const parts = w.IFChatAppearance.sentences(original);
    assert.equal(parts.length,2,face);
    assert.ok(parts[0].includes(face),face);
    assert.equal(parts.join(''),original);
  }
  assert.equal(w.IFChatAppearance.sentences('Stay (T.T) here. Next sentence!').length,2);
  assert.equal(w.IFChatAppearance.sentences('抱抱(。ω。)\n再抱抱(｡･ω･｡)').length,2);
});

test('chatty fallback also protects faces and retains every original character', () => {
  const {window:w,context} = fixture();
  vm.runInContext('Intl = {}',context);
  const original = '抱抱(。・ω・。)ﾉ。下一句！\n（｡･ω･｡） 好啦。';
  const parts = w.IFChatAppearance.sentences(original);
  assert.equal(parts.length,3);
  assert.equal(parts.join(''),original.replace('\n',''));
  assert.ok(parts[0].includes('(。・ω・。)ﾉ'));
});

test('chatty keeps numbered list markers attached to their content', () => {
  const {window:w,context} = fixture();
  for (const prefix of ['1. ', '12. ', '  123. ', '1)', '2．', '1.']) {
    const source = `${prefix}先抱抱(。ω。)。再说一句。`;
    const parts = w.IFChatAppearance.sentences(source);
    assert.equal(parts.length,2,prefix);
    assert.equal(parts[0],`${prefix}先抱抱(。ω。)。`);
    assert.equal(parts.join(''),source);
  }
  assert.equal(w.IFChatAppearance.sentences('1. First item. Another sentence.').length,2);
  const source = '1. 第一项。\n2. 第二项。';
  assert.equal(w.IFChatAppearance.sentences(source).length,2);
  vm.runInContext('Intl = {}',context);
  assert.equal(w.IFChatAppearance.sentences(source).join(''),source.replace('\n',''));
});

test('chatty keeps closing Markdown with the formatted text, including the reported screenshot', () => {
  const {window:w,context} = fixture();
  const reported='所以简单说：**我知道我们在这段关系里的角色，但看不到也不该展示完整后台 prompt。**';
  for (const fallback of [false,true]) {
    if (fallback) vm.runInContext('Intl = {}',context);
    const parts=w.IFChatAppearance.sentences(reported);
    assert.equal(parts.length,1);
    assert.equal(parts[0],reported);
    for (const source of ['**第一句。第二句。**下一句。','*第一句。第二句。*下一句。','`first. second.`下一句。']) {
      const chunks=w.IFChatAppearance.sentences(source);
      assert.equal(chunks.length,2,source);
      assert.equal(chunks[1],'下一句。');
      assert.equal(chunks.join(''),source);
    }
    assert.equal(w.IFChatAppearance.sentences('1. **抱抱(。ω。)。**下一句。').length,2);
  }
});

test('group order persists a permutation, rejects membership edits and refuses active replies', () => {
  const {window:w,values} = fixture();
  const a = w.IFContactsStore.save({name:'A'});
  const b = w.IFContactsStore.save({name:'B'});
  const c = w.IFContactsStore.save({name:'C'});
  const group = w.IFContactsStore.saveGroup('Group',[a.id,b.id,c.id]);
  assert.equal(w.IFContactsStore.reorderGroup(group.id,[c.id,a.id,b.id]),true);
  assert.deepEqual(JSON.parse(values.get('if-contacts-v1')).groups[0].members,[c.id,a.id,b.id]);
  assert.throws(() => w.IFContactsStore.reorderGroup(group.id,[c.id,c.id,b.id]),/members/);
  w.IFMessages = {isReplying:() => true};
  assert.throws(() => w.IFContactsStore.reorderGroup(group.id,[a.id,b.id,c.id]),/stop/);
});

test('group-order storage failures restore the prior sequence', () => {
  const {window:w,failWrites} = fixture();
  const a = w.IFContactsStore.save({name:'A'});
  const b = w.IFContactsStore.save({name:'B'});
  const group = w.IFContactsStore.saveGroup('Group',[a.id,b.id]);
  failWrites();
  assert.equal(w.IFContactsStore.reorderGroup(group.id,[b.id,a.id]),false);
  assert.deepEqual([...w.IFContactsStore.getGroup(group.id).members],[a.id,b.id]);
});

test('only current photo pixels are prepared; missing photos use explicit fallback', async () => {
  const {window:w,context} = fixture();
  context.FileReader = class {
    readAsDataURL(blob) { this.result = 'data:'+blob.type+';base64,cGhvdG8='; this.onload(); }
  };
  const read = [];
  w.IFFileStore = {blob:async id => {read.push(id); if (id === 'missing') throw Error('missing'); return {type:'image/png'};}};
  vm.runInContext(fs.readFileSync('chat-images.js','utf8'),context);
  const history = [
    {id:'old',from:'me',files:[{id:'secret-old',type:'image/png'}]},
    {id:'now',from:'me',files:[{id:'current',name:'Photo',type:'image/png'},{id:'missing',name:'Missing photo',type:'image/png'}]},
  ];
  const input = await w.IFChatImages.prepare(history,'now');
  assert.deepEqual(read,['current','missing']);
  assert.equal(input.images.length,1);
  assert.equal(input.missing,true);
  const request = {body:{messages:[{content:''}]}};
  input.position = 0; input.text = '';
  w.IFChatImages.apply(request,'anthropic',input);
  assert.equal(request.body.messages[0].content[1].type,'image');
  assert.match(request.body.messages[0].content[0].text,/unavailable/);
});
