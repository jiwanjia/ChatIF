const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto, generateKeyPairSync, verify} = require('node:crypto');

function fixture(names = ['credential-store','music-store','music-lyrics','music-netease']) {
  const values = new Map(), audios = [], events = new EventTarget();
  let fail = false;
  const window = {addEventListener:events.addEventListener.bind(events), dispatchEvent:events.dispatchEvent.bind(events)};
  class FakeAudio extends EventTarget {
    constructor() { super(); this.paused=true; this.currentTime=0; this.duration=100; this._src=''; audios.push(this); }
    set src(value) { this._src=value; }
    get src() { return this._src; }
    getAttribute() { return this._src; }
    removeAttribute() { this._src=''; }
    load() { this.currentTime=0; }
    async play() { this.paused=false; this.dispatchEvent(new Event('playing')); }
    pause() { this.paused=true; this.dispatchEvent(new Event('pause')); }
  }
  const context = vm.createContext({window, crypto:webcrypto, URL, URLSearchParams, AbortController, DOMException,
    TextEncoder, TextDecoder, Uint8Array, atob, btoa, setTimeout, clearTimeout, CustomEvent, Audio:FakeAudio,
    localStorage:{getItem:key=>values.get(key) || null, setItem(key,value) { if (fail && key === 'if.music.v1') throw Error('quota'); values.set(key,value); }, removeItem:key=>values.delete(key)}});
  for (const name of names) vm.runInContext(fs.readFileSync(name+'.js','utf8'),context);
  return {w:window, values, audios, context, fail:()=>{fail=true;}};
}
const song = {provider:'audius', id:'abc123', title:'Fixture song', artist:'Fixture artist', duration:100, cover:'https://art.test/cover.png'};

test('playlist persistence deduplicates by provider+ID and exports only metadata', () => {
  const {w,values} = fixture();
  w.IFMusicStore.saveConnection('audius',{}, {apiKey:'secret-key'});
  const id = w.IFMusicStore.create('Together');
  w.IFMusicStore.add(id,[{...song,url:'https://audio.test/expiring',apiKey:'never'},song,{...song,provider:'netease'}]);
  const exported = w.IFMusicStore.exportPlaylist(id);
  assert.equal(exported.tracks.length,2);
  assert.doesNotMatch(JSON.stringify(exported),/secret-key|expiring|apiKey/);
  const importedId=w.IFMusicStore.importPlaylist(exported);
  assert.equal(w.IFMusicStore.read().playlists.find(list=>list.id===importedId).tracks.length,2);
  w.IFMusicStore.remove(id,song);
  assert.equal(w.IFMusicStore.exportPlaylist(id).tracks[0].provider,'netease');
  assert.doesNotMatch(values.get('if.music.v1'),/secret-key/);
  for (const invalid of [{...song,id:undefined},{...song,id:'../bad'},{...song,provider:'other'}]) assert.throws(()=>w.IFMusicStore.track(invalid));
});

test('playlists can be renamed and deleted', () => {
  const {w}=fixture();
  const id=w.IFMusicStore.create('Old name');
  w.IFMusicStore.add(id,[song]);
  w.IFMusicStore.rename(id,'New name');
  assert.equal(w.IFMusicStore.read().playlists[0].name,'New name');
  assert.equal(w.IFMusicStore.read().playlists[0].tracks.length,1);
  assert.throws(()=>w.IFMusicStore.rename(id,'   '),/Name your playlist/);
  w.IFMusicStore.destroy(id);
  assert.equal(w.IFMusicStore.read().playlists.length,0);
  assert.throws(()=>w.IFMusicStore.destroy(id),/Choose a playlist/);
});

test('failed metadata save restores credentials and playlist writes remain atomic', () => {
  const {w,values,fail} = fixture();
  w.IFMusicStore.saveConnection('audius',{}, {apiKey:'original'});
  const id=w.IFMusicStore.create('Keep me');
  const before=values.get('if.music.v1');
  fail();
  assert.throws(()=>w.IFMusicStore.saveConnection('audius',{}, {apiKey:'replacement'}),/Previous connection kept/);
  assert.equal(w.IFMusicStore.secret('audius').apiKey,'original');
  assert.throws(()=>w.IFMusicStore.add(id,[song]),/quota/);
  assert.equal(values.get('if.music.v1'),before);
});

