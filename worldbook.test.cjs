const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

function fixture(initial = {}) {
  const values = new Map(Object.entries(initial));
  const notes = new Map();
  let blocked = false;
  const window = {IFOurProfiles:{get:() => ({name:'Yueyue'})}, IFFileStore:{
    read:async (table,id) => id === undefined ? [...notes.values()] : notes.get(id),
    put:async (table,note) => { if (blocked) throw Error('Not saved'); notes.set(note.id,note); return note; }
  }};
  const context = vm.createContext({window, crypto:webcrypto, TextEncoder, localStorage:{getItem:key => values.get(key) || null,
    setItem:(key,value) => { if (blocked) throw Error('full'); values.set(key,value); }}});
  for (const name of ['contacts-store','worldbook-store','worldbook-import','worldbook-runtime','notebook-store']) {
    vm.runInContext(fs.readFileSync(name+'.js','utf8'),context);
  }
  return {w:window, values, block:() => {blocked = true;}};
}
const entry = (title,content,extra = {}) => ({id:webcrypto.randomUUID(),title,content,enabled:true,mode:'always',keys:[],secondary:[],order:100,scanDepth:2,issues:[],...extra});
function book(w,name,entries,extra = {}) {
  return w.IFWorldbooks.save({name,kind:'world',scope:'global',contactIds:[],enabled:true,entries,...extra});
}

test('scopes isolate contacts and single-companion books reject a second contact selection', () => {
  const {w} = fixture();
  const a = w.IFContactsStore.save({name:'A',prompt:'A core'});
  const b = w.IFContactsStore.save({name:'B',prompt:'B core'});
  const shared = book(w,'Shared',[entry('s','Selected only')],{scope:'selected',contactIds:[a.id]});
  const single = book(w,'Single',[entry('p','A private')],{scope:'single',contactIds:[a.id]});
  assert.match(w.IFWorldbookRuntime.build(a,[]).text,/A private/);
  assert.doesNotMatch(w.IFWorldbookRuntime.build(b,[]).text,/Selected only|A private/);
  assert.throws(() => w.IFContactsStore.save({...b,lorebookIds:[single.id]}),/limited to one/);
  const selected = w.IFContactsStore.save({...b,lorebookIds:[shared.id]});
  assert.match(w.IFWorldbookRuntime.build(selected,[]).text,/Selected only/);
});


