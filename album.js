(() => {
  let root;
  let scene;
  let generation = 0;
  let index = 0;
  let opened = false;
  let photos = [];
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
    root.querySelector('.album-feature-photo').src = photo.url;
    root.querySelector('.album-feature-photo').alt = photo.title;
    root.querySelector('.album-shell').classList.toggle('is-open', opened);
    root.querySelector('.album-date').textContent = photo.sample ? 'A little collection · Sample' : window.IFFileStore.sourceLabel(photo.source);
    root.querySelector('[data-album-collect]').hidden = !!photo.sample;
    root.querySelector('.album-caption').textContent = photo.title;
    root.querySelector('.album-counter').textContent = `${String(index + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;
    root.querySelector('[data-album-step="-1"]').disabled = index === 0;
    root.querySelector('[data-album-step="1"]').disabled = index === photos.length - 1;
    root.querySelector('.album-stage').dataset.open = String(opened);
    root.querySelector('.album-toggle').textContent = opened ? 'Close album' : 'Open album';
    root.querySelector('.album-stage').setAttribute('aria-label', opened ? 'Close the silk album' : 'Open the silk album');
    root.querySelector('.album-stage').setAttribute('aria-expanded', String(opened));
    root.querySelector('.album-controls').hidden = true;
    root.querySelector('.album-caption').hidden = !opened;
    root.querySelector('.album-hint').textContent = opened ? 'Swipe softly, one memory at a time.' : 'Little things, softly kept.';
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

  async function importPhotos(event) {
    const files = [...event.target.files];
    const images = files.filter(file => /^image\/(jpeg|png|webp|gif)$/.test(file.type));
    const status = root.querySelector('.album-status');
    if (!images.length) {
      status.textContent = 'Choose a JPG, PNG, WebP or GIF image.';
      return;
    }
    try {
      for (const file of images) await window.IFFileStore.add(file);
      if (!root || !status.isConnected) return;
      await loadPhotos();
      index = 0;
      opened = true;
      status.textContent = 'Saved on this device · Also available in Files';
      update();
    } catch (error) { if (status.isConnected) status.textContent = error.message; }
    event.target.value = '';
  }

  async function loadPhotos() {
    const current = generation;
    const items = await window.IFFileStore.list({images: true});
    const loaded = [];
    for (const item of items) {
      const blob = await window.IFFileStore.blob(item.id);
      if (current !== generation) {
        loaded.forEach(photo => URL.revokeObjectURL(photo.url));
        return;
      }
      loaded.push({...item, url: URL.createObjectURL(blob), title: item.name, sample: false});
    }
    photos.filter(photo => !photo.sample).forEach(photo => URL.revokeObjectURL(photo.url));
    photos = loaded.length ? loaded : samplePhotos.map(photo => ({...photo}));
    index = Math.min(index, photos.length - 1);
  }

  async function mount(container) {
    root = container;
    const mountedGeneration = ++generation;
    photos = samplePhotos.map(photo => ({ ...photo }));
    opened = false;
    index = 0;
    root.innerHTML = `<section class="album-shell" aria-label="Photo album"><header class="album-heading"><span class="album-eyebrow">THE THINGS WE KEEP</span><time class="album-date"></time><h2>Little moments.</h2><p>A place for the days you want to hold.</p></header>
      <div class="album-display"><figure class="album-feature"><img class="album-feature-photo" alt=""><figcaption class="album-caption" hidden></figcaption></figure><button type="button" class="album-stage" data-renderer="loading" data-open="false" aria-expanded="false"><span class="album-book-flat" aria-hidden="true"><span class="album-flat-cover"><i>little<br>moments</i><small>WITH YOU</small></span><span class="album-flat-page"></span></span><span class="album-ground" aria-hidden="true"></span></button></div>
      <div class="album-controls" hidden><button type="button" data-album-step="-1" aria-label="Previous photo">‹</button><span class="album-counter" aria-live="polite"></span><button type="button" data-album-step="1" aria-label="Next photo">›</button></div>
      <footer class="album-footer"><p class="album-hint"></p><button class="album-toggle" type="button">Open album</button><label class="album-import">＋ Add moments<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple aria-label="Add photos"></label><p class="album-status" role="status">A preview collection · Yours to fill</p></footer></section>`;
    root.querySelector('.album-toggle').addEventListener('click', toggle);
    root.querySelectorAll('[data-album-step]').forEach(button => button.addEventListener('click', () => step(Number(button.dataset.albumStep))));
    root.querySelector('input').addEventListener('change', importPhotos);
    const tools = document.createElement('div');
    tools.className = 'album-file-tools';
    tools.innerHTML = '<button type="button" data-album-add>Add photos</button><button type="button" data-album-collect hidden>Add to stickers</button><span class="album-file-status" role="status"></span>';
    root.querySelector('.album-shell').append(tools);
    tools.querySelector('[data-album-add]').onclick = () => root.querySelector('input').click();
    tools.querySelector('[data-album-collect]').onclick = () => {
      const photo = currentPhoto();
      if (photo.sample) return;
      const overlay = document.createElement('section');
      overlay.className = 'attachment-panel';
      overlay.innerHTML = '<button type="button">Close photo details</button><div></div>';
      root.append(overlay);
      window.IFFiles.mount(overlay.querySelector('div'), photo.id);
      overlay.querySelector('button').onclick = () => { window.IFFiles.unmount(); overlay.remove(); };
    };
    const stage = root.querySelector('.album-stage');
    const display = root.querySelector('.album-display');
    let touchStart;
    let swiped = false;
    display.addEventListener('pointerdown', event => {
      touchStart = { x: event.clientX, y: event.clientY, book: stage.contains(event.target) };
      swiped = false;
      display.setPointerCapture(event.pointerId);
    });
    display.addEventListener('pointerup', event => {
      if (!touchStart) return;
      const delta = event.clientX - touchStart.x;
      if (Math.abs(delta) > 40 && Math.abs(delta) > Math.abs(event.clientY - touchStart.y)) {
        swiped = true;
        step(delta < 0 ? 1 : -1);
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
      step(event.key === 'ArrowRight' ? 1 : -1);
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
    } catch {
      if (mountedGeneration === generation) fallback();
    }
  }

  function unmount() {
    generation++;
    scene?.dispose();
    scene = undefined;
    photos.filter(photo => !photo.sample).forEach(photo => URL.revokeObjectURL(photo.url));
    photos = [];
    root = undefined;
  }

  window.IFAlbum = { mount, unmount };
})();
