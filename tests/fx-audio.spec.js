// §3e/§3f/§5 — narration playback, silent fallback, render performance.
// Uses local fixture MP3s (scripts/make_fixture_narration.mjs) so the real
// ElevenLabs assets are not required to exercise the playback path.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const URL = 'http://localhost:8899/index.html';
const LIVE = path.resolve('public/audio/narration');
const FIXTURE = '/tmp/fp-narration-fixture';

function installFixture() {
  fs.mkdirSync(LIVE, { recursive: true });
  for (const f of fs.readdirSync(FIXTURE)) fs.copyFileSync(path.join(FIXTURE, f), path.join(LIVE, f));
}
function removeFixture() {
  if (fs.existsSync(LIVE)) fs.rmSync(LIVE, { recursive: true, force: true });
}

async function boot(page) {
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!window.FP, null, { timeout: 15000 });
  await page.waitForTimeout(300);
}

test.describe('narration playback (fixture audio)', () => {
  test.beforeAll(installFixture);
  test.afterAll(removeFixture);

  test('manifest loads and beat duration absorbs the audio length', async ({ page }) => {
    await boot(page);
    const man = await page.evaluate(() => window.FP.narrMan);
    expect(man).not.toBeNull();
    expect(Object.keys(man).length).toBe(17);

    const rows = await page.evaluate(() => {
      const FP = window.FP, out = [];
      FP.gesture();
      FP.G.scr = 'cold';
      FP.beginSeries();
      for (let i = 0; i < 3; i++) { out.push({ ...FP.beatPlan }); if (i < 2) FP.nextAgentBeat(); }
      return out;
    });
    for (const r of rows) {
      // §3e — text must never outrun the voice.
      expect(r.audioMs).toBeGreaterThan(0);
      expect(r.dur).toBeGreaterThanOrEqual(r.audioMs + 800);
      // §1b/§6 — and still never under 1.4x reading time.
      expect(r.dur / ((r.words / 200) * 60000)).toBeGreaterThanOrEqual(1.4);
    }
    console.log('sync check:', rows.map((r) => `${r.key} words=${r.words} audio=${r.audioMs}ms dur=${r.dur}ms`).join('\n            '));
  });

  test('longest and shortest beats both stay in sync', async ({ page }) => {
    await boot(page);
    const res = await page.evaluate(() => {
      const FP = window.FP, man = FP.narrMan;
      const keys = Object.keys(man);
      const longest = keys.reduce((a, b) => (man[a].durationMs > man[b].durationMs ? a : b));
      const shortest = keys.reduce((a, b) => (man[a].durationMs < man[b].durationMs ? a : b));
      const words = (k) => man[k].chars; // proxy not used; measured below
      return { longest, shortest, lm: man[longest].durationMs, sm: man[shortest].durationMs };
    });
    for (const [label, key, audioMs] of [['longest', res.longest, res.lm], ['shortest', res.shortest, res.sm]]) {
      const plan = await page.evaluate(({ key }) => {
        const FP = window.FP;
        FP.gesture();
        // arm that exact beat in isolation
        const lines = ['x'];
        FP.armBeat({ lines, key, final: true });
        return { ...FP.beatPlan };
      }, { key });
      expect(plan.audioMs).toBe(audioMs);
      expect(plan.dur).toBeGreaterThanOrEqual(audioMs + 800);
      console.log(`${label} (${key}): audio ${audioMs}ms -> beat ${plan.dur}ms (headroom ${plan.dur - audioMs}ms)`);
    }
  });

  test('skipping a beat stops its audio — no overlap into the next', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => { window.FP.gesture(); window.FP.G.scr = 'cold'; window.FP.beginSeries(); });
    await page.waitForTimeout(1200);
    const playing = await page.evaluate(() => !!(window.FP.narrAudio && !window.FP.narrAudio.paused));
    await page.evaluate(() => window.FP.nextAgentBeat());
    const stopped = await page.evaluate(() => {
      const a = window.FP.narrAudio;
      // the previous element must be gone or paused before the next one starts
      return a === null || a.paused || a.currentTime === 0;
    });
    expect(stopped).toBe(true);
    console.log('audio was playing before skip:', playing);
  });

  test('next beat is preloaded while the current one plays', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => { window.FP.gesture(); window.FP.G.scr = 'cold'; window.FP.beginSeries(); });
    await page.waitForTimeout(400);
    const pre = await page.evaluate(() => Object.keys(window.FP.narrPre || {}));
    expect(pre).toContain('series_intro_1');
  });

  test('muting stops audio and keeps beat timing identical', async ({ page }) => {
    await boot(page);
    const unmuted = await page.evaluate(() => {
      window.FP.gesture(); window.FP.G.scr = 'cold'; window.FP.beginSeries();
      return window.FP.beatPlan.dur;
    });
    const muted = await page.evaluate(() => {
      window.FP.G.muted = true;
      window.FP.G.agentI = 0; window.FP.revealAgentLines();
      return { dur: window.FP.beatPlan.dur, audio: window.FP.narrAudio };
    });
    expect(muted.dur).toBe(unmuted);
    expect(muted.audio).toBeNull();
  });

  test('no audio element leaks between screens', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => { window.FP.gesture(); window.FP.G.scr = 'cold'; window.FP.beginSeries(); });
    await page.waitForTimeout(900);
    await page.evaluate(() => window.FP.go('hub'));
    await page.waitForTimeout(300);
    const leaked = await page.evaluate(() => ({
      ref: window.FP.narrAudio,
      liveMedia: Array.from(document.querySelectorAll('audio')).filter((a) => !a.paused).length
    }));
    expect(leaked.ref).toBeNull();
    expect(leaked.liveMedia).toBe(0);
  });
});

test.describe('§3f fallback', () => {
  test('a missing audio directory plays through silently', async ({ page }) => {
    removeFixture();
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await boot(page);
    expect(await page.evaluate(() => window.FP.narrMan)).toBeNull();
    // full series intro, silently, on computed timing
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(250); }
    expect(await page.evaluate(() => window.FP.G.scr)).not.toBe('agent');
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('a 404 on one MP3 is silent and does not stall the beat', async ({ page }) => {
    installFixture();
    fs.unlinkSync(path.join(LIVE, 'series_intro_0.mp3'));   // manifest still lists it
    await boot(page);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.evaluate(() => { window.FP.gesture(); window.FP.G.scr = 'cold'; window.FP.beginSeries(); });
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.FP.G.scr)).toBe('agent');
    expect(errors).toEqual([]);
    removeFixture();
  });
});
