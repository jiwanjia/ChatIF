/* A device-local panel; sending only selects a sticker for the current message. */
(() => {
  let current;
  let revision = 0;
  const esc = value => window.IFMessagesView.escapeText(value);
  const image = item => `<span class="if-sticker-art"><img data-sticker-image="${esc(item.id)}" alt="${esc(item.name)}"><span class="if-sticker-fallback">${esc(item.name)} · Image unavailable on this device</span></span>`;
  function close() {
    revision++;
    current?.element.remove();
    current = null;
  }
  async function mount(container, options) {
    close();
    const element = document.createElement('section');
    element.className = 'if-sticker-panel';
    element.setAttribute('aria-label', 'Sticker catalog');
    element.innerHTML = `<header><strong>Stickers</strong><button type="button" data-sticker-close aria-label="Close stickers">×</button></header>
      ${options.custom ? `<label class="if-sticker-tool-option"><input type="checkbox" data-sticker-tools ${options.enabled ? 'checked' : ''}> Companion can send stickers</label>` : ''}
      <form data-sticker-search><input name="query" maxlength="200" placeholder="Find an expression" aria-label="Search stickers"><button>Search</button></form>
      <p class="if-sticker-status" role="status"></p><div class="if-sticker-grid"></div><button type="button" data-sticker-more hidden>Load more</button>
      <details><summary>Add or edit stickers</summary><form class="if-sticker-editor">
        <label>Name<input name="name" maxlength="80" required></label>
        <label>Description<textarea name="description" maxlength="500" required placeholder="Describe the expression and when to use it"></textarea></label>
        <label data-sticker-file-label>Image<input name="image" type="file" accept="image/png,image/jpeg,image/webp,image/gif" required></label>
        <div><button>Save sticker</button><button type="button" data-sticker-reset>New sticker</button></div>
      </form></details>`;
    container.append(element);
    const scope = ++revision;
    const state = {element, editing: null, items: [], next: null, busy: false};
    current = state;
    const status = element.querySelector('.if-sticker-status');
    const form = element.querySelector('.if-sticker-editor');
    const search = element.querySelector('[data-sticker-search]');
    function reset() {
      state.editing = null;
      form.reset();
      form.elements.image.required = true;
      element.querySelector('[data-sticker-file-label]').hidden = false;
    }
    async function load(more = false) {
      const result = await window.IFStickers.list(search.elements.query.value, more ? state.next : 0);
      if (scope !== revision) return;
      state.items = more ? state.items.concat(result.stickers) : result.stickers;
      state.next = result.next_offset;
      element.querySelector('[data-sticker-more]').hidden = state.next === null;
      element.querySelector('.if-sticker-grid').innerHTML = state.items.map(item => `<article>
        <button type="button" data-sticker-select="${item.id}" aria-label="Add sticker: ${esc(item.name)}">${image(item)}<span>${esc(item.name)}</span></button>
        <small>${esc(item.description)}</small><div><button type="button" data-sticker-edit="${item.id}">Edit</button><button type="button" data-sticker-remove="${item.id}">Remove</button></div></article>`).join('');
      status.textContent = state.items.length ? '' : 'No stickers yet. Add an image below.';
      await window.IFStickers.showImages(element);
    }
    async function action(work) {
      if (state.busy) return;
      state.busy = true;
      element.querySelectorAll('button,input,textarea').forEach(control => { control.disabled = true; });
      try { await work(); }
      catch (error) { if (scope === revision) status.textContent = error.message || 'Sticker operation failed.'; }
      finally {
        state.busy = false;
        element.querySelectorAll('button,input,textarea').forEach(control => { control.disabled = false; });
      }
    }
    search.addEventListener('submit', event => { event.preventDefault(); action(() => load()); });
    form.addEventListener('submit', event => {
      event.preventDefault();
      action(async () => {
        const name = form.elements.name.value;
        const description = form.elements.description.value;
        if (state.editing) await window.IFStickers.edit(state.editing, name, description);
        else await window.IFStickers.add(form.elements.image.files[0], name, description);
        reset();
        await load();
      });
    });
    element.querySelector('[data-sticker-tools]')?.addEventListener('change', event => options.onTools(event.target.checked));
    element.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || state.busy) return;
      if (button.hasAttribute('data-sticker-close')) { close(); return; }
      if (button.hasAttribute('data-sticker-reset')) { reset(); return; }
      if (button.hasAttribute('data-sticker-more')) { action(() => load(true)); return; }
      const item = state.items.find(item => item.id === (button.dataset.stickerSelect || button.dataset.stickerEdit || button.dataset.stickerRemove));
      if (!item) return;
      if (button.dataset.stickerSelect) {
        action(async () => {
          const sticker = await window.IFStickers.get(item.id);
          if (scope === revision) { options.onSelect(sticker); close(); }
        });
      } else if (button.dataset.stickerEdit) {
        state.editing = item.id;
        form.elements.name.value = item.name;
        form.elements.description.value = item.description;
        form.elements.image.required = false;
        element.querySelector('[data-sticker-file-label]').hidden = true;
        element.querySelector('details').open = true;
        form.elements.name.focus();
      } else if (confirm('Remove from the catalog? Existing chat images will remain.')) {
        action(async () => { await window.IFStickers.remove(item.id); reset(); await load(); });
      }
    });
    await action(() => load());
  }
  window.IFStickerPicker = {mount, close, image};
})();
