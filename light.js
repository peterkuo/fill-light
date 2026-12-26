'use strict';

// A source is either a temperature in kelvin or an unscaled six-digit sRGB color.
const Light = (() => {
  const palette = {
    white: 6500, natural: 5000, warm: 3000, cool: 7000,
    peach: '#ffbfad', rose: '#ffbbd9', lilac: '#d7c2ff', mint: '#c0f6e4'
  };
  const scenes = {
    selfie: setup('#ffdfd2', 90), call: setup('#fff2df', 79),
    makeup: setup('#fffaf6', 100), product: setup(6500, 100),
    dinner: setup('#ffce95', 82), night: setup('#ffbca7', 55),
    sunset: setup('#ff9b62', 93, 'y', '#ffe2ba', 60),
    neon: setup('#d7acff', 83, 'x', '#80deff')
  };
  function setup(a = 5000, level = 100, split = '', b = 7000, ratio = 50, soft = false) {
    const state = { a, b, level, split, ratio };
    if (split && soft) state.soft = true;
    return state;
  }
  const inRange = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const kelvin = n => inRange(n, 2500, 7500) && n % 100 === 0;
  const valid = v => kelvin(v) || (typeof v === 'string' && /^#[a-f0-9]{6}$/.test(v));
  function parseSource(raw) {
    if (typeof raw !== 'string') return null;
    const text = raw.trim().toLowerCase();
    if (/^\d{4}$/.test(text)) {
      const n = Number(text);
      return kelvin(n) ? n : null;
    }
    const hex = text.replace(/^#/, '');
    return /^[a-f0-9]{6}$/.test(hex) ? '#' + hex : null;
  }
  function read(value) {
    if (!inRange(value?.level, 1, 100)) return null;
    if (kelvin(value.k)) return setup(value.k, value.level); // v001
    const { a, b, level, split, ratio, soft } = value;
    if (valid(a) && valid(b) && ['', 'x', 'y'].includes(split) && inRange(ratio, 10, 90))
      return setup(a, level, split, b, ratio, soft === true);
    return null;
  }
  function fromParams(params) {
    if (!params || (!params.has('a') && !params.has('level'))) return null;
    const a = params.has('a') ? parseSource(params.get('a')) : 5000;
    const b = params.has('b') ? parseSource(params.get('b')) : 7000;
    const level = params.has('level') ? Number(params.get('level')) : 100;
    const split = params.get('split') || '';
    const ratio = params.has('ratio') ? Number(params.get('ratio')) : 50;
    const soft = params.get('soft') === '1';
    return read({ a, b, level, split, ratio, soft });
  }
  function toParams(s) {
    const params = new URLSearchParams();
    const encode = v => typeof v === 'number' ? String(v) : v.slice(1);
    params.set('a', encode(s.a));
    params.set('level', String(s.level));
    if (s.split) {
      params.set('split', s.split);
      params.set('b', encode(s.b));
      params.set('ratio', String(s.ratio));
      if (s.soft) params.set('soft', '1');
    }
    return params;
  }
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
  function color(v, level = 100) {
    const rgb = typeof v === 'number' ? lightColor(v, level)
      : [1, 3, 5].map(i => Math.round(parseInt(v.slice(i, i + 2), 16) * level / 100));
    return '#' + rgb.map(n => n.toString(16).padStart(2, '0')).join('');
  }
  function same(s, other) {
    return s.level === other.level && color(s.a) === color(other.a) && s.split === other.split &&
      (!s.split || (s.ratio === other.ratio && !!s.soft === !!other.soft && color(s.b) === color(other.b)));
  }
  function background(s, level = s.level) {
    const a = color(s.a, level);
    if (!s.split) return a;
    const direction = s.split === 'x' ? 'right' : 'bottom';
    const b = color(s.b, level);
    if (s.soft) {
      const start = Math.max(0, s.ratio - 18);
      const end = Math.min(100, s.ratio + 18);
      return 'linear-gradient(to ' + direction + ', ' + a + ' ' + start + '%, ' + b + ' ' + end + '%)';
    }
    return 'linear-gradient(to ' + direction + ', ' + a + ' ' + s.ratio + '%, ' + b + ' ' + s.ratio + '%)';
  }
  return { palette, scenes, read, setup, color, same, background, fromParams, toParams };
})();
