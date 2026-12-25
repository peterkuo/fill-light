import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png'
};
const allowed = /^(index\.html|versions\.js|history\/(?:index\.json|v\d{3,}\.html)|offline\.html|LICENSE|download\.js|style\.css|app\.js|light\.js|mirror\.js|version\.js|locales\.js|site\.js|sitemap\.xml|sw\.js|home-names\.js|manifest(?:-[a-z]{2}(?:-[A-Z]{2})?)?\.webmanifest|icons\/app-\d+\.png)$/;

async function checkRemoteUrl(baseUrl) {
  const target = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const issues = [];
  let expected = '';
  try {
    const localVer = await readFile(new URL('../version.js', import.meta.url), 'utf8');
    expected = localVer.match(/RELEASE\s*=\s*'([^']+)'/)?.[1] || '';
  } catch { /* skip local version check */ }

  for (const path of ['', 'version.js', 'offline.html']) {
    try {
      const res = await fetch(target + path, { cache: 'no-store' });
      if (!res.ok) issues.push(`${path || 'index'} HTTP ${res.status}`);
      else if (path === 'version.js' && expected) {
        const text = await res.text();
        if (!text.includes(expected)) issues.push(`version.js mismatch (expected ${expected})`);
      }
    } catch (err) {
      issues.push(`${path || 'index'} fetch error: ${err.message}`);
    }
  }
  if (issues.length) {
    console.error('FAIL pages-smoke:', issues.join('; '));
    process.exit(1);
  }
  console.log(`PASS pages-smoke: ${target} (${expected || 'ok'}, index/version/offline 200)`);
}

async function runBrowserSmoke() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('FAIL smoke: playwright not installed. Run inside GitHub Actions or install playwright.');
    process.exit(1);
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (allowed.test(file)) {
      try {
        const data = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8' });
        res.end(data);
        return;
      } catch { /* fallthrough 404 */ }
    }
    res.writeHead(404).end();
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;
  const browser = await playwright.chromium.launch();
  const failures = [];
  const viewports = [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'mobile', width: 390, height: 844 }
  ];

  try {
    for (const vp of viewports) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      page.on('console', msg => { if (msg.type() === 'error') failures.push(`[${vp.name}] console.error: ${msg.text()}`); });
      page.on('pageerror', err => failures.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('response', res => { if (res.status() >= 400) failures.push(`[${vp.name}] HTTP ${res.status()}: ${res.url()}`); });
      await page.goto(url, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) failures.push(`[${vp.name}] horizontal overflow detected`);
      const visible = await page.locator('#screen').isVisible() && await page.locator('#power').isVisible();
      if (!visible) failures.push(`[${vp.name}] primary controls not visible`);
      await page.locator('[data-key="warm"]').click();
      await page.locator('#help').click();
      const shareVisible = await page.locator('#shareApp').isVisible();
      if (!shareVisible) failures.push(`[${vp.name}] R053 #shareApp not visible in Help`);
      await page.keyboard.press('Escape');
      await page.reload({ waitUntil: 'networkidle' });
      const restored = await page.evaluate(() => document.documentElement.style.backgroundColor);
      if (!restored || restored === 'rgb(255, 240, 220)') failures.push(`[${vp.name}] localStorage did not restore warm color (${restored})`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error(`FAIL smoke (${failures.length} issues):\n` + failures.join('\n'));
    process.exit(1);
  }
  console.log('PASS smoke: desktop(1280x800) + mobile(390x844), 0 console/pageerror, 0 HTTP>=400, 0 overflow, core+share+storage OK');
}

const urlFlag = process.argv.indexOf('--url');
if (urlFlag !== -1 && process.argv[urlFlag + 1]) {
  await checkRemoteUrl(process.argv[urlFlag + 1]);
} else {
  await runBrowserSmoke();
}
