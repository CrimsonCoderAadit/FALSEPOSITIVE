#!/usr/bin/env node
/**
 * FALSE POSITIVE — narration generator (§3).
 *
 * Pre-generates every narrated cutscene beat as an MP3 at build time. Nothing in
 * the shipped game calls ElevenLabs: no latency, no quota risk mid-demo, no key
 * in the client.
 *
 *   npm run narration            generate anything whose text has changed
 *   npm run narration -- --dry   print the plan and the character cost, call nothing
 *   npm run narration -- --force regenerate every beat
 *
 * VOICE
 *   Default: "George" — id JBFqnCBsd6RMkjVDRZzb, ElevenLabs premade library.
 *   British RP, male, mature, tagged narration. Measured and dry; reads like a
 *   man reading a file aloud rather than selling a thriller, which is what §3c
 *   asks for. Audition alternate if George reads too warm:
 *     "Daniel" — onwK4e9ZLuTAKqWW03F9 (British RP, news presenter; more formal,
 *     slightly more authoritative, marginally less world-weary).
 *   Audition line (the hardest one to get right):
 *     "You are the fourth officer cleared to use it. Nobody has told you what
 *      happened to the other three."
 *   Override per-run with ELEVENLABS_VOICE_ID in .env.local.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public/audio/narration");
const MANIFEST = path.join(OUT_DIR, "manifest.json");
const API = "https://api.elevenlabs.io/v1/text-to-speech";
const MODEL_ID = "eleven_multilingual_v2";
const VOICE_SETTINGS = {
  stability: 0.40,          // low: natural variation between beats
  similarity_boost: 0.80,   // high: one consistent voice across them
  style: 0.15,              // low: dry, not theatrical
  use_speaker_boost: true
};
const CHAR_BUDGET = 8000;   // §3a — confirm before exceeding
const DEFAULT_VOICE = { id: "JBFqnCBsd6RMkjVDRZzb", name: "George" };

const DRY = process.argv.includes("--dry");
const FORCE = process.argv.includes("--force");
const YES = process.argv.includes("--yes");

// ---------------------------------------------------------------- env
function loadEnv() {
  const f = path.join(ROOT, ".env.local");
  if (!fs.existsSync(f)) return {};
  const out = {};
  for (const raw of fs.readFileSync(f, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i < 0) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

// ---------------------------------------------------------------- sources
// The narration text is read from the same files the game reads, so the two can
// never drift apart.
function loadSeasons() {
  const win = { FP_SEASONS: {}, dispatchEvent() {}, addEventListener() {} };
  const ctx = vm.createContext({ window: win, Event: class { constructor(t) { this.type = t; } }, console });
  for (const s of ["s1", "s2"]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, "public/seasons", s, "case.js"), "utf8"), ctx);
  }
  return win.FP_SEASONS;
}
function loadIntroArrays() {
  const html = fs.readFileSync(path.join(ROOT, "public/index.html"), "utf8");
  const m = html.match(/<script>\s*(const agentIntro = \[[\s\S]*?)<\/script>/);
  if (!m) throw new Error("could not locate agentIntro in public/index.html");
  const ctx = vm.createContext({});
  vm.runInContext(m[1] + "\n;globalThis.__out = { agentIntro, interstitialS2 };", ctx);
  return ctx.__out;
}

// ---------------------------------------------------------------- §3d text prep
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = { 2: "twenty", 3: "thirty", 4: "forty", 5: "fifty" };
function num(n) {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)], r = n % 10;
  return r ? t + "-" + ONES[r] : t;
}
// "21:40" -> "twenty-one forty"; "23:10" -> "twenty-three ten";
// "20:05" -> "twenty oh five"; "22:00" -> "twenty-two hundred".
// On-screen text is never touched — this is the spoken form only.
function expandTime(hh, mm) {
  const h = num(parseInt(hh, 10));
  const m = parseInt(mm, 10);
  if (m === 0) return h + " hundred";
  if (m < 10) return h + " oh " + ONES[m];
  return h + " " + num(m);
}
function prepare(lines) {
  return lines
    .map((l) => String(l)
      .replace(/\[[^\]]*\]/g, "")                 // no bracketed stage directions
      .replace(/\{\{[^}]*\}\}/g, "")              // no branch markers
      .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => expandTime(h, m))
      .replace(/[ \t]+/g, " ")
      .trim())
    .filter(Boolean)
    // Line breaks preserved as newlines: the copy is already short declarative
    // lines, which is exactly how ElevenLabs paces best.
    .join("\n");
}

// ---------------------------------------------------------------- §3b manifest of beats
function buildBeats() {
  const seasons = loadSeasons();
  const { agentIntro, interstitialS2 } = loadIntroArrays();
  const beats = [];
  const add = (key, lines) => { const text = prepare(lines); if (text) beats.push({ key, text }); };

  agentIntro.forEach((b, i) => add(`series_intro_${i}`, b.lines));
  seasons.s1.backstory.forEach((b, i) => add(`s1_backstory_${i}`, b.lines));
  // §4 — S2's own backstory beats were never added here, so npm run narration
  // never generated them even though the interstitial and both cliffhangers
  // (below) already were. Same pipeline, same source-of-truth pattern as S1.
  seasons.s2.backstory.forEach((b, i) => add(`s2_backstory_${i}`, b.lines));
  interstitialS2.forEach((b, i) => add(`s2_interstitial_${i}`, b.lines));
  for (const s of ["s1", "s2"]) {
    for (const n of [1, 2]) {
      const e = seasons[s].eps.find((x) => x.n === n);
      if (e && e.cliff) add(`${s}_cliff_ep${n}_0`, [e.cliff]);
    }
  }
  return beats;
}

// ---------------------------------------------------------------- mp3 duration probe
// Walks MPEG audio frames and sums their durations. Accurate for the CBR MP3
// ElevenLabs returns, and correct for VBR too since every frame is measured.
const BITRATES_V1L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const BITRATES_V2L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
function mp3DurationMs(buf) {
  let i = 0;
  if (buf.length > 10 && buf.toString("ascii", 0, 3) === "ID3") {
    i = 10 + ((buf[6] & 0x7f) << 21 | (buf[7] & 0x7f) << 14 | (buf[8] & 0x7f) << 7 | (buf[9] & 0x7f));
  }
  let ms = 0, frames = 0;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff || (buf[i + 1] & 0xe0) !== 0xe0) { i++; continue; }
    const verBits = (buf[i + 1] >> 3) & 0x03;          // 3=MPEG1, 2=MPEG2, 0=MPEG2.5
    const layer = (buf[i + 1] >> 1) & 0x03;            // 1 = Layer III
    const brIdx = (buf[i + 2] >> 4) & 0x0f;
    const srIdx = (buf[i + 2] >> 2) & 0x03;
    const pad = (buf[i + 2] >> 1) & 0x01;
    if (layer !== 1 || verBits === 1 || brIdx === 0 || brIdx === 15 || srIdx === 3 || !RATES[verBits]) { i++; continue; }
    const kbps = (verBits === 3 ? BITRATES_V1L3 : BITRATES_V2L3)[brIdx];
    const rate = RATES[verBits][srIdx];
    if (!kbps || !rate) { i++; continue; }
    const spf = verBits === 3 ? 1152 : 576;
    const len = Math.floor((spf / 8) * kbps * 1000 / rate) + pad;
    if (len <= 4) { i++; continue; }
    ms += (spf / rate) * 1000;
    frames++;
    i += len;
  }
  if (!frames) throw new Error("no MPEG frames found — response was not an MP3");
  return Math.round(ms);
}

// ---------------------------------------------------------------- helpers
const sha = (s) => crypto.createHash("sha256").update(s, "utf8").digest("hex").slice(0, 16);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const kb = (n) => (n / 1024).toFixed(1) + " KB";

async function confirm(q) {
  if (YES) return true;
  if (!process.stdin.isTTY) {
    console.error("Not a TTY and the run exceeds the character budget. Re-run with --yes to proceed.");
    return false;
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const a = await new Promise((res) => rl.question(q, res));
  rl.close();
  return /^y(es)?$/i.test(a.trim());
}

async function tts(text, voiceId, key) {
  const call = () => fetch(`${API}/${voiceId}`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: MODEL_ID, voice_settings: VOICE_SETTINGS })
  });
  let res = await call();
  if (res.status === 429) {                    // §3a — retry once, with backoff
    const wait = Number(res.headers.get("retry-after")) * 1000 || 5000;
    console.log(`    429 — backing off ${wait}ms and retrying once`);
    await sleep(wait);
    res = await call();
  }
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${(await res.text()).slice(0, 300)}`);
  return Buffer.from(await res.arrayBuffer());
}

// ---------------------------------------------------------------- main
async function main() {
  const env = { ...loadEnv(), ...process.env };
  const key = env.ELEVENLABS_API_KEY;
  const voiceId = env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE.id;

  const beats = buildBeats();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let manifest = { voice: {}, model: MODEL_ID, voiceSettings: VOICE_SETTINGS, beats: {} };
  if (fs.existsSync(MANIFEST)) {
    try { manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")); manifest.beats = manifest.beats || {}; }
    catch (e) { console.warn("existing manifest unreadable, starting fresh"); }
  }

  // §3a — idempotent: skip anything whose text hash is unchanged and whose file exists.
  const plan = [];
  for (const b of beats) {
    const h = sha(b.text);
    const prev = manifest.beats[b.key];
    const file = `${b.key}.mp3`;
    const onDisk = fs.existsSync(path.join(OUT_DIR, file));
    const fresh = !FORCE && prev && prev.hash === h && onDisk;
    plan.push({ ...b, hash: h, file, skip: fresh });
  }

  const todo = plan.filter((p) => !p.skip);
  const chars = todo.reduce((n, p) => n + p.text.length, 0);
  const allChars = plan.reduce((n, p) => n + p.text.length, 0);

  console.log(`\nNARRATION — ${plan.length} beats, ${allChars} characters total`);
  console.log(`voice ${voiceId}${voiceId === DEFAULT_VOICE.id ? ` (${DEFAULT_VOICE.name})` : ""} · model ${MODEL_ID}`);
  console.log(`${plan.length - todo.length} unchanged (skipped) · ${todo.length} to generate`);
  console.log(`CHARACTERS THIS RUN: ${chars}\n`);
  for (const p of plan) {
    console.log(`  ${p.skip ? "skip" : "GEN "}  ${p.key.padEnd(24)} ${String(p.text.length).padStart(4)} chars`);
  }
  console.log("");

  if (DRY) { console.log("--dry: nothing called.\n"); return; }
  if (!todo.length) { console.log("Everything is current. No API calls made.\n"); return; }

  if (chars > CHAR_BUDGET && !(await confirm(`This run sends ${chars} characters, over the ${CHAR_BUDGET} budget. Proceed? [y/N] `))) {
    console.log("Aborted. No API calls made.");
    process.exitCode = 1;
    return;
  }
  if (!key) {
    console.error("ELEVENLABS_API_KEY is not set in .env.local (or the environment). No API calls made.");
    process.exitCode = 1;
    return;
  }

  let sent = 0, bytes = 0;
  for (let i = 0; i < todo.length; i++) {
    const p = todo[i];
    process.stdout.write(`  ${p.key} … `);
    const buf = await tts(p.text, voiceId, key);
    const durationMs = mp3DurationMs(buf);
    fs.writeFileSync(path.join(OUT_DIR, p.file), buf);
    manifest.beats[p.key] = { file: p.file, bytes: buf.length, durationMs, chars: p.text.length, hash: p.hash };
    sent += p.text.length; bytes += buf.length;
    console.log(`${kb(buf.length)}  ${durationMs}ms`);
    if (i < todo.length - 1) await sleep(1000);        // §3a — 1 request per second
  }

  manifest.voice = { id: voiceId, name: voiceId === DEFAULT_VOICE.id ? DEFAULT_VOICE.name : "(custom)" };
  manifest.model = MODEL_ID;
  manifest.voiceSettings = VOICE_SETTINGS;
  manifest.generatedAt = new Date().toISOString();
  manifest.totalChars = plan.reduce((n, p) => n + p.text.length, 0);
  // Drop beats that no longer exist in the source copy.
  const live = new Set(plan.map((p) => p.key));
  for (const k of Object.keys(manifest.beats)) if (!live.has(k)) delete manifest.beats[k];
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");

  const total = Object.values(manifest.beats).reduce((n, b) => n + b.bytes, 0);
  console.log(`\nWrote ${todo.length} file(s). Characters sent this run: ${sent}. Payload on disk: ${kb(total)}.\n`);
}

main().catch((e) => { console.error("\n" + e.message + "\n"); process.exitCode = 1; });
