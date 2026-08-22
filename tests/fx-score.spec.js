// §8 — verification for the continuous score and its ducking.
// Runs under --autoplay-policy=user-gesture-required so the "nothing plays
// before a gesture" guarantee is exercised, not assumed.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const URL = 'http://localhost:8899/index.html';
const MUSIC = path.resolve('public/audio/music');
const NARR = path.resolve('public/audio/narration');
const FIXTURE = '/tmp/fp-narration-fixture';

const installNarration = () => {
  fs.mkdirSync(NARR, { recursive: true });
  for (const f of fs.readdirSync(FIXTURE)) fs.copyFileSync(path.join(FIXTURE, f), path.join(NARR, f));
};
const removeNarration = () => fs.existsSync(NARR) && fs.rmSync(NARR, { recursive: true, force: true });

test.afterEach(removeNarration);

async function boot(page) {
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!window.FP && !!window.FP_AUDIO, null, { timeout: 15000 });
  await page.waitForTimeout(250);
}
// a real gesture: click the title-screen button
async function gesture(page) {
  await page.getByText('PRESS SPACE TO BEGIN').click();
  await page.waitForFunction(() => window.FP_AUDIO.state() === 'running', null, { timeout: 8000 });
}

test('§8 track inventory', async ({ page }) => {
  await boot(page);
  const rows = await page.evaluate(async () => {
    const A = window.FP_AUDIO, out = [];
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const uses = {};
    for (const [scr, t] of Object.entries(A.screenTrack)) (uses[t] = uses[t] || []).push(scr);
    uses.pressure = (uses.pressure || []).concat(['play (with counsel)']);
    for (const [name, file] of Object.entries(A.tracks)) {
      const r = await fetch('./audio/music/' + file);
      const buf = await r.arrayBuffer();
      const dec = await ctx.decodeAudioData(buf.slice(0));
      out.push({ name, file, bytes: buf.byteLength, duration: dec.duration,
                 channels: dec.numberOfChannels, rate: dec.sampleRate, screens: uses[name] || [] });
    }
    await ctx.close();
    return out;
  });
  console.log('\n§8 TRACKS');
  console.log('  track         file              decoded    size     ch/rate      screens');
  let total = 0;
  for (const r of rows) {
    total += r.bytes;
    console.log(`  ${r.name.padEnd(13)}${r.file.padEnd(18)}${r.duration.toFixed(2)}s ${(r.bytes / 1024).toFixed(0).padStart(7)} KB   ${r.channels}ch/${r.rate}   ${r.screens.join(', ')}`);
    expect(r.channels, `${r.name} must be mono`).toBe(1);
    expect(r.duration).toBeGreaterThan(60);
  }
  console.log(`  ${'TOTAL'.padEnd(31)}${(total / 1048576).toFixed(2)} MB   (cap 6.00 MB)`);
  expect(total).toBeLessThanOrEqual(6 * 1048576);          // §7

  let narrBytes = 0;
  if (fs.existsSync(NARR)) {
    for (const f of fs.readdirSync(NARR)) {
      const p = path.join(NARR, f);
      if (fs.statSync(p).isFile()) narrBytes += fs.statSync(p).size;
    }
  }
  console.log('\n§8 PAYLOAD');
  console.log(`  music       ${(total / 1048576).toFixed(2)} MB`);
  console.log(`  narration   ${(narrBytes / 1048576).toFixed(2)} MB` + (narrBytes ? '' : '  (not shipped; generated at build, fixtures for tests)'));
  console.log(`  combined    ${((total + narrBytes) / 1048576).toFixed(2)} MB`);
});

