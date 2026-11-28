/* IF's own portable prompt format. Imports never reassign another device's companions. */
(() => {
  const clone = value => JSON.parse(JSON.stringify(value));
  const textList = value => Array.isArray(value) && value.every(item => typeof item === 'string');
  function entryValid(entry) {
    return entry && typeof entry === 'object' && typeof entry.title === 'string' && entry.title.length <= 120
      && typeof entry.content === 'string' && entry.content.length <= 60000 && ['always','keywords'].includes(entry.mode)
      && textList(entry.keys) && (entry.secondary === undefined || textList(entry.secondary))
      && (entry.issues === undefined || textList(entry.issues)) && Number.isFinite(Number(entry.order ?? 100))
      && Number.isFinite(Number(entry.scanDepth ?? 2));
  }
  function parse(value,filename = 'IF library') {
    if (!value || value.format !== 'if-worldbooks-v1' || !Array.isArray(value.books)) {
      throw Error('Choose an IF prompt-library JSON. Other app formats are not imported. You can write or paste your own authorized text.');
    }
    if (value.books.length > 100) throw Error('Import up to 100 prompt books at once.');
    return value.books.map(item => {
      if (!item || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 120 || !['world','character'].includes(item.kind)
        || !Array.isArray(item.entries) || !item.entries.length || item.entries.length > 500 || !item.entries.every(entryValid)) throw Error('Invalid IF prompt book. Nothing was imported.');
      if (item.kind === 'character' && item.entries.length !== 1) throw Error('Each Character preset has one prompt. Split this file into separate presets before importing. Nothing was imported.');
      return {...clone(item),id:undefined,scope:'selected',contactIds:[],origin:{format:'if',filename:String(filename).slice(0,120),previous:item.origin},
        entries:item.entries.map(entry => ({...clone(entry),id:crypto.randomUUID(),secondary:entry.secondary || [],issues:entry.issues || []}))};
    });
  }
  function exportBooks(books) { return JSON.stringify({format:'if-worldbooks-v1',books},null,2); }
  function exportBook(book) { return exportBooks([book]); }
  window.IFWorldbookImport = {parse,exportBook,exportBooks};
})();
