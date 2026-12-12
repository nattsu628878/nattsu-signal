// A silent, loopable background take: a tangled patch, cables plugged and unplugged,
// modules reordered, panels scrolled — and everything back where it started.
const SEED = 7;
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export async function setup(page) {
  const rand = rng(SEED);
  await page.locator('#themeToggle').click();
  await page.addStyleTag({ content: '* { scrollbar-width: none !important; } ::-webkit-scrollbar { display: none !important; }' });
  const pick = (group, name) => page.locator(`#picker${group} button`, { hasText: new RegExp(`^${name}$`) });
  for (const n of ['Osc', 'FM', 'Noise', 'Pluck', 'PWM', 'Wavetable']) await pick('Sources', n).click();
  const fx = { 0: ['LPF Res', 'Delay', 'Reverb'], 1: ['HPF', 'EQ-8'], 2: ['LPF'], 3: ['Delay', 'LPF Res'], 4: ['HPF Res'], 5: ['Reverb'] };
  for (const [row, names] of Object.entries(fx)) {
    await page.locator('#rowSelectForEffect').selectOption({ index: Number(row) });
    for (const n of names) await pick('Effects', n).click();
  }
  for (const n of ['LFO', 'Seq-8', 'Envelope', 'Random LFO', 'Seq-16', 'AD Env', 'LFO', 'Seq-32']) await pick('Modulators', n).click();
  await page.waitForTimeout(500);
  // Wire it up: every compatible input gets a cable with some probability.
  const outs = page.locator('#modulatorsRow .synth-jack--output, .synth-master-sync__jack-wrap .synth-jack--output');
  const ins = page.locator('.synth-rack__scroll .synth-jack--input, #modulatorsRow .synth-jack--input');
  const outTypes = await outs.evaluateAll(js => js.map(j => j.className.match(/synth-jack--(pitch|gate|sync|modulation)/)?.[1]));
  const inTypes = await ins.evaluateAll(js => js.map(j => j.className.match(/synth-jack--(pitch|gate|sync|modulation)/)?.[1]));
  const byType = t => outTypes.map((ty, i) => [ty, i]).filter(([ty]) => ty === t || (t === 'pitch' && ty === 'modulation')).map(([, i]) => i);
  const made = [];
  for (let k = 0; k < inTypes.length; k++) {
    const t = inTypes[k]; const pool = byType(t);
    if (!pool.length || (t !== 'sync' && rand() > 0.62)) continue;
    const from = outs.nth(pool[Math.floor(rand() * pool.length)]);
    await from.scrollIntoViewIfNeeded(); await ins.nth(k).scrollIntoViewIfNeeded();
    const hittable = loc => loc.evaluate(el => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!hit && (hit === el || el.contains(hit)); });
    if (!(await hittable(from)) || !(await hittable(ins.nth(k)))) continue; // e.g. EQ-8's stacked band jacks
    try { await from.dragTo(ins.nth(k), { timeout: 3000 }); } catch { continue; }
    made.push([await from.evaluate((el, all) => all.indexOf(el), await outs.elementHandles()), k]);
  }
  await page.evaluate(() => { document.querySelector('.synth-rack__scroll').scrollTop = 0; document.getElementById('modulatorsRow').scrollTop = 0; scrollTo(0, 0); });
  await page.mouse.move(760, 600);
  await page.waitForTimeout(1500);
  return made;
}

