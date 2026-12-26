'use strict';

const el = id => document.getElementById(id);
const root = document.documentElement;
const main = document.querySelector('main');
const theme = document.querySelector('meta[name=theme-color]');
const dialog = document.querySelector('dialog');
const language = el('language');

// Reserve scroll space only while the keyboard covers the bottom of the page.
if (window.visualViewport) {
  const view = window.visualViewport;
  const field = el('hex');
  let frame;
  function fitInput() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const editing = document.activeElement === field && view.scale === 1;
      const covered = editing ? innerHeight - view.height : 0;
      document.documentElement.style.paddingBottom = covered > 1 ? covered + 'px' : '';
      if (covered <= 1) return;
      const row = field.closest('.custom').getBoundingClientRect();
      const area = row.height + 16 <= view.height ? row : field.getBoundingClientRect();
      const top = view.offsetTop + 8, bottom = view.offsetTop + view.height - 8;
      if (area.bottom > bottom) window.scrollBy(0, area.bottom - bottom);
      else if (area.top < top) window.scrollBy(0, area.top - top);
    });
  }
  field.addEventListener('focus', fitInput);
  field.addEventListener('blur', fitInput);
  view.addEventListener('resize', fitInput);
}

const screenButton = el('screen');
const brightness = el('brightness');
const temperature = el('temperature');
const choices = el('choices');
const sections = ['palette', 'scenes', 'tune', 'favorites'];
const favoritesKey = 'webFillLight.favorites';
let tab = 'palette';
let side = 'a';
let light = Light.setup();
let favorites = [];
const mirror = createMirror(el, key => notify(t[key]));
const storageKey = 'webFillLight.language';
const lightKey = 'webFillLight.light';
const schemaKey = 'webFillLight.schemaVersion';
const SCHEMA_VERSION = 2;
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
let t;
let mode = 'controls';
let noticeTimer;
let noticeFadeTimer;
let shareTimer;

// Show a low-profile recovery bar on unexpected runtime errors instead of a dead screen.
function showCrash() {
  const bar = el('crashBar');
  if (!bar) return;
  if (t) {
    if (el('crashText')) el('crashText').textContent = t.crashMessage;
    if (el('crashReset')) el('crashReset').textContent = t.resetSettings;
    if (el('crashReload')) el('crashReload').textContent = t.reloadApp;
    if (el('crashClose')) label('crashClose', t.close);
  }
  bar.hidden = false;
}
window.addEventListener('error', showCrash);
window.addEventListener('unhandledrejection', showCrash);
if (el('crashReset')) el('crashReset').onclick = () => {
  for (const key of [storageKey, lightKey, favoritesKey, schemaKey]) {
    try { localStorage.removeItem(key); } catch {}
  }
  location.reload();
};
if (el('crashReload')) el('crashReload').onclick = () => location.reload();
if (el('crashClose')) el('crashClose').onclick = () => { el('crashBar').hidden = true; };

function safeGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function safeSet(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
function safeJSON(key) {
  const raw = safeGet(key);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
function unwrapSchema(value) {
  return value && typeof value === 'object' && 'schemaVersion' in value && 'data' in value
    ? value.data : value;
}

choice ||= matchLanguage(safeGet(storageKey));
light = Light.read(unwrapSchema(safeJSON(lightKey))) || light;
const sharedLight = Light.fromParams(new URLSearchParams(location.search));
if (sharedLight) light = sharedLight;
const storedFavorites = unwrapSchema(safeJSON(favoritesKey));
if (Array.isArray(storedFavorites)) favorites = storedFavorites.map(Light.read).filter(Boolean);
const storedSchema = Number(safeGet(schemaKey));
if ((safeGet(storageKey) || safeGet(lightKey) || safeGet(favoritesKey)) &&
    (!Number.isInteger(storedSchema) || storedSchema < SCHEMA_VERSION)) {
  safeSet(schemaKey, String(SCHEMA_VERSION));
}

function saveLight() {
  safeSet(lightKey, JSON.stringify(light));
  safeSet(schemaKey, String(SCHEMA_VERSION));
}

el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function label(id, text) {
  el(id).setAttribute('aria-label', text);
  el(id).title = text;
}

function updateFullscreen() {
  const full = !!document.fullscreenElement;
  el('full').hidden = !document.fullscreenEnabled;
  el('full').setAttribute('aria-pressed', String(full));
  label('full', full ? t.exit : t.full);
  el('full').querySelector('path').setAttribute('d', full
    ? 'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6'
    : 'M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5');
}

function renderRich(node, text) {
  const parts = String(text || '').split(/\*\*([^*]+)\*\*/g);
  node.replaceChildren();
  parts.forEach((part, i) => {
    if (!part) return;
    if (i % 2 === 1) {
      const strong = document.createElement('strong');
      strong.textContent = part;
      node.append(strong);
    } else node.append(document.createTextNode(part));
  });
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code];
  root.lang = code;
  updateInstallName(code);
  root.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close', 'power']) label(id, t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  for (const node of document.querySelectorAll('[data-rich]')) renderRich(node, t[node.dataset.rich]);
  el('moreApps').setAttribute('aria-label', t.moreAppsLabel);
  if (el('crashClose')) label('crashClose', t.close);
  resetShareFeedback();
  for (const id of ['camera', 'custom', 'brightness', 'swap', 'feather', 'rotate', 'split', 'ratio'])
    if (el(id)) label(id, t[id]);
  label('preview', t.camera);
  label('stop', t.close);
  label('size', t.resize);
  label('dismiss', t.close);
  mirror.translate(t);
  label('seam', t.ratio);
  updateFullscreen();
  renderChoices();
  paint();
  screenButton.setAttribute('aria-label', t[mode === 'controls' ? 'hide' : mode === 'off' ? 'on' : 'show']);
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  if (choice) {
    safeSet(storageKey, choice);
    safeSet(schemaKey, String(SCHEMA_VERSION));
  } else {
    try { localStorage.removeItem(storageKey); } catch {}
  }
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });
function resetShareFeedback() {
  clearTimeout(shareTimer);
  const status = el('shareAppStatus');
  for (const [btnId, labelId, key] of [
    ['shareApp', 'shareAppLabel', 'shareApp'],
    ['shareLight', 'shareLightLabel', 'shareLight']
  ]) {
    const btn = el(btnId);
    const text = el(labelId);
    if (btn) btn.classList.toggle('copied', false);
    if (text && t) text.textContent = t[key];
  }
  if (status) {
    status.textContent = '';
    status.classList.toggle('sr-only', true);
  }
}
el('help').onclick = () => {
  mirror.cancel();
  resetShareFeedback();
  dialog.showModal();
  dialog.scrollTop = 0;
};
async function shareLink(btnId, labelId, shareUrl) {
  const btn = el(btnId);
  const text = el(labelId);
  const status = el('shareAppStatus');
  if (!btn || btn.disabled) return;
  btn.disabled = true;
  resetShareFeedback();
  try {
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: shareUrl });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        btn.classList.toggle('copied', true);
        if (text) text.textContent = '✓ ' + t.shareCopied;
        if (status) status.textContent = t.shareCopied;
        shareTimer = setTimeout(resetShareFeedback, 1800);
        return;
      } catch { /* Fallback to selectable URL below. */ }
    }
    if (status) {
      status.classList.toggle('sr-only', false);
      status.textContent = shareUrl;
    }
  } finally {
    btn.disabled = false;
  }
}
if (el('shareApp')) {
  el('shareApp').onclick = () => {
    const shareUrl = 'https://peterkuo.github.io/fill-light/' + (choice ? '?lang=' + encodeURIComponent(choice) : '');
    return shareLink('shareApp', 'shareAppLabel', shareUrl);
  };
}
if (el('shareLight')) {
  el('shareLight').onclick = () => {
    const params = Light.toParams(light);
    if (choice) params.set('lang', choice);
    const shareUrl = 'https://peterkuo.github.io/fill-light/?' + params.toString();
    return shareLink('shareLight', 'shareLightLabel', shareUrl);
  };
}

function notify(message = '') {
  clearTimeout(noticeTimer);
  clearTimeout(noticeFadeTimer);
  const box = el('notice');
  box.textContent = message;
  if (!message) {
    box.removeAttribute('data-state');
    return;
  }
  box.setAttribute('data-state', 'show');
  noticeFadeTimer = setTimeout(() => {
    box.setAttribute('data-state', 'fade');
    noticeTimer = setTimeout(() => {
      box.textContent = '';
      box.removeAttribute('data-state');
    }, 220);
  }, 1800);
}
document.addEventListener('fullscreenchange', updateFullscreen);
el('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await root.requestFullscreen();
  } catch { notify(t.fullError); }
};

