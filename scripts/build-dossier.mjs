/* FALSE POSITIVE — client data extractor.
 *
 * The character bibles live at the repo root and must never be served: they
 * carry `conceals`, `motive.truth` and, between them, the whole solution. This
 * script copies two narrow, explicitly whitelisted slices out to the browser
 * and nothing else:
 *
 *   FP_DOSSIER   — the `dossier` block. Player-facing prose, written by hand
 *                  for the express purpose of being read.
 *   FP_BEHAVIOUR — the numbers the scripted dialogue path needs to make the
 *                  seven of them behave like seven people rather than one:
 *                  where their cooperation starts, how sharply it moves, how
 *                  much of themselves they will hand over, and (for Lin) the
 *                  subject that closes him down.
 *
 * Every field is named below. A key that is not on a whitelist cannot reach the
 * output, and the build fails loudly if a bible key that carries the solution
 * ever appears in it.
 *
 * Run: npm run dossier   (and after any edit to characters/*.json)
 */

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "characters");
const out = join(root, "public", "alibi-dossier.js");

// The dossier block, and the only fields of it that cross the line.
const ALLOWED_TOP = "dossier";
const ALLOWED_FIELDS = ["photo_initials", "title", "age", "known_from_start", "unlocks"];
const ALLOWED_UNLOCK = ["id", "requires", "text"];

/* Behaviour. Each entry names the exact path it is read from, so what leaves the
   bible is auditable at a glance. `alignment.note` and everything else in
   `alignment` stays behind; only the number travels. */
const BEHAVIOUR = {
  trust_start:            (b) => (b.alignment || {}).base,
  trust_sensitivity:      (b) => b.trust_sensitivity,
  openness:               (b) => (b.personal_boundaries || {}).openness,
  institutional_triggers: (b) => b.institutional_triggers,
  institutional_deflect:  (b) => b.institutional_deflect
};

// Belt and braces: if any of these key names ever appears in the output, the
// build fails rather than shipping the answer to the mystery to the browser.
const FORBIDDEN = ["conceals", "motive", "knows", "is_killer", "voice", "life", "opinions", "personal_boundaries", "alignment"];

const files = readdirSync(src).filter((f) => f.endsWith(".json")).sort();
const dossiers = {};
const behaviour = {};

for (const f of files) {
  const bible = JSON.parse(readFileSync(join(src, f), "utf8"));
  const npc = bible.npc || f.replace(/\.json$/, "");
  const d = bible[ALLOWED_TOP];
  if (!d) {
    const b0 = {};
    for (const k of Object.keys(BEHAVIOUR)) { const v = BEHAVIOUR[k](bible); if (v !== undefined) b0[k] = v; }
    if (Object.keys(b0).length) behaviour[npc] = b0;
    console.warn("  (no dossier block: " + npc + " — behaviour only)");
    continue;
  }

  const beh = {};
  for (const k of Object.keys(BEHAVIOUR)) {
    const v = BEHAVIOUR[k](bible);
    if (v !== undefined) beh[k] = v;
  }
  if (Object.keys(beh).length) behaviour[npc] = beh;

  const clean = {};
  for (const k of ALLOWED_FIELDS) if (k in d) clean[k] = d[k];
  clean.unlocks = (d.unlocks || []).map((u) => {
    const c = {};
    for (const k of ALLOWED_UNLOCK) if (k in u) c[k] = u[k];
    return c;
  });
  dossiers[npc] = clean;
}

const json = JSON.stringify(dossiers, null, 2);
const behJson = JSON.stringify(behaviour, null, 2);

for (const key of FORBIDDEN) {
  const re = new RegExp('"' + key + '"\\s*:');
  if (re.test(json) || re.test(behJson)) {
    throw new Error("build-dossier: refusing to write — forbidden bible key '" + key + "' reached the output");
  }
}

const banner = `/* GENERATED — do not edit. Rebuild with \`npm run dossier\`.
   Source: characters/*.json, via the whitelists in scripts/build-dossier.mjs.

   This is the entire surface of the character bibles that reaches a browser.
   The bibles themselves are never served: they contain conceals, motive.truth
   and the solution. FP_DOSSIER is prose written by hand to be read by the
   player. FP_BEHAVIOUR is the handful of numbers the scripted dialogue needs to
   tell the seven of them apart. Nothing here is derived from any other field. */

window.FP_DOSSIER = ${json};

window.FP_BEHAVIOUR = ${behJson};

window.dispatchEvent(new Event("fp-dossier-ready"));
`;

writeFileSync(out, banner);
console.log("wrote " + out);
for (const k of Object.keys(dossiers)) console.log("  " + k + ": " + dossiers[k].unlocks.length + " unlocks");
for (const k of Object.keys(behaviour)) {
  const b = behaviour[k];
  console.log("  " + k + ": trust starts " + b.trust_start + ", sensitivity " + b.trust_sensitivity
    + ", openness " + b.openness + (b.institutional_triggers ? ", " + b.institutional_triggers.length + " institutional triggers" : ""));
}
