const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function homeLayout(ids, saved = null, legacy = null, dockCount = 4) {
  const window = {};
  vm.runInNewContext(fs.readFileSync('app-layout-state.js', 'utf8'), {window});
  return window.IFAppLayoutState.create(ids, saved, legacy, dockCount);
}

test('home drag leaves empty slots, moves across pages and retains exact positions after reopening', () => {
  const ids = ['a','b','c','d','e','f','g','h','i'];
  const layout = homeLayout(ids);
  assert.equal(layout.move('a', 'grid', 10), true);
  assert.equal(layout.snapshot().slots[0], null);
  assert.equal(layout.snapshot().slots[10], 'a');
  const reopened = homeLayout(ids, layout.snapshot());
  assert.equal(reopened.snapshot().slots[10], 'a');
  assert.equal(reopened.snapshot().slots[0], null);
  assert.equal(reopened.move('b','grid',2), true);
  assert.equal(reopened.snapshot().slots[1], 'c');
  assert.equal(reopened.snapshot().slots[2], 'b');
});

test('dragging changes dock size between one and four, with swaps at either limit', () => {
  const layout = homeLayout(['a','b','c','d','e','f']);
  for (const id of ['c','d','e']) assert.equal(layout.move(id,'grid',8+id.charCodeAt(0)),true);
  assert.equal(layout.snapshot().dock.length,1);
  assert.equal(layout.move('f','grid',12),false);
  assert.equal(layout.move('f','grid',0),true);
  assert.equal(layout.snapshot().dock[0],'a');
  for (const id of ['b','c','d']) assert.equal(layout.move(id,'dock',4),true);
  assert.equal(layout.snapshot().dock.length,4);
  assert.equal(layout.move('e','dock',1),true);
  assert.equal(layout.snapshot().dock.length,4);
  const placed=[...layout.snapshot().slots,...layout.snapshot().dock].filter(Boolean);
  assert.equal(new Set(placed).size,6);
});

test('legacy layout migration filters a hidden app and preserves saved dock membership', () => {
  const order=['a','playtogether','b','c','d'];
  const layout=homeLayout(['a','b','c','d'],null,order,2);
  assert.equal(layout.snapshot().dock.join(','),'c,d');
  assert.equal(layout.snapshot().slots.join(','),'a,b');
  assert.equal(layout.move('a','grid',160),false);
});

function load(storage, native) {
  const window = {IFAndroidCredentials: native};
  const context = vm.createContext({window, localStorage: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  }});
  vm.runInContext(fs.readFileSync('credential-store.js', 'utf8'), context);
  return window.IFCredentials;
}

test('credentials survive a new page, remain isolated by kind/profile and can be cleared', () => {
  const storage = new Map();
  const first = load(storage);
  first.set('chat', 'one', ' fixture-chat ');
  first.set('voice', 'one', 'fixture-voice');
  first.set('chat', 'two', 'fixture-two');
  const reopened = load(storage);
  assert.equal(reopened.get('chat', 'one'), 'fixture-chat');
  assert.equal(reopened.get('voice', 'one'), 'fixture-voice');
  assert.equal(reopened.get('chat', 'two'), 'fixture-two');
  reopened.set('chat', 'one', '');
  assert.equal(reopened.get('chat', 'one'), '');
  assert.equal(reopened.get('voice', 'one'), 'fixture-voice');
});

test('Android credentials use the native vault exclusively and fail without replacing saved values', () => {
  const browser = new Map();
  const vault = new Map();
  let writable = true;
  const native = {get: key => vault.get(key) || '', set(key, value) {
    if (!writable) return false;
    vault.set(key, value);
    return true;
  }};
  const store = load(browser, native);
  store.set('chat', 'one', 'old-fixture');
  writable = false;
  assert.throws(() => store.set('chat', 'one', 'new-fixture'), /Could not save/);
  assert.equal(load(browser, native).get('chat', 'one'), 'old-fixture');
  assert.equal(browser.size, 0);
});

