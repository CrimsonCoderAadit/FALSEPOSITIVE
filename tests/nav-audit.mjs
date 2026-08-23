/* Navigation reachability audit.
 *
 * For every screen: put the app there, enumerate the controls actually rendered,
 * click each one in a fresh copy of that state, and record where it lands. The
 * graph is measured, not read off the source.
 */
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { extname, join, normalize } from 'path';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
               '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
const srv = createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  try {
    const b = await readFile(join('public', normalize(p).replace(/^(\.\.[/\\])+/, '')));
    res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' });
    res.end(b);
  } catch { res.writeHead(404); res.end('x'); }
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${srv.address().port}`;

// How to put the app on each screen. Every setup starts from a fresh G.
const SETUP = {
  cold:         `G.scr='cold'`,
  agent:        `FP.playAgentIntro()`,
  interstitial: `G.scr='interstitial'; G.interI=0`,
  mbeki:        `G.scr='mbeki'`,
  hub:          `G.scr='hub'`,
  back:         `S1(); FP.beginBack()`,
  select:       `S1(); G.scr='select'`,
  brief:        `S1(); G.briefFor=1; G.scr='brief'`,
  recap:        `S1(); G.doneEps[1]=true; G.recapOf=1; FP.startRecap()`,
  play:         `S1(); FP.enterEp(1)`,
  cliff:        `S1(); FP.enterEp(1); G.doneEps[1]=true; G.cliffCount=0; G.scr='cliff'`,
  acc:          `S1(); FP.enterEp(3); FP.buildAcc(); G.scr='acc'`,
  verdict:      `S1(); WIN(); G.scr='verdict'`,
  season2:      `S1(); WIN(); G.scr='season2'`,
  debrief:      `S1(); WIN(); G.scr='debrief'`,
  epilogue:     `S1(); WIN(); G.scr='epilogue'`,
  // S2 mirrors — same screens, second season's data, so a divergence between
  // the two seasons' control sets shows up as a diff between these rows and
  // the s1 ones above.
  s2_back:      `S2(); FP.beginBack()`,
  s2_select:    `S2(); G.scr='select'`,
  s2_brief:     `S2(); G.briefFor=1; G.scr='brief'`,
  s2_recap:     `S2(); G.doneEps[1]=true; G.recapOf=1; FP.startRecap()`,
  s2_play:      `S2(); FP.enterEp(1)`,
  s2_cliff:     `S2(); FP.enterEp(1); G.doneEps[1]=true; G.cliffCount=0; G.scr='cliff'`,
  s2_acc:       `S2(); FP.enterEp(3); FP.buildAcc(); G.scr='acc'`,
  s2_verdict:   `S2(); WIN2(); G.scr='verdict'`,
  s2_debrief:   `S2(); WIN2(); G.scr='debrief'`,
  s2_epilogue:  `S2(); WIN2(); G.scr='epilogue'`
};

const BOOT = `
  const FP = window.FP, G = FP.G;
  const S1 = () => { FP.G.season='s1'; FP.D=window.FP_SEASONS.s1; FP.VO=window.FP_SEASONS.s1.voice;
                     FP.G.ep=1; FP.G.maxTier=0; FP.G.contras=[]; FP.G.peaks=[]; };
  const S2 = () => { FP.G.season='s2'; FP.D=window.FP_SEASONS.s2; FP.VO=window.FP_SEASONS.s2.voice;
                     FP.G.ep=1; FP.G.maxTier=0; FP.G.contras=[]; FP.G.peaks=[]; };
  const WIN = () => { const D=FP.D, r=(x)=>Object.keys(D.ev).find(k=>D.ev[k].role===x);
    FP.G.acc={attempts:0,sel:null,msg:null,lastPair:[],made:{
      means:{a:D.truth.killer,b:r('weapon'),strength:.8},
      timeline:{a:D.truth.killer,b:r('opportunity'),strength:.8},
      physical:{a:r('weapon'),b:r('scene'),strength:.8}}};
    FP.lock(); };
  const WIN2 = WIN;
