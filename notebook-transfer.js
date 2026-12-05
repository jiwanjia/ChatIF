/* Portable My notes backups; imports add records without replacing local content. */
(() => {
  const store = () => window.IFFileStore;
  const hash = async blob => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), byte => byte.toString(16).padStart(2, '0')).join('');
  const signature = note => {
    const {id, key, ...content} = note;
    return hash(new Blob([JSON.stringify(content)]));
  };
  async function portable(note, assets) {
    let background = '';
    if (note.backgroundFileId) {
      if (!assets.has(note.backgroundFileId)) {
        const file = await store().get(note.backgroundFileId);
        const blob = await store().blob(file.id);
        assets.set(file.id, {key: await hash(blob), name: file.name, type: file.type, blob});
      }
      background = assets.get(note.backgroundFileId).key;
    }
    const category = window.IFCollections.categories().find(item => item.id === (note.categoryId || 'chat'))?.name || 'chat';
    return {id: note.id, title: note.title, text: note.text || '', excerpt: note.excerpt || '', at: note.at,
      updatedAt: note.updatedAt || '', category, background, backgroundInk: note.backgroundInk || 'dark',
      conversationName: note.conversationName || '', profileName: note.profileName || '',
      source: note.source ? {conversationId: note.source.conversationId || '', messageId: note.source.messageId || '',
        messageIds: note.source.messageIds || []} : null, collected: note.collected !== false};
  }
  async function backup(notes) {
    if (!notes.length || notes.length > 2000) throw Error('Choose 1–2,000 notes.');
    const assets = new Map(), records = [], images = [];
    for (const note of notes) {
      const record = await portable(note, assets);
      records.push({...record, key: await signature(record)});
    }
    let bytes = 0;
    const seen = new Set();
    for (const asset of assets.values()) {
      if (seen.has(asset.key)) continue;
      seen.add(asset.key);
      bytes += asset.blob.size;
      if (bytes * 4 / 3 > window.IFCollectionArchive.limit) throw Error('Backup exceeds 64 MiB. Select fewer notes.');
      images.push({key: asset.key, name: asset.name, type: asset.type, data: await window.IFCollectionArchive.base64(asset.blob)});
    }
    const blob = new Blob([JSON.stringify({format: 'if-my-notes', version: 1, notes: records, images})], {type: 'application/json'});
    if (blob.size > window.IFCollectionArchive.limit) throw Error('Backup exceeds 64 MiB. Select fewer notes.');
    return blob;
  }
  function validText(value, length) { return typeof value === 'string' && value.length <= length; }
  function validate(data) {
    if (data?.format !== 'if-my-notes' || data.version !== 1 || !Array.isArray(data.notes) || !data.notes.length
        || data.notes.length > 2000 || !Array.isArray(data.images) || data.images.length > 2000) throw Error('Choose an IF My notes JSON backup.');
    for (const note of data.notes) {
      if (!validText(note.id, 100) || !validText(note.title, 120) || !note.title.trim()
          || !validText(note.text, 8000) || !validText(note.excerpt, 60000) || !(note.text.trim() || note.excerpt.trim())
          || !validText(note.at, 80) || !Number.isFinite(Date.parse(note.at)) || !validText(note.updatedAt, 80)
          || (note.updatedAt && !Number.isFinite(Date.parse(note.updatedAt))) || !validText(note.category, 80) || !note.category.trim()
          || !['light', 'dark'].includes(note.backgroundInk) || !/^(?:[a-f0-9]{64})?$/.test(note.background)
          || !/^[a-f0-9]{64}$/.test(note.key) || !validText(note.conversationName, 180) || !validText(note.profileName, 180)
          || typeof note.collected !== 'boolean') throw Error('Invalid note in backup. Nothing was imported.');
      if (note.source !== null && (!validText(note.source?.conversationId, 180) || !validText(note.source?.messageId, 180)
          || !Array.isArray(note.source?.messageIds) || note.source.messageIds.length > 10000
          || note.source.messageIds.some(id => !validText(id, 180)))) throw Error('Invalid original-message reference.');
    }
    const keys = new Set();
    for (const image of data.images) {
      if (!/^[a-f0-9]{64}$/.test(image.key) || keys.has(image.key) || !validText(image.name, 180) || !image.name.trim()
          || !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(image.type)
          || !validText(image.data, 14 * 1024 * 1024)) throw Error('Invalid background in backup.');
      keys.add(image.key);
    }
    if (data.notes.some(note => note.background && !keys.has(note.background))) throw Error('A note background is missing from the backup.');
  }
  async function decode(image) {
    let binary;
    try { binary = atob(image.data); } catch { throw Error('Invalid background encoding.'); }
    const blob = new Blob([Uint8Array.from(binary, character => character.charCodeAt(0))], {type: image.type});
    if (!blob.size || blob.size > 10 * 1024 * 1024 || await hash(blob) !== image.key) throw Error('Background is damaged or exceeds 10 MiB.');
    const url = URL.createObjectURL(blob);
    try {
      await new Promise((resolve, reject) => {
        const preview = new Image();
        preview.onload = () => preview.naturalWidth * preview.naturalHeight <= 16000000 ? resolve() : reject(Error('Background is too large.'));
        preview.onerror = () => reject(Error('Background could not be opened.'));
        preview.src = url;
      });
    } finally { URL.revokeObjectURL(url); }
    return blob;
  }
  async function write(notes, files, rollback = false) {
    const db = await store().open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['notes', 'files'], 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onabort = transaction.onerror = () => reject(Error('Import was not saved. Please retry.'));
      try {
        for (const [name, records] of [['notes', notes], ['files', files]]) {
          for (const record of records) {
            if (rollback) transaction.objectStore(name).delete(record.id);
            else transaction.objectStore(name).add(record);
          }
        }
      } catch { transaction.abort(); }
    });
  }
  async function restore(file) {
    if (!file || file.size > window.IFCollectionArchive.limit) throw Error('Choose a My notes JSON file up to 64 MiB.');
    let data;
    try { data = JSON.parse(await file.text()); } catch { throw Error('This JSON file could not be read.'); }
    validate(data);
    const existing = await window.IFNotebookStore.userNotes();
    const keys = new Set(existing.map(note => note.importKey).filter(Boolean));
    const localAssets = new Map(), incoming = [];
    for (const note of data.notes) {
      if (await signature(note) !== note.key) throw Error('Note backup is damaged. Nothing was imported.');
      const local = existing.find(item => item.id === note.id);
      if (local) keys.add(await signature(await portable(local, localAssets)));
      if (!keys.has(note.key)) { incoming.push(note); keys.add(note.key); }
    }
    if (!incoming.length) return 0;
    const plan = window.IFCollections.planCategories(incoming.map(note => note.category));
    const needed = new Set(incoming.map(note => note.background).filter(Boolean));
    const files = [], backgrounds = new Map(), hashes = new Map();
    const localFiles = await store().list({images: true});
    for (const image of data.images.filter(image => needed.has(image.key))) {
      const blob = await decode(image);
      let match;
      for (const item of localFiles.filter(item => item.size === blob.size)) {
        if (!hashes.has(item.id)) hashes.set(item.id, await hash(await store().blob(item.id)));
        if (hashes.get(item.id) === image.key) { match = item; break; }
      }
      if (!match) {
        match = {id: crypto.randomUUID().replaceAll('-', ''), name: image.name, description: '', type: image.type,
          size: blob.size, created: new Date().toISOString(), active: true, blob};
        files.push(match);
      }
      backgrounds.set(image.key, match.id);
    }
    const notes = incoming.map(note => ({id: crypto.randomUUID(), author: 'user', title: note.title.trim(), text: note.text,
      excerpt: note.excerpt, kind: note.excerpt ? 'collection' : '', at: note.at, updatedAt: note.updatedAt,
      categoryId: plan.ids.get(note.category.trim()), backgroundFileId: backgrounds.get(note.background) || '', backgroundInk: note.backgroundInk,
      conversationName: note.conversationName, profileName: note.profileName,
      source: note.source ? {conversationId: note.source.conversationId, messageId: note.source.messageId, messageIds: [...note.source.messageIds]} : null,
      collected: note.collected,
      revisions: [], importKey: note.key}));
    await write(notes, files);
    try { window.IFCollections.commitCategories(plan); }
    catch (error) { await write(notes, files, true); throw error; }
    return notes.length;
  }
  window.IFNotebookTransfer = {backup, restore, validate};
})();
