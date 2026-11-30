const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function fixture(legacyZoom = false) {
  const timers = new Map();
  let timerId = 0;
  function element() {
    const listeners = new Map();
    return {
      style:{}, children:[], parentElement:null, zoom:1,
      classList:{add() {}, remove() {}},
      addEventListener(type, callback) {
        listeners.set(type, [...(listeners.get(type) || []), callback]);
      },
      emit(type, details = {}) {
        const event = {target:this, button:0, pointerId:1, clientX:250, clientY:100, preventDefault() {}, ...details};
        for (const callback of listeners.get(type) || []) callback(event);
      },
      append(node) { this.children.push(node); node.parentElement = this; },
      prepend(node) { this.children.unshift(node); node.parentElement = this; },
      remove() {
        if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(node => node !== this);
        this.parentElement = null;
      },
      setAttribute() {}, setPointerCapture() {}, querySelectorAll() { return []; }, closest() { return null; },
      getBoundingClientRect() {
        if (this.style.cssText) return {width:legacyZoom ? 10 : 20};
        return this.bounds || {left:0, top:0, right:300, bottom:400, width:300, height:400};
      }
    };
  }
  const home = element(), viewport = element(), panel = element();
  home.append(viewport);
  const window = element();
  const document = Object.assign(element(), {body:element(), createElement:element});
  const context = {window, document, getComputedStyle:node => ({zoom:node.zoom}),
    performance:{now:() => 0}, matchMedia:() => ({matches:false}),
    setTimeout:callback => { timers.set(++timerId, callback); return timerId; },
    clearTimeout:id => timers.delete(id)};
  vm.runInNewContext(fs.readFileSync('home-paging.js', 'utf8'), context);
  let page = 0;
  const pager = window.IFHomePaging.create({home, viewport, panel,
    getPage:() => page, getCount:() => 2, previewPage:element,
    selectPage:value => { page = value; }, canSwipe:() => true, onSwipe() {}});
  return {pager, home, viewport, panel, getPage:() => page,
    settle() { for (const [id, callback] of [...timers]) { timers.delete(id); callback(); } }};
}

test('old WebView rectangles restore cumulative CSS zoom; modern rectangles remain unchanged', () => {
  for (const legacy of [true, false]) {
    const {pager, home, panel} = fixture(legacy);
    home.zoom = 1.09;
    panel.zoom = 1.2;
    const factor = legacy ? home.zoom * panel.zoom : 1;
    panel.bounds = {left:30 / factor, right:130 / factor, top:40 / factor,
      bottom:90 / factor, width:100 / factor, height:50 / factor};
    const bounds = pager.rect(panel);
    for (const [key, expected] of Object.entries({left:30, right:130, top:40, bottom:90, width:100, height:50})) {
      assert.ok(Math.abs(bounds[key] - expected) < .00001, key);
    }
  }
});

test('swipe follows pointer, survives implicit capture transfer and selects only after settling', () => {
  const view = fixture();
  view.viewport.emit('pointerdown');
  view.home.emit('pointermove', {clientX:140});
  const track = view.viewport.children[0];
  assert.ok(track.style.transform.startsWith('translateX(-36'));
  assert.equal(view.getPage(), 0);
  view.home.emit('lostpointercapture', {target:view.panel});
  view.home.emit('pointermove', {clientX:80});
  view.home.emit('pointerup', {clientX:80});
  assert.equal(view.getPage(), 0);
  view.settle();
  assert.equal(view.getPage(), 1);
  assert.equal(track.children.length, 1);
  assert.equal(track.style.transform, '');
});

test('cancelled swipe rebounds without changing page', () => {
  const view = fixture();
  view.viewport.emit('pointerdown');
  view.home.emit('pointermove', {clientX:60});
  view.home.emit('pointercancel');
  view.settle();
  assert.equal(view.getPage(), 0);
  assert.equal(view.viewport.children[0].style.transform, '');
});
