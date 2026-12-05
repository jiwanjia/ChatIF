/* Device adapter for the shared sticker catalog. Images never enter localStorage. */
(() => {
  let imageRevision = 0;
  const urls = new Map();
  const validId = id => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
  const request = operation => new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(Error('Sticker storage is unavailable.'));
  });
  function open() {
    return window.IFFileStore.open();
  }
  async function read(store, id) {
    const db = await open();
    const table = db.transaction(store).objectStore(store);
    return request(id === undefined ? table.getAll() : table.get(id));
  }
  async function write(metadata, blob) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(blob ? ['catalog', 'images'] : ['catalog'], 'readwrite');
      transaction.oncomplete = () => resolve(metadata);
      transaction.onabort = transaction.onerror = () => reject(Error('Sticker was not saved. Free device storage and retry.'));
      transaction.objectStore('catalog').put(metadata);
      if (blob) transaction.objectStore('images').put({id: metadata.id, blob});
    });
  }
  function text(value, maximum) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > maximum) throw Error(`Use 1–${maximum} characters.`);
    return value.trim();
  }
  function snapshot(item) {
    if (!validId(item?.id)) throw Error('Invalid sticker ID.');
    return {id: item.id, name: text(item.name, 80), description: text(item.description, 500)};
  }
  async function metadata(item) {
    if (!item.fileId || typeof item.name === 'string') return item;
    const file = await window.IFFileStore.get(item.fileId);
    return {...item, name: file.name.slice(0, 80), description: file.description || file.name};
  }
  async function get(id, archived = false) {
    if (!validId(id)) throw Error('Invalid sticker ID.');
    const item = await read('catalog', id);
    if (!item || (!archived && !item.active)) throw Error('Sticker is no longer in this catalog.');
    return snapshot(await metadata(item));
  }
  async function list(query = '', offset = 0) {
    if (typeof query !== 'string' || query.length > 200 || !Number.isInteger(offset) || offset < 0) throw Error('Invalid sticker search.');
    const needle = query.toLocaleLowerCase();
    const entries = await Promise.all((await read('catalog')).filter(item => item.active).map(metadata));
    const all = entries.filter(item => `${item.name}\n${item.description}`.toLocaleLowerCase().includes(needle));
    all.sort((a, b) => a.created - b.created || a.id.localeCompare(b.id));
    return {stickers: all.slice(offset, offset + 50).map(snapshot), next_offset: all.length > offset + 50 ? offset + 50 : null};
  }
  async function add(file, name, description) {
    text(name, 80);
    text(description, 500);
    const item = await window.IFFileStore.add(file);
    return collect(item.id, name, description);
  }
  async function collect(fileId, name, description) {
    name = text(name, 80);
    description = text(description, 500);
    if (!window.IFFileStore.validId(fileId)) throw Error('Invalid file reference.');
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['files', 'catalog'], 'readwrite');
      const files = transaction.objectStore('files');
      const catalog = transaction.objectStore('catalog');
      let saved;
      let failure = 'Sticker was not saved. Free device storage and retry.';
      const fileRequest = files.get(fileId);
      fileRequest.onsuccess = () => {
        const file = fileRequest.result;
        if (!file?.type.startsWith('image/')) {
          failure = 'Choose an image for a sticker.';
          transaction.abort();
          return;
        }
        const entries = catalog.getAll();
        entries.onsuccess = () => {
          const old = entries.result.find(item => item.fileId === fileId && item.active);
          const reference = {id: old?.id || crypto.randomUUID().replaceAll('-', ''), fileId,
            active: true, created: old?.created ?? Date.now()};
          try {
            files.put({...file, name, description});
            catalog.put(reference);
            saved = snapshot({...reference, name, description});
          } catch { transaction.abort(); }
        };
      };
      transaction.oncomplete = () => resolve(saved);
      transaction.onabort = transaction.onerror = () => reject(Error(failure));
    });
  }
  async function edit(id, name, description) {
    await get(id);
    const item = await read('catalog', id);
    if (item.fileId) return collect(item.fileId, name, description);
    await write({...item, name: text(name, 80), description: text(description, 500)});
  }
  async function remove(id) {
    await get(id);
    const item = await read('catalog', id);
    await write({...item, active: false});
  }
  async function file(id) {
    if (!validId(id)) throw Error('Invalid sticker ID.');
    const item = await read('catalog', id);
    if (!item?.fileId) throw Error('Sticker file unavailable on this device.');
    return window.IFFileStore.get(item.fileId);
  }
  async function files(stickers) {
    return Promise.all(stickers.slice(0, 8).map(sticker => file(sticker.id)));
  }
  async function shareHistory(conversationId, signal) {
    const check = () => { if (signal?.aborted) throw Error('Stopped.'); };
    check();
    const store = window.IFContactsStore;
    const contact = store.get(conversationId) || store.getGroup(conversationId);
    if (!contact) throw Error('Conversation unavailable.');
    const receipts = await window.IFFileStore.read('shares');
    const known = new Set(receipts.filter(item => item.conversationId === conversationId).map(item => `${item.messageId}:${item.fileId}`));
    const resolved = new Map();
    for (const message of store.thread(conversationId)) {
      check();
      if (message.from !== 'me' || !message.id || !Number.isFinite(Date.parse(message.createdAt))) continue;
      const missing = [];
      for (const sticker of (message.stickers || []).slice(0, 8)) {
        if (!resolved.has(sticker.id)) resolved.set(sticker.id, await file(sticker.id).catch(() => null));
        check();
        const item = resolved.get(sticker.id);
        if (item && !known.has(`${message.id}:${item.id}`)) missing.push(item);
      }
      if (!missing.length) continue;
      await window.IFFileStore.share(missing, {conversationId, chatName: contact.name, messageId: message.id,
        senderId: 'user', senderName: message.author || window.IFOurProfiles.get('yueyue').name, at: message.createdAt});
      for (const item of missing) known.add(`${message.id}:${item.id}`);
    }
    check();
  }
  function releaseImages() {
    imageRevision++;
    for (const url of urls.values()) URL.revokeObjectURL(url);
    urls.clear();
  }
  async function showImages(container) {
    const revision = imageRevision;
    await Promise.all([...container.querySelectorAll('img[data-sticker-image]')].map(async image => {
      const id = image.dataset.stickerImage;
      try {
        if (!validId(id)) throw Error();
        const item = await read('catalog', id);
        const saved = item?.fileId ? {blob: await window.IFFileStore.blob(item.fileId)} : await read('images', id);
        if (!saved?.blob) throw Error();
        if (revision !== imageRevision || !image.isConnected) return;
        if (!urls.has(id)) urls.set(id, URL.createObjectURL(saved.blob));
        image.src = urls.get(id);
      } catch {
        if (image.isConnected) { image.hidden = true; image.parentElement.classList.add('if-sticker-missing'); }
      }
    }));
  }
  async function modelImage(id) {
    if (!validId(id)) throw Error('Invalid sticker ID.');
    const item = await read('catalog', id);
    const blob = item?.fileId ? await window.IFFileStore.blob(item.fileId) : (await read('images', id))?.blob;
    if (!blob || !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(blob.type) || blob.size > 10 * 1024 * 1024) throw Error('Sticker image unavailable.');
    const url = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(Error('Sticker image unavailable.'));
      reader.readAsDataURL(blob);
    });
    return {url, type: blob.type, data: url.slice(url.indexOf(',') + 1)};
  }
  window.IFStickers = {list, get, add, collect, edit, remove, snapshot, validId, showImages, releaseImages, modelImage, files, shareHistory};
})();
