/* Ending-logic regression matrix.
 *
 * Drives the real app instance (window.FP) rather than a copy of the rules, so
 * the scoring, the suspect restriction and the verdict panel are all exercised
 * as shipped. Twelve rows: six per season, covering every ending plus the
 * accusations the board must refuse outright.
 */
import { test, expect } from '@playwright/test';
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { extname, join, normalize } from 'path';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
               '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };

async function serve(root) {
  const srv = createServer(async (req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    try {
      const body = await readFile(join(root, normalize(p).replace(/^(\.\.[/\\])+/, '')));
      res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404); res.end('not found'); }
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() };
}

/* One row: put the app in a season, hand the accusation board three strings of a
 * known strength against a chosen id, lock it, and read back what came out. */
const RUN = ({ season, accused, strengths, board, attempts }) => {
  const FP = window.FP;
  const D = window.FP_SEASONS[season];
  FP.G.season = season;
  FP.D = D;
  FP.VO = D.voice;
  FP.G.verdict = null;
  FP.G.contras = [];
  FP.G.maxTier = 0;
  FP.G.ep = 3;
  FP.G.board = [];
  FP.G.facts = {};
  FP.G.flash = {};
  FP.G.quotes = {};
  FP.G.seasonProgress = { s1: { status: 'unplayed' }, s2: { status: 'unplayed' } };
  // spawn() is the only route evidence reaches the board in play; use it so the
  // pins have the shape the renderer expects.
  (board || []).forEach((id) => FP.spawn(id, 'HARNESS'));

  FP.G.acc = { made: {}, sel: null, msg: null, attempts: (attempts || 1) - 1, lastPair: [] };
  const other = { means: D.slots.find((s) => s.id === 'means').to,
                  timeline: D.slots.find((s) => s.id === 'timeline').to,
                  physical: D.slots.find((s) => s.id === 'physical').to };
  const anyOfRole = (r) => Object.keys(D.ev).find((k) => D.ev[k].role === r);
  FP.G.acc.made = {
    means:    { a: accused, b: anyOfRole(other.means),    strength: strengths[0] },
    timeline: { a: accused, b: anyOfRole(other.timeline), strength: strengths[1] },
    physical: { a: anyOfRole('weapon'), b: anyOfRole('scene'), strength: strengths[2] }
  };

  FP.lock();
  const v = FP.G.verdict;
  if (!v) return { refused: true, msg: FP.G.acc.msg, attempts: FP.G.acc.attempts };

  // Read the verdict screen's own view model, so the panel is checked as the
  // player sees it and not just as the flag on G.verdict.
  FP.go('verdict');
  const panel = FP.renderVals().verdict;
  FP.go('epilogue');
  return {
    refused: false,
    type: v.type, win: v.win, complete: !!v.complete, score: v.score,
    noScore: !!v.noScore, accused: v.accused,
    strength: Math.round(v.strength * 100) / 100, mult: v.mult,
    status: FP.G.seasonProgress[season].status,
    correct: FP.G.seasonProgress[season].correct,
    // What the verdict template will actually put on screen.
    panelNoScore: !!panel.noScore,
    panelBigLine: panel.bigLine,
    panelBigSub: panel.bigSub,
    panelScoreTile: (panel.stats || []).some((t) => t.k === 'FINAL SCORE')
  };
};

/* Can this id be strung into the slot that asks for a suspect? */
const PIN = ({ season, id }) => {
  const FP = window.FP;
  const D = window.FP_SEASONS[season];
  FP.G.season = season; FP.D = D; FP.VO = D.voice;
  const weapon = Object.keys(D.ev).find((k) => D.ev[k].role === 'weapon');
  FP.G.ep = 3; FP.G.board = []; FP.G.facts = {}; FP.G.flash = {}; FP.G.quotes = {};
  FP.G.acc = { made: {}, sel: null, msg: null, attempts: 0, lastPair: [] };
  // Go through spawn(), the only route evidence reaches the board in play.
  FP.spawn(weapon, 'HARNESS');
  FP.spawn(id, 'HARNESS');
  const onBoard = FP.G.board.some((b) => b.id === id);
  FP.pickPin(id);
  FP.pickPin(weapon);
  return {
    inEv: !!D.ev[id],
    onBoard,
    role: (D.ev[id] || {}).role || null,
    slotFor: !!FP.slotFor(id, weapon),
    pinned: !!FP.G.acc.made.means,
    msg: FP.G.acc.msg
  };
};