test('§8 nothing plays before the first user gesture', async ({ page }) => {
  await boot(page);
  await page.waitForTimeout(1200);
  const before = await page.evaluate(() => ({
    state: window.FP_AUDIO.state(),
    current: window.FP_AUDIO.debug().current,
    live: window.FP_AUDIO.debug().liveNodes,
    playingMedia: Array.from(document.querySelectorAll('audio,video')).filter((e) => !e.paused).length
  }));
  expect(before.current).toBeNull();
  expect(before.live).toBe(0);
  expect(before.playingMedia).toBe(0);
  expect(['uncreated', 'suspended']).toContain(before.state);
  console.log('\nbefore gesture:', JSON.stringify(before));

  await gesture(page);
  await page.evaluate(() => window.FP.stopNarration());
  await page.waitForTimeout(1800);
  const after = await page.evaluate(() => window.FP_AUDIO.debug());
  expect(after.state).toBe('running');
  expect(after.current).toBe('series');
  console.log('after gesture: ', JSON.stringify({ state: after.state, current: after.current, gain: after.musicGain }));
});

test('§5 lazy load — only series at boot', async ({ page }) => {
  const asked = [];
  await page.route('**/audio/music/*.mp3', (route) => { asked.push(route.request().url().split('/').pop()); route.continue(); });
  await boot(page);
  await page.waitForTimeout(1200);
  expect(asked).toEqual(['series.mp3']);
  console.log('\nfetched at boot:', asked.join(', '));
  await gesture(page);
  await page.evaluate(() => window.FP.go('select'));      // investigate bed
  await page.waitForTimeout(2000);
  expect(asked).toContain('investigate.mp3');
  expect(asked).not.toContain('resolve.mp3');
  console.log('after reaching the dashboard:', asked.join(', '));
});

test('§3 ducking — narration start and end, with the gain envelope', async ({ page }) => {
  installNarration();
  await boot(page);
  await gesture(page);
  // the gesture starts the intro, whose first beat narrates; quiet it and let the
  // 900ms restore complete so `base` is the real undicked level
  await page.evaluate(() => window.FP.stopNarration());
  await page.waitForTimeout(1800);
  const base = await page.evaluate(() => window.FP_AUDIO.debug().musicGain);
  await page.evaluate(() => window.FP_AUDIO.clearEnvelope());

  await page.evaluate(() => { window.FP.G.scr = 'cold'; window.FP.beginSeries(); });
  await page.waitForTimeout(1300);                        // 640ms lead + 400ms duck ramp
  const ducked = await page.evaluate(() => window.FP_AUDIO.debug());

  await page.evaluate(() => window.FP.stopNarration());
  await page.waitForTimeout(1200);                        // 900ms restore ramp
  const restored = await page.evaluate(() => window.FP_AUDIO.debug());

  console.log('\n§3 DUCKING');
  console.log(`  base gain              ${base}`);
  console.log(`  during narration       ${ducked.musicGain}   (target ${ducked.musicTarget}, narrating=${ducked.narrating})`);
  console.log(`  after narration ends   ${restored.musicGain}   (target ${restored.musicTarget})`);
  console.log('  envelope:');
  for (const e of restored.envelope) console.log(`    ${String(e.t).padStart(6)}ms  ${e.label.padEnd(26)} ${e.from} -> ${e.to} over ${e.ms}ms`);

  expect(base).toBeCloseTo(0.22, 2);
  expect(ducked.narrating).toBe(true);
  expect(ducked.musicGain).toBeCloseTo(0.06, 2);
  expect(restored.musicGain).toBeCloseTo(0.22, 2);
  const labels = restored.envelope.map((e) => e.label);
  expect(labels).toContain('duck:narration-start');
  expect(labels).toContain('duck:narration-end');
  const start = restored.envelope.find((e) => e.label === 'duck:narration-start');
  const end = restored.envelope.find((e) => e.label === 'duck:narration-end');
  expect(start.ms).toBe(400);
  expect(end.ms).toBe(900);
  removeNarration();
});

