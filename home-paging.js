(() => {
  function create({home, viewport, panel, getPage, getCount, previewPage, selectPage, canSwipe, onSwipe}) {
    const track = document.createElement('div');
    track.className = 'home-page-track';
    viewport.append(track);
    track.append(panel);
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:10px;height:10px;zoom:2;visibility:hidden;pointer-events:none';
    document.body.append(probe);
    const legacyZoom = probe.getBoundingClientRect().width < 15;
    probe.remove();
    let gesture, preview, direction = 0, settleTimer;

    function rect(node) {
      const bounds = node.getBoundingClientRect();
      let zoom = 1;
      if (legacyZoom) {
        for (let ancestor = node; ancestor; ancestor = ancestor.parentElement) {
          zoom *= parseFloat(getComputedStyle(ancestor).zoom) || 1;
        }
      }
      return {left:bounds.left * zoom, right:bounds.right * zoom, top:bounds.top * zoom,
        bottom:bounds.bottom * zoom, width:bounds.width * zoom, height:bounds.height * zoom};
    }
    function cancel() {
      clearTimeout(settleTimer);
      settleTimer = undefined;
      gesture = undefined;
      preview?.remove();
      preview = undefined;
      direction = 0;
      track.style.transition = '';
      track.style.transform = '';
      viewport.classList.remove('is-swiping-pages');
    }
    function display(distance) {
      const nextDirection = distance < 0 ? 1 : -1;
      const nextPage = getPage() + nextDirection;
      const available = nextPage >= 0 && nextPage < getCount();
      if (direction !== nextDirection) {
        preview?.remove();
        preview = available ? previewPage(nextPage) : undefined;
        if (preview) {
          preview.setAttribute('aria-hidden', 'true');
          preview.inert = true;
          for (const node of preview.querySelectorAll('[id]')) node.removeAttribute('id');
          for (const node of preview.querySelectorAll('button, input, select, textarea, a, [tabindex]')) node.tabIndex = -1;
          if (nextDirection < 0) track.prepend(preview);
          else track.append(preview);
        }
        direction = nextDirection;
      }
      const width = rect(viewport).width;
      const offset = available ? Math.max(-width, Math.min(width, distance)) : distance * .22;
      const percent = width ? offset / width * 100 : 0;
      track.style.transform = 'translateX(' + ((preview && direction < 0 ? -100 : 0) + percent) + '%)';
    }
    function finish(cancelled) {
      if (!gesture?.active) { gesture = undefined; return; }
      const width = rect(viewport).width;
      const distance = gesture.distance;
      const nextPage = getPage() + direction;
      const flick = Math.abs(distance) > 35 && performance.now() - gesture.started < 260;
      const change = !cancelled && preview && (Math.abs(distance) > width * .25 || flick);
      const offset = change ? (direction > 0 ? -100 : 0) : (preview && direction < 0 ? -100 : 0);
      gesture = undefined;
      onSwipe();
      const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220;
      track.style.transition = 'transform ' + duration + 'ms cubic-bezier(.2,.7,.2,1)';
      track.style.transform = 'translateX(' + offset + '%)';
      settleTimer = setTimeout(() => {
        cancel();
        if (change) selectPage(nextPage);
      }, duration);
    }
    viewport.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.isPrimary === false || settleTimer || !canSwipe()) return;
      if (event.target.closest('input, textarea, select, .card-resize-handle')) return;
      if (event.target.closest('button') && !event.target.closest('.app')) return;
      gesture = {pointerId:event.pointerId, x:event.clientX, y:event.clientY,
        started:performance.now(), distance:0, active:false};
    });
    home.addEventListener('pointermove', event => {
      if (!gesture || event.pointerId !== gesture.pointerId) return;
      const distance = event.clientX - gesture.x;
      const vertical = Math.abs(event.clientY - gesture.y);
      if (!gesture.active) {
        if (vertical > 10 && vertical > Math.abs(distance)) { gesture = undefined; return; }
        if (Math.abs(distance) < 10 || Math.abs(distance) < vertical * 1.3) return;
        gesture.active = true;
        home.setPointerCapture(event.pointerId);
        viewport.classList.add('is-swiping-pages');
        onSwipe();
      }
      event.preventDefault();
      gesture.distance = distance;
      display(distance);
    }, true);
    home.addEventListener('pointerup', event => {
      if (gesture?.pointerId === event.pointerId) finish(false);
    }, true);
    home.addEventListener('pointercancel', event => {
      if (gesture?.pointerId === event.pointerId) finish(true);
    }, true);
    home.addEventListener('lostpointercapture', event => {
      if (event.target === home && gesture?.active) finish(true);
    });
    window.addEventListener('resize', cancel);
    document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
    return {cancel, rect};
  }
  window.IFHomePaging = {create};
})();