test('NetEase account changes invalidate tokens without touching the other provider', () => {
  const {w} = fixture();
  const meta={appId:'one',device:{channel:'fixture'}};
  w.IFMusicStore.saveConnection('netease',meta,{privateKey:'key',accessToken:'old-user',anonymousToken:'old-anon'});
  w.IFMusicStore.setSecret('netease',{accessToken:'user',anonymousToken:'anon',refreshToken:'refresh'});
  w.IFMusicStore.saveConnection('audius',{}, {apiKey:'independent'});
  w.IFMusicStore.saveConnection('netease',{...meta,appId:'two'},w.IFMusicStore.secret('netease'));
  assert.equal(w.IFMusicStore.secret('netease').accessToken,undefined);
  assert.equal(w.IFMusicStore.secret('netease').anonymousToken,undefined);
  assert.equal(w.IFMusicStore.secret('audius').apiKey,'independent');
});

test('LRC supports offsets, repeated stamps and plain/instrumental lyrics without fake progress', () => {
  const {w} = fixture();
  const lrc=w.IFMusicLyrics.parse('[offset:-500]\n[00:01.00][00:02.250]First\n[00:03.50]Second\n[00:05]');
  assert.equal(lrc.lines[0].time,.5);
  assert.deepEqual(Array.from(w.IFMusicLyrics.recent(lrc,2.9)),['First','First']);
  assert.deepEqual(Array.from(w.IFMusicLyrics.recent(lrc,3)),['First','First','Second']);
  assert.equal(w.IFMusicLyrics.parse('','Untimed text').kind,'plain');
  assert.equal(w.IFMusicLyrics.parse('','Not actually lyrics',true).kind,'instrumental');
  assert.equal(w.IFMusicLyrics.parse().kind,'missing');
});

test('NetEase RSA canonicalization and signature match independent Node verification', async () => {
  const {w}=fixture();
  const keys=generateKeyPairSync('rsa',{modulusLength:2048});
  const pem=keys.privateKey.export({format:'pem',type:'pkcs8'});
  const params={timestamp:'123',sign:'ignore',appId:'fixture',empty:'',bizContent:JSON.stringify({keyword:'中文 & song'})};
  const expected='appId=fixture&bizContent={"keyword":"中文 & song"}&timestamp=123';
  assert.equal(w.IFMusicNetEase.canonical(params),expected);
  const signature=await w.IFMusicNetEase.sign(params,pem);
  assert.equal(verify('RSA-SHA256',Buffer.from(expected),keys.publicKey,Buffer.from(signature,'base64')),true);
  await assert.rejects(w.IFMusicNetEase.sign(params,'invalid'),/private key/);
});

test('NetEase anonymous request signature matches every transmitted parameter in the official Java verifier', async () => {
  const {w} = fixture();
  const keys = generateKeyPairSync('rsa',{modulusLength:2048});
  const privateKey = keys.privateKey.export({format:'pem',type:'pkcs8'});
  w.IFMusicStore.saveConnection('netease',{appId:'fixture-app'},{privateKey});
  const devices = [];
  w.IFMusicNetwork = {async request(url,options) {
    const params = new URLSearchParams(options.body);
    const transmitted = [...params.entries()].filter(([key]) => key !== 'sign').sort(([first],[second]) => first < second ? -1 : first > second ? 1 : 0);
    const content = transmitted.map(([key,value]) => `${key}=${value}`).join('&');
    assert.equal(verify('RSA-SHA256',Buffer.from(content),keys.publicKey,Buffer.from(params.get('sign'),'base64')),true,'signature must cover the exact transmitted parameters');
    assert.equal(params.has('accessToken'),false,'anonymous requests must not send an empty token');
    const device = JSON.parse(params.get('device'));
    assert.deepEqual(Object.keys(device),['deviceType','os','appVer','netStatus','channel','model','brand','osVer','clientIp','deviceId']);
    assert.match(device.deviceId,/^[a-f0-9]{32}$/);
    assert.equal(device.deviceType,'openapi');
    assert.equal(device.os,'ncmcli');
    assert.equal(device.channel,'ncmcli');
    assert.equal(device.brand,'ncmcli');
    assert.equal(device.netStatus,'4g');
    assert.equal(device.clientIp,'192.168.0.1');
    devices.push(device);
    return {code:200,data:{accessToken:'fixture-anonymous'}};
  }};
  await w.IFMusicNetEase.request('anonymous',{clientId:'fixture-app'},undefined,'');
  await w.IFMusicNetEase.request('anonymous',{clientId:'fixture-app'},undefined,'');
  assert.equal(devices[0].deviceId,devices[1].deviceId,'the generated installation ID must remain stable');
});

