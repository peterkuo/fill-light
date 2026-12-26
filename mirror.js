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

// Keep the normal path asynchronous. Only pay for the base64 copy on fallback.
function encodeStill(canvas) {
  const prefix = 'data:image/jpeg;base64,';
  const data = canvas.toDataURL('image/jpeg', .95);
  if (!data.startsWith(prefix) || data.length === prefix.length) throw Error('JPEG unavailable');
  const bytes = atob(data.slice(prefix.length));
  const buffer = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) buffer[i] = bytes.charCodeAt(i);
  return new Blob([buffer], { type: 'image/jpeg' });
}

// Prepare the File before the tap so the native sheet opens with user activation.
function createPhotoActions(el) {
  const download = el('downloadPhoto');
  const save = el('saveToPhotos');
  const share = el('sharePhoto');
  const direct = el('directDownload');
  const hint = el('photoHint');
  let file = null;
  let pending = false;
  let apple = false;
  let status = '';
  let labels;

  function render() {
    const useSheet = apple && !!file && status !== 'shareError';
    save.hidden = !useSheet;
    download.hidden = useSheet;
    direct.hidden = !useSheet;
    share.hidden = !file;
    share.disabled = save.disabled = pending;
    if (!labels) return;
    for (const [control, label] of [[share, labels.sharePhoto], [direct, labels.downloadJpeg]]) {
      control.title = label;
      control.setAttribute('aria-label', label);
    }
    hint.textContent = labels[status] || '';
  }
  function clear() {
    file = null;
    pending = false;
    status = '';
    for (const link of [download, direct]) {
      link.removeAttribute('href');
      link.removeAttribute('download');
    }
    render();
  }
  function prepare(blob, url) {
    const name = 'fill-light-' + Date.now() + '.jpg';
    for (const link of [download, direct]) {
      link.setAttribute('href', url);
      link.download = name;
    }
    const nav = globalThis.navigator;
    // iPadOS can request desktop pages and identify as a touch-capable Mac.
    apple = /iPhone|iPad|iPod/.test(nav?.userAgent) ||
      (nav?.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    if (nav?.share && nav.canShare && typeof File === 'function') {
      try {
        const jpeg = new File([blob], name, { type: 'image/jpeg' });
        if (nav.canShare({ files: [jpeg] })) file = jpeg;
      } catch { /* File sharing may be restricted. Keep the download link. */ }
    }
    status = apple && file ? 'appleSave' : 'downloadHint';
    render();
  }
  async function openSheet() {
    if (pending || !file || !el('review').open || document.hidden) return;
    const current = file;
    pending = true;
    render();
    try {
      await navigator.share({ files: [current] });
      if (current === file) status = apple ? 'appleSave' : 'downloadHint';
    } catch (error) {
      // A dismissal must never start a download or discard the photo.
      if (current === file && error?.name !== 'AbortError') status = 'shareError';
    } finally {
      if (current === file) {
        pending = false;
        render();
      }
    }
  }
  save.onclick = share.onclick = openSheet;
  return { prepare, clear, translate(t) { labels = t; render(); } };
}

function createShutter(el, video, closeCamera, message, hooks) {
  const timer = el('timer');
  const shutter = el('shutter');
  const counter = el('countdown');
  const review = el('review');
  const photo = el('photo');
  const actions = createPhotoActions(el);
  let labels;
  let delay = 0;
  let timeout;
  let encodeTimer;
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
    clearTimeout(encodeTimer);
    deadline = 0;
    busy = false;
    render();
  }
  function clearPhoto() {
    if (!url) return;
    photo.removeAttribute('src');
    actions.clear();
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
    let frame;
    try { frame = selfieFrame(video); }
    catch { fail(); return; }

    function finish(blob) {
      if (id !== ticket) return;
      if (document.hidden || !video.srcObject) { cancel(); return; }
      clearTimeout(encodeTimer);
      ticket++;
      try {
        // A stalled encoder must not leave the shutter disabled. Encode the
        // frozen canvas, never a later camera frame, and ignore late callbacks.
        if (!blob) blob = encodeStill(frame);
        clearPhoto();
        url = URL.createObjectURL(blob);
        photo.setAttribute('src', url);
        actions.prepare(blob, url);
        review.showModal();
        closeCamera();
      } catch {
        clearPhoto();
        fail();
      } finally {
        frame = null;
      }
    }
    encodeTimer = setTimeout(() => finish(null), 1200);
    try { frame.toBlob(finish, 'image/jpeg', .95); }
    catch { finish(null); }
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
  review.onclose = () => {
    clearPhoto();
    hooks?.onReviewClose?.();
  };
  el('dismiss').onclick = () => review.close();
  el('retake').onclick = () => {
    if (hooks?.onRetake) {
      hooks.onRetake(() => review.close());
      return;
    }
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
      actions.translate(t);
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
  let generation = 0;
  let stream = null;
  let active = false;
  let standby = false;
  let standbyTimer;
  let retaking = false;
  let size = 0;
  let x = .5, y = .22;
  let drag;

  function clearStandby() {
    clearTimeout(standbyTimer);
    standbyTimer = null;
    standby = false;
  }

  function stop() {
    generation++;
    active = false;
    retaking = false;
    clearStandby();
    drag = null;
    button.setAttribute('aria-pressed', 'false');
    button.removeAttribute('aria-busy');
    box.hidden = true;
    video.srcObject = null;
    capture.cancel();
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  // Keep the camera stream briefly warm during photo review so Retake resumes
  // immediately without a cold getUserMedia restart. Always release on dismiss,
  // timeout, power off, or page hide.
  function holdForReview() {
    if (!stream) { stop(); return; }
    clearStandby();
    standby = true;
    box.hidden = true;
    capture.cancel();
    video.pause?.();
    standbyTimer = setTimeout(() => { if (standby) stop(); }, 15000);
  }

  async function resumeOrReopen(closeReview) {
    const canResume = standby && stream &&
      stream.getVideoTracks().some(track => !track.readyState || track.readyState === 'live');
    retaking = canResume;
    closeReview();
    retaking = false;
    if (!canResume) {
      stop();
      button.click();
      return;
    }
    clearStandby();
    const id = generation;
    box.hidden = false;
    place();
    try {
      await video.play?.();
      if (id === generation) capture.render();
    } catch {
      if (id === generation) { stop(); button.click(); }
    }
  }

  const capture = createShutter(el, video, holdForReview, message, {
    onRetake: resumeOrReopen,
    onReviewClose: () => { if (!retaking && standby) stop(); }
  });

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
