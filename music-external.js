/* Controls whichever music app is playing on this phone; never touches the network. */
(() => {
  let timer = null;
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
  window.IFMusicExternal = {available, state, permission, openPermission, control, start, stop};
})();
