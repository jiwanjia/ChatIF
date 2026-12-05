/* Reusable in-app file dialog for Chat and Files. HTML stays in an opaque sandbox. */
(() => {
  let closeActive;
  const esc = value => window.IFMessagesView.escapeText(value ?? '');
  const closeButton = '<button type="button" class="preview-close" data-file-preview-close aria-label="Close preview"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button>';

  function mediaMarkup(item, url, text) {
    if (item.type === 'text/html') return '<div class="chat-component-preview"></div>';
    if (item.type.startsWith('audio/')) return `<audio controls src="${url}"></audio>`;
    if (item.type.startsWith('image/')) return `<img src="${url}" alt="${esc(item.name)}">`;
    return `<pre>${esc(text)}</pre>`;
  }
  function shareMarkup(shares) {
    return shares.length ? `<details><summary>Shared in ${shares.length} message(s)</summary>${shares.map(share => `<p>${esc(window.IFFileStore.sourceLabel(share))}</p>`).join('')}</details>` : '';
  }

  async function open(host, id, options = {}) {
    closeActive?.();
    const previousFocus = document.activeElement;
    const dialog = document.createElement('section');
    dialog.className = 'file-preview-modal';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'File preview');
    dialog.innerHTML = '<div class="file-preview-card"><p class="file-preview-loading">Opening file…</p></div>';
    (host.closest('.app-panel') || host).append(dialog);

    let objectUrl;
    let releaseGallery = () => {};
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      dialog.querySelectorAll('audio').forEach(audio => audio.pause());
      dialog.remove();
      releaseGallery();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      document.removeEventListener('keydown', onKeydown, true);
      if (closeActive === close) closeActive = undefined;
      if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
      options.onClose?.();
    };
    const onKeydown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    closeActive = close;
    document.addEventListener('keydown', onKeydown, true);

    try {
      let item = id ? await window.IFFileStore.get(id) : {id: '', name: '', description: '', type: 'image/'};
      const blob = id ? await window.IFFileStore.blob(id) : null;
      const text = ['text/plain', 'text/html'].includes(item.type) ? await blob.text() : '';
      const shares = await window.IFFileStore.read('shares');
      const galleryEnabled = options.photoGallery === true;
      const canCollect = options.allowStickerCollection && item.type.startsWith('image/');
      if (closed) return close;
      if (!galleryEnabled && !['text/plain', 'text/html'].includes(item.type)) objectUrl = URL.createObjectURL(blob);
      const card = dialog.querySelector('.file-preview-card');
      card.classList.toggle('sticker-gallery', galleryEnabled);
      card.innerHTML = `${closeButton}<h3 hidden>${esc(item.name)}</h3>
        <div class="file-preview-content">${galleryEnabled ? '<div data-photo-gallery></div>' : mediaMarkup(item, objectUrl, text)}</div>
        <p class="file-preview-source">${item.id ? esc(window.IFFileStore.sourceLabel(item.source)) : ''}</p>
        <div data-preview-shares>${shareMarkup(shares.filter(share => share.fileId === id))}</div>
        <form data-file-preview-details><label>Name<input name="name" value="${esc(item.name)}" required maxlength="180"></label>
        <label>Description<textarea name="description" rows="2" maxlength="500">${esc(item.description)}</textarea></label>${galleryEnabled ? '<div class="file-preview-actions">' : ''}<button type="submit" ${item.id ? '' : 'disabled'}>Save details</button>
        ${galleryEnabled ? '<button type="button" data-collect-file' + (item.id ? '' : ' disabled') + '>Add to stickers</button></div>' : ''}</form>
        ${canCollect && !galleryEnabled ? '<button type="button" data-collect-file>Add to stickers</button>' : ''}
        <p class="file-preview-status" role="status"></p>`;
      card.querySelector('[data-file-preview-close]').addEventListener('click', close);
      card.querySelector('[data-collect-file]')?.addEventListener('click', async event => {
        const button = event.currentTarget;
        const form = card.querySelector('[data-file-preview-details]');
        button.disabled = true;
        try {
          await window.IFFiles.collect(item, form.elements.name.value, form.elements.description.value);
          card.querySelector('.file-preview-status').textContent = 'Added to stickers.';
        } catch (error) {
          card.querySelector('.file-preview-status').textContent = error.message;
        } finally { button.disabled = false; }
      });
      card.querySelector('[data-file-preview-details]').addEventListener('submit', async event => {
        event.preventDefault();
        const status = card.querySelector('.file-preview-status');
        const name = event.target.elements.name.value;
        const description = event.target.elements.description.value;
        const savedId = item.id;
        try {
          await window.IFFileStore.edit(savedId, name, description);
          if (item.id === savedId) {
            item = {...item, name: name.trim(), description: description.trim()};
            status.textContent = 'Saved on this device.';
            card.querySelector('h3').textContent = name.trim();
          }
          options.onSaved?.();
        } catch (error) {
          status.textContent = error.message;
        }
      });
      if (galleryEnabled) {
        const form = card.querySelector('[data-file-preview-details]');
        const drafts = new Map();
        const release = await window.IFAlbumPhotoPicker.gallery(card.querySelector('[data-photo-gallery]'), item.id, next => {
          drafts.set(item.id, {name: form.elements.name.value, description: form.elements.description.value});
          item = next;
          const draft = drafts.get(item.id) || item;
          form.elements.name.value = draft.name;
          form.elements.description.value = draft.description || '';
          card.querySelector('h3').textContent = item.name;
          card.querySelector('.file-preview-source').textContent = window.IFFileStore.sourceLabel(item.source);
          card.querySelector('[data-preview-shares]').innerHTML = shareMarkup(shares.filter(share => share.fileId === item.id));
          card.querySelector('.file-preview-status').textContent = '';
          card.querySelectorAll('.file-preview-actions button').forEach(button => { button.disabled = false; });
        }, error => { card.querySelector('.file-preview-status').textContent = error.message; });
        if (closed) release(); else releaseGallery = release;
      }
      if (item.type === 'text/html') window.IFChatComponents.mount(card.querySelector('.chat-component-preview'), text, close);
      card.querySelector('[data-file-preview-close]').focus({preventScroll:true});
    } catch (error) {
      if (!closed) {
        dialog.querySelector('.file-preview-card').innerHTML = `${closeButton}<p role="alert">${esc(error.message)}</p>`;
        dialog.querySelector('[data-file-preview-close]').addEventListener('click', close);
      }
    }
    return close;
  }

  function close() {
    closeActive?.();
  }

  window.IFFilePreview = {open, close};
})();
