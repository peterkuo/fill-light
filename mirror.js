'use strict';

// Match the centered object-fit: cover preview without copying its controls.
// Use source pixels rather than upscaling the little on-screen mirror.
function selfieFrame(video) {
  const { videoWidth: w, videoHeight: h } = video;
  const { width, height } = video.getBoundingClientRect();
  if (!w || !h || !width || !height || video.readyState < 2) throw Error('No camera frame');
  const scale = Math.min(w / width, h / height);
  const canvas = document.createElement('canvas');
  const cw = canvas.width = Math.round(width * scale);
  const ch = canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.translate(cw, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, cw, ch);
  return canvas;
}

function createShutter(el, video, closeCamera, message) {
  const timer = el('timer');
  const shutter = el('shutter');
  const counter = el('countdown');
  const review = el('review');
  const photo = el('photo');
  const download = el('downloadPhoto');
  let labels;
  let delay = 0;
  let timeout;
  let deadline = 0;
  let busy = false;
  let ticket = 0;
  let url;

  function render() {
    if (!labels) return;
    const seconds = delay ? delay + ' s' : '';
    el('seconds').textContent = seconds;
    el('clock').toggleAttribute('hidden', !!delay);
    timer.disabled = busy || !!deadline;
    timer.title = labels.timer + ' · ' + (seconds || labels.now);
    timer.setAttribute('aria-label', timer.title);
    shutter.title = deadline ? labels.cancel : labels.shoot;
    shutter.setAttribute('aria-label', shutter.title);
    shutter.classList.toggle('counting', !!deadline);
    shutter.disabled = busy || video.readyState < 2 || !video.srcObject;
    counter.hidden = !deadline;
    if (!deadline) counter.textContent = '';
  }
  function cancel() {
    ticket++;
    clearTimeout(timeout);
    deadline = 0;
    busy = false;
    render();
  }
  function clearPhoto() {
    if (!url) return;
    photo.removeAttribute('src');
    download.removeAttribute('href');
    URL.revokeObjectURL(url);
    url = null;
  }
  function fail() {
    cancel();
    message('photoError');
  }
  function capture() {
    if (document.hidden || !video.srcObject) { cancel(); return; }
    const id = ++ticket;
    busy = true;
    deadline = 0;
    render();
    try {
      selfieFrame(video).toBlob(blob => {
        if (id !== ticket || document.hidden) return;
        if (!blob) { fail(); return; }
        try {
          clearPhoto();
          url = URL.createObjectURL(blob);
          photo.setAttribute('src', url);
          download.setAttribute('href', url);
          download.download = 'webFillLight-' + Date.now() + '.jpg';
          review.showModal();
          closeCamera();
        } catch {
          clearPhoto();
          fail();
        }
      }, 'image/jpeg', .95);
    } catch { fail(); }
  }
  function tick() {
    if (!deadline || document.hidden) { cancel(); return; }
    const left = deadline - performance.now();
    if (left <= 0) { capture(); return; }
    const seconds = Math.ceil(left / 1000);
    counter.textContent = String(seconds);
    timeout = setTimeout(tick, Math.max(1, left - (seconds - 1) * 1000));
  }
  timer.onclick = () => {
    delay = delay === 0 ? 3 : delay === 3 ? 10 : 0;
    render();
  };
  shutter.onclick = () => {
    if (deadline) { cancel(); return; }
    if (busy || shutter.disabled || document.hidden) return;
    if (!delay) { capture(); return; }
    deadline = performance.now() + delay * 1000;
    render();
    tick();
  };
  video.addEventListener('loadeddata', render);
  video.addEventListener('playing', render);
  video.addEventListener('emptied', cancel);
  review.onclose = clearPhoto;
  el('dismiss').onclick = () => review.close();
  el('retake').onclick = () => {
    review.close();
    el('camera').click();
  };
  window.addEventListener('pagehide', () => {
    if (review.open) review.close();
    clearPhoto();
  });
  return {
    cancel,
    render,
    translate(t) {
      labels = t;
      photo.alt = t.photo;
      render();
    }
  };
}

// The camera is opt-in. An outstanding permission request can resolve after
// the user has already switched apps, cancelled, or turned off the light.
function createMirror(el, message) {
  const box = el('mirror');
  const video = el('preview');
  const button = el('camera');
  const capture = createShutter(el, video, stop, message);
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
    capture.cancel();
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  function place() {
    if (box.hidden) return;
    const area = el('screen').getBoundingClientRect();
    const gap = 6;
    const w = Math.max(96, area.width - 2 * gap);
    const available = Math.max(96, area.height - 2 * gap);
    const sideways = available < 156 && w >= 148;
    box.classList.toggle('sideways', sideways);
    const h = sideways ? available : available - 52;
    const extent = Math.min(w - (sideways ? 52 : 0), h);
    const width = Math.max(96, [Math.min(160, extent * .48), extent * .7, extent * .92][size]);
    const bw = width + (sideways ? 52 : 0);
    const bh = Math.min(h, width * 1.15) + (sideways ? 0 : 52);
    const dx = w - bw, dy = available - bh;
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
  for (const control of [el('size'), el('stop'), el('timer'), el('shutter')]) {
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
        video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1440 } },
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
      if (id === generation) {
        button.removeAttribute('aria-busy');
        capture.render();
      }
    } catch {
      if (id === generation) { stop(); message('camError'); }
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  return { stop, place, cancel: capture.cancel, translate: capture.translate };
}