`;

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(URL_);
await page.waitForFunction(() => window.FP && window.FP_SEASONS && window.FP_SEASONS.s1 && window.FP_SEASONS.s1.voice && window.FP_SEASONS.s2 && window.FP_SEASONS.s2.voice);

const snapshot = async (setup) => page.evaluate(`(() => {
  ${BOOT}
  FP.G = FP.fresh();
  const G2 = FP.G;
  { const FP = window.FP, G = FP.G;
    const S1 = () => { FP.G.season='s1'; FP.D=window.FP_SEASONS.s1; FP.VO=window.FP_SEASONS.s1.voice;
                       FP.G.ep=1; FP.G.maxTier=0; FP.G.contras=[]; FP.G.peaks=[]; };
    const S2 = () => { FP.G.season='s2'; FP.D=window.FP_SEASONS.s2; FP.VO=window.FP_SEASONS.s2.voice;
                       FP.G.ep=1; FP.G.maxTier=0; FP.G.contras=[]; FP.G.peaks=[]; };
    const WIN = () => { const D=FP.D, r=(x)=>Object.keys(D.ev).find(k=>D.ev[k].role===x);
      FP.G.acc={attempts:0,sel:null,msg:null,lastPair:[],made:{
        means:{a:D.truth.killer,b:r('weapon'),strength:.8},
        timeline:{a:D.truth.killer,b:r('opportunity'),strength:.8},
        physical:{a:r('weapon'),b:r('scene'),strength:.8}}};
      FP.lock(); };
    const WIN2 = WIN;
    ${setup};
  }
  FP.up();
  return JSON.stringify(FP.G);
})()`);

const controls = async () => page.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  return [...document.querySelectorAll('button,[onclick]')].filter(vis)
    .map((el, i) => ({ i, text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 34) }))
    .filter((c) => c.text);
});

const out = {};
for (const [screen, setup] of Object.entries(SETUP)) {
  const state = await snapshot(setup);
  await page.waitForTimeout(120);
  const landed = await page.evaluate(() => window.FP.G.scr);
  const ctrls = await controls();
  const exits = [];
  for (const c of ctrls) {
    await snapshot(setup);
    await page.waitForTimeout(80);
    const to = await page.evaluate(async (idx) => {
      const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const els = [...document.querySelectorAll('button,[onclick]')].filter(vis).filter((e) => (e.innerText || '').trim());
      if (!els[idx]) return null;
      const before = window.FP.G.scr;
      // Cutscene advance buttons step a beat counter and only change screen on the
      // last beat, so press up to 12 times before calling it a non-exit.
      for (let n = 0; n < 12; n++) {
        const live = [...document.querySelectorAll('button,[onclick]')].filter(vis).filter((e) => (e.innerText || '').trim());
        if (!live[idx]) break;
        try { live[idx].click(); } catch (e) { return 'ERR'; }
        await new Promise((r) => setTimeout(r, 220));
        if (window.FP.G.scr !== before) break;
      }
      const G = window.FP.G;
      const ov = G.dosOpen ? 'dossier' : G.boardOpen ? 'board' : G.help ? 'help' : G.paused ? 'pause' : null;
      return (G.scr !== before ? G.scr : (ov ? 'overlay:' + ov : '(stays)'));
    }, c.i);
    exits.push({ label: c.text, to });
  }
  // Esc with nothing open
  await snapshot(setup);
  await page.waitForTimeout(80);
  const esc = await page.evaluate(async () => {
    const before = window.FP.G.scr;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise((r) => setTimeout(r, 200));
    const G = window.FP.G;
    return G.paused ? 'pause panel' : (G.scr !== before ? G.scr : 'nothing');
  });
  out[screen] = { landed, exits, esc };
}

await b.close(); srv.close();
console.log(JSON.stringify(out, null, 1));
