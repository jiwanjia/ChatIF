/* Independent speaker controls, with existing shared appearance as defaults. */
(() => {
  const sides = ['mine', 'theirs'];
  function read(saved, legacy) {
    const result = {};
    for (const side of sides) {
      const source = saved?.[side];
      const value = {...legacy, bubbles:legacy[side]};
      for (const field of ['showNames','showAvatars','bubbles']) {
        if (typeof source?.[field] === 'boolean') value[field] = source[field];
      }
      if (['default','liquid','frosted'].includes(source?.material)) value.material = source.material;
      if (Number.isFinite(source?.opacity)) value.opacity = Math.max(0, Math.min(100, source.opacity));
      if (/^#[a-f\d]{6}$/i.test(source?.color)) value.color = source.color;
      if (source?.avatarFrame === null || (typeof source?.avatarFrame === 'string' && source.avatarFrame.length <= 2 * 1024 * 1024 && /^data:image\/png;base64,[a-z\d+/=]+$/i.test(source.avatarFrame))) value.avatarFrame = source.avatarFrame;
      result[side] = Object.fromEntries(['showNames','showAvatars','bubbles','material','opacity','color','avatarFrame'].map(field => [field,value[field]]));
    }
    return result;
  }
  function markup(value, select, groupAvatar) {
    return `<div class="chat-speaker-columns">${sides.map(side => {
      const speaker = value.speakers[side];
      const toggle = (field, title) => `<label>${title}<input type="checkbox" name="${field}" data-speaker="${side}" ${speaker[field] ? 'checked' : ''}></label>`;
      return `<section class="chat-speaker-column" data-speaker-column="${side}"><h3>${side === 'mine' ? 'You' : 'Companion'}</h3>
        <div class="chat-style-switches">${toggle('showNames','Show names')}${toggle('showAvatars','Show avatars')}${toggle('bubbles','Show bubbles')}</div>
        ${select(`${side}-material`,'Bubble finish',[['default','Default'],['liquid','Liquid'],['frosted','Frosted']],speaker.material)}
        <label class="chat-style-field"><span>Opacity <output data-speaker-opacity="${side}">${speaker.opacity}%</output></span><input name="opacity" data-speaker="${side}" type="range" min="0" max="100" value="${speaker.opacity}"></label>
        <label class="chat-style-field"><span>Bubble color</span><input name="color" data-speaker="${side}" type="color" value="${speaker.color}"></label>
        ${side === 'theirs' ? groupAvatar : ''}
        <h3>Avatar frame</h3><label class="chat-background-picker"><span>Choose a frame ↗</span><input type="file" accept="image/png,image/webp" data-speaker-frame="${side}"></label><button type="button" data-speaker-frame-reset="${side}">Remove frame</button>
      </section>`;
    }).join('')}</div>`;
  }
  function apply(node, value) {
    for (const side of sides) {
      const speaker = value.speakers[side];
      for (const field of ['showNames','showAvatars','bubbles','material']) {
        node.dataset[side + field[0].toUpperCase() + field.slice(1)] = speaker[field];
      }
      node.style.setProperty(`--${side}-bubble-color`,speaker.color.match(/\w\w/g).map(part => parseInt(part,16)).join(' '));
      node.style.setProperty(`--${side}-bubble-opacity`,speaker.opacity / 100);
      node.style.setProperty(`--${side}-avatar-frame`,speaker.avatarFrame ? `url("${speaker.avatarFrame}")` : 'none');
    }
  }
  function updateInput(input, value) {
    const side = input.dataset.speaker || input.name.split('-')[0];
    if (!sides.includes(side)) return false;
    const field = input.dataset.speaker ? input.name : 'material';
    value.speakers[side][field] = input.type === 'checkbox' ? input.checked : input.type === 'range' ? Number(input.value) : input.value;
    return true;
  }
  function bindFrames(panel, value, persist, status, signal) {
    for (const side of sides) {
      let revision = 0;
      panel.querySelector(`[data-speaker-frame=${side}]`).addEventListener('change',async event => {
        const file = event.target.files[0];
        event.target.value = '';
        const current = ++revision;
        if (!file) return;
        if (!['image/png','image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) { status('Choose PNG or WebP under 8 MB.'); return; }
        const url = URL.createObjectURL(file);
        try {
          const image = new Image();
          image.src = url;
          await image.decode();
          if (signal.aborted || current !== revision) return;
          const scale = Math.min(1,512 / Math.max(image.width,image.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(image.width * scale);
          canvas.height = Math.round(image.height * scale);
          canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
          value.speakers[side].avatarFrame = canvas.toDataURL('image/png');
          persist();
        } catch { if (!signal.aborted) status('This frame could not be opened.'); }
        finally { URL.revokeObjectURL(url); }
      },{signal});
      panel.querySelector(`[data-speaker-frame-reset=${side}]`).onclick = () => {
        revision++;
        value.speakers[side].avatarFrame = null;
        persist();
      };
    }
  }
  window.IFChatSpeakerStyle = {read, markup, apply, updateInput, bindFrames};
})();
