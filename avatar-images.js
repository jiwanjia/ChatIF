/* One bounded, centered portrait conversion for Contacts and Our profiles. */
(() => {
  async function read(file) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
      throw Error('Choose a PNG, JPEG or WebP photo under 8 MB.');
    }
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 192;
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      canvas.getContext('2d').drawImage(image, (image.naturalWidth - side) / 2,
        (image.naturalHeight - side) / 2, side, side, 0, 0, 192, 192);
      return canvas.toDataURL('image/jpeg', .88);
    } catch {
      throw Error('This photo could not be opened. Your previous photo is kept.');
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  window.IFAvatarImages = { read };
})();