function options() {
  if (tab === 'favorites') return favorites.map((s, i) => [String(i + 1), s]);
  return Object.entries(tab === 'scenes' ? Light.scenes : Light.palette);
}

function selectLight(value) {
  if (typeof value === 'object') {
    light = { ...value };
    side = 'a';
  } else light[side] = value;
  paint();
  saveLight();
}

function renderChoices() {
  for (const id of sections) el(id).setAttribute('aria-pressed', String(tab === id));
  choices.hidden = tab === 'tune';
  el('adjust').hidden = !choices.hidden;
  choices.replaceChildren();
  if (choices.hidden) return;
  if (tab === 'favorites' && !favorites.length) {
    choices.textContent = t.empty;
    return;
  }
  for (const [key, value] of options()) {
    const button = document.createElement('button');
    const swatch = document.createElement('i');
    const name = document.createElement('span');
    name.textContent = tab === 'favorites' ? key + ' · ' + value.level + '%' : t[key];
    button.dataset.key = key;
    if (typeof value === 'number') button.dataset.k = value;
    swatch.style.background = typeof value === 'object'
      ? Light.background(value, 100) : Light.color(value);
    button.append(swatch, name);
    button.onclick = () => selectLight(value);
    choices.append(button);
  }
  choices.scrollTop = 0;
}

function selected(value) {
  return typeof value === 'object' ? Light.same(light, value)
    : Light.color(light[side]) === Light.color(value);
}

function paint() {
  const { a, b, split, ratio, level } = light;
  const off = mode === 'off';
  const color = Light.color(a, off ? 0 : level);
  root.style.backgroundColor = theme.content = color;
  root.style.backgroundImage = split && !off ? Light.background(light) : 'none';
  const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  // Choose readable header icons even at intermediate light settings.
  const linear = rgb.map(c => c <= 10 ? c / 3294.6 : ((c / 255 + .055) / 1.055) ** 2.4);
  const luminance = .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
  const dark = luminance < .18;
  root.classList.toggle('dark', dark);
  root.classList.toggle('mid', luminance > .075 && luminance < .46);
  root.style.setProperty('--ink', dark ? '#fff' : luminance < .46 ? '#000' : '#211c17');
  main.classList.toggle('divided', !!split);
  main.classList.toggle('stacked', split === 'y');
  brightness.value = level;
  el('level').textContent = brightness.ariaValueText = level + '%';
  brightness.style.setProperty('--pct', ((level - 1) / 99 * 100) + '%');
  const v = light[side];
  const isK = typeof v === 'number';
  el('custom').value = Light.color(v);
  if (document.activeElement !== el('hex')) el('hex').value = Light.color(v).toUpperCase();
  temperature.value = isK ? v : 5000;
  el('kelvin').textContent = temperature.ariaValueText = isK ? v + ' K' : t.custom;
  el('kelvin').classList.toggle('muted', !isK);
  const items = choices.hidden ? [] : options();
  Array.from(choices.children).forEach((button, i) => {
    button.setAttribute('aria-pressed', String(selected(items[i][1])));
  });
  const saved = favorites.some(s => Light.same(s, light));
  el('heart').setAttribute('aria-pressed', String(saved));
  label('heart', saved ? t.remove : t.save);
  el('split').setAttribute('aria-pressed', String(!!split));
  if (el('feather')) el('feather').setAttribute('aria-pressed', String(!!light.soft));
  el('mix').hidden = !split;
  el('first').setAttribute('aria-pressed', String(side === 'a'));
  el('second').setAttribute('aria-pressed', String(side === 'b'));
  el('first').style.setProperty('--chip', Light.color(a));
  el('second').style.setProperty('--chip', Light.color(b));
  el('ratio').value = ratio;
  el('percent').textContent = el('ratio').ariaValueText = ratio + '%';
  el('ratio').style.setProperty('--pct', (ratio - 10) * 1.25 + '%');
  positionSeam();
}

for (const id of sections) el(id).onclick = () => {
  tab = id;
  renderChoices();
  paint();
};

el('heart').onclick = () => {
  const index = favorites.findIndex(s => Light.same(light, s));
  if (index < 0) favorites.unshift({ ...light });
  else favorites.splice(index, 1);
  if (safeSet(favoritesKey, JSON.stringify(favorites))) {
    safeSet(schemaKey, String(SCHEMA_VERSION));
    notify(index < 0 ? t.saved : t.removed);
  } else {
    notify(t.temporary);
  }
  if (tab === 'favorites') renderChoices();
  paint();
};

