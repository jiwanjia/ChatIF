const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture() {
  const saved = new Map();
  let blocked = false;
  const window = {};
  const context = vm.createContext({window, crypto:webcrypto, TextEncoder, Blob, File, URL,
    localStorage:{getItem:key => saved.get(key), setItem:(key,value) => {
      if (blocked) throw Error('full');
      saved.set(key,value);
    }}});
  for (const file of ['contacts-store','worldbook-store','worldbook-runtime','messages-view','chat-rich-text','chat-components','file-store','builtin-tools']) {
    vm.runInContext(fs.readFileSync(file + '.js','utf8'),context);
  }
  return {w:window, block:() => {blocked = true;}};
}
const entry = text => ({id:webcrypto.randomUUID(),title:text,content:text,mode:'always',enabled:true,keys:[],order:100});

test('contact prompt, multiple worlds and characters add independently; blanks and other contacts remain isolated', () => {
  const {w} = fixture();
  const profile = w.IFContactsStore.save({name:'A',prompt:'Personal text',useGlobal:false});
  const other = w.IFContactsStore.save({name:'B',prompt:'',useGlobal:false});
  const books = ['world','world','character','character'].map((kind,i) => w.IFWorldbooks.save({
    name:kind+i,kind,scope:'selected',contactIds:[],enabled:true,entries:[entry('Preset '+i)]
  }));
  const selected = w.IFContactsStore.save({...profile,lorebookIds:books.map(book => book.id)});
  const result = w.IFWorldbookRuntime.build(selected,[],{record:false});
  assert.match(result.text,/Personal text/);
  for (let i = 0; i < 4; i++) assert.match(result.text,new RegExp('Preset '+i));
  assert.equal(w.IFWorldbookRuntime.build(other,[],{record:false}).text,'');
  assert.equal(w.IFContactsStore.get(profile.id).prompt,'Personal text');
  assert.match(w.IFWorldbooks.selectionMarkup(selected,w.IFMessagesView.escapeText),/World presets/);
  assert.match(w.IFWorldbooks.selectionMarkup(selected,w.IFMessagesView.escapeText),/Character presets/);
});

test('speech transcript survives full-length file snapshots independently of body text', async () => {
  const {w} = fixture();
  const files = [];
  // Capture the real addSpeech persistence without requiring an IndexedDB implementation in Node.
  const source = fs.readFileSync('file-store.js','utf8').replaceAll("await put('files', item);", "await window.capture(item);");
  const host = {capture:async item => files.push(item)};
  vm.runInNewContext(source,{window:host,crypto:webcrypto,Blob,URL,TextEncoder});
  const speech = 'Voice only · '.repeat(100);
  const file = await host.IFFileStore.addSpeech(new Blob(['audio'],{type:'audio/wav'}),{},speech);
  assert.equal(host.IFFileStore.snapshot(file).transcript,speech);
  assert.equal(files[0].transcript,speech);
  assert.notEqual(speech,'Written body');
});

test('HTML creation uses one saved file with source and does not attach failed or cancelled writes', async () => {
  const {w} = fixture();
  let written;
  w.IFFileStore.add = async (file,source) => {
    written = {html:await file.text(),source,name:file.name};
    return {id:'a'.repeat(32),name:file.name,type:'text/html',size:file.size,source};
  };
  const turn = {files:[],conversationId:'chat-a',chatName:'A',profile:{id:'a',name:'A'}};
  const args = {name:'Counter',html:'<button onclick="this.textContent=2">1</button>'};
  const result = await w.IFChatComponents.create(args,turn);
  assert.equal(result.state,'component_saved');
  assert.equal(written.html,args.html);
  assert.equal(written.source.conversationId,'chat-a');
  assert.equal(turn.files[0].type,'text/html');
  assert.equal(written.name,'Counter.html');
  w.IFFileStore.add = async () => {throw Error('full');};
  await assert.rejects(w.IFChatComponents.create(args,turn),/full/);
  assert.equal(turn.files.length,1);
  const stopped = {...turn,signal:{aborted:true}};
  await assert.rejects(w.IFChatComponents.create(args,stopped),/Stopped/);
  const document = w.IFChatComponents.documentHtml(args.html);
  assert.match(document,/connect-src 'none'/);
  assert.doesNotMatch(document,/IFWuxiang|IFAndroid/);
  assert.match(w.IFBuiltinTools.definitions.component.function.description,/call this tool before explaining/i);
});

test('rich text formats tables and emphasis but cannot execute user HTML or break out of code', () => {
  const {w} = fixture();
  const rendered = w.IFChatRichText.render('**bold**\n| A | B |\n| --- | --- |\n| 1 | 2 |\n<script>alert(1)</script>\n`<img onerror=1>`');
  assert.match(rendered,/<strong>bold<\/strong>/);
  assert.match(rendered,/<table>/);
  assert.match(rendered,/&lt;script&gt;/);
  assert.doesNotMatch(rendered,/<script|<img/);
  assert.match(w.IFChatRichText.render('```html\n</code><script>x</script>\n```'),/&lt;\/code&gt;/);
});

