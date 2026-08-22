#!/usr/bin/env node
// Beat timing audit for FALSE POSITIVE cutscenes.
//   node scripts/beat_audit.mjs           -> current (pre-change) durations
//   node scripts/beat_audit.mjs --after   -> computed (post-change) durations
// Reads the same sources the game reads: agentIntro / interstitialS2 out of
// public/index.html, D.backstory / D.eps[].cliff out of the season case files.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AFTER = process.argv.includes("--after");
const WPM = 200;

// ---- load season data in a fake browser ----
function loadSeasons() {
  const win = { FP_SEASONS: {}, dispatchEvent() {}, addEventListener() {} };
  const ctx = vm.createContext({ window: win, Event: class { constructor(t) { this.type = t; } }, console });
  for (const s of ["s1", "s2"]) {
    const src = fs.readFileSync(path.join(ROOT, "public/seasons", s, "case.js"), "utf8");
    vm.runInContext(src, ctx, { filename: `${s}/case.js` });
  }
  return win.FP_SEASONS;
}

// ---- pull the two literal arrays out of index.html ----
function loadIntroArrays() {
  const html = fs.readFileSync(path.join(ROOT, "public/index.html"), "utf8");
  const m = html.match(/<script>\s*(const agentIntro = \[[\s\S]*?)<\/script>/);
  if (!m) throw new Error("could not locate agentIntro block in public/index.html");
  const ctx = vm.createContext({});
  vm.runInContext(m[1] + "\n;globalThis.__out = { agentIntro, interstitialS2 };", ctx);
  return ctx.__out;
}

const countWords = (lines) => lines.join(" ").trim().split(/\s+/).filter(Boolean).length;
const readingMs = (w) => (w / WPM) * 60000;

// ---- the CURRENT stagger model (verbatim from revealAgentLines/backTiming) ----
function legacyStagger(lines) {
  let acc = 640;
  lines.forEach((line, li) => {
    if (li === lines.length - 1 && lines.length > 1) acc += 400;
    const ws = line.split(" ").length;
    acc += ws * 55 + 240;
  });
  return acc + 600; // +600 before the CONTINUE affordance appears
}

// ---- the NEW model (§1b) ----
// §1b caps a beat at 9000ms; §6 requires no beat to display for under 1.4x its
// reading time. Those two are incompatible above ~21 words, and most beats here
// are 24-51 words. The reading floor wins: a beat that auto-advances before it
// can be read is the defect being fixed, and every beat is skippable anyway.
export function computeBeatMs(words, live) {
  const read = (words / WPM) * 60000;
  let d = Math.min(9000, Math.max(2800, read * 1.5)) + 600; // §1b: 1.5x, floor 2800, cap 9000, +600 settle
  d = Math.max(d, read * 1.4 + 600);                        // §6: reading floor overrides the cap
  if (live) d = Math.max(d, 5000);                          // animated element must complete
  return Math.round(d);
}

const seasons = loadSeasons();
const { agentIntro, interstitialS2 } = loadIntroArrays();

// A "live" beat carries an animated element that must finish: the 23:08 clock,
// the 72:00:00 countdown, the VERITAS waveform, the three progress bars.
const LIVE_BACKSTORY = new Set([0, 2, 3, 4]);

const rows = [];
const push = (seq, i, lines, live, note) => {
  const w = countWords(lines);
  const cur = legacyStagger(lines);
  const next = computeBeatMs(w, live);
  rows.push({ seq, i, words: w, cur, next, read: readingMs(w), live: !!live, note: note || "" });
};

agentIntro.forEach((b, i) => push("series_intro", i, b.lines, false));
seasons.s1.backstory.forEach((b, i) => push("s1_backstory", i, b.lines, LIVE_BACKSTORY.has(i)));
interstitialS2.forEach((b, i) => push("s2_interstitial", i, b.lines, false));

for (const s of ["s1", "s2"]) {
  seasons[s].eps.forEach((e) => {
    if (!e.cliff) return;
    // cliff screens hold on a fixed 5x2000ms countdown today
    const w = countWords([e.cliff]);
    rows.push({ seq: `${s}_cliff_ep${e.n}`, i: 0, words: w, cur: 10000,
      next: computeBeatMs(w, false), read: readingMs(w), live: false, note: "final beat" });
  });
}

// Recap beats are assembled at runtime from play state; these are the longest
// authored templates, which is the worst case for the fixed 4500ms interval.
const RECAP_SAMPLES = [
  "You put it on the board yourself. “I was on Farringdon Lane the whole evening, ask anyone behind the bar.” That is not a rumour any more, Inspector. That is the file.",
  "You were courteous with Dr. Amara Cole all evening. Courtesy is a lovely quality in a detective and a terrible one in an instrument.",
  "You let the inconsistencies pass without comment. They are still sitting there, in the transcript, being true.",
  "You never asked Lin about the gap in the patrol log between twenty forty five and twenty three hundred.",
  "You asked everything there was to ask. Which means the lie is not in what was said."
];
RECAP_SAMPLES.forEach((t, i) => {
  const w = countWords([t]);
  rows.push({ seq: "recap", i, words: w, cur: 4500, next: computeBeatMs(w, false),
    read: readingMs(w), live: false, note: i === RECAP_SAMPLES.length - 1 ? "final beat" : "" });
});

// Briefings are static screens gated on input — no auto duration to audit.
const pad = (s, n) => String(s).padEnd(n);
const rpad = (s, n) => String(s).padStart(n);
const DUR = (r) => (AFTER ? r.next : r.cur);

console.log(`\nBEAT TIMING — ${AFTER ? "AFTER (computed)" : "BEFORE (current)"}   reading model: ${WPM} wpm\n`);
console.log(pad("SEQUENCE", 18) + rpad("BEAT", 5) + rpad("WORDS", 7) + rpad("DUR ms", 9) +
            rpad("READ ms", 9) + rpad("RATIO", 8) + "  FLAG");
console.log("-".repeat(78));
let flagged = 0;
for (const r of rows) {
  const d = DUR(r);
  const ratio = r.read > 0 ? d / r.read : Infinity;
  const bad = d < r.read * 1.4;
  if (bad) flagged++;
  console.log(pad(r.seq, 18) + rpad(r.i, 5) + rpad(r.words, 7) + rpad(d, 9) +
    rpad(Math.round(r.read), 9) + rpad(ratio.toFixed(2) + "x", 8) +
    "  " + (bad ? "TOO FAST" : "ok") + (r.live ? " [live]" : "") + (r.note ? " " + r.note : ""));
}
console.log("-".repeat(78));
console.log(`${rows.length} beats · ${flagged} under 1.4x reading time\n`);
if (AFTER && flagged) process.exitCode = 1;
