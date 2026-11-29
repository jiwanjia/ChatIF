const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function fixture() {
  const window={};
  vm.runInNewContext(fs.readFileSync('chat-choices.js','utf8'),{window});
  vm.runInNewContext(fs.readFileSync('builtin-tools.js','utf8'),{window});
  return window;
}
const questions=[{question:'Where?',options:['Home','Outside']},{question:'When?',options:['Now','Later']}];
test('question schemas reject malformed or duplicate options and preserve a bounded answer group',()=>{
  const w=fixture();
  assert.equal(w.IFChatChoices.validate(questions).length,2);
  assert.equal(w.IFChatChoices.answerText(questions,['Home','My own time']),'Where?\nHome\n\nWhen?\nMy own time');
  for(const invalid of [[],[{question:'Q',options:['Same',' Same ']}],[{question:'Q',options:['Only']}],[{question:'Q',options:['A','B'],html:'no'}]])assert.throws(()=>w.IFChatChoices.validate(invalid));
  assert.throws(()=>w.IFChatChoices.answerText(questions,['Only one']),/every question/);
});
test('question tool declares cards once and never invents user answers',async()=>{
  const w=fixture();
  const turn={};
  const schema=w.IFBuiltinTools.definitions.questions.function.parameters;
  w.IFBuiltinTools.validate(schema,{questions},'questions');
  const result=await w.IFBuiltinTools.execute('questions',{questions},turn);
  assert.equal(result.state,'questions_ready');
  assert.deepEqual(JSON.parse(JSON.stringify(turn.questions)),questions);
  assert.equal(turn.answers,undefined);
  await assert.rejects(w.IFBuiltinTools.execute('questions',{questions},turn),/already/);
});

test('question cards survive conversation export/import, participate in duplicate checks and enter context once',()=>{
  const window=fixture();
  const saved=new Map();
  let sequence=0;
  const context=vm.createContext({window,crypto:{randomUUID:()=>String(++sequence)},localStorage:{getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)}});
  for(const file of ['contacts-store.js','conversation-files.js','chat-context.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
  const store=window.IFContactsStore;
  const profile=store.save({name:'Companion'});
  store.append(profile.id,{id:'q',from:'them',text:'',time:'',questions});
  const parsed=window.IFConversationFiles.validate({format:'if-conversations',version:1,conversations:store.exportConversations(profile.id)});
  assert.deepEqual(JSON.parse(JSON.stringify(parsed[0].messages[0].questions)),questions);
  assert.equal(store.importConversations(parsed,[profile.id]).skipped,1);
  parsed[0].messages[0].questions[0].options[0]='Changed';
  assert.throws(()=>store.importConversations(parsed,[profile.id]),/conflicting copy/);
  const projected=window.IFChatContext.resolve(store.thread(profile.id));
  const text=window.IFChatContext.text(projected[0]);
  assert.equal(text.match(/Where\?/g).length,1);
  assert.equal(text.match(/Home/g).length,1);
});