test('message edits retain attachments, roll back failed storage, and reject stale edits', () => {
  const {w,block} = fixture();
  const profile = w.IFContactsStore.save({name:'A'});
  w.IFContactsStore.append(profile.id,{from:'them',text:'Before',files:[{id:'a'.repeat(32),name:'A.html',type:'text/html',size:10}]});
  const message = w.IFContactsStore.thread(profile.id)[0];
  assert.equal(w.IFContactsStore.editMessage(profile.id,0,message,'After'),true);
  assert.equal(w.IFContactsStore.thread(profile.id)[0].files[0].id,'a'.repeat(32));
  assert.equal(w.IFContactsStore.editMessage(profile.id,0,message,'Stale'),false);
  const current = w.IFContactsStore.thread(profile.id)[0];
  block();
  assert.equal(w.IFContactsStore.editMessage(profile.id,0,current,'Failed'),false);
  assert.equal(w.IFContactsStore.thread(profile.id)[0].text,'After');
});

test('HTML blocks stay intact in Chatty while surrounding Markdown and literal code keep their roles', () => {
  const {w} = fixture();
  w.IFChatAppearance = {sentences:text => text.split('\n').filter(Boolean)};
  const widget = '<div><div>Nested.</div><button onclick="this.textContent=2">1</button></div>';
  const source = 'Before.\n```html\n' + widget + '\n```\nAfter.\n```js\nconst x = "<div>literal</div>";\n```';
  const parts = w.IFChatRichText.messageParts(source,true);
  assert.equal(parts.filter(part => part.html !== undefined).length,1);
  assert.equal(parts.find(part => part.html !== undefined).html,widget);
  assert.equal(parts[0].text,'Before.');
  assert.ok(parts.some(part => part.text?.includes('literal')));
  assert.equal(w.IFChatRichText.parts('`<button>literal</button>`')[0].html,undefined);
  assert.equal(w.IFChatRichText.parts('```html\n<div>Incomplete')[0].html,undefined);
  const raw = '<style>button{color:red}</style>\n\n' + widget;
  assert.equal(w.IFChatRichText.parts(raw).length,1);
  assert.equal(w.IFChatRichText.parts(raw)[0].html,raw.replace('\n\n','\n'));
  assert.equal(w.IFChatRichText.parts('<!doctype html>\n<html><body>Hello</body></html>')[0].html,'<!doctype html>\n<html><body>Hello</body></html>');
});

test('inline HTML keeps executable markup entirely inside a restricted iframe source', () => {
  const {w} = fixture();
  const markup = w.IFChatComponents.inlineMarkup('<button onclick="this.textContent=2">1</button><script>parent.pwned=1</script>');
  assert.match(markup,/sandbox="allow-scripts"/);
  assert.doesNotMatch(markup,/allow-same-origin|<script>|<button/);
  assert.match(markup,/&lt;button/);
  assert.match(markup,/connect-src/);
  assert.match(markup,/referrerpolicy="no-referrer"/);
});

test('older Android fallback remains scriptless without the unwanted preview label', () => {
  const {w} = fixture();
  w.IFAndroidFiles = {};
  const markup = w.IFChatComponents.inlineMarkup('<button onclick="IFAndroidFiles.exportConversation(1)">Click</button>');
  assert.match(markup,/sandbox=""/);
  assert.doesNotMatch(markup,/allow-scripts|if-html-size/);
  assert.doesNotMatch(markup,/data-open-inline-component|Open interactive preview/);
  assert.match(markup,/&lt;button/);
});

test('Android inline adapter receives escaped content without an executable host iframe', () => {
  const {w} = fixture();
  w.IFAndroidInline = {};
  const markup = w.IFChatComponents.inlineMarkup('<button onclick="this.textContent=2">1</button>');
  assert.match(markup,/data-native-html=/);
  assert.match(markup,/&lt;button/);
  assert.doesNotMatch(markup,/<iframe|<script|Open interactive preview/);
});

test('Chatty keeps fenced multiline code and unfinished streaming code in one copyable block', () => {
  const {w} = fixture();
  w.IFChatAppearance = {sentences:text => text.split(/(?<=[.!])/).filter(Boolean)};
  for (const fence of ['```','~~~~']) {
    for (const closed of [false,true]) {
      const code = 'ffmpeg -i in.mp4 -c:v libx264 out.mp4\nconst text = "Hello. Next!";';
      const parts = w.IFChatRichText.messageParts('Before.\n'+fence+'js\n'+code+(closed ? '\n'+fence+'\nAfter.' : ''),true);
      const block = parts.find(part => part.text?.startsWith(fence));
      assert.ok(block);
      assert.ok(block.text.includes(code));
      const markup = w.IFChatRichText.render(block.text);
      assert.equal((markup.match(/<pre>/g)||[]).length,1);
      assert.match(markup,/data-copy-code/);
      assert.doesNotMatch(markup,/<p>/);
    }
  }
});