test('default Wuxiang controls escape content, keep named values and share action glyphs', () => {
  const {w} = fixture();
  const context = vm.createContext({window:w});
  for (const name of ['contacts-view','action-icons','worldbook-controls','worldbook-view']) vm.runInContext(fs.readFileSync(name+'.js','utf8'),context);
  const controls = w.IFWorldbookControls;
  const menu = controls.dropdown('bookScope','Who can use this?',[['global','Global'],['selected','Local <selected>']],'selected');
  assert.doesNotMatch(menu,/<select[ >]/);
  assert.match(menu,/type="hidden" name="bookScope" value="selected"/);
  assert.match(menu,/role="option" aria-selected="true"/);
  assert.match(menu,/Local &lt;selected&gt;/);
  const chips = controls.keywords('entryKeys','Keywords',['moon','forest & rain']);
  assert.equal((chips.match(/class="worldbook-chip"/g) || []).length,2);
  assert.match(chips,/Remove keyword forest &amp; rain/);
  assert.match(chips,/name="entryKeysDraft"/);
  assert.ok(chips.includes(w.IFActionIcons.render('pencil')));
  const empty = w.IFWorldbookView.wheel([],null);
  assert.ok(empty.includes(w.IFActionIcons.render('pencil')));
  assert.doesNotMatch(empty,/\$\{/);
  w.IFConversationFiles = {markup:() => ''};
  assert.equal((w.IFContactsView.list([]).match(/data-contact-action="global"/g) || []).length,1);
  w.IFContactsStore.saveGlobal('Original global');
  assert.match(w.IFContactsView.global(w.IFContactsStore.global()),/>Original global<\/textarea>/);
});


test('custom interface validates packages, preserves failed source and exposes only prompt data', () => {
  const {w,values,block} = fixture();
  w.IFContactsView = {escape:value => String(value)};
  let dispatch;
  w.IFWorldbookInterfaceFrame = {mount:(container,html,handler) => {dispatch = handler;},unmount:() => {}};
  const context = vm.createContext({window:w,localStorage:{getItem:key => values.get(key) || null,setItem:(key,value) => {if (values.has('blocked')) throw Error('full');values.set(key,value);}},TextEncoder,crypto:webcrypto});
  vm.runInContext(fs.readFileSync('worldbook-interface.js','utf8'),context);
  const api = w.IFWorldbookInterface;
  assert.throws(() => api.stage('{"format":"other"}','interface.json'),/not an IF interface/);
  assert.throws(() => api.validate({name:'Too large',html:'x'.repeat(1048577)}),/under 1 MiB/);
  api.stage('<h1>My own page</h1>','My page.html');
  assert.equal(api.active(),false);
  values.set('blocked','yes');
  assert.throws(() => api.action('use',null),/not saved/);
  assert.match(api.markup(true),/My own page/);
  values.delete('blocked');
  api.action('use',null);
  assert.equal(api.active(),true);
  w.IFContactsStore.save({name:'A',prompt:'identity',avatar:'https://example.invalid/avatar',secret:'not exposed'});
  api.mount({querySelector:() => ({})},() => {},() => {},() => 'export');
  const snapshot = dispatch('read');
  assert.ok(!snapshot.legacy.some(book => book.id === 'legacy-global'));
  assert.ok(w.IFWorldbooks.legacy().some(book => book.id === 'legacy-global'));
  assert.deepEqual(Object.keys(snapshot.companions[0]).sort(),['avatar','id','name']);
  assert.equal(snapshot.companions[0].avatar,'');
  assert.throws(() => dispatch('credentials'),/not available/);
  assert.throws(() => dispatch('saveBook',{name:'Invalid'}),/category/);
  api.action('default',null);
  assert.equal(api.active(),false);
  assert.match(api.markup(true),/My own page/);
});

test('fixed prefix stays stable as keywords change; disabled and unmatched entries are explained', () => {
  const {w} = fixture();
  const profile = w.IFContactsStore.save({name:'Mia',prompt:'Identity'});
  book(w,'World',[entry('Location','Moon garden',{mode:'keywords',keys:['moon'],order:1}),entry('Fixed','Always {{char}}',{order:2}),entry('Off','Never',{enabled:false})]);
  const ordinary = w.IFWorldbookRuntime.build(profile,[{text:'Hello'}]);
  const triggered = w.IFWorldbookRuntime.build(profile,[{text:'MOON'}]);
  assert.equal(ordinary.text,'Identity\n\nAlways Mia');
  assert.ok(triggered.text.startsWith(ordinary.text));
  assert.ok(triggered.text.endsWith('Moon garden'));
  assert.ok(ordinary.entries.some(item => item.state === 'No keyword match'));
  w.IFWorldbookRuntime.sent(profile.id);
  assert.equal(w.IFWorldbookRuntime.latest(profile.id).status,'Sent');
});

test('secondary conditions, whole words, case and scan depth affect matching', () => {
  const {w} = fixture();
  const profile = w.IFContactsStore.save({name:'A'});
  book(w,'Match',[entry('Rule','MATCH',{mode:'keywords',keys:['cat'],secondary:['blue'],logic:3,wholeWords:true,caseSensitive:true,scanDepth:1})]);
  for (const text of ['blue cats','blue CAT','cat red']) assert.doesNotMatch(w.IFWorldbookRuntime.build(profile,[{text}]).text,/MATCH/);
  assert.match(w.IFWorldbookRuntime.build(profile,[{text:'a blue cat'}]).text,/MATCH/);
  assert.doesNotMatch(w.IFWorldbookRuntime.build(profile,[{text:'blue cat'},{text:'other'}]).text,/MATCH/);
});

test('IF imports preserve metadata, create new books, and keep earlier review flags', () => {
  const {w} = fixture();
  const original = {format:'if-worldbooks-v1',books:[{name:'Moon',kind:'world',entries:[entry('Place','Moon',{mode:'keywords',keys:['moon'],issues:['Earlier rule review'],source:{keep:true}})],source:{author:'Fixture'}}]};
  const parsed = w.IFWorldbookImport.parse(original,'moon.json');
  assert.deepEqual(JSON.parse(JSON.stringify(parsed[0].entries[0].source)),{keep:true});
  assert.equal(parsed[0].origin.format,'if');
  const first = w.IFWorldbooks.importBooks(parsed)[0];
  const second = w.IFWorldbooks.importBooks(parsed)[0];
  assert.notEqual(first.id,second.id);
  assert.equal(w.IFWorldbooks.list().length,2);
  w.IFWorldbooks.save({...first,enabled:true});
  const profile = w.IFContactsStore.save({name:'A',lorebookIds:[first.id]});
  assert.equal(w.IFWorldbookRuntime.build(profile,[{text:'moon'}]).text,'');
  assert.equal(w.IFWorldbookRuntime.latest(profile.id).entries[0].state,'Unsupported rules');
  const exported = JSON.parse(w.IFWorldbookImport.exportBook(first));
  assert.deepEqual(exported.books[0].source,{author:'Fixture'});
  const roundtrip = w.IFWorldbookImport.parse(exported);
  assert.equal(roundtrip[0].scope,'selected');
  assert.deepEqual(JSON.parse(JSON.stringify(roundtrip[0].entries[0].source)),{keep:true});
});

test('only IF format is imported; world/character and trigger categories remain available', () => {
  const {w} = fixture();
  const result = w.IFWorldbookImport.parse({format:'if-worldbooks-v1',books:[{name:'Nia',kind:'character',entries:[entry('Personality','Patient')]},
    {name:'Sky',kind:'world',entries:[entry('Night','Silver sky',{mode:'keywords',keys:['stars']})]}]});
  assert.equal(result.length,2);
  assert.equal(result[0].kind,'character');
  assert.equal(result[0].entries[0].mode,'always');
  assert.equal(result[1].kind,'world');
  assert.equal(result[1].entries[0].keys[0],'stars');
  assert.throws(() => w.IFWorldbookImport.parse({entries:{0:{content:'x',key:['star']}}}),/Other app formats/);
  assert.throws(() => w.IFWorldbookImport.parse({spec:'chara_card_v2',data:{name:'Nia',description:'Patient'}}),/Other app formats/);
  assert.throws(() => w.IFWorldbookImport.parse({format:'if-worldbooks-v1',books:[{name:'Invalid',kind:'world',entries:[null]}]}),/Invalid IF/);
  assert.equal(w.IFWorldbookImport.parse({format:'if-worldbooks-v1',books:[]}).length,0);
});

test('failed writes keep previous library and legacy prompt data intact', () => {
  const {w,block,values} = fixture();
  const profile = w.IFContactsStore.save({name:'A',prompt:'Original'});
  w.IFContactsStore.saveGlobal('Original global');
  const saved = book(w,'World',[entry('e','Old')]);
  const previous = values.get('if.worldbooks.v1');
  block();
  assert.throws(() => w.IFWorldbooks.save({...saved,name:'Replacement'}),/not saved/);
  assert.equal(w.IFWorldbooks.get(saved.id).name,'World');
  assert.equal(values.get('if.worldbooks.v1'),previous);
  assert.throws(() => w.IFWorldbooks.saveLegacy('legacy-contact:'+profile.id,'Changed'),/Not saved/);
  assert.equal(w.IFContactsStore.get(profile.id).prompt,'Original');
  assert.throws(() => w.IFWorldbooks.saveLegacy('legacy-global','Changed global'),/Not saved/);
  assert.equal(w.IFContactsStore.global(),'Original global');
});

test('standalone private notes need no companion and never enter companion notebooks', async () => {
  const {w} = fixture();
  const note = await w.IFNotebookStore.add('',{title:'Mine',text:'Private',author:'user'});
  assert.equal(note.profileId,'');
  assert.equal(note.profileName,'');
  const contact = w.IFContactsStore.save({name:'A'});
  assert.equal((await w.IFNotebookStore.userNotes()).length,1);
  assert.equal((await w.IFNotebookStore.list(contact.id)).notes.length,0);
  await assert.rejects(w.IFNotebookStore.add('',{title:'Bad',text:'Bad'}),/unavailable/);
  await assert.rejects(w.IFNotebookStore.read(contact.id,note.id),/outside/);
});

test('starter presets initialize once without linking contacts or replacing existing libraries', () => {
  const {w,values} = fixture();
  const source = JSON.parse(fs.readFileSync('examples/wuxiang-presets.json','utf8'));
  const books = w.IFWorldbookImport.parse(source,'wuxiang-presets.json');
  assert.equal(w.IFWorldbooks.needsDefaults(),true);
  w.IFWorldbooks.initializeDefaults(books);
  assert.equal(w.IFWorldbooks.list().length,6);
  assert.equal(w.IFWorldbooks.list().filter(book => book.kind === 'world').length,2);
  assert.ok(w.IFWorldbooks.list().every(book => book.scope === 'selected' && !book.contactIds.length));
  assert.equal(w.IFWorldbooks.initializeDefaults(books).length,0);
  const order = w.IFWorldbooks.list().map(book => book.id);
  w.IFWorldbooks.save({...w.IFWorldbooks.get(order[0]),enabled:false});
  assert.deepEqual(w.IFWorldbooks.list().map(book => book.id),order);
  const restored = fixture({'if.worldbooks.v1':values.get('if.worldbooks.v1')});
  assert.equal(restored.w.IFWorldbooks.needsDefaults(),false);
  assert.equal(restored.w.IFWorldbooks.list().length,6);
  const empty = fixture({'if.worldbooks.v1':JSON.stringify({version:1,books:[]})});
  assert.equal(empty.w.IFWorldbooks.initializeDefaults(books).length,0);
  assert.equal(empty.w.IFWorldbooks.list().length,0);
  const unreadable = fixture({'if.worldbooks.v1':'invalid'});
  assert.equal(unreadable.w.IFWorldbooks.needsDefaults(),false);
  assert.equal(unreadable.w.IFWorldbooks.initializeDefaults(books).length,0);
  const blocked = fixture();
  blocked.block();
  assert.throws(() => blocked.w.IFWorldbooks.initializeDefaults(books),/Nothing was imported|not saved/);
  assert.equal(blocked.w.IFWorldbooks.list().length,0);
  assert.equal(blocked.w.IFWorldbooks.needsDefaults(),true);
});

test('collapsed worlds and reusable Character cards expose only the two trigger choices', () => {
  const {w} = fixture();
  const context = vm.createContext({window:w});
  for (const name of ['contacts-view','action-icons','worldbook-controls','worldbook-view']) vm.runInContext(fs.readFileSync(name+'.js','utf8'),context);
  w.IFCompanionOrder = {portrait:profile => profile.name};
  const profile = w.IFContactsStore.save({name:'Contact stays in Contacts',prompt:'Original private prompt'});
  const source = JSON.parse(fs.readFileSync('examples/wuxiang-presets.json','utf8'));
  const books = w.IFWorldbookImport.parse(source);
  w.IFWorldbooks.initializeDefaults(books);
  const worlds = w.IFWorldbooks.list().filter(book => book.kind === 'world');
  const wheel = w.IFWorldbookView.wheel(worlds,null);
  assert.equal((wheel.match(/class="worldbook-ray /g) || []).length,2);
  assert.doesNotMatch(wheel,/is-selected|worldbook-form|All worlds/);
  const characters = w.IFWorldbooks.list().filter(book => book.kind === 'character');
  const cards = w.IFWorldbookView.bookList(characters,null);
  assert.equal((cards.match(/role="switch"/g) || []).length,4);
  assert.doesNotMatch(cards,/worldbook-form|Original private prompt|Contact stays in Contacts/);
  const editor = w.IFWorldbookView.editor(characters[0],0);
  assert.equal((editor.match(/class="worldbook-recipients"/g) || []).length,1);
  assert.equal((editor.match(/name="bookScope"/g) || []).length,1);
  assert.doesNotMatch(editor,/<summary>Use with companions/);
  assert.doesNotMatch(editor,/Setting title/);
  assert.equal((editor.match(/name="entryMode"/g) || []).length,2);
  assert.ok(editor.indexOf('data-world-contact="' + profile.id) < editor.indexOf('name="bookName"'));
  assert.doesNotMatch(editor,/name="entryTitle"|name="entryEnabled"|More prompts|Book options|data-world-add-entry|name="entryIndex"/);
  assert.equal((editor.match(/name="entryContent"/g) || []).length,1);
  const worldEditor = w.IFWorldbookView.editor(worlds[0],0);
  assert.equal((worldEditor.match(/class="worldbook-recipients"/g) || []).length,1);
  assert.equal((worldEditor.match(/name="bookScope"/g) || []).length,1);
  assert.doesNotMatch(worldEditor,/<summary>Use with companions/);
  assert.match(worldEditor,/name="entryTitle0"/);
  assert.doesNotMatch(worldEditor,/More prompts|Prompt options|When to use|Secondary keywords|Case sensitive|Whole words|Order ·|Recent messages to scan|name="entryIndex"/);
  assert.doesNotMatch(editor,/Prompt options|When to use|Matching options|Secondary keywords|Case sensitive|Whole words|Order ·|Recent messages to scan/);
  const multiple = w.IFWorldbookView.editor({...worlds[0],entries:[worlds[0].entries[0],entry('时间段2','Second prompt',{mode:'keywords',keys:['rain']})]});
  assert.equal((multiple.match(/class="worldbook-prompt"/g) || []).length,2);
  assert.equal((multiple.match(/class="worldbook-chip-field"/g) || []).length,2);
  for (const index of [0,1]) {
    assert.match(multiple,new RegExp('name="entryContent'+index+'"'));
    assert.match(multiple,new RegExp('name="entryKeys'+index+'"'));
    assert.equal((multiple.match(new RegExp('name="entryMode'+index+'"','g')) || []).length,1);
    assert.match(multiple,new RegExp('role="switch" name="entryMode'+index+'"'));
    assert.match(multiple,new RegExp('role="switch" name="entryEnabled'+index+'"'));
  }
  assert.doesNotMatch(multiple,/Book enabled|Book options|No reply prepared this session/);
  assert.doesNotMatch(multiple,/name="bookEnabled"/);
  assert.equal(w.IFContactsStore.get(profile.id).prompt,'Original private prompt');
});

test('Character accepts one prompt while World keeps multiple stages; old multi-prompt data is not truncated', () => {
  const {w} = fixture();
  const prompts = [entry('Early','EARLY'),entry('Later','LATER',{mode:'keywords',keys:['later']})];
  const world = book(w,'Timeline',prompts);
  assert.equal(world.entries.length,2);
  assert.throws(() => book(w,'Invalid character',prompts,{kind:'character'}),/one prompt/);
  assert.equal(w.IFWorldbooks.list().length,1);
  assert.throws(() => w.IFWorldbookImport.parse({format:'if-worldbooks-v1',books:[{name:'Invalid',kind:'character',entries:prompts}]}),/one prompt/);
  const parsedWorld = w.IFWorldbookImport.parse({format:'if-worldbooks-v1',books:[{name:'Timeline',kind:'world',entries:prompts}]});
  assert.equal(parsedWorld[0].entries.length,2);
  const old = {...world,kind:'character'};
  const restored = fixture({'if.worldbooks.v1':JSON.stringify({version:1,books:[old]})});
  assert.equal(restored.w.IFWorldbooks.get(old.id).entries.length,2);
  assert.equal(JSON.parse(restored.w.IFWorldbookImport.exportBook(restored.w.IFWorldbooks.get(old.id))).books[0].entries[1].content,'LATER');
  assert.throws(() => restored.w.IFWorldbooks.save({...old,name:'Changed'}),/existing data is kept/);
  assert.equal(restored.w.IFWorldbooks.get(old.id).name,'Timeline');
});
