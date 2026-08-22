#!/usr/bin/env node
/**
 * VERIFICATION FIXTURE ONLY — not part of the game, not shipped.
 *
 * Builds stand-in narration MP3s with macOS `say` + `lame` so the §3e playback
 * path (sync, preload, skip-stops-audio, mute, duration-driven beat timing) can
 * be exercised without spending ElevenLabs characters. The real assets come from
 * scripts/generate_narration.mjs. Writes to a directory you name; never to
 * public/audio/narration by default.
 *
 *   node scripts/make_fixture_narration.mjs <outdir>
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const out = path.resolve(process.argv[2] || "/tmp/fp-narration-fixture");
// generate_narration.mjs runs main() on import, so the beats are re-derived here
// from the same sources rather than importing its internals.
const { default: vm } = await import("node:vm");
const ROOT = path.resolve(import.meta.dirname, "..");
function seasons() {
  const win = { FP_SEASONS: {}, dispatchEvent() {}, addEventListener() {} };
  const ctx = vm.createContext({ window: win, Event: class {}, console });
  for (const s of ["s1", "s2"]) vm.runInContext(fs.readFileSync(path.join(ROOT, "public/seasons", s, "case.js"), "utf8"), ctx);
  return win.FP_SEASONS;
}
function intros() {
  const html = fs.readFileSync(path.join(ROOT, "public/index.html"), "utf8");
  const m = html.match(/<script>\s*(const agentIntro = \[[\s\S]*?)<\/script>/);
  const ctx = vm.createContext({});
  vm.runInContext(m[1] + ";globalThis.o={agentIntro,interstitialS2};", ctx);
  return ctx.o;
}

const S = seasons(), I = intros();
const beats = [];
I.agentIntro.forEach((b, i) => beats.push([`series_intro_${i}`, b.lines.join(" ")]));
S.s1.backstory.forEach((b, i) => beats.push([`s1_backstory_${i}`, b.lines.join(" ")]));
I.interstitialS2.forEach((b, i) => beats.push([`s2_interstitial_${i}`, b.lines.join(" ")]));
for (const s of ["s1", "s2"]) for (const n of [1, 2]) {
  const e = S[s].eps.find((x) => x.n === n);
  if (e && e.cliff) beats.push([`${s}_cliff_ep${n}_0`, e.cliff]);
}

// duration probe, same algorithm as the real generator
const B1 = [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0];
const B2 = [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160,0];
const R = { 3:[44100,48000,32000], 2:[22050,24000,16000], 0:[11025,12000,8000] };
function durMs(buf) {
  let i = 0, ms = 0, f = 0;
  if (buf.toString("ascii",0,3) === "ID3") i = 10 + ((buf[6]&0x7f)<<21|(buf[7]&0x7f)<<14|(buf[8]&0x7f)<<7|(buf[9]&0x7f));
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff || (buf[i+1] & 0xe0) !== 0xe0) { i++; continue; }
    const v=(buf[i+1]>>3)&3, l=(buf[i+1]>>1)&3, br=(buf[i+2]>>4)&15, sr=(buf[i+2]>>2)&3, pad=(buf[i+2]>>1)&1;
    if (l!==1||v===1||br===0||br===15||sr===3||!R[v]) { i++; continue; }
    const kbps=(v===3?B1:B2)[br], rate=R[v][sr];
    if (!kbps||!rate) { i++; continue; }
    const spf = v===3?1152:576;
    const len = Math.floor((spf/8)*kbps*1000/rate)+pad;
    if (len<=4) { i++; continue; }
    ms += (spf/rate)*1000; f++; i += len;
  }
  return f ? Math.round(ms) : 0;
}

fs.mkdirSync(out, { recursive: true });
const manifest = { voice: { id: "FIXTURE", name: "macOS say (verification fixture)" }, model: "fixture", beats: {} };
for (const [key, text] of beats) {
  const aiff = path.join(out, key + ".aiff"), mp3 = path.join(out, key + ".mp3");
  execFileSync("say", ["-v", "Daniel", "-r", "150", "-o", aiff, text]);
  execFileSync("lame", ["--quiet", "-h", "-b", "64", "-m", "m", aiff, mp3]);
  fs.unlinkSync(aiff);
  const buf = fs.readFileSync(mp3);
  manifest.beats[key] = { file: key + ".mp3", bytes: buf.length, durationMs: durMs(buf), chars: text.length, hash: "fixture" };
  console.log(`  ${key.padEnd(24)} ${String(buf.length).padStart(7)} B  ${manifest.beats[key].durationMs} ms`);
}
fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`\nfixture written to ${out}`);
