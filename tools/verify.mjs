import './history.test.mjs';
import { homeFiles } from './home.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-(?:text|rich)="([^"]+)"/g)) assert.ok(t[field],field);
    for (const key of ['usage','controls','privacy','shareHelp','limits']) {
      assert.match(t[key], /\*\*[^*]+\*\*/, lang + ' ' + key + ' bold');
      assert.equal((t[key].match(/\*\*/g) || []).length % 2, 0, lang + ' ' + key + ' balanced');
    }
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('Pages lists the automatic entry and each supported language exactly once', () => {
  const base = 'https://peterkuo.github.io/fill-light/';
  const pairs = [['x-default', base], ...Object.keys(messages).map(code => [code, base + '?lang=' + code])];
  const links = [...read('index.html').matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
  assert.deepEqual(links.map(([, lang, href]) => [lang, href]), pairs);
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.deepEqual(urls.map(m => m[1]), pairs.map(([, href]) => href));
  assert.ok(read('site.js').includes(base));
  for (const t of Object.values(messages)) {
    assert.ok(t.installApple.includes('Safari'));
    assert.ok(t.installAndroid.includes('Chrome'));
  }
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const directoryLink = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/g;
  assert.equal((html.match(directoryLink) || []).length, 1);
  assert.doesNotMatch(html.replace(directoryLink, ''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
  assert.match(read('index.html'), /<small class="release" dir="ltr"><span id="version"><\/span> <span class="byline">by TaiOne<\/span><\/small>/);
  assert.match(read('index.html'), /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?<form method="dialog">[\s\S]*?<\/form>\s*<div class="share-app">\s*<button id="shareApp"/);
  for (const prop of ['og:type','og:title','og:description','og:url','og:image']) {
    assert.ok(read('index.html').includes('property="' + prop + '"'), prop);
  }
  for (const token of ['--bg:','--surface:','--ink:','--accent:','--line:','--radius:','--tap-min:']) {
    assert.ok(read('style.css').includes(token), token);
  }
  assert.match(read('style.css'), /prefers-reduced-motion:\s*reduce/);
  assert.match(read('index.html'), /id="crashBar"[^>]*hidden/);
  assert.doesNotMatch(read('app.js'), /localStorage\.clear\s*\(/);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps.includes('TaiOne'), lang + ' moreApps');
    assert.ok(t.moreAppsLabel.includes('TaiOne'), lang + ' moreAppsLabel');
    assert.ok(t.shareApp?.trim(), lang + ' shareApp');
    assert.ok(t.shareCopied?.trim(), lang + ' shareCopied');
  }
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

// Minimal DOM for the actual application and the scripts in the portable build.
function lightApp({ saved, extraStore, wakeLock, mediaDevices, portable = false, search = '' } = {}) {
  const nodes = new Map();
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, {
      dataset: {}, toggleAttribute(key, value) { this[key] = value; }, classList: {toggle() {}}, style: {setProperty() {}},
      options: [], add(option) { this.options.push(option); },
      addEventListener(type, fn) { this['on' + type] = fn; },
      getAttribute(key) { return this[key]; },
      setAttribute(key, value) { this[key] = value; },
      children: [], removeAttribute(key) { delete this[key]; },
      querySelector: node, focus() {}, append(...items) { this.children.push(...items); },
      replaceChildren() { this.children = []; }, remove() {},
      getBoundingClientRect() { return {left:0,top:50,width:400,height:400,right:400,bottom:450}; },
      firstElementChild: {cloneNode() {}}, setPointerCapture() {}
    });
    return nodes.get(id);
  }
  const html = read(portable ? 'offline.html' : 'index.html');
  for (const [, id, value] of html.matchAll(/type="range" id="(\w+)"[^>]+ value="(\d+)"/g)) node(id).value = value;
  let serial = 0;
  const store = new Map([['webFillLight.light', saved]]);
  if (extraStore) for (const [k, v] of Object.entries(extraStore)) store.set(k, v);
  const document = Object.assign(node('document'), {
    documentElement: node('html'), getElementById: node,
    createElement: () => node('child' + serial++), querySelectorAll: () => []
  });
  const source = portable
    ? [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n')
    : ['version.js', 'locales.js', 'home-names.js', 'light.js', 'mirror.js', 'app.js'].map(read).join('\n');
  const context = {
    document, window: node('window'), navigator: {wakeLock, mediaDevices}, innerWidth: 400, innerHeight: 800,
    location: {search}, Option: class {}, URLSearchParams, setTimeout() {}, clearTimeout() {}
  };
  if (!portable) context.localStorage = {
    getItem: key => store.get(key), setItem: (key, value) => store.set(key, value)
  };
  runInNewContext(source, context);
  const get = id => node('choices').children.find(item => String(item.dataset.k) === id || item.dataset.key === id) || node(id);
  return {node: get, store, color: () => document.documentElement.style.backgroundColor};
}

test('color presets, peak white, low light and power restore', () => {
  const {node, color, store} = lightApp({saved: '{"level":109,"k":0}'});
  assert.equal(color(), '#fff0dc');
  node('3000').onclick();
  assert.equal(color(), '#ffbc78');
  node('7000').onclick();
  assert.equal(color(), '#deedff');
  node('temperature').value = '6500';
  node('temperature').oninput();
  assert.equal(color(), '#ffffff');
  assert.equal(node('7000')['aria-pressed'], 'false');
  node('brightness').value = '1';
  node('brightness').oninput();
  node('brightness').onchange();
  assert.equal(color(), '#030303');
  node('power').onclick();
  assert.equal(color(), '#000000');
  node('screen').onclick({detail: 0});
  assert.equal(color(), '#030303');
  assert.equal(lightApp({saved: store.get('webFillLight.light')}).color(), color());
});

test('portable file works without storage, wake lock or network', () => {
  const {node, color} = lightApp({portable: true});
  node('3000').onclick();
  node('screen').onclick({detail: 0});
  assert.equal(node('main').dataset.mode, 'light');
  assert.equal(node('notice').textContent, messages.en.sleep);
  node('document').onkeydown({key: 'Escape'});
  assert.equal(node('main').dataset.mode, undefined);
  assert.equal(color(), '#ffbc78');
});

test('swipe changes brightness, next tap toggles the panel once', () => {
  const {node,store} = lightApp();
  const screen = node('screen');
  const touch = {cancelable:true, touches:[], changedTouches:[{}], preventDefault(){ this.cancelled=true; }};
  const pointer = {isPrimary:true, pointerId:2, button:0, clientY:100};
  screen.onpointerdown(pointer);
  screen.onpointermove({...pointer, clientY:310});
  screen.onlostpointercapture(pointer);
  screen.ontouchend(touch);
  assert.equal(node('main').dataset.mode, undefined);
  assert.equal(JSON.parse(store.get('webFillLight.light')).level, 50);
  screen.onpointerdown(pointer);
  screen.onlostpointercapture(pointer);
  screen.ontouchend(touch);
  assert.equal(touch.cancelled, true);
  assert.equal(node('main').dataset.mode, 'light');
});

test('release a late wake lock and reacquire after returning to the light', async () => {
  let grant, releases = 0;
  const wakeLock = {request: () => new Promise(resolve => { grant = resolve; })};
  const {node} = lightApp({wakeLock});
  const sentinel = {addEventListener() {}, async release() { releases++; }};
  const tap = () => node('screen').onclick({detail:1});
  const tick = () => new Promise(resolve => setImmediate(resolve));
  tap();
  tap();
  grant(sentinel);
  await tick();
  assert.equal(releases,1);
  tap();
  grant(sentinel);
  await tick();
  const doc = node('document');
  doc.hidden = true;
  await doc.onvisibilitychange();
  assert.equal(releases,2);
  doc.hidden = false;
  const pending = doc.onvisibilitychange();
  grant(sentinel);
  await pending;
  tap();
  assert.equal(releases,3);
});

test('v001 migration, palette, scenes, split editing and full favorites', () => {
  const {node,store,color} = lightApp({saved: '{"level":40,"k":6500}'});
  assert.equal(color(), '#666666');
  node('peach').onclick();
  assert.equal(node('brightness').value, 40);
  node('scenes').onclick();
  node('neon').onclick();
  assert.equal(node('brightness').value, 83);
  node('second').onclick();
  node('mint').onclick();
  node('rotate').onclick();
  node('swap').onclick();
  node('ratio').value = '65';
  node('ratio').oninput();
  node('ratio').onchange();
  node('heart').onclick();
  const saved = JSON.parse(store.get('webFillLight.favorites'))[0];
  assert.deepEqual(saved, { a:'#c0f6e4', b:'#d7acff', level:83, split:'y', ratio:65 });
  node('split').onclick();
  node('favorites').onclick();
  node('1').onclick();
  assert.deepEqual(JSON.parse(store.get('webFillLight.light')),saved);
  node('heart').onclick();
  assert.equal(store.get('webFillLight.favorites'),'[]');
});

test('custom color, invalid input, horizontal drag and transient favorites', () => {
  const {node,color} = lightApp({portable:true});
  node('hex').onblur({target:{value:'0123AB'}});
  assert.equal(color(),'#0123ab');
  node('hex').onblur({target:{value:'invalid'}});
  assert.equal(color(),'#0123ab');
  node('heart').onclick();
  assert.equal(node('notice').textContent,messages.en.temporary);
  const e = {pointerId:1,isPrimary:true,button:0,clientX:150,clientY:50};
  node('screen').onpointerdown(e);
  node('screen').onpointermove({...e,clientX:60});
  node('screen').onlostpointercapture(e);
  assert.equal(color(),'#ffffff');
});

test('mirror never requests audio, releases late permission and stops on power off', async () => {
  let grant, requests = 0, stopped = 0;
  const mediaDevices = { getUserMedia(options) {
    assert.equal(options.audio,false);
    assert.equal(options.video.facingMode,'user');
    requests++;
    return new Promise(resolve => { grant = resolve; });
  }};
  const {node} = lightApp({mediaDevices});
  node('preview').play = async () => {};
  const stream = { getVideoTracks: () => [node('track')], getTracks: () => [{ stop() { stopped++; } }] };
  assert.equal(requests,0);
  let pending = node('camera').onclick();
  await node('camera').onclick();
  grant(stream);
  await pending;
  assert.equal(stopped,1);
  pending = node('camera').onclick();
  grant(stream);
  await pending;
  assert.equal(node('preview').srcObject,stream);
  node('power').onclick();
  assert.equal(stopped,2);
  assert.equal(node('preview').srcObject,null);
});

test('denied mirror access leaves the light working', async () => {
  const {node,color} = lightApp({mediaDevices:{async getUserMedia(){ throw Error('Denied'); }}});
  await node('camera').onclick();
  assert.equal(node('notice').textContent,messages.en.camError);
  node('white').onclick();
  assert.equal(color(),'#ffffff');
});

// Use a monotonic test clock to cover cancellation without waiting ten seconds.
function cameraFixture() {
  let now = 0;
  let next = 0;
  const timers = new Map();
  const calls = [];
  const nodes = new Map();
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, {
      classList: { toggle() {} }, setAttribute(k, v) { this[k] = v; },
      removeAttribute(k) { delete this[k]; }, toggleAttribute() {}, addEventListener() {},
      showModal() { this.open = true; }, close() { this.open = false; this.onclose(); }
    });
    return nodes.get(id);
  };
  const video = { srcObject: {}, readyState: 3, videoWidth: 1920, videoHeight: 1080,
    getBoundingClientRect: () => ({width: 150, height: 180}), addEventListener() {} };
  const canvas = {
    getContext: () => ({
      translate(...args) { calls.push(args); }, scale(...args) { calls.push(args); },
      drawImage(...args) { calls.push(args); }
    }),
    toDataURL(type) { assert.equal(type, 'image/jpeg'); return 'data:image/jpeg;base64,/9j/2Q=='; },
    toBlob(done, type) { assert.equal(type,'image/jpeg'); this.done = done; }
  };
  const env = {
    document: { createElement(type) { assert.equal(type, 'canvas'); return canvas; } },
    Blob, atob,
    performance: { now: () => now }, window: { addEventListener() {} },
    URL: {createObjectURL: () => 'blob:test', revokeObjectURL(url) { calls.push(url); }},
    setTimeout(fn, ms) { timers.set(++next, {fn, at: now + ms}); return next; },
    clearTimeout(id) { timers.delete(id); }
  };
  const factory = runInNewContext(read('mirror.js') + '\ncreateShutter', env);
  const camera = factory(node, video, () => {
    calls.push('stopped');
    camera.cancel(); // Mirror.stop resets the shutter before a retake.
  }, key => calls.push(key));
  camera.translate(messages.en);
  function advance(ms) {
    now += ms;
    for (const [id, task] of timers) if (task.at <= now) {
      timers.delete(id);
      task.fn();
    }
  }
  return { camera, node, canvas, video, calls, advance, env };
}

function reviewFixture(nav) {
  const fixture = cameraFixture();
  const { env, node, canvas } = fixture;
  env.navigator = nav;
  env.File = File;
  function expose() {
    node('shutter').onclick();
    canvas.done(new Blob(['photo'], { type: 'image/jpeg' }));
  }
  expose();
  return { ...fixture, expose };
}

test('iPhone and desktop-mode iPad save through the sheet with one JPEG and a direct download', async () => {
  for (const device of [{userAgent: 'iPhone'}, {userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 5}]) {
    const payloads = [];
    const { node } = reviewFixture({
      ...device, canShare: data => data.files.length === 1, share: data => payloads.push(data)
    });
    assert.equal(payloads.length, 0);
    assert.equal(node('saveToPhotos').hidden, false);
    assert.equal(node('downloadPhoto').hidden, true);
    assert.equal(node('directDownload').href, 'blob:test');
    assert.equal(node('directDownload').hidden, false);
    assert.equal(node('photoHint').textContent, messages.en.appleSave);
    await node('saveToPhotos').onclick();
    await node('sharePhoto').onclick();
    assert.equal(payloads.length, 2);
    assert.deepEqual(Object.keys(payloads[0]), ['files']);
    const jpeg = payloads[0].files[0];
    assert.equal(jpeg, payloads[1].files[0]);
    assert.equal(jpeg.name, node('directDownload').download);
    assert.equal(jpeg.type, 'image/jpeg');
    assert.equal(await jpeg.text(), 'photo');
    node('dismiss').onclick();
    assert.equal(node('directDownload').href, undefined);
    assert.equal(node('sharePhoto').hidden, true);
  }
});

test('Android keeps direct save and treats share cancellation as a no-op', async () => {
  const { node } = reviewFixture({
    userAgent: 'Android', canShare: () => true,
    share() { throw new DOMException('Dismissed', 'AbortError'); }
  });
  assert.equal(node('sharePhoto').hidden, false);
  assert.equal(node('saveToPhotos').hidden, true);
  await node('sharePhoto').onclick();
  assert.equal(node('sharePhoto').disabled, false);
  assert.equal(node('downloadPhoto').hidden, false);
  assert.equal(node('downloadPhoto').href, 'blob:test');
  assert.equal(node('photoHint').textContent, messages.en.downloadHint);
  assert.equal(node('review').open, true);
});

test('unsupported or rejected file sharing always leaves a usable download', async () => {
  for (const canShare of [undefined, () => false, () => { throw Error('blocked'); }]) {
    const { node } = reviewFixture({userAgent: 'iPad', share() {}, canShare});
    assert.equal(node('sharePhoto').hidden, true);
    assert.equal(node('downloadPhoto').hidden, false);
    assert.equal(node('downloadPhoto').href, 'blob:test');
  }
  const { node, env } = reviewFixture({
    userAgent: 'iPhone', canShare: () => true, share: async () => { throw Error('blocked'); }
  });
  await node('saveToPhotos').onclick();
  assert.equal(node('photoHint').textContent, messages.en.shareError);
  assert.equal(node('downloadPhoto').hidden, false);
  assert.equal(node('downloadPhoto').href, 'blob:test');
  env.navigator.share = async () => {};
  await node('sharePhoto').onclick();
  assert.equal(node('photoHint').textContent, messages.en.appleSave);
});

test('a pending share cannot be duplicated or change a later photo', async () => {
  let rejectShare;
  let opens = 0;
  const { node, expose } = reviewFixture({
    userAgent: 'iPhone', canShare: () => true,
    share: () => new Promise((_, reject) => { opens++; rejectShare = reject; })
  });
  const first = node('sharePhoto').onclick();
  await node('saveToPhotos').onclick();
  assert.equal(opens, 1);
  node('dismiss').onclick();
  expose();
  rejectShare(Error('old result'));
  await first;
  assert.equal(node('saveToPhotos').disabled, false);
  assert.equal(node('photoHint').textContent, messages.en.appleSave);
  assert.equal(node('review').open, true);
});

test('shutter exports the centered mirror crop and disposes of the JPEG on close', () => {
  const { node, canvas, video, calls } = cameraFixture();
  node('shutter').onclick();
  assert.deepEqual(calls, [[900, 0], [-1, 1], [video, 510, 0, 900, 1080, 0, 0, 900, 1080]]);
  assert.equal(node('shutter').disabled, true);
  canvas.done({});
  assert.equal(node('review').open, true);
  assert.equal(calls.at(-1),'stopped');
  assert.equal(node('downloadPhoto').href, 'blob:test');
  assert.match(node('downloadPhoto').download, /\.jpg$/);
  node('dismiss').onclick();
  assert.equal(node('photo').src, undefined);
  assert.equal(node('downloadPhoto').href, undefined);
  assert.equal(calls.at(-1), 'blob:test');
});

test('timer cycles through 3 s, 10 s and off, shutter cancels and late ticks capture once', () => {
  const { node, canvas, advance, calls } = cameraFixture();
  node('timer').onclick();
  node('shutter').onclick();
  assert.equal(node('countdown').textContent,'3');
  advance(2100);
  assert.equal(node('countdown').textContent,'1');
  node('shutter').onclick();
  advance(3000);
  assert.equal(calls.length,0);
  node('timer').onclick();
  assert.equal(node('seconds').textContent,'10 s');
  node('shutter').onclick();
  advance(9999);
  assert.equal(calls.length,0);
  advance(50);
  assert.equal(calls.length,3);
  canvas.toDataURL = () => 'data:,';
  canvas.done(null);
  advance(10000);
  assert.equal(calls.length,4);
  assert.equal(calls.at(-1),'photoError');
  assert.equal(node('shutter').disabled,false);
  node('timer').onclick();
  assert.equal(node('seconds').textContent,'');
});

test('slow JPEG after cancel and restart uses the original frame exactly once', async () => {
  const { node, canvas, calls, advance, env } = cameraFixture();
  let result;
  env.URL.createObjectURL = blob => { result = blob; return 'blob:fallback'; };
  node('timer').onclick();
  node('shutter').onclick();
  advance(400);
  node('shutter').onclick();
  advance(3150);
  node('shutter').onclick();
  advance(3000);
  advance(1199);
  assert.equal(node('review').open, undefined);
  advance(1);
  assert.equal(node('review').open, true);
  assert.equal(result.type, 'image/jpeg');
  assert.deepEqual([...new Uint8Array(await result.arrayBuffer())], [255,216,255,217]);
  assert.equal(calls.length, 4); // translate, flip, one draw, one stop
  const delayed = canvas.done;
  node('dismiss').onclick();
  delayed({});
  assert.equal(node('review').open, false);
  assert.equal(node('photo').src, undefined);
  assert.equal(calls.at(-1), 'blob:fallback');
});

test('cancellation or backgrounding also disarms the emergency encoder', () => {
  for (const background of [false, true]) {
    const { camera, node, canvas, advance, env, calls } = cameraFixture();
    node('shutter').onclick();
    let encodes = 0;
    canvas.toDataURL = () => { encodes++; };
    if (background) env.document.hidden = true;
    else camera.cancel();
    advance(2000);
    canvas.done({});
    assert.equal(encodes, 0);
    assert.equal(node('review').open, undefined);
    assert.equal(calls.length, 3);
  }
});

test('null or throwing JPEG encoder recovers and an old callback cannot interrupt a retake', () => {
  const { node, canvas, advance, calls } = cameraFixture();
  node('shutter').onclick();
  const first = canvas.done;
  first(null);
  assert.equal(node('review').open, true);
  node('dismiss').onclick();
  node('shutter').onclick();
  first({});
  assert.equal(node('review').open, false);
  advance(1200);
  assert.equal(node('review').open, true);
  node('dismiss').onclick();
  canvas.toBlob = () => { throw Error('encoder unavailable'); };
  node('shutter').onclick();
  assert.equal(node('review').open, true);
  assert.equal(calls.filter(value => value === 'stopped').length, 3);
});

test('background, cancellation and late encodes cannot produce a surprise photo', () => {
  const { camera, node, canvas, advance, calls, env } = cameraFixture();
  node('timer').onclick();
  node('shutter').onclick();
  env.document.hidden = true;
  advance(3100);
  assert.equal(calls.length, 0);
  env.document.hidden = false;
  node('shutter').onclick();
  camera.cancel();
  advance(4000);
  assert.equal(calls.length, 0);
  node('shutter').onclick();
  advance(3000);
  camera.cancel();
  canvas.done({});
  assert.equal(node('review').open, undefined);
  assert.equal(node('photo').src, undefined);
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('Help offers manual installation only on the hosted page', () => {
  const page = read('index.html');
  const offline = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.equal(messages['zh-TW'].checkUpdate, '檢查更新並安裝');
  assert.match(offline, /data-text="fixedVersion"/);
  assert.doesNotMatch(offline, /id="update"|serviceWorker/);
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  const fromDir = await open('?from=webApps&lang=zh-TW');
  assert.match(fromDir,/__assets=browser.*3$/);
  assert.match(fromDir,/window\.__fromWebApps=true/);
  assert.match(fromDir,/searchParams\.delete\("from"\)/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/fill-light/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/fill-light/');
    assert.equal(u.searchParams.get('t'),'fill-light');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///fill-light/index.html','http://localhost/fill-light/',
    'https://example.org/fill-light/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('corrupted light JSON degrades safely without losing favorites and ? opens help', () => {
  const fav = JSON.stringify([{ a: '#ffbfad', b: 7000, level: 80, split: '', ratio: 50 }]);
  const { node, color } = lightApp({ saved: '{broken', extraStore: { 'webFillLight.favorites': fav } });
  assert.equal(color(), '#fff0dc');
  node('favorites').onclick();
  assert.equal(node('choices').children.length, 1);
  let helped = 0;
  node('help').click = () => { helped++; };
  node('document').onkeydown({ key: '?', target: { tagName: 'INPUT' }, preventDefault() {} });
  assert.equal(helped, 0);
  node('document').onkeydown({ key: '?', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(helped, 1);
});

test('v019: live hex preview, custom kelvin label, soft blend, keyboard flow and URL recipe', () => {
  assert.doesNotMatch(read('style.css'), /h1\s*>\s*span\s*\{\s*display:\s*none/i);
  const { node, color, store } = lightApp();
  node('hex').oninput({ target: { value: 'ff8844' } });
  assert.equal(color(), '#ff8844');
  assert.equal(node('kelvin').textContent, messages.en.custom);

  // Soft blend toggle in split mode
  node('split').onclick();
  assert.match(node('html').style.backgroundImage, /50%,.*50%\)/);
  node('feather').onclick();
  assert.equal(node('feather')['aria-pressed'], 'true');
  assert.match(node('html').style.backgroundImage, /32%,.*68%\)/);
  assert.equal(JSON.parse(store.get('webFillLight.light')).soft, true);
  node('split').onclick();
  assert.equal(JSON.parse(store.get('webFillLight.light')).soft, undefined);

  // Desktop keyboard shortcuts
  node('document').onkeydown({ key: 'ArrowDown', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(node('brightness').value, 95);
  node('document').onkeydown({ key: 'ArrowUp', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(node('brightness').value, 100);
  node('document').onkeydown({ key: 'ArrowRight', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(color(), '#ffffff');
  node('document').onkeydown({ key: ' ', code: 'Space', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(node('main').dataset.mode, 'light');
  node('document').onkeydown({ key: ' ', code: 'Space', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(node('main').dataset.mode, undefined);
  node('document').onkeydown({ key: '0', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(node('main').dataset.mode, 'off');
  node('document').onkeydown({ key: '0', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(node('main').dataset.mode, undefined);

  // URL recipe restores split + soft + level
  const shared = lightApp({ search: '?a=d7acff&b=80deff&split=x&ratio=60&soft=1&level=80' });
  assert.equal(shared.node('brightness').value, 80);
  assert.equal(shared.node('feather')['aria-pressed'], 'true');
  assert.match(shared.node('html').style.backgroundImage, /42%,.*78%\)/);
});