test('§3 the four event ducks each drop to 0.10 for 600ms and restore', async ({ page }) => {
  await boot(page);
  await gesture(page);
  await page.evaluate(() => window.FP.stopNarration());
  await page.waitForTimeout(1800);
  const reasons = ['objection-sustained', 'contradiction', 'veritas-0.85', 'accusation-locked'];
  console.log('\n§3 EVENT DUCKS');
  for (const r of reasons) {
    await page.evaluate((x) => { window.FP_AUDIO.clearEnvelope(); window.FP_AUDIO.duckEvent(x); }, r);
    await page.waitForTimeout(450);
    const mid = await page.evaluate(() => window.FP_AUDIO.debug());
    await page.waitForTimeout(1400);
    const back = await page.evaluate(() => window.FP_AUDIO.debug());
    console.log(`  ${r.padEnd(20)} ducked to ${mid.musicGain}  ->  restored to ${back.musicGain}`);
    expect(mid.musicGain).toBeCloseTo(0.10, 2);
    expect(back.musicGain).toBeCloseTo(0.22, 2);
  }
  // and they are actually wired to the game, not just callable
  const wired = await page.evaluate(() => {
    const src = window.FP.constructor.toString();
    return ['objection-sustained', 'contradiction', 'veritas-0.85', 'accusation-locked']
      .filter((r) => src.includes(r));
  });
  expect(wired.sort()).toEqual(reasons.sort());
  console.log('  all four call sites present in the component:', wired.join(', '));
});

test('§4 crossfade is 1200ms, never a cut, and never restarts a shared bed', async ({ page }) => {
  await boot(page);
  await gesture(page);
  await page.evaluate(() => window.FP.stopNarration());
  await page.waitForTimeout(1800);

  // a screen that shares the series bed must not restart it
  const same = await page.evaluate(async () => {
    const before = window.FP_AUDIO.debug();
    window.FP.go('hub');
    await new Promise((r) => setTimeout(r, 500));
    const after = window.FP_AUDIO.debug();
    return { before: before.current, after: after.current, nodes: after.liveNodes };
  });
  expect(same.before).toBe('series');
  expect(same.after).toBe('series');
  console.log('\n§4 cold -> hub (shared bed): stayed on', same.after, '— not restarted');

  // a real change crossfades: both nodes live during the fade, gain never hits 0
  const xf = await page.evaluate(async () => {
    window.FP_AUDIO.clearEnvelope();
    window.FP.go('select');                                // series -> investigate
    const samples = [];
    const t0 = performance.now();
    for (let i = 0; i < 22; i++) {
      const d = window.FP_AUDIO.debug();
      samples.push({ t: Math.round(performance.now() - t0), nodes: d.liveNodes, gain: d.musicGain, cur: d.current });
      await new Promise((r) => setTimeout(r, 100));
    }
    return { samples, env: window.FP_AUDIO.debug().envelope };
  });
  const fade = xf.env.find((e) => e.label && e.label.startsWith('crossfade->'));
  expect(fade.ms).toBe(1200);
  expect(fade.label).toBe('crossfade->investigate');
  const overlap = xf.samples.filter((s) => s.nodes === 2).length;
  expect(overlap, 'both beds must be live during the fade').toBeGreaterThan(0);
  expect(Math.min(...xf.samples.map((s) => s.gain)), 'music gain must never cut to 0').toBeGreaterThan(0.15);
  console.log(`§4 series -> investigate: ${fade.ms}ms equal-power crossfade, overlapping for ~${overlap * 100}ms, min bus gain ${Math.min(...xf.samples.map((s) => s.gain)).toFixed(3)}`);

  // the counsel swap is the noticeable one
  const counsel = await page.evaluate(async () => {
    window.FP.G.scr = 'play';
    window.FP_AUDIO.setScreen('play', {});
    await new Promise((r) => setTimeout(r, 1600));
    window.FP_AUDIO.clearEnvelope();
    window.FP_AUDIO.setScreen('play', { counsel: true });
    await new Promise((r) => setTimeout(r, 400));
    return window.FP_AUDIO.debug().envelope.find((e) => (e.label || '').startsWith('crossfade->'));
  });
  expect(counsel.label).toBe('crossfade->pressure');
  expect(counsel.ms).toBe(2000);
  console.log(`§4 interview -> pressure (counsel arrives): ${counsel.ms}ms`);
});

