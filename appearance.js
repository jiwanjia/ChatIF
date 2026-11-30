/* Device-local colors and cover photos; conversation storage is independent. */
(() => {
  const storageKey = 'if.appearance.v1';
  const defaultColor = '#7d967d';
  const defaults = window.IFEdition.personal ? ['assets/profile/rose-light.jpg', 'assets/profile/forest-mist.jpg'] : ['assets/profile/public-cover.jpg', 'assets/profile/public-cover.jpg'];
  const presets = [['Sage', defaultColor], ['Rose', '#bc8294'], ['Sky', '#7e9dbb'], ['Lilac', '#9a88b5']];
  let state = { color: defaultColor, layout: window.IFEdition.personal ? 'double' : 'single', images: [null, null], appCovers: [null, null], background: null, floating: true, sharedGlass: false, blur: 16 };
  let room;
  let notice = '';
  let binding = 0;
  const imageVersions = [0, 0, 0, 0, 0];

  function tone(hue, saturation, lightness) {
    const amplitude = saturation * Math.min(lightness, 1 - lightness);
    return [0, 8, 4].map(offset => {
      const step = (offset + hue / 30) % 12;
      return Math.round(255 * (lightness - amplitude * Math.max(-1, Math.min(step - 3, 9 - step, 1))));
    }).join(' ');
  }
  function updateSharedInk() {
    const image = room.querySelector('.room-art');
    room.dataset.glassInk = '';
    if (!state.background || !image.complete || !image.naturalWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 8;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, image.naturalWidth, image.naturalHeight * .7, 0, 0, 8, 8);
    const pixels = context.getImageData(0, 0, 8, 8).data;
    let luminance = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      const linear = [pixels[index], pixels[index+1], pixels[index+2]].map(channel => {
        const value = channel / 255;
        return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
      });
      luminance += linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
    }
    room.dataset.glassInk = luminance / 64 < .3 ? 'light' : 'dark';
  }
  function apply() {
    for (const [index, app] of ['messages','phone'].entries()) {
      const image = state.appCovers[index];
      const original = 'assets/profile/forest-mist.jpg';
      room.style.setProperty(`--if-${app}-card`, `url("${image || original}")`);
      room.dataset[`${app}CardCustom`] = String(!!image);
    }
    room.dataset.floating = String(state.floating !== false);
    room.dataset.sharedGlass = String(state.sharedGlass === true);
    room.style.setProperty('--frame-scale', Math.min(1.15,room.clientWidth / Math.max(1,room.clientWidth-32)));
    room.style.setProperty('--home-blur', `${state.blur ?? 16}px`);
    room.dataset.customBackground = String(!!state.background);
    room.querySelector('.room-art').src = state.background || 'assets/mint-room-soft-v6.png';
    updateSharedInk();
    room.dataset.colorTheme = state.color === defaultColor ? 'sage' : 'custom';
    const rgb = state.color.match(/[a-f\d]{2}/gi).map(value => parseInt(value, 16) / 255);
    const max = Math.max(...rgb), min = Math.min(...rgb), delta = max - min;
    let hue = 0;
    if (delta) hue = 60 * (max === rgb[0] ? ((rgb[1] - rgb[2]) / delta + 6) % 6 : max === rgb[1] ? (rgb[2] - rgb[0]) / delta + 2 : (rgb[0] - rgb[1]) / delta + 4);
    const saturation = delta === 0 ? 0 : Math.min(.4, Math.max(.06, delta / Math.max(.01, 1 - Math.abs(max + min - 1))));
    room.style.setProperty('--chat-day-rgb', tone(hue,saturation,.94));
    room.style.setProperty('--chat-night-rgb', tone(hue,saturation,.16));
    room.style.setProperty('--chat-night-ink-rgb', tone(hue,saturation,.9));
    for (const [role, lightness] of Object.entries({ ink: .26, muted: .43, light: .94, accent: .47, soft: .84, panel: .95, border: .78 })) {
      const property = `--if-${role}-rgb`;
      if (state.color === defaultColor) room.style.removeProperty(property);
      else room.style.setProperty(property, tone(hue, saturation, lightness));
    }
    // Chat keeps the selected theme even when home contrast switches to light ink.
    const themeInk = state.color === defaultColor ? '52 79 66' : tone(hue,saturation,.26);
    room.style.setProperty('--if-theme-ink-rgb', themeInk);
    room.style.setProperty('--if-theme-ink-shadow-rgb',
      themeInk.split(' ').map(Number).reduce((sum, value, index) => sum + value * [0.299,0.587,0.114][index], 0) < 140 ? '255 255 255' : '16 26 20');
    room.style.setProperty('--if-theme-muted-rgb', state.color === defaultColor ? '129 145 125' : tone(hue,saturation,.43));
    const card = room.querySelector('.companion-card');
    card.dataset.coverLayout = state.layout;
    card.querySelectorAll('.companion-cover img').forEach((image, index) => {
      image.src = state.images[index] || defaults[index];
      image.classList.toggle('custom-cover', !!state.images[index]);
    });
  }
  function save(panel) {
    apply();
    try { localStorage.setItem(storageKey, JSON.stringify(state)); notice = 'Saved on this device.'; }
    catch { notice = 'Applied for now. Could not save appearance; existing conversations are unchanged.'; }
    panel.querySelector('.appearance-status').textContent = notice;
  }
  function refresh(panel) {
    if (!panel.querySelector('[name="home-blur"]')) return;
    panel.querySelector('[name="home-shared-glass"]').checked = state.sharedGlass === true;
    panel.querySelector('[name="home-floating"]').checked = state.floating !== false;
    panel.querySelector('[name="home-blur"]').value = state.blur ?? 16;
    panel.querySelector('[data-blur-value]').value = `${state.blur ?? 16} px`;
    panel.querySelector('[name="theme-color"]').value = state.color;
    panel.querySelectorAll('[data-preset-color]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.presetColor === state.color)));
    panel.querySelectorAll('[name="cover-layout"]').forEach(input => { input.checked = input.value === state.layout; });
    panel.querySelectorAll('[data-cover-preview]').forEach((image, index) => { image.src = state.images[index] || defaults[index]; });
    panel.querySelector('[data-background-preview]').src = state.background || 'assets/mint-room-soft-v6.png';
  }
  async function changeImage(file, index, panel, currentBinding) {
    if (!file) return;
    const status = panel.querySelector('.appearance-status');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
      status.textContent = 'Choose a PNG, JPEG or WebP photo under 8 MB.';
      return;
    }
    const url = URL.createObjectURL(file);
    const version = ++imageVersions[index];
    status.textContent = index === 2 ? 'Preparing background photo…' : 'Preparing cover photo…';
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (currentBinding !== binding || version !== imageVersions[index] || !panel.isConnected) return;
      const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      if (index >= 3) state.appCovers[index-3] = canvas.toDataURL('image/jpeg', .88);
      else if (index === 2) state.background = canvas.toDataURL('image/jpeg', .88);
      else state.images[index] = canvas.toDataURL('image/jpeg', .88);
      save(panel);
      refresh(panel);
    } catch { if (currentBinding === binding) status.textContent = 'This photo could not be opened. Your previous photo is kept.'; }
    finally { URL.revokeObjectURL(url); }
  }
  function initialize(element) {
    room = element;
    let press;
    let resetCard;
    const cancelPress = () => { clearTimeout(press?.timer); press = undefined; };
    const restoreCard = card => {
      const index = card.dataset.changeCard === 'messages' ? 0 : 1;
      imageVersions[index + 3]++;
      state.appCovers[index] = null;
      resetCard = card;
      save(card);
      if (notice === 'Saved on this device.') card.querySelector('.appearance-status').textContent = 'Default forest restored.';
    };
    room.addEventListener('pointerdown', event => {
      cancelPress(); resetCard = undefined;
      const card = event.target.closest('[data-change-card]');
      if (!card || event.button !== 0 || event.target.matches('input')) return;
      press = {x:event.clientX, y:event.clientY, pointer:event.pointerId,
        timer:setTimeout(() => { if (card.isConnected) restoreCard(card); cancelPress(); }, 500)};
    });
    room.addEventListener('pointermove', event => {
      if (press && (event.pointerId !== press.pointer || Math.hypot(event.clientX - press.x,event.clientY - press.y) > 10)) cancelPress();
    });
    for (const type of ['pointerup','pointercancel','scroll']) room.addEventListener(type, cancelPress, {capture:true});
    room.addEventListener('contextmenu', event => {
      const card = event.target.closest('[data-change-card]');
      if (!card) return;
      event.preventDefault(); cancelPress();
      if (resetCard !== card) restoreCard(card);
    });
    room.addEventListener('keydown', event => {
      const card = event.target.closest('[data-change-card]');
      if (card && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
        event.preventDefault(); cancelPress(); restoreCard(card);
      }
    });
    room.addEventListener('click', event => {
      const card = event.target.closest('[data-change-card]');
      if (!card || event.target.matches('input')) return;
      if (resetCard === card) { resetCard = undefined; event.preventDefault(); return; }
      let input = card.querySelector('input');
      if (!input) {
        input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/png,image/jpeg,image/webp';
        input.hidden = true;
        card.append(input);
        input.addEventListener('change', () => {
          changeImage(input.files[0], card.dataset.changeCard === 'messages' ? 3 : 4, card, binding);
          input.value = '';
        });
      }
      input.click();
    });
    room.querySelector('.room-art').addEventListener('load', updateSharedInk);
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved) {
        if (!/^#[a-f\d]{6}$/i.test(saved.color) || !['single', 'double'].includes(saved.layout) || !Array.isArray(saved.images) || saved.images.length !== 2 || saved.images.some(image => image !== null && (typeof image !== 'string' || !/^data:image\/jpeg;base64,/.test(image)))) throw Error('Invalid appearance');
        state = saved;
        state.appCovers = [0,1].map(index => typeof saved.appCovers?.[index] === 'string' && /^data:image\/jpeg;base64,[a-z\d+/=]+$/i.test(saved.appCovers[index]) ? saved.appCovers[index] : null);
        state.floating = saved.floating !== false;
        state.sharedGlass = saved.sharedGlass === true;
        state.blur = Number.isFinite(saved.blur) ? Math.max(0,Math.min(40,saved.blur)) : 16;
        state.background = typeof saved.background === 'string' && /^data:image\/jpeg;base64,/.test(saved.background) ? saved.background : null;
      }
    } catch { notice = 'Appearance settings could not be read. Default appearance is shown.'; }
    apply();
    window.addEventListener('resize', () => room.style.setProperty('--frame-scale', Math.min(1.15,room.clientWidth / Math.max(1,room.clientWidth-32))));
  }
  function markup() {
    return `<section class="appearance-settings"><h3>Home screen</h3><label class="appearance-layout">Floating frame<input type="checkbox" name="home-floating"></label><label class="appearance-layout">Shared background &amp; glass<input type="checkbox" name="home-shared-glass"></label><label class="appearance-layout">Background blur <output data-blur-value></output><input type="range" name="home-blur" min="0" max="40" step="1"></label><h3>Theme color</h3><div class="color-presets">${presets.map(([name, color]) => `<button type="button" data-preset-color="${color}" style="--swatch:${color}" aria-pressed="false"><i aria-hidden="true"></i>${name}</button>`).join('')}</div><label class="appearance-color">Custom color <input type="color" name="theme-color" aria-label="Custom theme color"></label><button type="button" class="appearance-reset-color">Restore default color</button>
      <h3>Background</h3><div class="cover-uploads"><label><img data-background-preview alt="Background preview"><span>Change background</span><input type="file" data-background-upload accept="image/png,image/jpeg,image/webp"></label></div><button type="button" class="appearance-reset-background appearance-reset-color">Restore original background</button><p class="contacts-footnote">The original room has a sky that changes with the time. Your own photo fills the background.</p>
      <h3>Cover photos</h3><div class="appearance-layout"><span>Layout</span><div class="music-segments" role="radiogroup" aria-label="Cover layout"><label><input type="radio" name="cover-layout" value="double"><span>Two images</span></label><label><input type="radio" name="cover-layout" value="single"><span>Single image</span></label></div></div><div class="cover-uploads">${[0, 1].map(index => `<label><img data-cover-preview="${index}" alt="Cover ${index + 1} preview"><span>Change image ${index + 1}</span><input type="file" data-cover-upload="${index}" accept="image/png,image/jpeg,image/webp"></label>`).join('')}</div><button type="button" class="appearance-reset">Restore original cover</button><p class="appearance-status" role="status"></p></section>`;
  }
  function bind(panel) {
    binding++;
    panel.querySelector('[name="home-shared-glass"]').addEventListener('change', event => { state.sharedGlass = event.target.checked; save(panel); });
    panel.querySelector('[name="home-floating"]').addEventListener('change', event => { state.floating = event.target.checked; save(panel); window.dispatchEvent(new Event('resize')); });
    panel.querySelector('[name="home-blur"]').addEventListener('input', event => { state.blur = Number(event.target.value); save(panel); refresh(panel); });
    refresh(panel);
    panel.querySelector('.appearance-status').textContent = notice;
    panel.querySelectorAll('[data-preset-color]').forEach(button => button.addEventListener('click', () => { state.color = button.dataset.presetColor; save(panel); refresh(panel); }));
    panel.querySelector('[name="theme-color"]').addEventListener('input', event => { state.color = event.target.value; save(panel); refresh(panel); });
    panel.querySelector('.appearance-reset-color').addEventListener('click', () => { state.color = defaultColor; save(panel); refresh(panel); });
    panel.querySelector('[data-background-upload]').addEventListener('change', event => { changeImage(event.target.files[0], 2, panel, binding); event.target.value = ''; });
    panel.querySelector('.appearance-reset-background').addEventListener('click', () => { imageVersions[2]++; state.background = null; save(panel); refresh(panel); });
    panel.querySelectorAll('[name="cover-layout"]').forEach(input => input.addEventListener('change', event => {
      if (!event.target.checked) return;
      state.layout = event.target.value;
      save(panel);
    }));
    panel.querySelectorAll('[data-cover-upload]').forEach(input => input.addEventListener('change', () => { changeImage(input.files[0], Number(input.dataset.coverUpload), panel, binding); input.value = ''; }));
    panel.querySelector('.appearance-reset').addEventListener('click', () => { binding++; state.layout = window.IFEdition.personal ? 'double' : 'single'; state.images = [null, null]; save(panel); refresh(panel); });
  }
  window.IFAppearance = { initialize, markup, bind, leave() { binding++; } };
})();
