/* One device-local file entity with separate, immutable chat share records. */
(() => {
  let database;
  const validId = id => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
  const newId = () => crypto.randomUUID().replaceAll('-', '');
  const request = operation => new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(Error('File storage could not be read.'));
  });
  function open() {
    if (!database) database = new Promise((resolve, reject) => {
      const operation = indexedDB.open('if-stickers-v1', 3);
      operation.onupgradeneeded = () => {
        const db = operation.result;
        for (const name of ['catalog', 'images', 'files', 'shares', 'notes']) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, {keyPath: 'id'});
        }
        // Link the previous sticker-only images without copying their blobs or IDs.
        const transaction = operation.transaction;
        const cursor = transaction.objectStore('catalog').openCursor();
        cursor.onsuccess = () => {
          const entry = cursor.result;
          if (!entry) return;
          const sticker = entry.value;
          if (!sticker.fileId) {
            const image = transaction.objectStore('images').get(sticker.id);
            image.onsuccess = () => {
              if (image.result?.blob) {
                const at = Number.isFinite(sticker.created) ? new Date(sticker.created).toISOString() : undefined;
                transaction.objectStore('files').put({id: sticker.id, name: sticker.name, description: sticker.description,
                  type: image.result.blob.type, size: image.result.blob.size, active: sticker.active,
                  created: at || '1970-01-01T00:00:00.000Z', legacyImageId: sticker.id,
                  source: {senderName: 'Legacy stickers', ...(at ? {at} : {})}});
                transaction.objectStore('catalog').put({...sticker, fileId: sticker.id});
              }
            };
          }
          entry.continue();
        };
      };
      operation.onsuccess = () => {
        operation.result.onversionchange = () => { operation.result.close(); database = null; };
        resolve(operation.result);
      };
      operation.onerror = operation.onblocked = () => {
        database = null;
        reject(Error('Close other IF tabs and retry opening file storage.'));
      };
    });
    return database;
  }
  async function read(table, id) {
    const db = await open();
    const store = db.transaction(table).objectStore(table);
    return request(id === undefined ? store.getAll() : store.get(id));
  }
  async function put(table, value) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(table, 'readwrite');
      transaction.objectStore(table).put(value);
      transaction.oncomplete = () => resolve(value);
      transaction.onerror = transaction.onabort = () => reject(Error('Not saved. Free device storage and retry.'));
    });
  }
  function metadata(item) {
    const {blob, ...result} = item;
    return result;
  }
  function snapshot(item) {
    if (!validId(item?.id) || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 180
        || !['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'text/plain', 'text/html', 'audio/wav', 'audio/mpeg', 'audio/ogg'].includes(item.type)
        || !Number.isInteger(item.size) || item.size < 1 || item.size > 10 * 1024 * 1024) throw Error('Invalid file reference.');
    const source = {};
    if (item.source) {
      for (const key of ['conversationId', 'chatName', 'senderId', 'senderName', 'messageId', 'at']) {
        if (item.source[key] === undefined) continue;
        if (typeof item.source[key] !== 'string' || item.source[key].length > 180) throw Error('Invalid file source.');
        source[key] = item.source[key];
      }
      if (source.at && !Number.isFinite(Date.parse(source.at))) throw Error('Invalid file date.');
    }
    return {id: item.id, name: item.name, type: item.type, size: item.size, source: item.source ? source : null,
      ...(typeof item.transcript === 'string' ? {transcript:item.transcript.slice(0,2000)} : {})};
  }
  function sourceLabel(source) {
    if (!source) return 'Imported on this device';
    const when = source.at ? new Date(source.at).toLocaleString() : 'Date unknown';
    return [source.chatName, source.senderName, when].filter(Boolean).join(' · ');
  }
  async function add(file, source = null) {
    if (!file || !file.size || file.size > 10 * 1024 * 1024) throw Error('Choose a file up to 10 MiB.');
    const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const ascii = String.fromCharCode(...bytes);
    const type = bytes[0] === 137 && ascii.slice(1, 4) === 'PNG' ? 'image/png'
      : bytes[0] === 255 && bytes[1] === 216 ? 'image/jpeg'
      : ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a') ? 'image/gif'
      : ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP' ? 'image/webp' : '';
    const html = /\.html?$/i.test(file.name || '');
    const textFile = html || /\.(txt|md)$/i.test(file.name || '');
    if (!type && !textFile) throw Error('Choose PNG, JPEG, WebP, GIF, TXT, MD or HTML.');
    if (!type && file.size > 1024 * 1024) throw Error('Choose a TXT or MD file up to 1 MiB.');
    if (type) {
      const url = URL.createObjectURL(file);
      try {
        await new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => image.naturalWidth * image.naturalHeight <= 16000000 ? resolve() : reject(Error('Choose an image under 16 megapixels.'));
          image.onerror = () => reject(Error('This image could not be opened.'));
          image.src = url;
        });
      } finally { URL.revokeObjectURL(url); }
    } else {
      const content = new TextDecoder('utf-8', {fatal: true}).decode(await file.arrayBuffer());
      if (content.includes('\0')) throw Error('Choose a UTF-8 text file.');
    }
    const created = new Date().toISOString();
    const item = {id: newId(), name: String(file.name || 'Image').slice(0, 180), description: '',
      type: type || (html ? 'text/html' : 'text/plain'), size: file.size, created,
      source: source || {senderName: 'On this device', at: created}, active: true, blob: new Blob([file], {type: type || (html ? 'text/html' : 'text/plain')})};
    await put('files', item);
    return metadata(item);
  }
  async function get(id) {
    if (!validId(id)) throw Error('Invalid file reference.');
    const item = await read('files', id);
    if (!item) throw Error('File unavailable on this device.');
    return metadata(item);
  }
  async function addVoice(blob, source) {
    if (blob?.type !== 'audio/wav' || blob.size <= 44 || blob.size > 8 * 1024 * 1024) throw Error('Record a voice message under 60 seconds.');
    const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    if (String.fromCharCode(...header.slice(0, 4)) !== 'RIFF' || String.fromCharCode(...header.slice(8, 12)) !== 'WAVE') throw Error('Invalid voice recording.');
    const item = {id: newId(), name: `Voice ${new Date().toISOString().replace(/[:.]/g, '-')}.wav`,
      type: 'audio/wav', size: blob.size, created: new Date().toISOString(), source, active: true, description: '', blob};
    await put('files', item);
    return metadata(item);
  }
  async function blob(id) {
    await get(id);
    const item = await read('files', id);
    if (item.blob) return item.blob;
    const legacy = item.legacyImageId ? await read('images', item.legacyImageId) : null;
    if (!legacy?.blob) throw Error('File image unavailable on this device.');
    return legacy.blob;
  }
  async function list({conversationId, query = '', images = false} = {}) {
    let all = (await read('files')).filter(item => item.active);
    const shares = conversationId ? (await read('shares')).filter(item => item.conversationId === conversationId) : [];
    if (conversationId) all = all.filter(item => shares.some(share => share.fileId === item.id));
    const needle = query.toLocaleLowerCase();
    return all.filter(item => (!images || item.type.startsWith('image/'))
      && `${item.name}\n${item.description}\n${sourceLabel(item.source)}`.toLocaleLowerCase().includes(needle))
      .sort((a, b) => b.created.localeCompare(a.created)).map(metadata);
  }
  async function addSpeech(blob, source, text) {
    if (!['audio/wav', 'audio/mpeg', 'audio/ogg'].includes(blob?.type) || !blob.size || blob.size > 10 * 1024 * 1024) throw Error('Voice service must return WAV, MP3 or Ogg up to 10 MiB.');
    const extension = {'audio/wav': 'wav', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg'}[blob.type];
    const item = {id: newId(), name: `Voice message.${extension}`, type: blob.type, size: blob.size,
      created: new Date().toISOString(), source, active: true, description: String(text).slice(0, 500), transcript:String(text).slice(0,2000), blob};
    await put('files', item);
    return metadata(item);
  }
  async function share(files, source) {
    if (!source?.conversationId || !source.messageId || !source.at) throw Error('Missing chat source.');
    const db = await open();
    await Promise.all(files.map(item => get(item.id)));
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('shares', 'readwrite');
      for (const file of files) transaction.objectStore('shares').put({
        ...source, id: `${source.conversationId}:${source.messageId}:${file.id}`, fileId: file.id,
      });
      transaction.oncomplete = () => resolve();
      transaction.onerror = transaction.onabort = () => reject(Error('File sharing was not saved. Retry before sending.'));
    });
  }
  async function allowed(id, conversationId) {
    if (!conversationId || !(await read('shares')).some(item => item.fileId === id && item.conversationId === conversationId)) throw Error('This file was not shared in this conversation.');
    return get(id);
  }
  async function readText(id, conversationId, offset = 0) {
    const item = await allowed(id, conversationId);
    if (!['text/plain','text/html'].includes(item.type)) throw Error('Binary file contents are not available to this tool. Read the name and description.');
    if (!Number.isInteger(offset) || offset < 0) throw Error('Invalid text offset.');
    const text = await (await blob(id)).text();
    return {file: item, text: text.slice(offset, offset + 12000), next_offset: text.length > offset + 12000 ? offset + 12000 : null};
  }
  async function remove(id) {
    return removeMany([id]);
  }
  async function removeMany(ids) {
    if (!Array.isArray(ids) || !ids.length || ids.some(id => !validId(id))) throw Error('Choose files to delete.');
    const selected = new Set(ids);
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['files','images','catalog'], 'readwrite');
      const files = transaction.objectStore('files');
      for (const id of selected) {
        const file = files.get(id);
        file.onsuccess = () => {
          if (!file.result) { transaction.abort(); return; }
          files.delete(id);
          if (file.result.legacyImageId) transaction.objectStore('images').delete(file.result.legacyImageId);
        };
      }
      const cursor = transaction.objectStore('catalog').openCursor();
      cursor.onsuccess = () => {
        const entry = cursor.result;
        if (!entry) return;
        if (selected.has(entry.value.fileId || entry.value.id)) entry.update({...entry.value, active:false});
        entry.continue();
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = transaction.onabort = () => reject(Error('File was not deleted. Retry after closing other previews.'));
    });
  }
  async function edit(id, name, description) {
    await get(id);
    if (typeof name !== 'string' || !name.trim() || name.length > 180 || typeof description !== 'string' || description.length > 500) throw Error('Use a name up to 180 and description up to 500 characters.');
    return put('files', {...await read('files', id), name: name.trim(), description});
  }
  window.IFFileStore = {open, read, put, add, addVoice, addSpeech, get, blob, list, share, allowed, readText, edit, remove, removeMany, sourceLabel, validId, snapshot};
})();