test('NetEase uses the verified public device contract with the real app version, model and stable ID', () => {
  const {w}=fixture();
  w.IFAndroidMusic={device:()=>JSON.stringify({deviceType:'mobile',os:'android',appVer:'0.8.2-test',channel:'if',model:'V Flip',brand:'HONOR',osVer:'15'})};
  const value=JSON.parse(JSON.stringify(w.IFMusicNetEase.device({channel:'stale-channel',deviceId:'ExistingDevice123'})));
  assert.deepEqual(value,{deviceType:'openapi',os:'ncmcli',appVer:'0.8.2',netStatus:'4g',channel:'ncmcli',
    model:'V Flip',brand:'ncmcli',osVer:'8.1.0',clientIp:'192.168.0.1',deviceId:'ExistingDevice123'});
});

test('NetEase falls back to explicit browser metadata when the native bridge cannot describe the device', () => {
  const {w}=fixture();
  w.IFAndroidMusic={device:()=>'{}'};
  const value=JSON.parse(JSON.stringify(w.IFMusicNetEase.device()));
  assert.deepEqual(Object.keys(value),['deviceType','os','appVer','netStatus','channel','model','brand','osVer','clientIp','deviceId']);
  assert.equal(value.deviceType,'openapi');
  assert.equal(value.os,'ncmcli');
  assert.equal(value.appVer,'0.0.0');
  assert.equal(value.model,'browser');
  assert.equal(value.clientIp,'192.168.0.1');
});

test('official NetEase protocol uses POST, encodes values once and handles renewal/preview/authorization', async () => {
  const {w}=fixture();
  const keys=generateKeyPairSync('rsa',{modulusLength:2048});
  const privateKey=keys.privateKey.export({format:'pem',type:'pkcs8'});
  w.IFMusicStore.saveConnection('netease',{appId:'fixture-app',device:{channel:'fixture',deviceId:'fixed'}},{privateKey,appSecret:'fixture-secret'});
  const calls=[];
  let searchCalls=0;
  w.IFMusicNetwork={async request(url,options) {
    const params=new URLSearchParams(options.body); calls.push({url,params});
    assert.deepEqual(JSON.parse(params.get('device')),{deviceType:'openapi',os:'ncmcli',appVer:'0.0.0',netStatus:'4g',
      channel:'ncmcli',model:'browser',brand:'ncmcli',osVer:'8.1.0',clientIp:'192.168.0.1',deviceId:'fixed'});
    assert.equal(verify('RSA-SHA256',Buffer.from(w.IFMusicNetEase.canonical(Object.fromEntries(params))),keys.publicKey,Buffer.from(params.get('sign'),'base64')),true);
    const biz=JSON.parse(params.get('bizContent'));
    if (url.endsWith('/anonymous')) return {code:200,data:{accessToken:'anonymous'}};
    if (url.includes('qrcodekey')) return {code:200,data:{qrCodeUrl:'https://163cn.tv/fixture',uniKey:'qr-key'}};
    if (url.includes('qrcode/get')) return {code:200,data:{status:803,accessToken:{accessToken:'user',refreshToken:'refresh'}}};
    if (url.includes('token/refresh')) { assert.equal(biz.clientSecret,'fixture-secret'); return {code:200,data:{accessToken:'renewed',refreshToken:'renewed-refresh'}}; }
    if (url.includes('search/song')) {
      if (++searchCalls===1) return {code:1406};
      assert.equal(biz.keyword,'中文 & song'); assert.equal(params.get('accessToken'),'renewed');
      return {code:200,data:{records:[{id:'encryptedID',name:'Result',duration:2500,artists:[{name:'Artist'}],coverImgUrl:'http://p1.music.126.net/cover.jpg',visible:true,playFlag:true}]}};
    }
    if (url.includes('song/detail')) return {code:200,data:{playUrl:'http://audio.music.126.net/clip.mp3',freeTrail:{start:0,end:30}}};
    if (url.includes('lyric')) return {code:200,data:{lyric:'[00:01]Fixture',pureMusic:false}};
    return {code:200,data:null};
  }};
  await w.IFMusicNetEase.beginLogin(); await w.IFMusicNetEase.pollLogin('qr-key');
  const found=await w.IFMusicNetEase.search('中文 & song');
  assert.equal(found[0].duration,2.5); assert.match(found[0].cover,/^https:/);
  const stream=await w.IFMusicNetEase.stream(found[0]); assert.equal(stream.trial.end,30);
  assert.equal((await w.IFMusicNetEase.lyrics(found[0])).kind,'synced');
  assert.ok(calls.every(call=>!call.url.includes('accessToken=')));
});

