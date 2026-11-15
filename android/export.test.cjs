const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function exportFixture(native) {
  let clickExport;
  const status = {};
  const result = {};
  const button = { addEventListener: (_, callback) => { clickExport = callback; } };
  const panel = { querySelector: selector => ({
    '.conversation-file-status': status, '[data-conversation-export]': button
  })[selector] || null };
  const messages = [{ from: 'me', text: 'Hello 🌸', time: '12:00' }];
  const window = { IFContactsStore: { exportConversations: id => {
    assert.equal(id, 'chosen-contact');
    return [{ name: 'Friend', messages }];
  } } };
  if (native) window.IFAndroidFiles = { exportConversation: json => { result.json = json; } };
  const runtime = vm.createContext({ window, Blob, URL: {
    createObjectURL: blob => { result.blob = blob; return 'blob:fixture'; },
    revokeObjectURL: url => { result.revoked = url; }
  }, document: {
    createElement: () => ({ click() { result.download = this.download; }, remove() {} }),
    body: { append() {} }
  }, setTimeout: callback => callback() });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../conversation-files.js'), 'utf8'), runtime);
  window.IFConversationFiles.bind(panel, { id: 'chosen-contact' }, () => {});
  clickExport();
  return { result, status };
}

test('Android export passes portable JSON to the system save bridge without a blob download', () => {
  const { result, status } = exportFixture(true);
  assert.equal(JSON.parse(result.json).conversations[0].messages[0].text, 'Hello 🌸');
  assert.equal(JSON.parse(result.json).format, 'if-conversations');
  assert.equal(result.blob, undefined);
  assert.match(status.textContent, /Choose where/);
});

test('browser export keeps its existing blob download and releases the URL', () => {
  const { result, status } = exportFixture(false);
  assert.equal(result.json, undefined);
  assert.ok(result.blob instanceof Blob);
  assert.match(result.download, /^if-conversations-.*\.json$/);
  assert.equal(result.revoked, 'blob:fixture');
  assert.match(status.textContent, /download requested/);
});
