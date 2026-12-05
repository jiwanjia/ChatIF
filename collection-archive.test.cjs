const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

function archive() {
  const window = {};
  vm.runInNewContext(fs.readFileSync('collection-archive.js', 'utf8'), {window, Blob, TextEncoder, Uint8Array, Uint32Array, DataView});
  return window.IFCollectionArchive;
}

test('ZIP accepts UTF-8 names and preserves original image bytes', async () => {
  const blob = new Blob([Uint8Array.from([1, 2, 3, 255])]);
  const zip = await archive().zip([{name: '0001-照片.png', blob}]);
  const bytes = new Uint8Array(await zip.arrayBuffer());
  const view = new DataView(bytes.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint16(6, true), 0x800);
  const length = view.getUint16(26, true);
  assert.equal(new TextDecoder().decode(bytes.slice(30, 30 + length)), '0001-照片.png');
  assert.deepEqual([...bytes.slice(30 + length, 34 + length)], [1, 2, 3, 255]);
});

test('ZIP rejects an empty selection or an oversized original before reading bytes', async () => {
  const api = archive();
  await assert.rejects(api.zip([]), /Select/);
  await assert.rejects(api.zip([{name:'large.jpg', blob:{size: api.limit, arrayBuffer(){throw Error('Must not read');}}}]), /64 MiB/);
});

test('notes backup validation refuses malformed content before import', () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync('notebook-transfer.js', 'utf8'), {window});
  assert.throws(() => window.IFNotebookTransfer.validate({format:'if-my-notes', version:1, notes:[{title:'Invalid'}], images:[]}), /Invalid note/);
  assert.throws(() => window.IFNotebookTransfer.validate({format:'if-conversations', version:1, notes:[], images:[]}), /My notes JSON/);
});
