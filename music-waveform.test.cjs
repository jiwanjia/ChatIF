const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function audioBuffer(amplitudes, oppositeChannel = false) {
  const data = Float32Array.from(amplitudes.flatMap(value => Array(64).fill(value)));
  return {length:data.length, duration:12, numberOfChannels:oppositeChannel ? 2 : 1,
    getChannelData:index => index ? data.map(value => -value) : data};
}

function fixture() {
  const window = {dispatchEvent() {}};
  const decoded = [];
  const requests = [];
  class Decoder {
    async decodeAudioData(bytes) { decoded.push(bytes); return window.decode(bytes); }
  }
  window.OfflineAudioContext = Decoder;
  window.decode = () => audioBuffer(Array(48).fill(.5));
  window.fetch = async () => new Response(new Uint8Array([1, 2, 3]));
  const context = vm.createContext({window, CustomEvent, AbortController, DOMException, Uint8Array,
    setTimeout, clearTimeout, fetch:(url,options) => { requests.push({url,options}); return window.fetch(url,options); }});
  vm.runInContext(fs.readFileSync('music-waveform.js','utf8'), context);
  return {w:window, waveform:window.IFMusicWaveform, decoded, requests};
}

test('whole-song RMS preserves order, silence, stereo energy and relative loudness', () => {
  const {waveform} = fixture();
  const source = audioBuffer([...Array(16).fill(0), ...Array(16).fill(.1), ...Array(16).fill(.8)], true);
  const levels = waveform.levelsFromAudio(source);
  assert.equal(levels.length,48);
  assert.equal(levels[0],0);
  assert.ok(Math.abs(levels[20] - .125) < .00001);
  assert.equal(levels[47],1);
  assert.ok(waveform.levelsFromAudio(audioBuffer(Array(48).fill(0))).every(value => value === 0));
});

test('CORS audio decoding exposes only compact immutable amplitudes, never the source or bytes', async () => {
  const {waveform,requests,decoded} = fixture();
  await waveform.load('https://audio.test/song?token=private');
  assert.equal(waveform.snapshot().status,'ready');
  assert.equal(decoded.length,1);
  assert.equal(waveform.snapshot().levels.length,48);
  assert.ok(Object.isFrozen(waveform.snapshot().levels));
  assert.equal(requests[0].options.credentials,'omit');
  assert.equal(requests[0].options.mode,'cors');
  assert.doesNotMatch(JSON.stringify(waveform.snapshot()),/audio\.test|token|private|Uint8Array/);
});

test('old decoding cannot replace a new song or resurrect a cleared waveform', async () => {
  const {w,waveform} = fixture();
  let complete;
  w.decode = () => new Promise(resolve => { complete = resolve; });
  const old = waveform.load('https://audio.test/old');
  while (!complete) await new Promise(resolve => setImmediate(resolve));
  w.decode = () => audioBuffer(Array(48).fill(0));
  await waveform.load('https://audio.test/new');
  complete(audioBuffer(Array(48).fill(.8)));
  await old;
  assert.ok(waveform.snapshot().levels.every(value => value === 0));
  waveform.clear();
  assert.equal(waveform.snapshot().levels,null);
  assert.equal(waveform.snapshot().status,'empty');
});

test('unsupported decoding, denied reads and oversized/long audio fail without escaping to playback', async () => {
  const {w,waveform,decoded,requests} = fixture();
  await waveform.load('https://audio.test/long', {duration:901});
  assert.equal(requests.length,0);
  w.fetch = async () => { throw TypeError('CORS blocked'); };
  await waveform.load('https://audio.test/denied');
  assert.equal(waveform.snapshot().status,'unavailable');
  w.fetch = async () => new Response(new Uint8Array([1]), {headers:{'content-length':String(33*1024*1024)}});
  await waveform.load('https://audio.test/large');
  assert.equal(decoded.length,0);
  delete w.OfflineAudioContext;
  await waveform.load('https://audio.test/unsupported');
  assert.equal(waveform.snapshot().levels,null);
});

test('a stopped source during decoding cannot publish a waveform', async () => {
  const {w,waveform} = fixture();
  let complete;
  w.decode = () => new Promise(resolve => { complete = resolve; });
  const controller = new AbortController();
  const task = waveform.load('https://audio.test/stopped',{signal:controller.signal});
  while (!complete) await new Promise(resolve => setImmediate(resolve));
  controller.abort();
  complete(audioBuffer(Array(48).fill(.8)));
  await task;
  assert.equal(waveform.snapshot().status,'unavailable');
  assert.equal(waveform.snapshot().levels,null);
});