export async function run(page, conns) {
  const wait = ms => page.waitForTimeout(ms);
  const outs = page.locator('#modulatorsRow .synth-jack--output, .synth-master-sync__jack-wrap .synth-jack--output');
  const ins = page.locator('.synth-rack__scroll .synth-jack--input, #modulatorsRow .synth-jack--input');
  const center = async loc => { const b = await loc.boundingBox(); if (!b) throw new Error('no box'); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const visible = loc => loc.evaluate(el => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!hit && (hit === el || el.contains(hit)) && r.y > 120; });
  const moveTo = async (loc, steps = 35) => { const [x, y] = await center(loc); await page.mouse.move(x, y, { steps }); };
  const moveXY = (x, y, steps = 35) => page.mouse.move(x, y, { steps });
  const click = async (loc, pause = 700) => { await moveTo(loc); await wait(180); await page.mouse.down(); await wait(70); await page.mouse.up(); await wait(pause); };
  const drag = async (from, to) => {
    await moveTo(from); await wait(250); await page.mouse.down();
    const [x, y] = Array.isArray(to) ? to : await center(to);
    await page.mouse.move(x, y, { steps: 50 }); await wait(200); await page.mouse.up(); await wait(900);
  };
  const smoothScroll = async (sel, top) => { await page.evaluate(([s, t]) => document.querySelector(s).scrollTo({ top: t, behavior: 'smooth' }), [sel, top]); await wait(1400); };
  const wheelOn = async (loc, total, step = 5, gap = 25) => {
    await moveTo(loc); await wait(200);
    const [x, y] = await center(loc);
    for (let i = 0; i < Math.abs(total / step); i++) {
      await page.evaluate(([x, y, d]) => document.elementFromPoint(x, y)?.dispatchEvent(new WheelEvent('wheel', { deltaY: d, clientX: x, clientY: y, bubbles: true, cancelable: true })), [x, y, Math.sign(total) * step]);
      await wait(gap);
    }
  };
  const rows = page.locator('.synth-rack__scroll > .synth-rack__row');
  const mods = page.locator('#modulatorsRow');
  const empty = [560, 760];
  const P0 = [760, 600];

  // Cables whose both ends are on screen at the starting scroll, as locators fixed now (indices shift when slots move).
  const handlesIn = await ins.elementHandles(), handlesOut = await outs.elementHandles();
  const shown = [];
  for (const [o, i] of conns) if (await handlesIn[i].evaluate(el => el.isConnected) && await visible(ins.nth(i)) && await visible(outs.nth(o)) && (await ins.nth(i).getAttribute('data-param-id')) !== 'syncIn') shown.push([handlesOut[o], handlesIn[i]]);
  const usedIn = new Set(conns.map(([, i]) => i));
  let freeIn = null;
  for (let i = 0; i < handlesIn.length && !freeIn; i++) if (!usedIn.has(i) && await visible(ins.nth(i)) && (await ins.nth(i).getAttribute('class')).includes('modulation')) freeIn = handlesIn[i];
  if (shown.length < 3 || !freeIn) throw new Error(`not enough visible cables: ${shown.length}, free ${!!freeIn}`);
  const [A, B, C] = [shown[0], shown[Math.floor(shown.length / 2)], shown.at(-1)];

  await wait(1200);
  // 1. Pull a cable and plug it back from the same output.
  await drag(A[1], empty); await wait(600);
  await drag(A[0], A[1]); await wait(600);
  // 2. Move the first effect to the right and back.
  await click(rows.nth(0).locator('.synth-rack__slot--effect').first().locator('.synth-rack__slot-arrow--right'), 1500);
  await click(rows.nth(0).locator('.synth-rack__slot--effect').nth(1).locator('.synth-rack__slot-arrow--left'), 1300);
  // 3. Turn a value down and back up.
  const knob = rows.nth(1).locator('.synth-rack__slot--effect .synth-module__value').first();
  await wheelOn(knob, 150); await wait(500); await wheelOn(knob, -150); await wait(500);
  // 4. Scroll the rack down and back.
  await moveXY(700, 700); await wait(300);
  await smoothScroll('.synth-rack__scroll', 700); await wait(1200);
  await smoothScroll('.synth-rack__scroll', 0); await wait(800);
  // 5. Browse the picker.
  for (const n of ['Wavetable', 'Reverb', 'Seq-32']) {
    await moveTo(page.locator('#modulePicker button', { hasText: new RegExp(`^${n}$`) }), 25); await wait(1000);
  }
  // 6. Scroll the modulators and back.
  await moveTo(mods, 30); await wait(300);
  await smoothScroll('#modulatorsRow', 1400); await wait(1500);
  await smoothScroll('#modulatorsRow', 0); await wait(900);
  // 7. Re-patch an input from another output, then restore its own.
  await drag(C[0], B[1]); await wait(1300);
  await drag(B[0], B[1]); await wait(600);
  // 8. A new cable to a free input, then unplug it.
  await drag(A[0], freeIn); await wait(1500);
  await drag(freeIn, empty); await wait(600);
  await page.mouse.move(...P0, { steps: 40 }); await wait(1500);
}

export const cableShape = page => page.evaluate(() => [...document.querySelectorAll('.synth-cables__svg path')].map(p => p.getAttribute('d')).join('|'));