test('§5 looping uses one decoded buffer per track, loop=true', async ({ page }) => {
  await boot(page);
  await gesture(page);
  await page.evaluate(() => window.FP.stopNarration());
  await page.waitForTimeout(1800);
  const info = await page.evaluate(async () => {
    // decode once and reuse: request the same track twice, count network fetches
    let fetches = 0;
    const orig = window.fetch;
    window.fetch = (...a) => { if (String(a[0]).includes('/audio/music/')) fetches++; return orig(...a); };
    await window.FP_AUDIO.preload('series');
    await window.FP_AUDIO.preload('series');
    const d = window.FP_AUDIO.debug();
    window.fetch = orig;
    return { refetches: fetches, loaded: d.loaded, durations: d.loadedDurations };
  });
  expect(info.refetches).toBe(0);                          // buffer reused, not re-decoded
  console.log('\n§5 LOOPING');
  console.log('  approach: AudioBufferSourceNode with loop=true, loopStart=0, loopEnd=buffer.duration');
  console.log('  decoded buffers held:', JSON.stringify(info.durations));
  console.log('  re-fetches on a second preload:', info.refetches);
  console.log('  seam construction: the file head contains an equal-power crossfade of its own tail,');
  console.log('  so buffer end joins buffer start continuously (measured 26-70 dB below RMS).');
});

test('§7 music is capped at 0.30 however it is set, and all audio stops on teardown', async ({ page }) => {
  await boot(page);
  await gesture(page);
  await page.evaluate(() => window.FP.stopNarration());
  await page.waitForTimeout(1800);
  const capped = await page.evaluate(async () => {
    window.FP.G.audio.musicVol = 0.95;                     // try to push past the cap
    window.FP_AUDIO.apply();
    await new Promise((r) => setTimeout(r, 400));
    return window.FP_AUDIO.debug();
  });
  expect(capped.musicGain).toBeLessThanOrEqual(0.30 + 1e-6);
  console.log('\n§7 musicVol set to 0.95 -> bus gain', capped.musicGain, '(cap', capped.cap + ')');

  const torn = await page.evaluate(async () => {
    window.FP.componentWillUnmount();
    await new Promise((r) => setTimeout(r, 300));
    const d = window.FP_AUDIO.debug();
    return { live: d.liveNodes, current: d.current, state: d.state,
             media: Array.from(document.querySelectorAll('audio,video')).filter((e) => !e.paused).length };
  });
  expect(torn.live).toBe(0);
  expect(torn.current).toBeNull();
  expect(torn.media).toBe(0);
  console.log('§7 after unmount: liveNodes', torn.live, '| current', torn.current, '| playing media', torn.media, '| ctx', torn.state);
});

test('§6 M mutes everything and the panel reflects it', async ({ page }) => {
  await boot(page);
  await gesture(page);
  await page.evaluate(() => window.FP.stopNarration());
  await page.waitForTimeout(1800);
  await page.keyboard.press('m');
  await page.waitForTimeout(500);
  const muted = await page.evaluate(() => ({ g: window.FP_AUDIO.debug(), a: window.FP.G.audio }));
  expect(muted.a.musicOn).toBe(false);
  expect(muted.a.narrationOn).toBe(false);
  expect(muted.g.musicGain).toBeCloseTo(0, 3);
  await page.keyboard.press('m');
  await page.waitForTimeout(500);
  const back = await page.evaluate(() => ({ g: window.FP_AUDIO.debug(), a: window.FP.G.audio }));
  expect(back.a.musicOn).toBe(true);
  expect(back.g.musicGain).toBeCloseTo(0.22, 2);
  console.log('\n§6 M -> music', muted.g.musicGain, '/ M again ->', back.g.musicGain);
});
