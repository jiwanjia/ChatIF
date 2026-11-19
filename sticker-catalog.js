/* Device adapter for the shared sticker catalog. Images never enter localStorage. */
(() => {
  let database;
  let imageRevision = 0;
  const urls = new Map();
  const validId = id => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
  const request = operation => new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(Error('Sticker storage is unavailable.'));
  });
  function open() {
    if (!database) database = new Promise((resolve, reject) => {
      const operation = indexedDB.open('if-stickers-v1', 1);
      operation.onupgradeneeded = () => {
        operation.result.createObjectStore('catalog', {keyPath: 'id'});
        operation.result.createObjectStore('images', {keyPath: 'id'});
      };
      operation.onsuccess = () => resolve(operation.result);
      operation.onerror = operation.onblocked = () => { database = null; reject(Error('Sticker storage is unavailable. Close other IF tabs and retry.')); };
    });
    return database;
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
  async function get(id, archived = false) {
    if (!validId(id)) throw Error('Invalid sticker ID.');
    const item = await read('catalog', id);
    if (!item || (!archived && !item.active)) throw Error('Sticker is no longer in this catalog.');
    return snapshot(item);
  }
  async function list(query = '', offset = 0) {
    if (typeof query !== 'string' || query.length > 200 || !Number.isInteger(offset) || offset < 0) throw Error('Invalid sticker search.');
    const needle = query.toLocaleLowerCase();
    const all = (await read('catalog')).filter(item => item.active && `${item.name}\n${item.description}`.toLocaleLowerCase().includes(needle));
    all.sort((a, b) => a.created - b.created || a.id.localeCompare(b.id));
    return {stickers: all.slice(offset, offset + 50).map(snapshot), next_offset: all.length > offset + 50 ? offset + 50 : null};
  }
  async function add(file, name, description) {
    name = text(name, 80);
    description = text(description, 500);
    if (!file || file.size === 0 || file.size > 10 * 1024 * 1024) throw Error('Choose an image up to 10 MiB.');
    const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const ascii = String.fromCharCode(...bytes);
    const type = bytes[0] === 137 && ascii.slice(1, 4) === 'PNG' ? 'image/png'
      : bytes[0] === 255 && bytes[1] === 216 ? 'image/jpeg'
      : ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a') ? 'image/gif'
      : ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP' ? 'image/webp' : '';
    if (!type) throw Error('Choose a PNG, JPEG, WebP or GIF image.');
    const blob = new Blob([file], {type});
    const url = URL.createObjectURL(blob);
    try {
      await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => image.naturalWidth * image.naturalHeight <= 16000000 ? resolve() : reject(Error('Choose an image under 16 megapixels.'));
        image.onerror = () => reject(Error('This image could not be opened.'));
        image.src = url;
      });
    } finally { URL.revokeObjectURL(url); }
    const item = {id: crypto.randomUUID().replaceAll('-', ''), name, description, active: true, created: Date.now()};
    await write(item, blob);
    return snapshot(item);
  }
  async function edit(id, name, description) {
    await get(id);
    const item = await read('catalog', id);
    await write({...item, name: text(name, 80), description: text(description, 500)});
  }
  async function remove(id) {
    await get(id);
    const item = await read('catalog', id);
    await write({...item, active: false});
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
        const saved = await read('images', id);
        if (!saved?.blob) throw Error();
        if (revision !== imageRevision || !image.isConnected) return;
        if (!urls.has(id)) urls.set(id, URL.createObjectURL(saved.blob));
        image.src = urls.get(id);
      } catch {
        if (image.isConnected) { image.hidden = true; image.parentElement.classList.add('if-sticker-missing'); }
      }
    }));
  }
  window.IFStickers = {list, get, add, edit, remove, snapshot, validId, showImages, releaseImages};
})();
