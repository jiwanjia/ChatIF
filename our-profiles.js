/* The two home profiles share one device-local source across default views. */
(() => {
  const key = 'if.ourProfiles.v1';
  const defaults = {
    yueyue: { name: window.IFEdition.personal ? 'Yueyue' : 'You', photo: window.IFEdition.personal ? 'assets/profile/avatar-yueyue.png' : 'assets/profile/default-user.svg' },
    yan: { name: window.IFEdition.personal ? 'Yan' : 'Companion', photo: window.IFEdition.personal ? 'assets/profile/avatar-yan.png' : 'assets/profile/default-companion.svg' }
  };
  let profiles = Object.fromEntries(Object.entries(defaults).map(([role, profile]) => [role, {name:profile.name, avatar:null}]));
  let room;
  let warning = '';
  let binding = 0;

  function get(role) {
    return { ...profiles[role], photo: profiles[role].avatar || defaults[role].photo };
  }

  function apply() {
    for (const role of Object.keys(defaults)) {
      const profile = get(role);
      room.style.setProperty(`--if-avatar-${role}`, `url("${profile.photo}")`);
      room.querySelectorAll(`[data-profile-name="${role}"]`).forEach(node => { node.textContent = profile.name; });
      room.querySelector(`[data-profile-photo="${role}"]`)?.setAttribute('aria-label', `${profile.name} profile photo`);
    }
  }

  function initialize(element) {
    room = element;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved) {
        if (saved.version !== 1) throw Error('Unknown profiles');
        for (const role of Object.keys(defaults)) {
          const profile = saved.profiles?.[role];
          if (!profile || typeof profile.name !== 'string' || !profile.name.trim() || profile.name.length > 60
              || (profile.avatar !== null && (typeof profile.avatar !== 'string'
              || profile.avatar.length > 200000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(profile.avatar)))) {
            throw Error('Invalid profile');
          }
        }
        profiles = saved.profiles;
      }
    } catch {
      warning = 'Saved profiles could not be read. Defaults are shown; stored data is kept.';
    }
    apply();
  }

  function markup() {
    return `<section class="our-profiles"><h3>Our profiles</h3><p>Your little corner, with familiar faces.</p>
      ${Object.keys(defaults).map(role => `<form class="our-profile" data-profile-role="${role}">
        <h4>${role === 'yueyue' ? 'You' : 'Your companion'}</h4>
        <label class="profile-photo-picker"><img alt="${role === 'yueyue' ? 'Your' : 'Companion'} profile preview"><span>Change photo</span><input type="file" accept="image/png,image/jpeg,image/webp" aria-label="${role === 'yueyue' ? 'Your' : 'Companion'} profile photo"></label>
        <label class="profile-name-field">Name<input type="text" name="profileName" maxlength="60" required aria-label="${role === 'yueyue' ? 'Your' : 'Companion'} name" autocomplete="off"></label>
        <div class="profile-actions"><button type="submit">Save profile</button><button type="button" data-profile-reset>Restore default photo</button></div>
        <p class="profile-status" role="status"></p></form>`).join('')}</section>`;
  }

  function bind(panel) {
    const currentBinding = ++binding;
    panel.querySelectorAll('[data-profile-role]').forEach(form => {
      const role = form.dataset.profileRole;
      let draft = get(role);
      let photoVersion = 0;
      const preview = form.querySelector('img');
      const name = form.querySelector('[name="profileName"]');
      const submit = form.querySelector('[type="submit"]');
      const status = form.querySelector('.profile-status');
      preview.src = draft.photo;
      name.value = draft.name;
      status.textContent = warning;

      form.querySelector('[type="file"]').addEventListener('change', async event => {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;
        const version = ++photoVersion;
        submit.disabled = true;
        status.textContent = 'Preparing photo…';
        try {
          const avatar = await window.IFAvatarImages.read(file);
          if (currentBinding !== binding || version !== photoVersion || !form.isConnected) return;
          draft.avatar = avatar;
          preview.src = avatar;
          status.textContent = 'Photo ready. Save profile to keep it.';
        } catch (error) {
          if (currentBinding === binding && version === photoVersion && form.isConnected) status.textContent = error.message;
        } finally {
          if (currentBinding === binding && version === photoVersion) submit.disabled = false;
        }
      });

      form.querySelector('[data-profile-reset]').addEventListener('click', () => {
        photoVersion++;
        submit.disabled = false;
        draft.avatar = null;
        preview.src = defaults[role].photo;
        status.textContent = 'Default photo ready. Save profile to keep it.';
      });

      form.addEventListener('submit', event => {
        event.preventDefault();
        if (submit.disabled) return;
        const nextName = name.value.trim();
        if (!nextName || nextName.length > 60) { status.textContent = 'Enter a name from 1 to 60 characters.'; return; }
        const next = { ...profiles, [role]: { name: nextName, avatar: draft.avatar } };
        try {
          localStorage.setItem(key, JSON.stringify({ version: 1, profiles: next }));
        } catch {
          status.textContent = 'Could not save this profile. Your saved profile is kept. Please try again.';
          return;
        }
        profiles = next;
        apply();
        warning = '';
        status.textContent = 'Profile saved on this device.';
      });
    });
  }

  window.IFOurProfiles = { initialize, get, markup, bind, leave() { binding++; } };
})();
