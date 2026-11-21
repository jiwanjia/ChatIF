/* Only the triggering user message contributes images to this request. */
(() => {
  async function prepare(history, messageId) {
    if (!messageId) return null;
    const index = history.findIndex(message => message.id === messageId);
    const message = history[index];
    if (message?.from !== 'me' || !message.stickers?.length) return null;
    const images = [];
    const descriptions = [];
    for (const sticker of message.stickers.slice(0, 8)) {
      descriptions.push(`${sticker.name}: ${sticker.description}`);
      try { images.push(await window.IFStickers.modelImage(sticker.id)); }
      catch { /* Missing local images are represented honestly in the text-only request. */ }
    }
    return {index, images, description: descriptions.join('\n'), missing: images.length !== message.stickers.length};
  }
  function content(text, provider, images) {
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
    const text = unavailable ? `${original}\n\nCurrent sticker attachment — name and description supplied by the user:\n${selected.description}\n${textOnly ? 'Image pixels are unavailable: this API rejected image input.' : 'Some image pixels are unavailable on this device.'}` : original;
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
  window.IFChatImages = {prepare, apply, rejected};
})();
