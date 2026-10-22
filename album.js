(() => {
  let root;
  let scene;
  let generation = 0;
  let index = 0;
  let opened = false;
  let photos = [];
  const samplePhotos = [
    { url: 'assets/profile/rose-light.jpg', title: 'A softer kind of day', sample: true },
    { url: 'assets/profile/forest-mist.jpg', title: 'Somewhere quiet, with you', sample: true }
  ];

  function currentPhoto() {
    return photos[index];
  }

  function update(direction = 0) {
    if (!root) return;
    const photo = currentPhoto();
    root.querySelector('.album-flat-photo').src = photo.url;
    root.querySelector('.album-flat-photo').alt = photo.title;
    root.querySelector('.album-date').textContent = photo.sample ? 'A little collection · Sample' : photo.savedAt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    root.querySelector('.album-caption').textContent = photo.title;
    root.querySelector('.album-counter').textContent = `${String(index + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;
    root.querySelector('[data-album-step="-1"]').disabled = index === 0;
    root.querySelector('[data-album-step="1"]').disabled = index === photos.length - 1;
    root.querySelector('.album-stage').dataset.open = String(opened);
    root.querySelector('.album-toggle').textContent = opened ? 'Close album' : 'Open album';
    root.querySelector('.album-stage').setAttribute('aria-label', opened ? 'Open album. Swipe to turn pages' : 'Open the silk album');
    root.querySelector('.album-stage').setAttribute('aria-expanded', String(opened));
    root.querySelector('.album-controls').hidden = !opened;
    root.querySelector('.album-caption').hidden = !opened;
    root.querySelector('.album-hint').textContent = opened ? 'Swipe softly, one memory at a time.' : 'A few moments, tied with a ribbon.';
    scene?.setOpen(opened);
    scene?.setPhoto(photo.url, direction).catch(() => fallback());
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
    const imported = images.map(file => ({ url: URL.createObjectURL(file), title: file.name, savedAt: new Date(), sample: false }));
    const first = photos.length;
    photos.push(...imported);
    index = first;
    opened = true;
    status.textContent = 'Added for this visit · Not uploaded or saved';
    update();
    event.target.value = '';
  }

  async function mount(container) {
    root = container;
    const mountedGeneration = ++generation;
    photos = samplePhotos.map(photo => ({ ...photo }));
    opened = false;
    index = 0;
    root.innerHTML = `<section class="album-shell" aria-label="Photo album"><header class="album-heading"><span class="album-eyebrow">THE THINGS WE KEEP</span><time class="album-date"></time><h2>Little moments.</h2><p>A place for the days you want to hold.</p></header>
      <button type="button" class="album-stage" data-renderer="loading" data-open="false" aria-expanded="false"><span class="album-book-flat" aria-hidden="true"><span class="album-flat-cover"><i>little<br>moments</i><small>WITH YOU</small></span><span class="album-flat-page"><img class="album-flat-photo" alt=""></span></span><span class="album-ground" aria-hidden="true"></span></button>
      <p class="album-caption" hidden></p><div class="album-controls" hidden><button type="button" data-album-step="-1" aria-label="Previous photo">‹</button><span class="album-counter" aria-live="polite"></span><button type="button" data-album-step="1" aria-label="Next photo">›</button></div>
      <footer class="album-footer"><p class="album-hint"></p><button class="album-toggle" type="button">Open album</button><label class="album-import">＋ Add moments<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple aria-label="Add photos"></label><p class="album-status" role="status">A preview collection · Yours to fill</p></footer></section>`;
    root.querySelector('.album-toggle').addEventListener('click', toggle);
    root.querySelectorAll('[data-album-step]').forEach(button => button.addEventListener('click', () => step(Number(button.dataset.albumStep))));
    root.querySelector('input').addEventListener('change', importPhotos);
    const stage = root.querySelector('.album-stage');
    let touchStart;
    let swiped = false;
    stage.addEventListener('pointerdown', event => {
      touchStart = { x: event.clientX, y: event.clientY };
      swiped = false;
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointerup', event => {
      if (!touchStart) return;
      const delta = event.clientX - touchStart.x;
      if (Math.abs(delta) > 40 && Math.abs(delta) > Math.abs(event.clientY - touchStart.y)) {
        swiped = true;
        step(delta < 0 ? 1 : -1);
      }
      touchStart = undefined;
    });
    stage.addEventListener('pointercancel', () => { touchStart = undefined; });
    stage.addEventListener('click', () => { if (!swiped && !opened) toggle(); });
    stage.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    });
    update();
    try {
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
