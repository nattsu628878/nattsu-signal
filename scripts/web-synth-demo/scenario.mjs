// Web Synth demo: builds a patch from scratch with visible cursor moves.
export async function run(page, { shot } = {}) {
  const wait = ms => page.waitForTimeout(ms);
  const center = async loc => { const b = await loc.boundingBox(); if (!b) throw new Error('no box'); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const moveTo = async (loc, steps = 30) => { const [x, y] = await center(loc); await page.mouse.move(x, y, { steps }); return [x, y]; };
  const click = async (loc, pause = 500) => { await moveTo(loc); await wait(150); await page.mouse.down(); await wait(60); await page.mouse.up(); await wait(pause); };
  const wheel = async (loc, total, step = 8, gap = 30) => {
    await moveTo(loc); await wait(200);
    const n = Math.abs(Math.round(total / step));
    const [x, y] = await center(loc);
    // A fixed deltaY: real wheel deltas vary with the display and scale.
    for (let i = 0; i < n; i++) {
      await page.evaluate(([x, y, d]) => document.elementFromPoint(x, y)?.dispatchEvent(new WheelEvent('wheel', { deltaY: d, clientX: x, clientY: y, bubbles: true, cancelable: true })), [x, y, Math.sign(total) * step]);
      await wait(gap);
    }
  };
  const drag = async (from, to) => {
    await moveTo(from); await wait(200); await page.mouse.down();
    const [x, y] = await center(to); await page.mouse.move(x, y, { steps: 45 }); await wait(150); await page.mouse.up(); await wait(600);
  };
  const pick = (group, name) => page.locator(`#picker${group} button`, { hasText: new RegExp(`^${name}$`) });
  const mod = id => page.locator(`.synth-module[data-module-id^="${id}"]`).last();
  const value = (m, param) => m.locator(`.synth-module__row:has([data-param="${param}"]) .synth-module__value`);
  const jackIn = (m, param) => m.locator(`.synth-jack--input[data-param-id="${param}"]`);
  const s = async name => shot && await shot(name);

  await page.mouse.move(700, 500);
  await wait(1500);
  // 1. A saw oscillator
  await click(pick('Sources', 'Osc'), 900);
  const osc = mod('waveform');
  await moveTo(osc.locator('select[data-param="type"]'));
  await osc.locator('select[data-param="type"]').selectOption('sawtooth');
  await wait(800);
  await wheel(value(osc, 'freq'), 4, 1, 120); // lower the pitch
  await s('1-osc');
  // 2. Resonant low-pass: sweep the cutoff
  await click(pick('Effects', 'LPF Res'), 900);
  const lpf = mod('lpf-res');
  await wheel(value(lpf, 'res'), -60, 6, 30);
  await wheel(value(lpf, 'freq'), 160, 6, 35);
  await wheel(value(lpf, 'freq'), -110, 6, 35);
  await s('2-lpf');
  // 3. LFO wobbles the cutoff
  await click(pick('Modulators', 'LFO'), 900);
  const lfo = mod('lfo');
  await wheel(value(lfo, 'depth'), 175, 5, 25); // 100 % closes the filter completely at each trough
  await drag(lfo.locator('.synth-jack--output'), jackIn(lpf, 'frequency'));
  await wait(2500);
  await s('3-lfo');
  // 4. Sequencer driven by the master clock
  const mods = page.locator('#modulatorsRow');
  await click(pick('Modulators', 'Seq-16'), 900);
  const seq = mods.locator('.synth-module[data-module-id^="sequencer-16"]').last();
  await drag(page.locator('.synth-master-sync__jack-wrap .synth-jack'), seq.locator('.synth-jack--sync'));
    // Pitch CV is linear over 20 Hz–20 kHz: at 2 % depth one step unit is about 4 Hz above the 120 Hz base.
  await wheel(value(seq, 'depth'), 245, 5, 20);
  const cell = i => seq.locator(`.synth-module__step-pitch-cell[data-step="${i}"]`).first();
  // 120 Hz × 1, 3/2, 2, 5/3, 9/4, 5/4 (units = (f − 120) / 4)
  const melody = { 0: 0, 2: 15, 3: 30, 5: 20, 6: 15, 8: 38, 10: 30, 11: 20, 13: 8, 14: 15 };
  for (const [i, v] of Object.entries(melody)) {
    if (i !== '0') await click(cell(i), 60);
    if (v) await wheel(cell(i), -v / 0.4, 2.5, 6);
  }
  await drag(seq.locator('.synth-jack--output.synth-jack--pitch'), jackIn(osc, 'frequency'));
  await wait(1500);
  await s('4-seq');
  // 5. Envelope shapes each note
  await click(pick('Modulators', 'Envelope'), 900);
  const env = mods.locator('.synth-module[data-module-id^="envelope"]').last();
  const trigger = env.locator('.synth-jack--input[data-param-id="trigger"]');
  await mods.evaluate((el, t) => el.scrollBy({ top: t, behavior: 'smooth' }), 400);
  await wait(900);
  await drag(seq.locator('.synth-jack--output.synth-jack--gate'), trigger);
  await drag(env.locator('.synth-jack--output'), jackIn(osc, 'gain'));
  await wait(2500);
  await s('5-env');
  // 6. Delay and reverb
  await click(pick('Effects', 'Delay'), 1500);
  await click(pick('Effects', 'Reverb'), 1500);
  await wheel(value(lpf, 'res'), -30, 6, 40);
  await page.mouse.move(800, 700, { steps: 40 });
  await wait(6000);
  await s('6-fx');
}
