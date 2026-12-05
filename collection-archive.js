/* Local collection downloads; ZIP stores already-compressed image bytes unchanged. */
(() => {
  const limit = 64 * 1024 * 1024;
  const encoder = new TextEncoder();
  const table = Uint32Array.from({length: 256}, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value >>> 0;
  });
  function crc(bytes) {
    let value = 0xffffffff;
    for (const byte of bytes) value = table[(value ^ byte) & 255] ^ (value >>> 8);
    return (value ^ 0xffffffff) >>> 0;
  }
  function header(size, signature) {
    const bytes = new Uint8Array(size);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, signature, true);
    return {bytes, view};
  }
  async function zip(entries) {
    if (!entries.length || entries.length > 2000) throw Error('Select 1–2,000 photos.');
    const parts = [], directory = [];
    let offset = 0;
    for (const entry of entries) {
      const name = encoder.encode(entry.name);
      const size = entry.blob.size;
      if (offset + size + name.length + 30 > limit) throw Error('Export exceeds 64 MiB. Select fewer photos.');
      const checksum = crc(new Uint8Array(await entry.blob.arrayBuffer()));
      const local = header(30, 0x04034b50);
      local.view.setUint16(4, 20, true);
      local.view.setUint16(6, 0x800, true);
      local.view.setUint16(12, 33, true);
      local.view.setUint32(14, checksum, true);
      local.view.setUint32(18, size, true);
      local.view.setUint32(22, size, true);
      local.view.setUint16(26, name.length, true);
      parts.push(local.bytes, name, entry.blob);
      const central = header(46, 0x02014b50);
      central.view.setUint16(4, 20, true);
      central.view.setUint16(6, 20, true);
      central.view.setUint16(8, 0x800, true);
      central.view.setUint16(14, 33, true);
      central.view.setUint32(16, checksum, true);
      central.view.setUint32(20, size, true);
      central.view.setUint32(24, size, true);
      central.view.setUint16(28, name.length, true);
      central.view.setUint32(42, offset, true);
      directory.push(central.bytes, name);
      offset += 30 + name.length + size;
    }
    const centralSize = directory.reduce((sum, part) => sum + part.length, 0);
    const end = header(22, 0x06054b50);
    end.view.setUint16(8, entries.length, true);
    end.view.setUint16(10, entries.length, true);
    end.view.setUint32(12, centralSize, true);
    end.view.setUint32(16, offset, true);
    const result = new Blob([...parts, ...directory, end.bytes], {type: 'application/zip'});
    if (result.size > limit) throw Error('Export exceeds 64 MiB. Select fewer photos.');
    return result;
  }
  function base64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(Error('Could not read the export. Please retry.'));
      reader.readAsDataURL(blob);
    });
  }
  async function save(blob, name) {
    if (blob.size > limit) throw Error('Export exceeds 64 MiB. Select fewer items.');
    if (window.IFAndroidFiles) {
      if (!window.IFAndroidFiles.exportCollection) throw Error('Update IF to export files. Your saved content is unchanged.');
      const response = window.IFAndroidFiles.exportCollection(await base64(blob), name, blob.type);
      if (response !== 'OK') throw Error(response || 'Could not open the file saver.');
      return 'Choose where to save the file.';
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'Download requested.';
  }
  window.IFCollectionArchive = {zip, base64, save, limit};
})();