test('Audius normalization and restricted playback, optional lyric fallback', async () => {
  const {w,context}=fixture();
  w.IFMusicStore.saveConnection('audius',{}, {apiKey:'fixture-key'});
  const requests=[];
  w.IFMusicNetwork={async request(url,options) {
    requests.push({url,options});
    if (url.includes('/search')) return {data:[{id:'one',title:'One',user:{name:'Artist'},artwork:{'480x480':'https://art.test/a.png'},is_stream_gated:true},{id:'two',title:'Two',is_streamable:true}]};
    return {data:{id:'two',is_streamable:true}};
  }};
  vm.runInContext(fs.readFileSync('music-providers.js','utf8'),context);
  const songs=await w.IFMusicProviders.search('audius','query');
  assert.equal(songs[0].playable,false);
  await assert.rejects(w.IFMusicProviders.stream(songs[0]),/not available/);
  const stream=await w.IFMusicProviders.stream(songs[1]);
  assert.match(stream.url,/api_key=fixture-key/);
  assert.equal(requests[0].options.headers['x-api-key'],'fixture-key');
});

test('one player keeps latest song and playback snapshots without chat sharing', async () => {
  const {w,context,audios}=fixture();
  let finishOld;
  w.IFMusicProviders={stream:async value=> value.id==='old' ? new Promise(resolve=>{finishOld=resolve;}) : {url:'https://audio.test/'+value.id+'?key=secret'},
    lyrics:async()=>w.IFMusicLyrics.parse('[00:01]First fixture\n[00:03]Second fixture')};
  vm.runInContext(fs.readFileSync('music-player.js','utf8'),context);
  const old=w.IFMusicPlayer.select({...song,id:'old'});
  await w.IFMusicPlayer.select({...song,id:'new'});
  finishOld({url:'https://audio.test/old'}); await old;
  assert.equal(audios.length,1); assert.match(audios[0].src,/new/);
  assert.equal(w.IFMusicPlayer.snapshot().current.id,'new');
  audios[0].currentTime=4;
  const state=w.IFMusicPlayer.snapshot();
  assert.equal(state.position,4);
  assert.deepEqual(Array.from(w.IFMusicLyrics.recent(state.lyrics,state.position)),['First fixture','Second fixture']);
  assert.doesNotMatch(JSON.stringify(state),/audio\.test|secret|apiKey/);
  assert.equal(w.IFMusicPlayer.context,undefined);
  assert.equal(w.IFMusicStore.sharing,undefined);
  await w.IFMusicPlayer.toggle(); assert.equal(w.IFMusicPlayer.snapshot().playing,false);
  await w.IFMusicPlayer.toggle(); assert.equal(w.IFMusicPlayer.snapshot().playing,true);
});

test('NetEase automatically sends complete device JSON and surfaces provider rejection', async () => {
  const {w}=fixture();
  const keys=generateKeyPairSync('rsa',{modulusLength:2048});
  const privateKey=keys.privateKey.export({format:'pem',type:'pkcs8'});
  w.IFMusicStore.saveConnection('netease',{appId:'personal-fixture'},{privateKey});
  let code=200;
  w.IFMusicNetwork={async request(url,options) {
    const params=new URLSearchParams(options.body);
    const device=JSON.parse(params.get('device'));
    assert.deepEqual(Object.keys(device),['deviceType','os','appVer','netStatus','channel','model','brand','osVer','clientIp','deviceId']);
    assert.equal(device.os,'ncmcli');
    assert.doesNotMatch(options.body,/undefined/);
    assert.equal(verify('RSA-SHA256',Buffer.from(w.IFMusicNetEase.canonical(Object.fromEntries(params))),keys.publicKey,Buffer.from(params.get('sign'),'base64')),true);
    return {code,data:url.endsWith('/anonymous') ? {accessToken:'fixture-anon'} : null};
  }};
  assert.equal(await w.IFMusicNetEase.check(),'Connected · Guest access');
  w.IFMusicStore.setSecret('netease',{...w.IFMusicStore.secret('netease'),accessToken:'user-token'});
  code=400;
  await assert.rejects(w.IFMusicNetEase.check(),/NetEase profile check failed \(code 400\)/);
});

