const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function fixture(fetch) {
  const window={};
  vm.runInNewContext(fs.readFileSync('share-import.js','utf8'),{window,fetch,URL,Blob,AbortSignal,TextDecoder,Uint8Array,atob,setTimeout,clearTimeout});
  return window;
}
const payload=()=>({code:0,data:{biz_code:0,biz_data:{title:'Sample',messages:[
  {message_id:1,role:'USER',status:'FINISHED',inserted_at:1000,fragments:[{type:'REQUEST',content:'Hello\nWorld'}]},
  {message_id:2,parent_id:1,role:'ASSISTANT',status:'FINISHED',inserted_at:1001,fragments:[{type:'THINK',content:'Thinking'},{type:'RESPONSE',content:'Reply'},{type:'TOOL_SEARCH',results:[]}]}
]}}});
test('only official share URLs or bounded IDs reach the fixed anonymous endpoint',async()=>{
  let requested;
  const w=fixture(async(url,options)=>{requested={url,options};return new Response(JSON.stringify(payload()));});
  for(const bad of ['https://evil.test/share/abcdef','http://chat.deepseek.com/share/abcdef','https://user:pass@chat.deepseek.com/share/abcdef','https://chat.deepseek.com/share/abcdef/extra'])assert.throws(()=>w.IFShareImport.shareId(bad));
  const result=await w.IFShareImport.read('https://chat.deepseek.com/share/abcdef');
  assert.equal(requested.url,'https://chat.deepseek.com/api/v0/share/content?share_id=abcdef');
  assert.equal(requested.options.credentials,'omit');
  assert.equal(requested.options.redirect,'error');
  assert.equal(result.data.conversations[0].messages[0].text,'Hello\nWorld');
  assert.equal(result.data.conversations[0].messages[1].thinking,'Thinking');
  assert.match(result.notices.join(' '),/not restored/);
  assert.equal(result.data.conversations[0].messages[1].id,'deepseek:abcdef:2');
});
test('business errors, partial messages and non-JSON responses fail without a conversation',async()=>{
  const w=fixture();
  const value=payload();value.data.biz_code=1;
  assert.throws(()=>w.IFShareImport.normalize(value,'abcdef'),/unavailable/);
  const partial=payload();partial.data.biz_data.messages[1].incomplete_message=true;
  assert.throws(()=>w.IFShareImport.normalize(partial,'abcdef'),/unfinished/);
  await assert.rejects(fixture(async()=>new Response('blocked',{status:202})).IFShareImport.read('abcdef'),/HTTP 202/);
  await assert.rejects(fixture(async()=>new Response('<html>blocked</html>')).IFShareImport.read('abcdef'),/readable/);
});
test('native bridge sends only the share ID and resolves UTF-8 JSON through its bounded callback',async()=>{
  const w=fixture(()=>{throw Error('No browser request');});
  const value=payload();value.data.biz_data.messages[0].fragments[0].content='月月';
  w.IFAndroidShareImport={read(request,id){
    assert.equal(id,'abcdef');
    const result=Buffer.from(JSON.stringify({body:JSON.stringify(value)})).toString('base64');
    w.IFShareImportResult(request,result);
  }};
  const result=await w.IFShareImport.read('abcdef');
  assert.equal(result.data.conversations[0].messages[0].text,'月月');
});
