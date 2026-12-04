const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');

function fixture() {
  const loads = [], commands = [];
  const context = vm.createContext({AbortController, CustomEvent,
    Audio: class { constructor() { throw Error('A second browser player must not be created.'); } },
    localStorage: {getItem() { return null; }, setItem() {}}, dispatchEvent() {},
    IFAndroidMusicPlayback: {
      load: value => loads.push(JSON.parse(value)),
      command: (revision, action, seconds) => commands.push({revision, action, seconds})
    },
    IFMusicLyrics: {parse: () => ({lines: []})},
    IFMusicStore: {track: value => ({...value}), identity: value => value.id},
    IFMusicProviders: {stream: async song => ({url: `https://stream.test/${song.id}?key=private`}), lyrics: async () => ({lines: []})}
  });
  context.window = context;
  for (const name of ['music-playback', 'music-player']) {
    vm.runInContext(fs.readFileSync(`${__dirname}/${name}.js`, 'utf8'), context);
  }
  return {context, loads, commands, player: context.IFMusicPlayer, receive: context.IFMusicPlayback.receive};
}
const song = id => ({id, provider: 'audius', title: id, duration: 100});

test('native playback keeps the existing queue and ignores a replaced song’s late state', async () => {
  const {player, loads, commands, receive} = fixture();
  await player.select(song('first'), [song('first'), song('second')]);
  const first = loads.at(-1).revision;
  assert.equal(player.snapshot().playing, false);
  receive({revision: first, type: 'playing', playing: true, position: 3, duration: 100});
  assert.equal(player.snapshot().playing, true);
  assert.equal(player.snapshot().position, 3);
  assert.doesNotMatch(JSON.stringify(player.snapshot()), /stream\.test|private/);
  await player.step(1);
  const second = loads.at(-1).revision;
  assert.ok(second > first);
  receive({revision: first, type: 'ended', playing: false, position: 100, duration: 100});
  receive({revision: first, type: 'error', playing: false});
  assert.equal(player.snapshot().current.id, 'second');
  assert.equal(loads.at(-1).revision, second);
  receive({revision: second, type: 'playing', playing: true, position: 2, duration: 100});
  await player.toggle();
  assert.equal(commands.at(-1).action, 'pause');
  assert.equal(player.snapshot().playing, false);
  player.seek(35);
  assert.equal(commands.at(-1).seconds, 35);
  receive({revision: second, type: 'timeupdate', playing: false, position: 35, duration: 100});
  assert.equal(player.snapshot().position, 35);
});

test('real completion uses the existing repeat mode and explicit Stop clears the stream for refresh', async () => {
  const {player, receive, commands, loads} = fixture();
  await player.select(song('first'));
  const revision = loads.at(-1).revision;
  player.setMode('one');
  receive({revision, type: 'ended', playing: false, position: 100, duration: 100});
  assert.equal(commands.at(-2).action, 'seek');
  assert.equal(commands.at(-2).seconds, 0);
  assert.equal(commands.at(-1).action, 'play');
  const before = loads.length;
  receive({revision, type: 'stopped', playing: false, position: 0, duration: 0});
  await player.toggle();
  assert.ok(loads.length > before);
  assert.ok(loads.at(-1).revision > revision);
  const refreshed = loads.at(-1).revision;
  const count = loads.length;
  receive({revision: refreshed, type: 'error', playing: false, position: 0, duration: 0});
  await player.toggle();
  assert.ok(loads.length > count);
});

test('stopping an unresolved provider lookup cannot later start its native stream', async () => {
  const {context, player, loads, commands} = fixture();
  let finish;
  context.IFMusicProviders.stream = () => new Promise(resolve => { finish = resolve; });
  const selecting = player.select(song('waiting'));
  assert.equal(player.snapshot().loading, true);
  await player.toggle();
  assert.equal(commands.at(-1).action, 'pause');
  finish({url: 'https://stream.test/stale'});
  await selecting;
  assert.equal(loads.some(value => value.url.includes('stale')), false);
  assert.equal(player.snapshot().loading, false);
});
