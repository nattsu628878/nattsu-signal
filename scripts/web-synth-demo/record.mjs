import { chromium } from '/home/nattsu/dev/games/yuuhios/node_modules/playwright/index.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const [W, H] = [1920, 1080];
const SCALE = 1.25; // CSS viewport 1536×864 rendered at 1920×1080
const out = process.argv[2];
// SCENARIO=loop.mjs AUDIO=0 for the silent background loop
const { setup, run } = await import(`./${process.env.SCENARIO || 'scenario.mjs'}`);
const audio = process.env.AUDIO !== '0';
const profile = mkdtempSync(`${tmpdir()}/websynth-rec-`);
mkdirSync(`${profile}/Default`);
writeFileSync(`${profile}/Default/Preferences`, JSON.stringify({ translate: { enabled: false }, translate_blocked_languages: ['en', 'ja'] }));
const ctx = await chromium.launchPersistentContext(profile, { headless: false, ignoreDefaultArgs: ['--mute-audio', '--enable-automation'], args: ['--ozone-platform=x11', '--window-position=0,0', '--disable-gpu', `--force-device-scale-factor=${SCALE}`, '--lang=en-US', '--disable-features=Translate,TranslateUI', '--disable-infobars', '--autoplay-policy=no-user-gesture-required'], viewport: { width: Math.round(W / SCALE), height: Math.round(H / SCALE) }, locale: 'en-US' });
await ctx.addInitScript({ path: new URL('./cursor.js', import.meta.url).pathname });
const p = ctx.pages()[0] ?? await ctx.newPage();
p.on('pageerror', e => console.log('PAGEERR', e.message));
await p.goto('http://127.0.0.1:4417/');
await p.waitForTimeout(1500);
// Find where the page sits on the X screen by matching a page screenshot against a screen grab.
const gray = (args) => execFileSync('ffmpeg', ['-v', 'error', ...args, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 64 << 20 });
const shotPath = `${profile}/shot.png`;
await p.screenshot({ path: shotPath, scale: 'device' });
const page0 = gray(['-i', shotPath, '-vf', `scale=${W}:${H}`]); // the screenshot is in CSS pixels
const [SW, SH] = [2000, 1300];
const screen = gray(['-f', 'x11grab', '-video_size', `${SW}x${SH}`, '-i', process.env.DISPLAY]);
let best = [Infinity, 0, 0];
for (let oy = 0; oy <= SH - H; oy++) for (let ox = 0; ox <= 8; ox++) {
  let d = 0;
  for (const r of [200, 400, 600, 800]) for (let x = 0; x < W; x += 7) d += Math.abs(page0[r * W + x] - screen[(r + oy) * SW + x + ox]);
  if (d < best[0]) best = [d, ox, oy];
}
const [, left, top] = best;
console.log('page at', left, top, 'diff', best[0], page0.length, screen.length);
const prepared = setup ? await setup(p) : undefined;
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-thread_queue_size', '1024', '-f', 'x11grab', '-framerate', '30', '-video_size', `${W}x${H}`, '-draw_mouse', '0', '-i', `${process.env.DISPLAY}+${left},${top}`,
  ...(audio ? ['-thread_queue_size', '1024', '-f', 'pulse', '-i', 'websynth_rec.monitor', '-c:a', 'aac', '-b:a', '192k'] : ['-an']),
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
await p.waitForTimeout(800);
await run(p, prepared);
ff.stdin.write('q');
await new Promise(r => ff.on('close', r));
await ctx.close();
rmSync(profile, { recursive: true, force: true });
