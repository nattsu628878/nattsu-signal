// soundboard の iPhone 向け PWA を、iPhone の大きさ・ダークモードで、架空のライブラリを返して撮る。
//   作業dirで: python3 make-library.py && PLAYWRIGHT=<playwrightのパス> node shoot.cjs  →  list.png・sheet.png・study.png
// PWA の実体は soundboard/web/public。playwright はこのマシンにある既存の node_modules を使う。
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const PUB = process.env.SOUNDBOARD_WEB || '/home/nattsu/dev/apps/soundboard/web/public', D = process.cwd();
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: 'dark', serviceWorkers: 'block', isMobile: true, hasTouch: true });
  await ctx.route('http://sb.local/**', async (route) => {
    const u = new URL(route.request().url());
    let m;
    if (u.pathname === '/api/library') return route.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(D, 'library.json')) });
    if ((m = /^\/api\/artwork\/(\w+)/.exec(u.pathname))) return route.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(path.join(D, 'art', m[1] + '.jpg')) });
    if ((m = /^\/api\/audio\/(\w+)/.exec(u.pathname))) return route.fulfill({ contentType: 'audio/wav', body: fs.readFileSync(path.join(D, 'audio', m[1] + '.wav')) });
    if (u.pathname.startsWith('/api/')) return route.fulfill({ contentType: 'application/json', body: '{}' });
    const rel = u.pathname === '/' ? 'index.html' : u.pathname.slice(1);
    const f = path.join(PUB, rel);
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ contentType: mime[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const p = await ctx.newPage();
  p.on('console', m => m.type() === 'error' && console.log('console', m.text()));
  await p.goto('http://sb.local/');
  await p.waitForSelector('.song-row');
  await p.waitForTimeout(800);
  await p.locator('.song-row', { hasText: '夜明けのモジュール' }).first().click();
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(D, 'list.png') });
  await p.evaluate(() => document.getElementById('miniPlayer').click());
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(D, 'sheet.png') });
  await p.evaluate(() => document.getElementById('openStudyBtn').click());
  await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(D, 'study.png') });
  await b.close();
})();
