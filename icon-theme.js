(() => {
  ﻿const storageKey = 'if.iconTheme';
  const themes = ['classic', 'clear'];

  function initializeIconTheme(room) {
    let savedTheme;
    try {
      savedTheme = localStorage.getItem(storageKey);
    } catch {
      // A blocked browser store must not prevent the phone from opening.
    }
    room.dataset.iconTheme = themes.includes(savedTheme) ? savedTheme : 'classic';
  }

  function previewIcons(theme) {
    return ['phone', 'messages', 'photos', 'settings', 'contacts', 'playtogether', 'files', 'tools', 'notes', 'music', 'worldbook'].map(name => {
      const source = theme === 'classic' ? `apple-${name}.png` : `clear-${name}.svg`;
      const artwork = name === 'worldbook' ? 'wuxiang.svg' : theme === 'classic' && name === 'playtogether' ? 'classic-playtogether.svg' : source;
      return `<span class="theme-preview-icon"><img src="assets/icons/${artwork}" alt="" width="32" height="32"></span>`;
    }).join('');
  }

  function iconThemeSettingsMarkup() {
    return `<p class="eyebrow">MAKE IT YOURS</p>
      <h2>Settings</h2>
      <p class="panel-subtitle">A little space, just the way you like it.</p>
      ${window.IFAPISettings.markup()}
      ${window.IFOurProfiles.markup()}
      ${window.IFAppearance.markup()}
      <fieldset class="icon-theme-picker">
        <legend>App icons</legend>
        <label class="theme-choice" data-preview-theme="classic">
          <input type="radio" name="icon-theme" value="classic">
          <span class="theme-choice-title">Classic</span>
          <span class="theme-preview" aria-hidden="true">${previewIcons('classic')}</span>
          <span class="theme-choice-note">Familiar colors</span>
        </label>
        <label class="theme-choice" data-preview-theme="clear">
          <input type="radio" name="icon-theme" value="clear">
          <span class="theme-choice-title">Clear</span>
          <span class="theme-preview" aria-hidden="true">${previewIcons('clear')}</span>
          <span class="theme-choice-note">A little glass</span>
        </label>
      </fieldset>
      <p class="theme-save-status" role="status"></p>
      <div class="settings-room-note"><span>YOUR LITTLE WORLD</span><h3>Let the light in.</h3><p>A frosted home screen.<br>A window that follows your day.</p></div>`;
  }

  function bindIconThemeSettings(panel, room) {
    window.IFAPISettings.bind(panel);
    window.IFOurProfiles.bind(panel);
    window.IFAppearance.bind(panel);
    const choices = panel.querySelectorAll('input[name="icon-theme"]');
    const status = panel.querySelector('.theme-save-status');
    choices.forEach(input => {
      input.checked = input.value === room.dataset.iconTheme;
      input.addEventListener('change', () => {
        if (!input.checked || !themes.includes(input.value)) return;
        room.dataset.iconTheme = input.value;
        try {
          localStorage.setItem(storageKey, input.value);
          status.textContent = 'Saved on this device.';
        } catch {
          status.textContent = 'Applied for now. This browser cannot save your choice.';
        }
      });
    });
  }

  window.IFIconTheme = { initializeIconTheme, iconThemeSettingsMarkup, bindIconThemeSettings };
})();