brightness.oninput = () => { light.level = +brightness.value; paint(); };
brightness.onchange = () => {
  saveLight();
  if (light.level === 100) notify(t.maxHint);
};
temperature.oninput = () => { light[side] = +temperature.value; paint(); };
el('custom').oninput = () => { light[side] = el('custom').value; paint(); };
temperature.onchange = el('custom').onchange = saveLight;
el('hex').oninput = e => {
  const value = e.target.value.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(value) && '#' + value !== Light.color(light[side])) {
    selectLight('#' + value);
  }
};
el('hex').onkeydown = e => {
  if (e.key === 'Enter') e.target.blur();
  if (e.key === 'Escape') { e.target.value = Light.color(light[side]); e.target.blur(); }
};
el('hex').onblur = e => {
  const value = e.target.value.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(value)) {
    if ('#' + value !== Light.color(light[side])) selectLight('#' + value);
  } else notify(t.hexError);
  e.target.value = Light.color(light[side]).toUpperCase();
};

function changeSplit() {
  paint();
  saveLight();
}
el('split').onclick = () => {
  light.split = light.split ? '' : 'x';
  if (!light.split) delete light.soft;
  side = 'a';
  if (light.split && Light.color(light.a) === Light.color(light.b))
    light.b = Light.color(light.a) === Light.color(3000) ? 7000 : 3000;
  changeSplit();
};
if (el('feather')) el('feather').onclick = () => {
  if (light.soft) delete light.soft;
  else light.soft = true;
  changeSplit();
};
function editSide(next) {
  side = next;
  if (tab === 'scenes' || tab === 'favorites') { tab = 'palette'; renderChoices(); }
  paint();
}
el('first').onclick = () => editSide('a');
el('second').onclick = () => editSide('b');
el('swap').onclick = () => {
  [light.a, light.b] = [light.b, light.a];
  changeSplit();
};
el('rotate').onclick = () => {
  light.split = light.split === 'x' ? 'y' : 'x';
  changeSplit();
};
el('ratio').oninput = () => { light.ratio = +el('ratio').value; paint(); };
el('ratio').onchange = saveLight;

const seam = el('seam');
function positionSeam() {
  seam.hidden = !light.split || mode !== 'controls';
  if (seam.hidden) return;
  const area = screenButton.getBoundingClientRect();
  const horizontal = light.split === 'x';
  const x = horizontal ? innerWidth * light.ratio / 100 : area.left + area.width / 2;
  const y = horizontal ? area.top + area.height / 2 : innerHeight * light.ratio / 100;
  seam.hidden = x < area.left + 18 || x > area.right - 18 || y < area.top + 18 || y > area.bottom - 18;
  seam.style.left = x + 'px';
  seam.style.top = y + 'px';
}
seam.onpointerdown = e => seam.setPointerCapture(e.pointerId);
seam.onpointermove = e => {
  if (!seam.hasPointerCapture(e.pointerId)) return;
  const fraction = light.split === 'x' ? e.clientX / innerWidth : e.clientY / innerHeight;
  light.ratio = Math.min(90, Math.max(10, Math.round(fraction * 100)));
  paint();
};
seam.onlostpointercapture = saveLight;
seam.onclick = e => { if (!e.detail) el('ratio').focus(); };
function fit() { positionSeam(); mirror.place(); }
window.addEventListener('resize', fit);
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(screenButton);

// Keep the display awake only while the unobstructed light is in use.
let lock;
let pending = false;
const shouldStayAwake = () => mode === 'light' && !document.hidden;
async function syncWakeLock() {
  if (!shouldStayAwake()) {
    const old = lock;
    lock = null;
    if (old) await old.release().catch(() => {});
    return;
  }
  if (pending || lock) return;
  pending = true;
  try {
    const acquired = await navigator.wakeLock.request('screen');
    if (!shouldStayAwake()) {
      await acquired.release();
      return;
    }
    lock = acquired;
    acquired.addEventListener('release', () => {
      if (lock !== acquired) return;
      lock = null;
      if (shouldStayAwake()) notify(t.sleep);
    });
  } catch {
    if (shouldStayAwake()) notify(t.sleep);
  } finally { pending = false; }
}
document.addEventListener('visibilitychange', syncWakeLock);
window.addEventListener('pageshow', syncWakeLock);

