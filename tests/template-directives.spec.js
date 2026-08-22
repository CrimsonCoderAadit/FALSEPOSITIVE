/* <sc-else> in the deck runtime.
 *
 * The runtime originally had no case for it: walk() fell through to
 * walkElement, so an <sc-else> rendered its children unconditionally, next to
 * whichever branch of the <sc-if> above it had already rendered. Two things are
 * checked here — that the shipped template no longer uses the directive at all,
 * and that the runtime now renders exactly one branch if anyone reaches for it
 * again.
 */
import { test, expect } from '@playwright/test';
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { extname, join, normalize } from 'path';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
               '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };

async function serve(roots) {
  const srv = createServer(async (req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const rel = normalize(p).replace(/^(\.\.[/\\])+/, '');
    for (const root of roots) {
      try {
        const body = await readFile(join(root, rel));
        res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' });
        return res.end(body);
      } catch { /* try the next root */ }
    }
    res.writeHead(404); res.end('not found');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() };
}

test('the shipped template contains no sc-else', async () => {
  const html = await readFile('public/index.html', 'utf8');
  const found = [...html.matchAll(/<sc-else\b/g)];
  expect(found.map((m) => html.slice(0, m.index).split('\n').length)).toEqual([]);
});

test('sc-else renders exactly one branch', async () => {
  const server = await serve(['tests/fixtures', 'public']);
  const errs = [];
  const { chromium } = await import('playwright');
  const b = await chromium.launch();
  const page = await b.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`${server.url}/sc-else.html`);
  await page.waitForFunction(() => document.querySelector('#paired'));

  const read = async (flag, inner) => {
    await page.evaluate(([f, i]) => { window.FIX.flag = f; window.FIX.inner = i; window.FIX.up(); }, [flag, inner]);
    await page.waitForTimeout(60);
    return page.evaluate(() => ({
      paired: document.querySelector('#paired').innerText.trim(),
      nested: document.querySelector('#paired-nested').innerText.trim(),
      orphan: document.querySelector('#orphan').innerText.trim()
    }));
  };

  const t = await read(true, false);
  expect(t.paired).toBe('IF-BRANCH');
  const f = await read(false, false);
  expect(f.paired).toBe('ELSE-BRANCH');
  expect(f.nested).toBe('INNER-ELSE');
  const fi = await read(false, true);
  expect(fi.nested).toBe('INNER-IF');

  // An sc-else with no sc-if before it renders nothing, and says why.
  expect(fi.orphan).toBe('');
  expect(errs.join('\n')).toContain('<sc-else>');
  expect(errs.join('\n')).toContain('has no <sc-if> immediately before it');

  await b.close();
  server.close();
});

test('the debrief renders one panel five and one footer button', async () => {
  const server = await serve(['public']);
  const { chromium } = await import('playwright');
  const b = await chromium.launch();
  const page = await b.newPage();
  await page.goto(server.url);
  await page.waitForFunction(() => window.FP && window.FP_SEASONS && window.FP_SEASONS.s2);

  const debrief = ({ season, accused, attempts }) => {
    const FP = window.FP, D = window.FP_SEASONS[season];
    FP.G.season = season; FP.D = D; FP.VO = D.voice;
    FP.G.ep = 3; FP.G.maxTier = 0; FP.G.contras = []; FP.G.peaks = [];
    FP.G.board = []; FP.G.facts = {}; FP.G.flash = {}; FP.G.quotes = {};
    FP.G.seasonProgress = { s1: { status: 'unplayed' }, s2: { status: 'unplayed' } };
    const role = (r) => Object.keys(D.ev).find((k) => D.ev[k].role === r);
    FP.G.acc = { attempts: (attempts || 1) - 1, sel: null, msg: null, lastPair: [], made: {
      means: { a: accused, b: role('weapon'), strength: 0.8 },
      timeline: { a: accused, b: role('opportunity'), strength: 0.8 },
      physical: { a: role('weapon'), b: role('scene'), strength: 0.8 } } };
    FP.lock();
    FP.go('debrief');
  };

  const panels = () => page.evaluate(() => {
    const t = document.body.innerText;
    const count = (re) => (t.match(re) || []).length;
    return {
      panelFive: count(/PANEL FIVE/g),
      falsePositiveCard: count(/A FALSE POSITIVE IS A MACHINE SAYING YES/g),
      haleCard: count(/MARCUS HALE LEFT THE BUILDING AT ELEVEN/g),
      buttons: count(/CONTINUE TO EPILOGUE|THE CASE IS REOPENED/g)
    };
  });

  // Season 1, wrongful conviction: the Hale card and the reopen button.
  await page.evaluate(debrief, { season: 's1', accused: 'priya_raman', attempts: 2 });
  let p = await panels();
  expect(p.panelFive).toBe(1);
  expect(p.haleCard).toBe(1);
  expect(p.falsePositiveCard).toBe(0);
  expect(p.buttons).toBe(1);

  // Season 1, conviction: the FALSE POSITIVE card and the epilogue button.
  await page.evaluate(debrief, { season: 's1', accused: 'marcus_hale', attempts: 1 });
  p = await panels();
  expect(p.panelFive).toBe(1);
  expect(p.haleCard).toBe(0);
  expect(p.falsePositiveCard).toBe(1);
  expect(p.buttons).toBe(1);

  // Season 2 gets its own panel five, and only its own.
  await page.evaluate(debrief, { season: 's2', accused: 'amara_cole', attempts: 1 });
  p = await panels();
  expect(p.panelFive).toBe(1);
  await expect(page.getByText('PANEL FIVE — THE FALSE NEGATIVE')).toBeVisible();
  await expect(page.getByText('PANEL FIVE — WHAT THE INSTRUMENT COULD NOT KNOW')).toHaveCount(0);

  await b.close();
  server.close();
});
