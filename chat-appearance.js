/* Conversation-local presentation; original messages and API context stay intact. */
(() => {
  const defaults = {mode:'normal', alignment:'faces', material:'default', shape:'default', showAvatars:true, showNames:true, mine:true, theirs:true, opacity:65, color:'#e5eadf', avatarFrame:null, background:null};
  const key = id => `if.chatAppearance.v1.${id}`;
  const esc = value => window.IFMessagesView.escapeText(value);
  let sheet, controller;
  function get(id) {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key(id))); } catch { /* Default presentation. */ }
    const value = {...defaults};
    for (const [field, choices] of Object.entries({mode:['normal','chatty'], alignment:['faces','faceless'], material:['default','liquid','frosted'], shape:['default']})) {
      if (choices.includes(saved?.[field])) value[field] = saved[field];
    }
    for (const field of ['mine','theirs','showNames','showAvatars']) if (typeof saved?.[field] === 'boolean') value[field] = saved[field];
    if (Number.isFinite(saved?.opacity)) value.opacity = Math.min(100, Math.max(0, saved.opacity));
    if (/^#[a-f\d]{6}$/i.test(saved?.color)) value.color = saved.color;
    value.font = ['system','serif','mono'].includes(saved?.font) ? saved.font : 'system';
    value.fontSize = Number.isFinite(saved?.fontSize) ? Math.max(10, Math.min(24, saved.fontSize)) : 13;
    if (typeof saved?.background === 'string' && /^data:image\/jpeg;base64,[a-z\d+/=]+$/i.test(saved.background)) value.background = saved.background;
    if (typeof saved?.avatarFrame === 'string' && saved.avatarFrame.length <= 2 * 1024 * 1024 && /^data:image\/png;base64,[a-z\d+/=]+$/i.test(saved.avatarFrame)) value.avatarFrame = saved.avatarFrame;
    return value;
  }
  function save(id, value) { localStorage.setItem(key(id), JSON.stringify(value)); }
  function formattedSentences(line, parts) {
    const spans = [...line.matchAll(/\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*/g)]
      .map(match => ({start:match.index, end:match.index + match[0].length, text:match[0]}));
    const boundaries = new Set([0, line.length]);
    for (const span of spans) {
      if (/[。！？.!?][”’」』"]*(?:\*\*|\*|`)$/.test(span.text)) boundaries.add(span.end);
    }
    for (const part of parts) {
      const end = part.index + part.segment.length;
      const span = spans.find(span => end > span.start && end < span.end);
      if (!span) boundaries.add(end);
      // Interior boundaries are skipped so format markers cannot become separate bubbles.
    }
    const offsets = [...boundaries].sort((a,b) => a-b);
    return offsets.slice(1).map((end,index) => line.slice(offsets[index],end));
  }
  function sentences(text) {
    const segmenter = typeof Intl?.Segmenter === 'function' ? new Intl.Segmenter(undefined, {granularity:'sentence'}) : null;
    return String(text).split('\n').flatMap(line => {
      // Equal-length masking preserves original offsets, including emoji and full-width characters.
      const masked = line.replace(/\([^()\n]{0,80}\)|（[^（）\n]{0,80}）|\[[^\[\]\n]{0,80}\]|[。｡．.][_ωДдoO^﹏-]{1,5}[。｡．.]/gu,
        face => face.replace(/[。｡．.!?！？]/g, 'x'))
        .replace(/^(\s*\d{1,9})[.．)](?=\s*\S)/u, '$1x');
      const parts = segmenter ? [...segmenter.segment(masked)]
        : [...masked.matchAll(/[^。！？!?]+[。！？!?]+[”’」』"]*|[^。！？!?]+$|[。！？!?]+/g)]
          .map(part => ({index:part.index,segment:part[0]}));
      return formattedSentences(line, parts);
    }).filter(part => part.trim());
  }
  function apply(root, id) {
    const thread = root.querySelector('.chat-thread');
    if (!thread) return;
    const value = get(id);
    thread.style.setProperty('--chat-font', {system:'system-ui, sans-serif',serif:'Georgia, serif',mono:'monospace'}[value.font]);
    thread.style.setProperty('--chat-font-size', `${value.fontSize}px`);
    for (const field of ['mode','alignment','material','shape','mine','theirs','showNames','showAvatars']) thread.dataset[field] = value[field];
    thread.style.setProperty('--bubble-opacity', value.opacity / 100);
    thread.style.setProperty('--bubble-color', value.color.match(/\w\w/g).map(part => parseInt(part,16)).join(' '));
    thread.style.setProperty('--chat-avatar-frame',value.avatarFrame ? `url("${value.avatarFrame}")` : 'none');
    thread.style.removeProperty('--chat-background');
    pageBackground(root, id);
  }
  function pageBackground(root, id) {
    const phone = root?.closest('.phone-home');
    if (!phone) return;
    const background = id ? get(id).background : null;
    if (background) {
      phone.dataset.detailBackground = 'true';
      phone.style.backgroundImage = `linear-gradient(#0004,#0004),url("${background}")`;
      phone.style.backgroundSize = '100% 100%';
      phone.style.backgroundPosition = 'center';
      phone.style.backgroundRepeat = 'no-repeat';
    } else {
      delete phone.dataset.detailBackground;
      for (const property of ['background-image','background-size','background-position','background-repeat']) phone.style.removeProperty(property);
    }
  }
  function close() { controller?.abort(); sheet?.remove(); sheet = undefined; }
  function select(name, title, options, value) {
    return `<div class="chat-style-field"><span>${title}</span><div class="music-segments" role="radiogroup" aria-label="${title}">${options.map(([id,label]) => `<label><input type="radio" name="${name}" value="${id}" ${value === id ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div></div>`;
  }
  function mount(root, contact, onClose) {
    close();
    controller = new AbortController();
    const signal = controller.signal;
    const value = get(contact.id);
    sheet = document.createElement('section');
    const panel = sheet;
    panel.className = 'chat-appearance';
    panel.setAttribute('aria-label', 'Conversation appearance');
    const group = window.IFContactsStore.getGroup(contact.id);
    panel.innerHTML = `<header><div><small>${esc(contact.name)}</small><h2>Appearance<span>.</span></h2></div><button type="button" data-style-close>Done</button></header><div class="chat-style-fixed"><div class="chat-style-preview"><div class="chat-preview-message">${window.IFMessagesView.avatar(contact, true)}<div class="chat-preview-copy"><small class="chat-preview-name">${esc(contact.name)}</small><span class="chat-preview-bubble">A little hello.</span></div></div><div class="chat-preview-message">${window.IFMessagesView.avatar({...window.IFOurProfiles.get('yueyue'), portrait:'chat-portrait-yueyue'}, true)}<div class="chat-preview-copy"><small class="chat-preview-name">${esc(window.IFOurProfiles.get('yueyue').name)}</small><span class="chat-preview-bubble">Right here with you. ♡</span></div></div></div></div><div class="chat-style-scroll">
      ${group ? '<section class="chat-order"><h3>Speaking order</h3><div class="companion-orbit" data-member-order></div><small>Drag to reorder · arrow keys also work.</small></section>' : ''}
      ${select('mode','Conversation', [['normal','Normal'],['chatty','Chatty']],value.mode)}
      ${select('alignment','Layout', [['faces','Face to face'],['faceless','Faceless']],value.alignment)}
      ${select('font','Message font', [['system','System'],['serif','Serif'],['mono','Monospace']],value.font)}
      <label class="chat-style-field"><span>Message size</span><input name="fontSize" type="range" min="10" max="24" value="${value.fontSize}"><output data-font-size>${value.fontSize}px</output></label>
      <div class="chat-style-switches"><label>Show names<input type="checkbox" name="showNames" ${value.showNames ? 'checked' : ''}></label><label>Your bubbles<input type="checkbox" name="mine" ${value.mine ? 'checked' : ''}></label><label>Companion bubbles<input type="checkbox" name="theirs" ${value.theirs ? 'checked' : ''}></label><label>Show avatars<input type="checkbox" name="showAvatars" ${value.showAvatars ? 'checked' : ''}></label></div>
      ${select('material','Bubble finish', [['default','Default'],['liquid','Liquid glass'],['frosted','Frosted glass']],value.material)}

      <label class="chat-style-field"><span>Opacity <output>${value.opacity}%</output></span><input name="opacity" type="range" min="0" max="100" value="${value.opacity}"></label>
      <label class="chat-style-field"><span>Bubble color</span><input name="color" type="color" value="${value.color}"></label>
      <h3>Avatar frame</h3><label class="chat-background-picker"><span>Choose a frame ↗</span><input type="file" accept="image/png,image/webp" name="avatarFrame"></label><button type="button" data-frame-reset>Remove avatar frame</button><p>Use a square image with a transparent center. Applies to both speakers in this conversation.</p>
      <h3>Background</h3><label class="chat-background-picker"><span>Choose a photo ↗</span><input type="file" accept="image/png,image/jpeg,image/webp" name="background"></label><button type="button" data-background-reset>Restore background</button><p class="chat-style-status" role="status"></p></div>`;
    root.querySelector('.chat-thread').append(panel);
    const status = text => panel.querySelector('.chat-style-status').textContent = text;
    function preview() {
      const node = panel.querySelector('.chat-style-preview');
      node.dataset.material = value.material;
      node.style.setProperty('--chat-font', {system:'system-ui, sans-serif',serif:'Georgia, serif',mono:'monospace'}[value.font]);
      node.style.setProperty('--chat-font-size', `${value.fontSize}px`);
      panel.querySelector('[data-font-size]').value = `${value.fontSize}px`;
      node.dataset.shape = value.shape;
      node.dataset.alignment = value.alignment;
      node.dataset.mine = value.mine;
      node.dataset.theirs = value.theirs;
      node.dataset.showNames = value.showNames;
      node.dataset.showAvatars = value.showAvatars;
      node.style.setProperty('--bubble-color', value.color.match(/\w\w/g).map(part => parseInt(part,16)).join(' '));
      node.style.setProperty('--bubble-opacity', value.opacity / 100);
      node.style.setProperty('--preview-ink', value.opacity < 35 ? 'var(--chat-surface-ink)' : 'rgb(var(--if-theme-ink-rgb,52 79 66))');
      node.style.setProperty('--chat-avatar-frame',value.avatarFrame ? `url("${value.avatarFrame}")` : 'none');
      const background = value.background || document.querySelector('.room-art')?.src;
      node.style.setProperty('background-image', background ? 'linear-gradient(#0004,#0004),url("' + background + '")' : 'none', 'important');
      panel.querySelector('[name=opacity]').closest('label').querySelector('output').value = `${value.opacity}%`;
    }
    function persist() {
      try { save(contact.id,value); apply(root,contact.id); status('Saved on this device.'); }
      catch { status('Could not save. Free device storage and try again.'); }
      preview();
    }
    panel.querySelectorAll('select, input:not([type=file])').forEach(input => input.addEventListener('input', () => {
      if (input.type === 'radio' && !input.checked) return;
      value[input.name] = input.type === 'checkbox' ? input.checked : input.type === 'range' ? Number(input.value) : input.value;
      persist();
    }, {signal}));
    const imageVersions = {background:0,avatarFrame:0};
    async function changeImage(event) {
      const name = event.target.name;
      const file = event.target.files[0];
      event.target.value = '';
      const revision = ++imageVersions[name];
      if (!file) return;
      const frame = name === 'avatarFrame';
      const types = frame ? ['image/png','image/webp'] : ['image/png','image/jpeg','image/webp'];
      if (!types.includes(file.type) || file.size > 8 * 1024 * 1024) { status(frame ? 'Choose PNG or WebP under 8 MB.' : 'Choose PNG, JPEG or WebP under 8 MB.'); return; }
      const url = URL.createObjectURL(file);
      try {
        const image = new Image(); image.src = url; await image.decode();
        if (signal.aborted || revision !== imageVersions[name]) return;
        const scale = Math.min(1,(frame ? 512 : 1200) / Math.max(image.width,image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
        value[name] = canvas.toDataURL(frame ? 'image/png' : 'image/jpeg',.85); persist();
      } catch { if (!signal.aborted) status('This photo could not be opened.'); }
      finally { URL.revokeObjectURL(url); }
    }
    for (const name of ['background','avatarFrame']) panel.querySelector(`[name=${name}]`).addEventListener('change',changeImage,{signal});
    panel.querySelector('[data-background-reset]').onclick = () => { imageVersions.background++; value.background = null; persist(); };
    panel.querySelector('[data-frame-reset]').onclick = () => { imageVersions.avatarFrame++; value.avatarFrame = null; persist(); };
    panel.querySelector('[data-style-close]').onclick = () => { close(); onClose(); };
    panel.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); close(); onClose(); } }, {signal});
    if (group) window.IFCompanionOrder.bind(panel.querySelector('[data-member-order]'), group, status, signal);
    preview();
    panel.querySelector('[data-style-close]').focus();
  }
  window.IFChatAppearance = {get, save, sentences, apply, pageBackground, mount, close};
})();
