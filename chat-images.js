/* Only the triggering user message contributes images to this request. */
(() => {
  async function prepare(history, messageId) {
    if (!messageId) return null;
    const index = history.findIndex(message => message.id === messageId);
    const message = history[index];
    const photos = (message?.files || []).filter(file => file.type.startsWith('image/'));
    if (message?.from !== 'me' || (!message.stickers?.length && !photos.length)) return null;
    const images = [];
    const descriptions = [];
    for (const sticker of (message.stickers || []).slice(0, 8)) {
      descriptions.push(`${sticker.name}: ${sticker.description}`);
      try { images.push(await window.IFStickers.modelImage(sticker.id)); }
      catch { /* Missing local images are represented honestly in the text-only request. */ }
    }
    for (const photo of photos.slice(0, 8)) {
      descriptions.push(photo.name);
      try {
        const blob = await window.IFFileStore.blob(photo.id);
        const url = await new Promise((resolve,reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(Error('Photo unavailable.'));
          reader.readAsDataURL(blob);
        });
        images.push({url,type:blob.type,data:url.slice(url.indexOf(',')+1)});
      } catch { /* Missing local photo uses the same honest fallback. */ }
    }
    return {index, images, description: descriptions.join('\n'), missing: images.length !== (message.stickers?.length || 0) + photos.length};
  }
  function content(text, provider, images) {
    if (!text && images.length) text = 'Photo attached.';
    if (provider === 'compatible') return [{type: 'text', text}, ...images.map(image => ({type: 'image_url', image_url: {url: image.url}}))];
    if (provider === 'anthropic') return [{type: 'text', text}, ...images.map(image => ({type: 'image', source: {type: 'base64', media_type: image.type, data: image.data}}))];
    return [{text}, ...images.map(image => ({inlineData: {mimeType: image.type, data: image.data}}))];
  }
  function apply(request, provider, selected, textOnly = false) {
    if (!selected) return;
    const message = provider === 'gemini' ? request.body.contents[selected.position] : request.body.messages[selected.position];
    const original = selected.text;
    const images = textOnly ? [] : selected.images;
    const unavailable = textOnly || selected.missing;
    const text = unavailable ? `${original}\n\nCurrent image attachment — name and description supplied by the user:\n${selected.description}\n${textOnly ? 'Image pixels are unavailable: this API rejected image input.' : 'Some image pixels are unavailable on this device.'}` : original;
    if (provider === 'gemini') message.parts = content(text, provider, images);
    else message.content = images.length ? content(text, provider, images) : text;
  }
  async function rejected(response) {
    if (![400, 415, 422].includes(response.status)) return false;
    const detail = (await response.text()).slice(0, 12000);
    // Retry only an explicit image-input rejection, never unrelated HTTP failures.
    return /(?:image|vision|multimodal|inline_?data|image_url)/i.test(detail)
      && /(?:not support|unsupported|does not support|not allowed|invalid|not accept|text.only|cannot|can't)/i.test(detail);
  }
  const urls = new Set();
  function release() { for (const url of urls) URL.revokeObjectURL(url); urls.clear(); }
  async function show(root) {
    await Promise.all([...root.querySelectorAll('[data-chat-photo]')].map(async image => {
      try {
        const blob = await window.IFFileStore.blob(image.dataset.chatPhoto);
        if (!image.isConnected) return;
        const url = URL.createObjectURL(blob); urls.add(url); image.src = url;
      } catch { image.alt = 'Photo unavailable on this device'; }
    }));
  }
  window.IFChatImages = {prepare, apply, rejected, show, release};
})();