test('custom timer durations restore accurately and completion is counted once', () => {
  const storage = new Map();
  let now = 100000;
  const document = {hidden: true, addEventListener() {}};
  function timer() {
    const window = {};
    const context = vm.createContext({window, document, navigator: {}, Date: {now: () => now}, setInterval() {},
      localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)}});
    vm.runInContext(fs.readFileSync('pomodoro.js', 'utf8'), context);
    return window.IFPomodoro;
  }
  const first = timer();
  first.tool({action: 'start', minutes: 3});
  now += 90000;
  assert.equal(first.tool({action: 'status'}).remaining_seconds, 90);
  const restored = timer();
  assert.equal(restored.tool({action: 'status'}).remaining_seconds, 90);
  assert.equal(JSON.parse(storage.get('if.pomodoro.v1')).total, 180000);
  now += 90000;
  assert.equal(restored.tool({action: 'status'}).completed, 1);
  assert.equal(timer().tool({action: 'status'}).completed, 1);
});

test('break timers schedule/cancel the native reminder and persist the pending popup on completion', () => {
  const storage = new Map();
  let now = 1000;
  let scheduled;
  let cancelled = 0;
  const window = {IFAndroidReminder: {schedule: deadline => { scheduled = deadline; }, cancel: () => cancelled++}};
  const context = vm.createContext({window, document: {hidden: true, addEventListener() {}}, navigator: {},
    Date: {now: () => now}, setInterval() {}, localStorage: {
      getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)
    }});
  vm.runInContext(fs.readFileSync('pomodoro.js', 'utf8'), context);
  window.IFPomodoro.tool({action: 'start', mode: 'short', minutes: 1});
  assert.equal(scheduled, 61000);
  now = 61000;
  assert.equal(window.IFPomodoro.tool({action: 'status'}).completed, 0);
  assert.equal(JSON.parse(storage.get('if.pomodoro.v1')).breakReminder, true);
  window.IFPomodoro.tool({action: 'cancel'});
  assert.equal(cancelled, 1);
});

test('selecting a task starts focus with its title, survives reload and does not reset an active timer', () => {
  const storage = new Map([['if.pomodoro.v1', JSON.stringify({mode:'focus', status:'ready',
    durations:{focus:2, short:1, long:1},remaining:120000,deadline:null,completed:0,
    tasks:[{text:'Read a chapter',done:false},{text:'Write a page',done:false},{text:'Already done',done:true}]})]]);
  let now=1000;
  function loadTimer() {
    const window={};
    const context=vm.createContext({window, document:{hidden:true,addEventListener(){}},navigator:{},
      Date:{now:()=>now},setInterval(){},localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}});
    vm.runInContext(fs.readFileSync('pomodoro.js','utf8'),context);
    return window.IFPomodoro;
  }
  let timer=loadTimer();
  assert.equal(timer.focusTask(0).title,'Read a chapter');
  assert.equal(timer.tool({action:'status'}).status,'running');
  now+=10000;
  assert.throws(()=>timer.focusTask(0),/Reset the current/);
  assert.equal(timer.tool({action:'status'}).remaining_seconds,110);
  assert.throws(()=>timer.focusTask(1),/Reset the current/);
  timer=loadTimer();
  assert.equal(timer.tool({action:'status'}).title,'Read a chapter');
  assert.equal(timer.tool({action:'status'}).remaining_seconds,110);
  assert.throws(()=>timer.focusTask(2),/unfinished task/);
  const paused=JSON.parse(storage.get('if.pomodoro.v1'));
  paused.status='paused'; paused.deadline=null; paused.remaining=50000;
  storage.set('if.pomodoro.v1',JSON.stringify(paused));
  timer=loadTimer();
  assert.throws(()=>timer.focusTask(0),/Pause or Resume/);
  assert.equal(timer.tool({action:'status'}).status,'paused');
  assert.equal(timer.tool({action:'status'}).remaining_seconds,50);
  timer.tool({action:'cancel'});
  assert.equal(timer.focusTask(1).title,'Write a page');
  assert.equal(timer.tool({action:'status'}).remaining_seconds,120);
});