test('music forms show persisted credential presence without exposing saved values', () => {
  const {w,context} = fixture();
  w.IFMessagesView = {escapeText:value => String(value)};
  vm.runInContext(fs.readFileSync('music-connections.js','utf8'),context);
  let markup = w.IFMusicConnections.markup();
  assert.match(markup,/data-music-saved="privateKey">Not saved</);
  assert.match(markup,/data-music-saved="appSecret">Not saved · optional</);
  w.IFMusicStore.saveConnection('netease',{appId:'visible-app'},{privateKey:'private-fixture-only',appSecret:'secret-fixture-only'});
  w.IFMusicStore.saveConnection('audius',{}, {apiKey:'audius-fixture-only'});
  markup = w.IFMusicConnections.markup();
  for (const name of ['privateKey','appSecret','apiKey']) {
    assert.ok(markup.includes(`data-music-saved="${name}">Saved on this device`));
  }
  assert.match(markup,/value="visible-app"/);
  assert.doesNotMatch(markup,/private-fixture-only|secret-fixture-only|audius-fixture-only/);
  assert.equal(w.IFMusicStore.secret('netease').privateKey,'private-fixture-only');
  const native = new Map();
  w.IFAndroidCredentials = {get:key => native.get(key) || '', set(key,value) { native.set(key,value); return true; }};
  w.IFMusicStore.saveConnection('netease',{appId:'native-fixture'},{privateKey:'native-private-fixture'});
  markup = w.IFMusicConnections.markup();
  assert.match(markup,/data-music-saved="privateKey">Saved on this device/);
  assert.match(markup,/data-music-saved="appSecret">Not saved · optional/);
  assert.doesNotMatch(markup,/native-private-fixture/);
});

test('music forms hydrate saved inputs and never clear them on save', () => {
  const {w,context,fail} = fixture();
  w.IFMessagesView = {escapeText:value => String(value)};
  vm.runInContext(fs.readFileSync('music-connections.js','utf8'),context);
  w.IFMusicStore.saveConnection('netease',{appId:'fixture-app'},{privateKey:'saved-private',appSecret:'saved-secret'});
  const fields = {appId:{value:'fixture-app'}, privateKey:{value:''}, appSecret:{value:''}};
  const status = {}, summary = {}, listeners = {};
  const nodes = ['privateKey','appSecret'].map(name => ({dataset:{musicSaved:name}}));
  const form = {dataset:{musicConnection:'netease'}, elements:fields, isConnected:true,
    querySelectorAll:selector => selector === '[data-music-saved]' ? nodes : [fields.privateKey,fields.appSecret],
    querySelector:() => status, closest:() => ({querySelector:() => summary})};
  const container = {querySelectorAll:() => [form], addEventListener:(name,listener) => {listeners[name]=listener;}};
  const submit = () => listeners.submit({target:{closest:() => form},preventDefault(){}});
  w.IFMusicConnections.bind(container);
  assert.equal(fields.privateKey.value,'saved-private');
  assert.equal(fields.appSecret.value,'saved-secret');
  fields.appSecret.value='updated-secret';
  submit();
  assert.equal(fields.privateKey.value,'saved-private');
  assert.equal(fields.appSecret.value,'updated-secret');
  assert.equal(status.textContent,'Saved on this device.');
  assert.deepEqual(Object.keys(w.IFMusicStore.read().connections.netease.device),
    ['deviceType','os','appVer','netStatus','channel','model','brand','osVer','clientIp','deviceId']);
  fields.privateKey.value='';
  w.IFMusicConnections.bind(container);
  assert.equal(fields.privateKey.value,'saved-private');
  fail();
  fields.privateKey.value='unsaved-replacement';
  submit();
  assert.equal(fields.privateKey.value,'unsaved-replacement');
  assert.equal(w.IFMusicStore.secret('netease').privateKey,'saved-private');
  assert.match(status.textContent,/Previous connection kept/);
  w.IFMusicConnections.unmount();
});

test('native credential writes must be readable before music settings are saved', () => {
  for (const mode of ['empty','wrong','throws']) {
    const {w,values} = fixture();
    let written = false;
    w.IFAndroidCredentials = {
      get() {
        if (!written) return '';
        if (mode === 'throws') throw Error('sensitive-native-detail');
        return mode === 'wrong' ? 'wrong-value' : '';
      },
      set() { written = true; return true; }
    };
    assert.throws(() => w.IFMusicStore.saveConnection('netease',{appId:'fixture'},{privateKey:'replacement'}), /read|verif/i);
    assert.equal(values.has('if.music.v1'),false);
  }
});

