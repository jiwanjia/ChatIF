const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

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
