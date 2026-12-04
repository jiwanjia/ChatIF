/* Align isolated native HTML views with their clipped placeholders in the host. */
(() => {
  const mounted = new Map();
  let ticking = false;
  function sync() {
    ticking = false;
    for (const [key, state] of mounted) {
      const node = state.node;
      if (!node.isConnected || node.closest('.app-panel')?.hidden) {
        window.IFAndroidInline.close(key);
        mounted.delete(key);
        continue;
      }
      const rect = node.getBoundingClientRect();
      const clip = node.closest('.chat-message-scroll').getBoundingClientRect();
      const blocked = document.hidden || document.querySelector('.file-preview-modal,.chat-appearance,.chat-message-menu,.chat-choice-modal');
      const visible = !blocked && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden' && rect.bottom > clip.top && rect.top < clip.bottom;
      const geometry = JSON.stringify({x:rect.x,y:rect.y,width:rect.width,height:rect.height,
        top:Math.max(clip.top,0),bottom:Math.min(clip.bottom,innerHeight),scale:devicePixelRatio,zoom:node.offsetWidth ? rect.width / node.offsetWidth : 1,visible});
      if (geometry !== state.geometry) {
        state.geometry = geometry;
        window.IFAndroidInline.layout(key,geometry);
      }
    }
    if (mounted.size) {
      ticking = true;
      requestAnimationFrame(sync);
    }
  }
  function bind(container) {
    if (!window.IFAndroidInline) return;
    for (const node of container.querySelectorAll('[data-native-html]')) {
      const key = node.dataset.htmlSize;
      if (mounted.has(key)) continue;
      mounted.set(key,{node});
      window.IFAndroidInline.open(key,node.dataset.nativeHtml);
    }
    if (!ticking) { ticking = true; requestAnimationFrame(sync); }
  }
  function resized(key,height) {
    const node = mounted.get(key)?.node;
    if (!node || !Number.isFinite(height)) return;
    const scroll = node.closest('.chat-message-scroll');
    const follow = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 72;
    node.style.height = `${Math.max(1,Math.min(32000,height))}px`;
    if (follow) scroll.scrollTop = scroll.scrollHeight;
  }
  function reattach() {
    mounted.clear();
    bind(document);
  }
  window.IFInlineLayout = {bind,resized,reattach};
})();