test('native structured reads distinguish unavailable storage from missing credentials', () => {
  const {w,context} = fixture();
  w.IFAndroidCredentials = {read:() => JSON.stringify({status:'unreadable',reason:'AEADBadTagException'})};
  assert.throws(() => w.IFCredentials.get('music','netease'), /storage.*unavailable/i);
  w.IFMessagesView = {escapeText:value => String(value)};
  vm.runInContext(fs.readFileSync('music-connections.js','utf8'),context);
  assert.match(w.IFMusicConnections.markup(), /Storage unavailable/);
  w.IFAndroidCredentials.read = () => JSON.stringify({status:'missing'});
  assert.equal(w.IFCredentials.get('music','netease'),'');
  w.IFAndroidCredentials.read = () => JSON.stringify({status:'ok',value:'fixture-readable'});
  assert.equal(w.IFCredentials.get('music','netease'),'fixture-readable');
});

test('NetEase failures identify the operation, retain service details and redact secrets', async () => {
  const {w} = fixture();
  const keys = generateKeyPairSync('rsa',{modulusLength:2048});
  const privateKey = keys.privateKey.export({format:'pem',type:'pkcs8'});
  const credentials = {privateKey,appSecret:'fixture secret/+',accessToken:'fixture-user-token',refreshToken:'fixture-refresh-token'};
  w.IFMusicStore.saveConnection('netease',{appId:'fixture-app'},credentials);
  w.IFMusicStore.setSecret('netease',{accessToken:credentials.accessToken,refreshToken:credentials.refreshToken});
  w.IFMusicNetwork = {async request(url,options) {
    const params = new URLSearchParams(options.body);
    return {code:1402,message:'Original service reason '+Object.values(credentials).join(' ')+' '+encodeURIComponent(credentials.appSecret)+' '+params.get('sign')};
  }};
  await assert.rejects(w.IFMusicNetEase.request('anonymous',{}),error => {
    assert.match(error.message,/NetEase guest authorization failed \(code 1402\). Request signature rejected. Original service reason/);
    assert.match(error.message,/\[redacted\]/);
    for (const value of Object.values(credentials)) assert.ok(!error.message.includes(value));
    assert.ok(!error.message.includes(encodeURIComponent(credentials.appSecret)));
    assert.ok(error.message.length < 350);
    assert.doesNotMatch(error.message,/permissions and request quota/);
    return true;
  });
  assert.equal(w.IFMusicStore.secret('netease').refreshToken,credentials.refreshToken);
  w.IFMusicNetwork = {async request() { return {code:400}; }};
  await assert.rejects(w.IFMusicNetEase.request('search',{}),/song search failed.*no error details.*credentials are kept/);
  w.IFMusicNetwork = {async request() { return {code:1402}; }};
  await assert.rejects(w.IFMusicNetEase.request('search',{}),/Request signature rejected.*public key matching your saved private key/);
  w.IFMusicNetwork = {async request() { return {code:1402,debugInfo:'Required parameter is missing'}; }};
  await assert.rejects(w.IFMusicNetEase.request('search',{}),/Required parameter is missing/);
});

test('fixed-host network rejects arbitrary URLs and cancels native requests', async () => {
  const {w,context}=fixture(['music-network']);
  let called=false, cancelled=false;
  w.IFAndroidMusic={request(){called=true;},cancel(){cancelled=true;}};
  await assert.rejects(w.IFMusicNetwork.request('https://evil.test/'),/official music/);
  assert.equal(called,false);
  const controller=new AbortController();
  const pending=w.IFMusicNetwork.request('https://api.audius.co/v1/tracks/search',{signal:controller.signal});
  controller.abort();
  await assert.rejects(pending,/stopped/); assert.equal(cancelled,true);
  context.fetch=async()=>({status:200,text:async()=>'<not JSON with private payload>'});
  delete w.IFAndroidMusic;
  await assert.rejects(w.IFMusicNetwork.request('https://lrclib.net/api/get'),/unreadable response/);
});

