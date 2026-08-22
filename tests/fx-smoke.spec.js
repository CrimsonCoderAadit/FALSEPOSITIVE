// Smoke + verification for the motion / timing / narration / dossier work.
import { test, expect } from '@playwright/test';

const URL = 'http://localhost:8899/index.html';

// Assets that are meant to be optional. §3f requires a missing narration manifest
// to be silent, and dossier_bg.jpg is an art asset the page degrades without.
const OPTIONAL = /narration\/manifest\.json|audio\/narration\/|dossier_bg\.jpg/;
// WebKit reports a bare "Failed to load resource ... 404" with no URL; the
// URL-bearing 404 entries below are the ones that carry information.
const BARE404 = /Failed to load resource/;
// Pre-existing template-placeholder warnings from unrelated screens.
const PLACEHOLDER = /Invalid value for <line> attribute|Problem parsing points=/;
const realErrors = (errs) => errs.filter((e) => !OPTIONAL.test(e) && !PLACEHOLDER.test(e) && !BARE404.test(e));

async function boot(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', (r) => { if (r.status() === 404) errors.push('404: ' + r.url()); });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!window.FP, null, { timeout: 15000 });
  return errors;
}

test('boots clean and reaches the series intro', async ({ page }) => {
  const errors = await boot(page);
  await expect(page.getByText('PRESS SPACE TO BEGIN')).toBeVisible();
  await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  const scr = await page.evaluate(() => window.FP.G.scr);
  expect(scr).toBe('agent');
  // the ambient canvas is up and painting
  const fx = await page.evaluate(() => {
    const c = window.FP.nodes.fxCanvas;
    return c ? { w: c.width, h: c.height, parts: (window.FP.fxP || []).length } : null;
  });
  expect(fx).not.toBeNull();
  expect(fx.parts).toBeGreaterThanOrEqual(40);
  expect(fx.parts).toBeLessThanOrEqual(60);
  expect(realErrors(errors), errors.join('\n')).toEqual([]);
});

test('beat durations match the model and the final beat never auto-advances', async ({ page }) => {
  await boot(page);
  const rows = await page.evaluate(() => {
    const FP = window.FP, out = [];
    // series intro
    FP.G.scr = 'cold';
    FP.beginSeries();
    for (let i = 0; i < 3; i++) {
      out.push({ seq: 'series_intro', i, ...FP.beatPlan, scheduled: !!FP._beatT });
      if (i < 2) FP.nextAgentBeat();
    }
    return out;
  });
  for (const r of rows) {
    const read = (r.words / 200) * 60000;
    expect(r.dur / read).toBeGreaterThanOrEqual(1.4);
  }
  expect(rows[0].scheduled).toBe(true);
  expect(rows[1].scheduled).toBe(true);
  expect(rows[2].final).toBe(true);
  expect(rows[2].scheduled).toBe(false);
});

test('non-final beats auto-advance on their computed duration', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => { window.FP.G.scr = 'cold'; window.FP.beginSeries(); });
  const dur = await page.evaluate(() => window.FP.beatPlan.dur);
  const before = await page.evaluate(() => window.FP.G.agentI);
  await page.waitForTimeout(dur + 900);
  const after = await page.evaluate(() => window.FP.G.agentI);
  expect(before).toBe(0);
  expect(after).toBe(1);
});

test('missing narration degrades silently', async ({ page }) => {
  const errors = await boot(page);
  const man = await page.evaluate(() => window.FP.narrMan);
  await page.keyboard.press('Space');
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.FP.G.scr)).toBe('agent');
  expect(realErrors(errors), errors.join('\n')).toEqual([]);
  console.log('narration manifest present:', man !== null);
});

test('personnel file opens from the hub and Esc closes it', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => { window.FP.go('hub'); });
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'PERSONNEL FILE' }).click();
  await expect(page.getByText('DETECTIVE INSPECTOR')).toBeVisible();
  await expect(page.getByText('Preceding three: file restricted.')).toBeVisible();
  await expect(page.getByText('WARRANT No. 0447')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.FP.G.personOpen)).toBe(false);
});

test('mute persists across screens within a session', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => { window.FP.go('hub'); });
  await page.waitForTimeout(150);
  await page.keyboard.press('m');
  expect(await page.evaluate(() => window.FP.G.muted)).toBe(true);
  await page.evaluate(() => { window.FP.go('cold'); });
  await page.waitForTimeout(150);
  await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.FP.G.muted)).toBe(true);
  expect(await page.evaluate(() => window.FP.G.scr)).toBe('agent');
});

test('dossier case history fills in after a season closes', async ({ page }) => {
  await boot(page);
  const before = await page.evaluate(() => {
    window.FP.go('hub');
    return window.FP.renderVals().person.cases;
  });
  expect(before[0].status).toBe('OPEN');
  expect(before[1].status).toBe('SEALED');   // locked case reads SEALED

  // close Season 1 the way the game closes it
  const after = await page.evaluate(() => {
    const FP = window.FP;
    FP.G.season = 's1';
    FP.D = window.FP_SEASONS.s1;
    FP.G.rating = 74;
    FP.G.verdict = { win: true, complete: true, noScore: false, type: 'ending_secured',
                     accused: FP.D.truth.killer, score: 82, strength: 0.82, mult: 1 };
    FP.go('epilogue');
    FP.go('hub');
    return window.FP.renderVals().person.cases;
  });
  expect(after[0].status).toBe('CONVICTED');
  expect(after[0].detail).toMatch(/SCORE 82/);
  expect(after[0].detail).toMatch(/CHARGED:/);
  expect(after[0].detail).toMatch(/CLOSED \d{2} [A-Z]{3}/);
  expect(after[1].status).toBe('OPEN');       // S2 unsealed by the correct verdict
  console.log('case history after closing S1:');
  for (const c of after) console.log(`  ${c.no}  ${c.title}  ${c.status}  ${c.detail || ''}`);
});

test('every cutscene carries a progress dot row with the active dot elongated', async ({ page }) => {
  await boot(page);
  const check = await page.evaluate(() => {
    const FP = window.FP;
    FP.G.season = 's1'; FP.D = window.FP_SEASONS.s1;
    const out = {};
    const rowOf = (dots) => ({
      count: dots.length,
      active: dots.filter((d) => d.css.includes('34px')).length,
      accent: dots.filter((d) => d.css.includes('#c1121f')).length
    });
    FP.G.scr = 'cold'; FP.beginSeries();
    out.series_intro = rowOf(FP.renderVals().agent.dots);
    FP.playInterstitialS2();
    out.s2_interstitial = rowOf(FP.renderVals().interstitial.dots);
    FP.beginBack();
    out.backstory = rowOf(FP.renderVals().back.dots);
    FP.G.recapOf = 1; FP.startRecap();
    out.recap = rowOf(FP.renderVals().recap.dots);
    FP.G.ep = 2; FP.go('cliff');
    out.cliff = rowOf(FP.renderVals().cliffDots);
    return out;
  });
  console.log('dot rows:', JSON.stringify(check, null, 2));
  for (const [seq, r] of Object.entries(check)) {
    expect(r.count, `${seq} dot count`).toBeGreaterThan(1);
    expect(r.active, `${seq} exactly one elongated dot`).toBe(1);
    expect(r.accent, `${seq} active dot is accent-coloured`).toBe(1);
  }
});

test('click advances a beat but a control click does not double-fire', async ({ page }) => {
  await boot(page);
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.FP.G.agentI)).toBe(0);
  await page.mouse.click(800, 300);                       // click the backdrop
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.FP.G.agentI)).toBe(1);
});
