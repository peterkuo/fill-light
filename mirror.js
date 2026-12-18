'use strict';

// The camera is opt-in. An outstanding permission request can resolve after
// the user has already switched apps, cancelled, or turned off the light.
function createMirror(el, message) {
  const box = el('mirror');
  const video = el('preview');
  const button = el('camera');
  let generation = 0;
  let stream = null;
  let active = false;
  let size = 0;
  let x = .5, y = .22;
  let drag;

  function stop() {
    generation++;
    active = false;
    drag = null;
    button.setAttribute('aria-pressed', 'false');
    button.removeAttribute('aria-busy');
    box.hidden = true;
    video.srcObject = null;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  function place() {
    if (box.hidden) return;
    const area = el('screen').getBoundingClientRect();
    const gap = 6;
    const w = Math.max(96, area.width - 2 * gap);
    const h = Math.max(72, area.height - 2 * gap);
    const extent = Math.min(w, h);
    const width = Math.min(w, [Math.min(160, extent * .48), extent * .7, extent * .92][size]);
    const bw = Math.max(96, width);
    const bh = Math.min(h, bw * 1.15);
    const dx = w - bw, dy = h - bh;
    box.style.width = bw + 'px';
    box.style.height = bh + 'px';
    box.style.left = area.left + gap + dx * x + 'px';
    box.style.top = area.top + gap + dy * y + 'px';
    return { dx, dy };
  }
  const clamp = v => Math.min(1, Math.max(0, v));
  box.onpointerdown = e => {
    if (!e.isPrimary || e.target.closest('button')) return;
    drag = { id: e.pointerId, left: e.clientX, top: e.clientY, x, y, ...place() };
    box.setPointerCapture(e.pointerId);
  };
  box.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.dx) x = clamp(drag.x + (e.clientX - drag.left) / drag.dx);
    if (drag.dy) y = clamp(drag.y + (e.clientY - drag.top) / drag.dy);
    place();
  };
  box.onlostpointercapture = () => { drag = null; };
  el('size').onclick = () => { size = (size + 1) % 3; place(); };
  el('stop').onclick = stop;
  // Some mobile browsers suppress a quick tap immediately after moving the mirror.
  for (const control of [el('size'), el('stop')]) {
    control.addEventListener('touchend', event => {
      if (!event.cancelable || event.touches.length || event.changedTouches.length !== 1) return;
      const finger = event.changedTouches[0];
      event.preventDefault();
      if (control.contains(document.elementFromPoint(finger.clientX, finger.clientY))) control.click();
    }, { passive: false });
  }
  button.onclick = async () => {
    if (active) { stop(); return; }
    if (!navigator.mediaDevices?.getUserMedia) { message('camError'); return; }
    const id = ++generation;
    active = true;
    button.setAttribute('aria-pressed', 'true');
    button.setAttribute('aria-busy', 'true');
    try {
      const incoming = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      if (generation !== id || document.hidden) {
        incoming.getTracks().forEach(track => track.stop());
        if (id === generation) stop();
        return;
      }
      stream = incoming;
      const track = incoming.getVideoTracks()[0];
      track.addEventListener('ended', () => {
        if (id === generation) { stop(); message('camError'); }
      });
      video.muted = true;
      video.srcObject = incoming;
      box.hidden = false;
      place();
      await video.play();
      if (id === generation) button.removeAttribute('aria-busy');
    } catch {
      if (id === generation) { stop(); message('camError'); }
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  return { stop, place };
}