test('late NetEase responses cannot replace tokens after an account edit', async () => {
  const {w}=fixture();
  const keys=generateKeyPairSync('rsa',{modulusLength:2048});
  const privateKey=keys.privateKey.export({format:'pem',type:'pkcs8'});
  w.IFMusicStore.saveConnection('netease',{appId:'first',device:{channel:'one'}},{privateKey});
  let release,started;
  const ready=new Promise(resolve=>{started=resolve;});
  w.IFMusicNetwork={request:()=>new Promise(resolve=>{release=resolve; started();})};
  const pending=w.IFMusicNetEase.check();
  await ready;
  w.IFMusicStore.saveConnection('netease',{appId:'second',device:{channel:'two'}},{privateKey});
  release({code:200,data:{accessToken:'old-account-token'}});
  await assert.rejects(pending,/connection changed/);
  assert.equal(w.IFMusicStore.secret('netease').anonymousToken,undefined);
});

function builtinPayload(value, key = 'fixture-builtin-mask') {
  const encoder = new TextEncoder();
  const plain = encoder.encode(JSON.stringify(value));
  const mask = encoder.encode(key);
  return {v:1, data:Buffer.from(Uint8Array.from(plain, (byte, index) => byte ^ mask[index % mask.length])).toString('base64'),
    parts:[key.slice(0,7), key.slice(7,14), key.slice(14)]};
}

test('a built-in NetEase connection signs requests without saved personal keys', async () => {
  const {w}=fixture();
  const keys=generateKeyPairSync('rsa',{modulusLength:2048});
  const privateKey=keys.privateKey.export({format:'pem',type:'pkcs8'});
  w.IFNeteaseBuiltin=builtinPayload({appId:'builtin-app',privateKey,appSecret:'builtin-secret'});
  const calls=[];
  w.IFMusicNetwork={async request(url,options) {
    const params=new URLSearchParams(options.body); calls.push({url,params});
    assert.equal(params.get('appId'),'builtin-app');
    assert.equal(verify('RSA-SHA256',Buffer.from(w.IFMusicNetEase.canonical(Object.fromEntries(params))),keys.publicKey,Buffer.from(params.get('sign'),'base64')),true);
    if (url.endsWith('/anonymous')) return {code:200,data:{accessToken:'anonymous'}};
    if (url.includes('search/song')) return {code:200,data:{records:[{id:'builtinID',name:'Builtin',duration:1000,artists:[{name:'A'}],coverImgUrl:'http://p1.music.126.net/c.jpg',visible:true,playFlag:true}]}};
    return {code:200,data:null};
  }};
  let access=w.IFMusicStore.neteaseAccess();
  assert.equal(access.source,'builtin');
  assert.equal(access.builtin,true);
  assert.equal(access.appId,'builtin-app');
  assert.equal(access.appSecret,'builtin-secret');
  assert.equal(w.IFMusicStore.secret('netease').privateKey,undefined);
  const found=await w.IFMusicNetEase.search('fixture');
  assert.equal(found[0].title,'Builtin');
  assert.equal(w.IFMusicStore.secret('netease').anonymousToken,'anonymous');
  assert.equal(w.IFMusicStore.secret('netease').privateKey,undefined);
  assert.ok(calls.filter(call=>call.url.includes('search')).every(call=>call.params.get('accessToken')==='anonymous'));
  w.IFMusicStore.saveConnection('netease',{appId:'personal-app'},{privateKey:'personal-key'});
  access=w.IFMusicStore.neteaseAccess();
  assert.equal(access.source,'saved');
  assert.equal(access.builtin,true);
  assert.equal(access.appId,'personal-app');
  assert.equal(access.privateKey,'personal-key');
});

test('the page loads the built-in credential file before the music store', () => {
  const html=fs.readFileSync('index.html','utf8');
  assert.match(html,/<script src="netease-builtin\.js" defer><\/script>/);
  assert.ok(html.indexOf('netease-builtin.js')<html.indexOf('music-store.js'));
});

function connectionButtons(w, context, provider = 'netease') {
  w.IFMessagesView = {escapeText:String};
  vm.runInContext(fs.readFileSync('music-connections.js','utf8'),context);
  const listeners = {};
  const status = {textContent:''};
  const login = {innerHTML:''};
  const summary = {textContent:''};
  const form = {dataset:{musicConnection:provider}, isConnected:true,
    elements:{appId:{value:''},privateKey:{value:''},appSecret:{value:''},apiKey:{value:''}},
    querySelector:selector => selector === '.music-login' ? login : status,
    querySelectorAll:() => [],
    closest:() => ({querySelector:() => summary})};
  w.IFMusicConnections.bind({querySelectorAll:() => [form],addEventListener:(name,listener) => {listeners[name] = listener;}});
  return {status,login,form,async click(attribute) {
    const button = {hasAttribute:name => name === attribute};
    listeners.click({target:{closest:selector => selector === 'button' ? button : form}});
    await new Promise(resolve => setImmediate(resolve));
  }};
}