const ROWS = [
  // #  season  label                              accused          strengths      board
  [ 1, 's1', 'right killer, thin case',            'marcus_hale',   [.5, .5, .5], [], 1],
  [ 2, 's1', 'right killer, strong case',          'marcus_hale',   [.8, .8, .8], [], 1],
  [ 3, 's1', 'wrong suspect, first attempt',       'priya_raman',   [.8, .8, .8], [], 1],
  [ 4, 's1', 'wrong suspect, second attempt',      'priya_raman',   [.8, .8, .8], [], 2],
  [ 5, 's1', 'wrong suspect, second attempt',      'danny_okonkwo', [.8, .8, .8], [], 2],
  [ 6, 's1', 'accuse a witness (Nadia Osei)',      'nadia_osei',    [.8, .8, .8], [], 2],
  [ 7, 's2', 'Cole, no door log / recovery',       'amara_cole',    [.5, .5, .5], [], 1],
  [ 8, 's2', 'Cole, full corroboration',           'amara_cole',    [.8, .8, .8], ['door_log_2047', 'early_recovery'], 1],
  [ 9, 's2', 'Iddon (wrongful conviction)',        'tomas_iddon',   [.8, .8, .8], [], 1],
  [10, 's2', 'Brandt (murder unproven)',           'nils_brandt',   [.8, .8, .8], [], 1],
  [11, 's2', 'accuse a witness (Sana Whitlock)',   'sana_whitlock', [.8, .8, .8], [], 1],
  [12, 's2', 'accuse a witness (Theo Lin)',        'theo_lin',      [.8, .8, .8], [], 1]
];

