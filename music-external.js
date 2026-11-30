/* Controls whichever music app is playing on this phone; never touches the network. */
(() => {
  let timer = null;
  let promptRoot, promptBinding, promptDialog;
  const reminderKey = 'if.music.systemPermission.noReminder.v1';
  function bridge() { return window.IFAndroidMedia; }
  function available() { return Boolean(bridge()); }
  function state() {
    const media = window.IFAndroidMedia;
    if (!media?.state) return {available:false, granted:false, playing:false};
    try { return JSON.parse(media.state() || '{}'); }
    catch { return {available:false, granted:false, playing:false}; }
  }
  function permission() {
    try { return window.IFAndroidMedia?.permission?.() === 'granted'; } catch { return false; }
  }
  function openPermission() {
    try { window.IFAndroidMedia?.openPermission?.(); } catch { /* The settings screen is optional. */ }
  }
  function control(action, value) {
    try { return window.IFAndroidMedia?.control?.(action, value) === true; } catch { return false; }
  }
  function start(onChange) {
    stop();
    if (!available()) return;
    timer = setInterval(onChange, 2000);
    onChange();
  }
  function stop() { if (timer) clearInterval(timer); timer = null; }
  function unmountPrompt() {
    promptBinding?.abort();
    promptDialog?.remove();
    promptDialog = undefined;
    promptRoot = undefined;
  }
  function showPrompt() {
    if (!promptRoot || promptDialog?.open) return;
    const icon = promptRoot.querySelector('[data-music-phone-access]');
    const dialog = document.createElement('dialog');
    dialog.className = 'music-permission-dialog';
    dialog.setAttribute('aria-labelledby','music-permission-title');
    dialog.setAttribute('aria-describedby','music-permission-description');
    dialog.innerHTML = `<button type="button" class="music-permission-close" aria-label="Close">×</button><h3 id="music-permission-title">Control other music apps?</h3><p id="music-permission-description">Allow IF to control music playing in other apps on this phone? Android notification access is required.</p><div class="music-permission-actions"><button type="button" data-permission-allow>Allow</button><button type="button" data-permission-deny>Don't allow</button></div><label class="music-permission-reminder"><input type="checkbox">Don't remind me again</label><small role="status"></small>`;
    const checkbox = dialog.querySelector('input');
    try { checkbox.checked = localStorage.getItem(reminderKey) === 'true'; } catch {}
    const dismiss = allow => {
      try { localStorage.setItem(reminderKey,String(checkbox.checked)); }
      catch { dialog.querySelector('[role=status]').textContent = 'Could not save this preference. Try again.'; return; }
      dialog.close();
      dialog.remove();
      promptDialog = undefined;
      icon.focus({preventScroll:true});
      if (allow && !permission()) openPermission();
    };
    dialog.querySelector('.music-permission-close').addEventListener('click',()=>dismiss(false));
    dialog.querySelector('[data-permission-deny]').addEventListener('click',()=>dismiss(false));
    dialog.querySelector('[data-permission-allow]').addEventListener('click',()=>dismiss(true));
    dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss(false);});
    dialog.addEventListener('keydown',event=>{
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      dismiss(false);
    });
    promptRoot.querySelector('.music-page').append(dialog);
    promptDialog = dialog;
    dialog.showModal();
    dialog.querySelector('.music-permission-close').focus();
  }
  function mountPrompt(root) {
    unmountPrompt();
    if (!available()) return;
    promptRoot = root;
    promptBinding = new AbortController();
    const icon = root.querySelector('[data-music-phone-access]');
    icon.hidden = false;
    icon.addEventListener('click',showPrompt,{signal:promptBinding.signal});
    let suppressed = false;
    try { suppressed = localStorage.getItem(reminderKey) === 'true'; } catch {}
    if (!suppressed) showPrompt();
  }
  window.IFMusicExternal = {available, state, permission, openPermission, control, start, stop, mountPrompt, unmountPrompt};
})();