test('new users can check and authorize the built-in connection through buttons with empty hidden fields', async () => {
  const {w,context,values} = fixture();
  w.IFNeteaseBuiltin = builtinPayload({appId:'builtin-app',privateKey:'fixture-key',appSecret:'fixture-secret'});
  const calls = [];
  w.IFMusicProviders = {check:async provider => {
    assert.equal(w.IFMusicStore.neteaseAccess().source,'builtin');
    calls.push(provider); return 'Connected';
  }};
  w.IFMusicNetEase.beginLogin = async () => { calls.push('authorize'); return {key:'fixture-login',url:'https://example.test/login'}; };
  w.IFMusicNetEase.pollLogin = async key => { calls.push(key); return 'Authorized'; };
  const ui = connectionButtons(w,context);
  await ui.click('data-music-check');
  assert.equal(ui.status.textContent,'Connected');
  await ui.click('data-music-authorize');
  assert.match(ui.login.innerHTML,/Check authorization/);
  await ui.click('data-music-poll');
  assert.equal(ui.status.textContent,'Authorized');
  assert.deepEqual(calls,['netease','authorize','fixture-login']);
  assert.equal(ui.form.elements.appId.value,'');
  assert.equal(values.get('if.credentials.v1.music.netease'),undefined);
  assert.equal(values.get('if.music.v1'),undefined);
});

test('NetEase button failures preserve saved credentials and report the actual error instead of validating hidden fields', async () => {
  const {w,context,values} = fixture();
  w.IFMusicStore.saveConnection('netease',{appId:'saved-app'},{privateKey:'saved-key',accessToken:'saved-token'});
  const before = Array.from(values.entries());
  w.IFMusicProviders = {check:async () => {
    assert.equal(w.IFMusicStore.neteaseAccess().privateKey,'saved-key');
    throw Error('Fixture service unavailable');
  }};
  const ui = connectionButtons(w,context);
  await ui.click('data-music-check');
  assert.equal(ui.status.textContent,'Fixture service unavailable');
  assert.deepEqual(Array.from(values.entries()),before);
});

test('music forms hide NetEase key inputs even in previews without a built-in connection', () => {
  const {w,context}=fixture();
  w.IFMessagesView={escapeText:value=>String(value)};
  vm.runInContext(fs.readFileSync('music-connections.js','utf8'),context);
  const markup=w.IFMusicConnections.markup();
  assert.match(markup,/<label hidden>App ID/);
  assert.match(markup,/<label hidden>Private key/);
  assert.match(markup,/<label hidden>App secret/);
  assert.match(markup,/<button type="submit" hidden>Save<\/button>/);
  assert.match(markup,/data-music-authorize/);
  assert.match(markup,/this browser preview has no music connection/);
});

test('music forms hide personal key inputs when the build carries a built-in connection', () => {
  const {w,context}=fixture();
  const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
  w.IFNeteaseBuiltin=builtinPayload({appId:'builtin-app',privateKey,appSecret:'builtin-secret'});
  w.IFMessagesView={escapeText:value=>String(value)};
  vm.runInContext(fs.readFileSync('music-connections.js','utf8'),context);
  const markup=w.IFMusicConnections.markup();
  assert.match(markup,/<label hidden>App ID/);
  assert.match(markup,/<label hidden>Private key/);
  assert.match(markup,/<label hidden>App secret/);
  assert.match(markup,/<button type="submit" hidden>Save<\/button>/);
  assert.match(markup,/The NetEase connection is built into this app/);
  assert.match(markup,/data-music-authorize/);
  assert.doesNotMatch(markup,/builtin-app|builtin-secret/);
  assert.doesNotMatch(markup,/Connect your own account/);
  w.IFMusicStore.saveConnection('netease',{appId:'personal-app'},{privateKey:'personal-key'});
  const savedMarkup=w.IFMusicConnections.markup();
  assert.match(savedMarkup,/<label hidden>App ID/);
  assert.match(savedMarkup,/<label hidden>Private key/);
  assert.match(savedMarkup,/<button type="submit" hidden>Save<\/button>/);
});