function setMode(next) {
  mode = next;
  notify();
  if (mode === 'off') mirror.stop();
  if (mode === 'controls') delete main.dataset.mode;
  else main.dataset.mode = mode;
  screenButton.querySelector(':scope > svg')?.remove();
  if (mode === 'off') screenButton.append(el('power').firstElementChild.cloneNode(true));
  screenButton.setAttribute('aria-label', t[mode === 'controls' ? 'hide' : mode === 'off' ? 'on' : 'show']);
  paint();
  screenButton.focus({ preventScroll: true });
  mirror.place();
  syncWakeLock();
}
function stepLight(direction) {
  const entries = tab === 'tune' ? Object.entries(Light.palette) : options();
  if (!entries.length) return;
  const i = entries.findIndex(([, v]) => selected(v));
  const delta = direction * (root.dir === 'rtl' ? -1 : 1);
  const next = i < 0 ? (delta > 0 ? 0 : entries.length - 1) : (i + delta + entries.length) % entries.length;
  const [key, value] = entries[next];
  selectLight(value);
  if (mode === 'light') notify(t[key] || key);
}

el('power').onclick = () => setMode('off');
document.addEventListener('keydown', event => {
  if (event.defaultPrevented) return;
  if (event.key === 'Escape') {
    if (el('review').open || dialog.open) return;
    mirror.cancel();
    if (mode !== 'controls') setMode('controls');
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const tag = event.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;
  if (el('review').open || dialog.open) return;
  if (event.key === '?') {
    event.preventDefault?.();
    el('help').click();
    return;
  }
  if (event.key === '0') {
    event.preventDefault?.();
    setMode(mode === 'off' ? 'controls' : 'off');
    return;
  }
  if (event.key === ' ' || event.code === 'Space') {
    if (tag === 'BUTTON' || tag === 'A') {
      if (event.target === screenButton && !el('mirror').hidden && !el('shutter').disabled) {
        event.preventDefault?.();
        el('shutter').click();
      }
      return;
    }
    event.preventDefault?.();
    if (!el('mirror').hidden && !el('shutter').disabled) el('shutter').click();
    else toggleScreen();
    return;
  }
  if (mode === 'off') return;
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault?.();
    const step = event.key === 'ArrowUp' ? 5 : -5;
    light.level = Math.min(100, Math.max(1, light.level + step));
    paint();
    saveLight();
    if (mode === 'light') notify(el('level').textContent);
    else if (light.level === 100) notify(t.maxHint);
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault?.();
    stepLight(event.key === 'ArrowRight' ? 1 : -1);
  }
});

// A short tap toggles the panel. A vertical drag changes only the light level.
let drag;
let moved = false;
let multiTouch = false;
screenButton.addEventListener('touchstart', event => {
  multiTouch = event.touches.length > 1;
}, { passive: true });
screenButton.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  moved = false;
  if (mode === 'off') return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, level: light.level };
  screenButton.setPointerCapture(event.pointerId);
};
screenButton.onpointermove = event => {
  if (!drag || event.pointerId !== drag.id) return;
  const dy = drag.y - event.clientY;
  const dx = event.clientX - drag.x;
  if (!moved && Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
  if (!moved) drag.horizontal = Math.abs(dx) > Math.abs(dy);
  moved = true;
  if (drag.horizontal) {
    drag.dx = dx;
    return;
  }
  light.level = Math.min(100, Math.max(1, drag.level + Math.round(dy * 100 / Math.min(innerHeight * .55, 420))));
  paint();
  if (mode === 'light') notify(el('level').textContent);
  else if (brightness.value === '100') notify(t.maxHint);
};
screenButton.onlostpointercapture = event => {
  if (event.pointerId !== drag?.id) return;
  if (drag.horizontal && Math.abs(drag.dx) >= 36 && !multiTouch && mode !== 'off') {
    stepLight(drag.dx < 0 ? 1 : -1);
  } else if (moved && !drag.horizontal) {
    saveLight();
    if (brightness.value === '100') notify(t.maxHint);
  }
  drag = null;
};
// A browser may suppress the synthetic click for a tap near the end of a swipe.
// Handle a single touch directly and cancel its follow-up click.
screenButton.addEventListener('touchend', event => {
  if (!event.cancelable || event.touches.length || event.changedTouches.length !== 1) return;
  event.preventDefault();
  if (!moved && !multiTouch) toggleScreen();
}, { passive: false });
function toggleScreen() {
  setMode(mode === 'controls' ? 'light' : 'controls');
}
screenButton.onclick = event => {
  if (!moved || !event.detail) toggleScreen();
};
translate();