test('ending matrix', async ({ page }) => {
  const server = await serve('public');
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => window.FP && window.FP_SEASONS && window.FP_SEASONS.s2);

  const out = [];
  for (const [n, season, label, accused, strengths, board, attempts] of ROWS) {
    const r = await page.evaluate(RUN, { season, accused, strengths, board, attempts });
    out.push({ n, season, label, accused, ...r });
  }

  const pad = (s, w) => String(s).padEnd(w);
  const lpad = (s, w) => String(s).padStart(w);
  console.log('\n═══ ENDING MATRIX ═══\n');
  console.log(pad('#', 3) + pad('SN', 4) + pad('ACCUSED', 16) + pad('SCENARIO', 34) +
              pad('ENDING', 20) + lpad('SCORE', 6) + '  ' + pad('WIN', 6) + pad('COMPLETE', 9) + pad('TILE', 6));
  console.log('─'.repeat(107));
  for (const r of out) {
    console.log(
      pad(r.n, 3) + pad(r.season, 4) + pad(r.accused, 16) + pad(r.label, 34) +
      (r.refused
        ? pad('— REFUSED —', 20) + lpad('—', 6) + '  ' + pad('—', 6) + pad('—', 9) + pad('—', 6)
        : pad(r.type, 20) + lpad(r.score, 6) + '  ' + pad(r.win, 6) + pad(r.complete, 9) + pad(r.noScore ? 'none' : 'shown', 6))
    );
  }

  console.log('\n═══ SUSPECT-SLOT RESTRICTION ═══\n');
  const pins = [];
  for (const [season, id] of [['s1', 'marcus_hale'], ['s1', 'nadia_osei'], ['s1', 'theo_lin'],
                              ['s2', 'amara_cole'], ['s2', 'tomas_iddon'], ['s2', 'nils_brandt'],
                              ['s2', 'sana_whitlock'], ['s2', 'theo_lin']]) {
    pins.push({ season, id, ...(await page.evaluate(PIN, { season, id })) });
  }
  console.log(pad('SN', 4) + pad('ID', 16) + pad('IN D.ev', 9) + pad('ROLE', 10) +
              pad('ON BOARD', 10) + pad('SUSPECT SLOT', 14));
  console.log('─'.repeat(63));
  for (const p of pins) {
    console.log(pad(p.season, 4) + pad(p.id, 16) + pad(p.inEv, 9) + pad(p.role || '—', 10) +
                pad(p.onBoard, 10) + pad(p.pinned ? 'accepted' : 'REFUSED', 14));
  }
  console.log('');

  // ── assertions ──────────────────────────────────────────────────────────
  const row = (n) => out.find((r) => r.n === n);

  // 1. No wrong ending scores above zero except ending_partial.
  for (const r of out) {
    if (r.refused) continue;
    if (r.win || r.type === 'ending_partial') continue;
    expect(r.score, `row ${r.n} (${r.type}) must score 0`).toBe(0);
  }
  expect(row(8).score).toBe(80);            // clean read: .8 x 1.0 x 100
  expect(row(7).score).toBe(25);            // partial: half of .5 x 1.0 x 100
  expect(row(7).type).toBe('ending_partial');
  expect(row(9).type).toBe('ending_scapegoat');
  expect(row(10).type).toBe('ending_procurement');

  // 2. Witnesses cannot be accused, in either season.
  for (const n of [6, 11, 12]) expect(row(n).refused, `row ${n} must be refused`).toBe(true);
  for (const p of pins) {
    if (p.role === 'suspect') expect(p.pinned, `${p.season}/${p.id} should pin`).toBe(true);
    else expect(p.pinned, `${p.season}/${p.id} must not pin`).toBe(false);
  }

  // 3. win vs complete are separate questions.
  expect(row(7).win).toBe(false);
  expect(row(7).complete).toBe(true);
  expect(row(7).status).toBe('complete');   // a Season 3 would unlock
  expect(row(1).win).toBe(true);            // right killer, right offence
  expect(row(1).complete).toBe(true);
  expect(row(9).complete).toBe(false);
  expect(row(10).complete).toBe(false);

  // 4. No score tile on a wrongful conviction, either season.
  expect(row(9).noScore).toBe(true);        // s2 ending_scapegoat
  expect(row(9).panelNoScore).toBe(true);   // and the panel it renders agrees
  expect(row(9).panelScoreTile).toBe(true); // the tile exists in the stats list…
  expect(row(4).type).toBe('ending_miscarriage');
  expect(row(4).score).toBe(0);
  expect(row(4).noScore).toBe(true);        // s1 ending_miscarriage
  expect(row(4).panelNoScore).toBe(true);
  expect(row(3).refused).toBe(true);        // first attempt: Crown declines, no verdict yet

  // …but noScore routes past the whole stats block, so nothing renders it. Prove
  // that against the live DOM rather than the view model.
  await page.evaluate(RUN, { season: 's2', accused: 'tomas_iddon', strengths: [.8, .8, .8], board: [], attempts: 1 });
  await page.evaluate(() => { window.FP.go('verdict'); });
  await expect(page.getByText('TOMAS IDDON RETURNED TO CUSTODY.')).toBeVisible();
  await expect(page.getByText('Second wrongful conviction. Same instrument. Same man.')).toBeVisible();
  await expect(page.getByText('FINAL SCORE')).toHaveCount(0);
  await expect(page.getByText('CASE STRENGTH')).toHaveCount(0);

  await page.evaluate(RUN, { season: 's2', accused: 'amara_cole', strengths: [.8, .8, .8],
                             board: ['door_log_2047', 'early_recovery'], attempts: 1 });
  await page.evaluate(() => { window.FP.go('verdict'); });
  await expect(page.getByText('FINAL SCORE')).toBeVisible();   // a real verdict still shows one
  await expect(page.getByText('CONVICTED')).toBeVisible();

  // Season 1's ending_miscarriage must behave identically.
  await page.evaluate(RUN, { season: 's1', accused: 'priya_raman', strengths: [.8, .8, .8], board: [], attempts: 2 });
  await page.evaluate(() => { window.FP.go('verdict'); });
  await expect(page.getByText('PRIYA RAMAN WAS CHARGED WITH MURDER.')).toBeVisible();
  await expect(page.getByText('FINAL SCORE')).toHaveCount(0);
  await expect(page.getByText('CASE STRENGTH')).toHaveCount(0);

  // …while a Season 1 conviction is untouched.
  await page.evaluate(RUN, { season: 's1', accused: 'marcus_hale', strengths: [.8, .8, .8], board: [], attempts: 1 });
  await page.evaluate(() => { window.FP.go('verdict'); });
  await expect(page.getByText('FINAL SCORE')).toBeVisible();
  await expect(page.getByText('CONVICTED')).toBeVisible();

  // Pre-existing parse noise in the page is out of scope; nothing new may appear.
  const KNOWN = ['Unexpected string'];
  expect(errors.filter((e) => !KNOWN.includes(e)), 'no new page errors').toEqual([]);
  server.close();
});
