(() => {
  let root;
  let scene;
  let generation = 0;
  let index = 0;
  let opened = false;
  let photos = [];
  let books = [], bookIndex = 0, switching = false, photoLoad = 0;
  const book = () => books[bookIndex];
  const esc = value => window.IFContactsView.escape(value);
  const samplePhotos = window.IFEdition.personal ? [
    { url: 'assets/profile/rose-light.jpg', title: 'A softer kind of day', sample: true },
    { url: 'assets/profile/forest-mist.jpg', title: 'Somewhere quiet, with you', sample: true }
  ] : [{url:'assets/profile/public-cover.jpg', title:'A quiet place to begin', sample:true}];

  function currentPhoto() {
    return photos[index];
  }

  function update(direction = 0) {
    if (!root) return;
    const photo = currentPhoto();
    const image = root.querySelector('.album-feature-photo');
    if (photo) image.src = photo.url; else image.removeAttribute('src');
    root.querySelector('.album-feature').hidden = !photo;
    root.querySelector('.album-empty').hidden = !opened || !!photo;
    root.querySelector('.album-feature-photo').alt = photo?.title || '';
    root.querySelector('.album-shell').classList.toggle('is-open', opened);
    root.querySelector('.album-date').textContent = photo ? photo.sample ? 'A little collection · Sample' : window.IFFileStore.sourceLabel(photo.source) : 'Your book is ready to fill';
    root.querySelector('[data-album-collect]').hidden = !opened || !photo || !!photo.sample || book().id === 'stickers';
    root.querySelector('.album-caption').textContent = photo?.title || '';
    root.querySelector('.album-counter').textContent = `${String(photos.length ? index + 1 : 0).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;
    root.querySelector('[data-album-step="-1"]').disabled = index === 0;
    root.querySelector('[data-album-step="1"]').disabled = index === photos.length - 1;
    root.querySelector('.album-stage').dataset.open = String(opened);
    root.querySelector('.album-toggle').textContent = opened ? 'Close album' : 'Open album';
    root.querySelector('.album-stage').setAttribute('aria-label', opened ? 'Close the silk album' : 'Open the silk album');
    root.querySelector('.album-stage').setAttribute('aria-expanded', String(opened));
    root.querySelector('.album-controls').hidden = !opened || photos.length < 2;
    root.querySelector('.album-caption').hidden = !opened;
    root.querySelector('.album-hint').textContent = opened ? 'Swipe softly, one memory at a time.' : 'Little things, softly kept.';
    root.querySelector('[data-book-name]').textContent = `《${book().name}》`;
    root.querySelector('[data-book-prev]').disabled = switching || bookIndex === 0;
    root.querySelector('[data-book-next]').disabled = switching || bookIndex === books.length - 1;
    root.querySelector('.album-book-nav').hidden = opened;
    root.querySelector('[data-album-add]').disabled = switching;
    root.querySelector('[data-album-manage]').hidden = !opened;
    root.querySelector('[data-album-manage]').disabled = switching;
    const link = root.querySelector('[data-book-notes]');
    link.hidden = !opened || !book().categoryId;
    link.textContent = book().categoryId ? `Notes · ${window.IFCollections.category(book().categoryId).name} ↗` : '';
    scene?.setOpen(opened);
    scene?.turnPage(direction);
    if (direction && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.querySelector('.album-feature-photo').animate([
        { opacity: 0, transform: `translateX(${direction * 12}px)` },
        { opacity: 1, transform: 'translateX(0)' }
      ], { duration: 300 });
    }
  }

  function step(direction) {
    if (!opened) return;
    const next = Math.max(0, Math.min(photos.length - 1, index + direction));
    if (next === index) return;
    index = next;
    update(direction);
  }

  function toggle() {
    if (switching) return;
    opened = !opened;
    update();
  }

  function fallback() {
    scene?.dispose();
    scene = undefined;
    if (root) {
      root.querySelector('.album-stage').dataset.renderer = 'flat';
      root.querySelector('.album-status').textContent = 'Simple album view';
    }
  }

  function addBook() {
    window.IFCollectionDialog.open(root, 'Add book', `<label>Book name<input name="bookName" maxlength="80" required></label><label>Linked notebook<select name="notebook"><option value="">None</option>${window.IFCollections.categories().map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('')}</select></label>`, 'Add book', async form => {
      const saved = window.IFCollections.addBook(form.elements.bookName.value, form.elements.notebook.value);
      books = window.IFCollections.books();
      bookIndex = books.findIndex(item => item.id === saved.id);
      index = 0;
      await loadPhotos();
      update();
    });
  }

  async function addPhotos() {
    const target = book();
    const current = generation;
    if (target.id === 'stickers') {
      await window.IFFilePreview.open(root, currentPhoto()?.id || '', {
        allowStickerCollection: true, photoGallery: true,
        onClose: () => {
          if (current !== generation || !root || target.id !== book().id) return;
          loadPhotos().then(() => { if (current === generation && root) update(); })
            .catch(error => { if (current === generation && root) root.querySelector('.album-status').textContent = error.message; });
        }
      });
      return;
    }
    await window.IFAlbumPhotoPicker.open(root, target, async message => {
      if (current !== generation || !root || target.id !== book().id) return;
      books = window.IFCollections.books();
      await loadPhotos();
      index = 0;
      update();
      root.querySelector('.album-status').textContent = message;
    });
  }

  async function switchBook(direction) {
    const next = bookIndex + direction;
    if (opened || switching || next < 0 || next >= books.length) return;
    switching = true;
    update();
    const display = root.querySelector('.album-display');
    const current = generation;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let outgoing, incoming;
    try {
      if (!reduced) {
        outgoing = display.animate([{transform:'translateX(0)', opacity:1}, {transform:`translateX(${-direction * 75}%)`, opacity:0}], {duration:280, easing:'ease-in', fill:'forwards'});
        await outgoing.finished;
      }
      if (current !== generation) return;
      bookIndex = next;
      index = 0;
      await loadPhotos();
      if (current !== generation) return;
      update();
      if (!reduced) {
        incoming = display.animate([{transform:`translateX(${direction * 75}%)`, opacity:0}, {transform:'translateX(0)', opacity:1}], {duration:380, easing:'ease-out', fill:'forwards'});
        await incoming.finished;
      }
    } catch (error) {
      if (current === generation && root) root.querySelector('.album-status').textContent = error.message;
    } finally {
      outgoing?.cancel();
      incoming?.cancel();
      if (current === generation) { switching = false; update(); }
    }
  }

  async function loadPhotos() {
    const current = generation, loading = ++photoLoad;
    const items = await window.IFCollections.photos(book());
    if (current !== generation || loading !== photoLoad) return;
    const loaded = [];
    for (const item of items) {
      const blob = await window.IFFileStore.blob(item.id);
      if (current !== generation || loading !== photoLoad) {
        loaded.forEach(photo => URL.revokeObjectURL(photo.url));
        return;
      }
      loaded.push({...item, url: URL.createObjectURL(blob), title: item.name, sample: false});
    }
    if (current !== generation || loading !== photoLoad) {
      loaded.forEach(photo => URL.revokeObjectURL(photo.url));
      return;
    }
    photos.filter(photo => !photo.sample).forEach(photo => URL.revokeObjectURL(photo.url));
    photos = loaded.length ? loaded : book().id === 'photo' ? samplePhotos.map(photo => ({...photo})) : [];
    index = Math.max(0, Math.min(index, photos.length - 1));
  }

  async function mount(container) {
    root = container;
    try { books = window.IFCollections.books(); }
    catch (error) {
      root.innerHTML = '<section class="album-shell"><p class="album-status" role="status"></p></section>';
      root.querySelector('.album-status').textContent = error.message;
      return;
    }
    bookIndex = Math.min(bookIndex, books.length - 1);
    switching = false;
    const mountedGeneration = ++generation;
    photos = book().id === 'photo' ? samplePhotos.map(photo => ({ ...photo })) : [];
    opened = false;
    index = 0;
    root.innerHTML = `<section class="album-shell" aria-label="Photo album"><header class="album-heading"><span class="album-eyebrow">THE THINGS WE KEEP</span><time class="album-date"></time><h2>Little moments.</h2><p>A place for the days you want to hold.</p></header>
      <div class="album-display"><figure class="album-feature"><img class="album-feature-photo" alt=""><figcaption class="album-caption" hidden></figcaption></figure><button type="button" class="album-stage" data-renderer="loading" data-open="false" aria-expanded="false"><span class="album-book-flat" aria-hidden="true"><span class="album-flat-cover"><i>little<br>moments</i><small>WITH YOU</small></span><span class="album-flat-page"></span></span><span class="album-ground" aria-hidden="true"></span></button></div>
      <p class="album-empty" hidden>No photos in this book yet.</p><nav class="album-book-nav" aria-label="Photo books"><button type="button" data-book-prev aria-label="Previous book">‹</button><span data-book-name></span><button type="button" data-book-next aria-label="Next book">›</button></nav><button type="button" data-book-notes hidden></button><div class="album-controls" hidden><button type="button" data-album-step="-1" aria-label="Previous photo">‹</button><span class="album-counter" aria-live="polite"></span><button type="button" data-album-step="1" aria-label="Next photo">›</button></div>
      <footer class="album-footer"><p class="album-hint"></p><button class="album-toggle" type="button">Open album</button><p class="album-status" role="status">A preview collection · Yours to fill</p></footer></section>`;
    root.querySelector('.album-toggle').addEventListener('click', toggle);
    root.querySelectorAll('[data-album-step]').forEach(button => button.addEventListener('click', () => step(Number(button.dataset.albumStep))));
    const tools = document.createElement('div');
    tools.className = 'album-file-tools';
    tools.innerHTML = `<div class="album-book-actions"><button type="button" data-album-add>+ Add</button><button type="button" data-album-manage aria-label="Manage photos" title="Manage photos">${window.IFCollectionManager.icon}</button></div><button type="button" data-album-collect hidden>Add to stickers</button>`;
    root.querySelector('.album-shell').append(tools);
    tools.querySelector('[data-album-add]').onclick = () => {
      if (!opened) addBook();
      else addPhotos().catch(error => { if (root) root.querySelector('.album-status').textContent = error.message; });
    };
    tools.querySelector('[data-album-manage]').onclick = () => {
      const target = book();
      const current = generation;
      window.IFCollectionManager.photos(root, target, async () => {
        if (current !== generation || !root || target.id !== book().id) return;
        await loadPhotos();
        if (current === generation && root) update();
      }).catch(error => { if (root) root.querySelector('.album-status').textContent = error.message; });
    };
    tools.querySelector('[data-album-collect]').onclick = () => {
      const photo = currentPhoto();
      if (!photo || photo.sample) return;
      const current = generation;
      window.IFFilePreview.open(root, photo.id, {allowStickerCollection: true, onSaved: () => {
        if (current !== generation || !root) return;
        loadPhotos().then(() => { if (current === generation && root) update(); })
          .catch(error => { if (current === generation && root) root.querySelector('.album-status').textContent = error.message; });
      }});
    };
    root.querySelector('[data-book-prev]').onclick = () => switchBook(-1);
    root.querySelector('[data-book-next]').onclick = () => switchBook(1);
    root.querySelector('[data-book-notes]').onclick = () => {
      const id = book().categoryId;
      document.querySelector('.app[data-app=notes]').click();
      window.IFNotebook.openCategory(id);
    };
    const stage = root.querySelector('.album-stage');
    const display = root.querySelector('.album-display');
    let touchStart;
    let swiped = false;
    display.addEventListener('pointerdown', event => {
      if (switching) return;
      touchStart = { x: event.clientX, y: event.clientY, book: stage.contains(event.target) };
      swiped = false;
      display.setPointerCapture(event.pointerId);
    });
    display.addEventListener('pointerup', event => {
      if (!touchStart) return;
      const delta = event.clientX - touchStart.x;
      if (Math.abs(delta) > 40 && Math.abs(delta) > Math.abs(event.clientY - touchStart.y)) {
        swiped = true;
        if (opened) step(delta < 0 ? 1 : -1); else switchBook(delta < 0 ? 1 : -1);
      }
      const tap = Math.hypot(delta, event.clientY - touchStart.y) < 12;
      if (!swiped && tap && touchStart.book) toggle();
      touchStart = undefined;
    });
    display.addEventListener('pointercancel', () => { touchStart = undefined; });
    display.addEventListener('dragstart', event => event.preventDefault());
    stage.addEventListener('click', event => { if (event.detail === 0) toggle(); });
    stage.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      if (opened) step(direction); else switchBook(direction);
    });
    update();
    try {
      await loadPhotos();
      if (mountedGeneration !== generation) return;
      update();
      const { createAlbumScene } = await import('./album-scene.js');
      if (mountedGeneration !== generation) return;
      const created = await createAlbumScene(stage, fallback);
      if (mountedGeneration !== generation) return created.dispose();
      scene = created;
      stage.dataset.renderer = 'webgl';
      update();
    } catch (error) {
      if (mountedGeneration === generation) {
        fallback();
        root.querySelector('.album-status').textContent = `Simple album view · ${error.message}`;
      }
    }
  }

  function unmount() {
    generation++;
    window.IFFilePreview.close();
    photoLoad++;
    scene?.dispose();
    scene = undefined;
    photos.filter(photo => !photo.sample).forEach(photo => URL.revokeObjectURL(photo.url));
    photos = [];
    root = undefined;
  }

  window.IFAlbum = { mount, unmount };
})();
