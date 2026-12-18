'use strict';

const el = id => document.getElementById(id);
const root = document.documentElement;
const main = document.querySelector('main');
const theme = document.querySelector('meta[name=theme-color]');
const dialog = document.querySelector('dialog');
const language = el('language');
const screenButton = el('screen');
const brightness = el('brightness');
const temperature = el('temperature');
const presets = document.querySelectorAll('[data-k]');
const storageKey = 'webFillLight.language';
const lightKey = 'webFillLight.light';
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
let t;
let mode = 'controls';
let noticeTimer;

try {
  choice ||= matchLanguage(localStorage.getItem(storageKey));
  const saved = JSON.parse(localStorage.getItem(lightKey));
  if (Number.isInteger(saved?.level) && saved.level >= 1 && saved.level <= 100 &&
      Number.isInteger(saved.k) && saved.k >= 2500 && saved.k <= 7500 && saved.k % 100 === 0) {
    brightness.value = saved.level;
    temperature.value = saved.k;
  }
} catch { /* Private browsing and file URLs may restrict storage. */ }

function saveLight() {
  try {
    localStorage.setItem(lightKey, JSON.stringify({ level: +brightness.value, k: +temperature.value }));
  } catch {}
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

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code];
  root.lang = code;
  root.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close', 'power']) label(id, t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  updateFullscreen();
  screenButton.setAttribute('aria-label', t[mode === 'controls' ? 'hide' : mode === 'off' ? 'on' : 'show']);
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => { dialog.showModal(); dialog.scrollTop = 0; };

function notify(message = '') {
  clearTimeout(noticeTimer);
  el('notice').textContent = message;
  if (message) noticeTimer = setTimeout(() => notify(), 3200);
}
document.addEventListener('fullscreenchange', updateFullscreen);
el('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await root.requestFullscreen();
  } catch { notify(t.fullError); }
};

// Approximate display colors. 6500 K at 100% uses every RGB channel at full value.
const tones = [
  [2500, 255, 159, 73], [3000, 255, 188, 120], [4000, 255, 220, 180],
  [5000, 255, 240, 220], [6500, 255, 255, 255], [7000, 222, 237, 255],
  [7500, 190, 218, 255]
];
function lightColor(k, level) {
  const end = tones.findIndex(stop => stop[0] >= k);
  const b = tones[end];
  const a = tones[Math.max(0, end - 1)];
  const ratio = end ? (k - a[0]) / (b[0] - a[0]) : 0;
  return [1, 2, 3].map(i => Math.round((a[i] + (b[i] - a[i]) * ratio) * level / 100));
}

function paint() {
  const level = +brightness.value;
  const k = +temperature.value;
  const rgb = lightColor(k, mode === 'off' ? 0 : level);
  const color = '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
  root.style.backgroundColor = theme.content = color;
  // Choose readable header icons even at intermediate light settings.
  const linear = rgb.map(c => c <= 10 ? c / 3294.6 : ((c / 255 + .055) / 1.055) ** 2.4);
  const luminance = .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
  const dark = luminance < .18;
  root.classList.toggle('dark', dark);
  root.classList.toggle('mid', luminance > .075 && luminance < .46);
  root.style.setProperty('--ink', dark ? '#fff' : luminance < .46 ? '#000' : '#211c17');
  el('level').textContent = brightness.ariaValueText = level + '%';
  el('kelvin').textContent = temperature.ariaValueText = k + ' K';
  brightness.style.setProperty('--pct', ((level - 1) / 99 * 100) + '%');
  for (const button of presets) button.setAttribute('aria-pressed', String(+button.dataset.k === k));
}

for (const input of [brightness, temperature]) {
  input.oninput = paint;
  input.onchange = () => {
    saveLight();
    if (input === brightness && brightness.value === '100') notify(t.maxHint);
  };
}
for (const button of presets) button.onclick = () => {
  temperature.value = button.dataset.k;
  paint();
  saveLight();
};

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
  if (mode === 'controls') delete main.dataset.mode;
  else main.dataset.mode = mode;
  screenButton.querySelector(':scope > svg')?.remove();
  if (mode === 'off') screenButton.append(el('power').firstElementChild.cloneNode(true));
  screenButton.setAttribute('aria-label', t[mode === 'controls' ? 'hide' : mode === 'off' ? 'on' : 'show']);
  paint();
  screenButton.focus({ preventScroll: true });
  syncWakeLock();
}
el('power').onclick = () => setMode('off');
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mode !== 'controls') setMode('controls');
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
  drag = { id: event.pointerId, y: event.clientY, level: +brightness.value };
  screenButton.setPointerCapture(event.pointerId);
};
screenButton.onpointermove = event => {
  if (!drag || event.pointerId !== drag.id) return;
  const dy = drag.y - event.clientY;
  if (!moved && Math.abs(dy) < 8) return;
  moved = true;
  brightness.value = drag.level + Math.round(dy * 100 / Math.min(innerHeight * .55, 420));
  paint();
  if (mode === 'light') notify(el('level').textContent);
  else if (brightness.value === '100') notify(t.maxHint);
};
screenButton.onlostpointercapture = event => {
  if (event.pointerId !== drag?.id) return;
  if (moved) {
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
paint();
