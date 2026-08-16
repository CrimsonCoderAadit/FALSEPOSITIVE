# FALSE POSITIVE — Build Audit

Audited files: `docs/prototype/ALIBI-AI.dc.html` (2505 lines; the file the task calls
`FALSE-POSITIVE.dc.html` has not been renamed — the `<title>` at html:1 reads
`FALSE POSITIVE — The Black Box Murders` but the filename on disk is still
`ALIBI-AI.dc.html`), `docs/prototype/alibi-data.js` (418 lines), `docs/prototype/alibi-voice.js`
(619 lines), `docs/prototype/support.js` (1911 lines).

**`docs/build_spec.md` does not exist.** A repo-wide search (`find . -iname "build_spec*"`)
returns nothing, and there is only one commit in this repository (`47bc465 Design prototype
and repo scaffold`), so there is no prior version to recover it from. Section 2.9 (spec
divergence) and every other instruction in the brief that depends on reading the spec as
"design intent" cannot be executed as written. Everything below is a build-only audit; where
the brief asked for a build-vs-spec comparison, that comparison is marked UNVERIFIABLE — NO
SPEC FILE PRESENT rather than guessed.

There is also a fifth file in `docs/prototype/`, `temp.js` (1698 lines), not named in the
brief and not loaded by any `<script>` tag in the HTML (`grep -n "<script" ALIBI-AI.dc.html`
shows only `support.js`, `alibi-data.js`, `alibi-voice.js`). A diff against the live logic
(`sed -n '794,2504p' ALIBI-AI.dc.html` vs `temp.js`) shows 115 differing lines: `temp.js` is an
earlier, less defensive draft of the same `Component` class (e.g. `temp.js:191`
`npc(id) { return this.D.npcs[id || this.G.npcId]; }` vs the shipped
`html:984-987` `npc(id) { const k = id || this.G.npcId; return (this.D && this.D.npcs && k) ?
(this.D.npcs[k] || null) : null; }`, and `temp.js` is missing the `restart` and `epilogue`
wiring present in the shipped `V.scr`/`V` object). It is dead weight in the repo, not part of
the running game, and is noted here only because it sits beside the files that matter.

---

# PART 1 — WHAT THE GAME IS

## 1.1 Architecture

**`support.js`** is not game code. It is a generic template/component runtime
("dc-runtime"), stamped `/* GENERATED from dc-runtime/src/*.ts — do not edit. Rebuild with
`cd dc-runtime && bun run build`. */` at support.js:1. It parses the `<x-dc>` block in the
HTML, compiles `{{ }}` interpolations, `sc-if`/`sc-for` directives and event bindings into a
React render tree (support.js:23-814), loads React 18.3.1, ReactDOM and Babel from `unpkg.com`
with SRI hashes (support.js:1143-1148), and re-renders on `setState`. It contributes nothing
to the murder-mystery logic; the entire game is one `Component` class. Its only relevance to
this audit is architectural: **all game state lives in a single mutable instance field,
`this.G`** (assigned via `fresh()`, html:805-823), not in React state. React state is a single
integer counter, `state = { v: 0 }` (html:795), bumped by `up()` (html:881) purely to force a
re-render; every screen, panel, and animation reads directly off `this.G` and `this.live`/
`this.cv` (polygraph channel state) each render. This means any code path that mutates `G`
without eventually calling `this.up()` will produce a stale UI until the next unrelated
re-render — a pattern worth remembering when reading the rest of this document, since the game
has no framework-level guarantee against it.

**`alibi-data.js`** sets `window.FP_DATA` (data.js:3) — case facts, evidence, episodes, NPC
topics/claims/deflection ladders, counsel tiers and objection lines, hostile/leading/
speculation phrase lists, and the printed thesis (data.js:321). A second IIFE appended to the
same file (data.js:324-416) bolts on `D.review`, `D.backstory` (the five-screen cold open),
`D.briefs` (per-episode briefing text), `D.objectives`, per-NPC `hue`/`idle`/chip text, and
dispatches `window.dispatchEvent(new Event("fp-data-ready"))` (data.js:418).

**`alibi-voice.js`** sets `window.FP_VOICE` (voice.js:5) — an `entities` lookup (voice.js:7-34,
21 topics like "the server room", "the buyout", "VERITAS"), a `lattice` object giving every
NPC a canned line about every entity including themselves (voice.js:36-233), `banks` of
opener/tail/personal/deflect/counter lines keyed by NPC and by conversational intent
(voice.js:237-587), the four rating tiers (voice.js:589-594), their gameplay effects
(voice.js:596-601), and the ordered regex intent classifier (voice.js:604-614). Dispatches
`fp-voice-ready` at voice.js:619.

**`ALIBI-AI.dc.html`** contains the entire UI template (lines 9-790, one big
`<sc-if>`-gated stack of absolutely-positioned screens sharing one root `<div>`, html:56) and
the entire game logic in a single `<script type="text/x-dc" data-dc-script>` block (html:793-
2504) defining `class Component extends DCLogic`. `componentDidMount` (html:828-867) polls
every 50ms until `window.FP_DATA` and `window.FP_VOICE` both exist (html:830-843), then calls
`resetTraces` and `up()`. A `requestAnimationFrame` loop (`tick`, html:910-943) runs the
polygraph simulation at a throttled ~20Hz (`if (ts - this._last < 50) return`, html:913) for
the entire session, whether or not the polygraph panel is visible.

**Screen state machine.** `G.scr` is a string with values `cold, back, select, brief, play,
cliff, recap, acc, verdict, season2, debrief, epilogue` (fresh(), html:807), rendered via the
`V.scr` boolean map (html:2143) into the matching `<sc-if>` block. Transitions:

- `cold → back`: `beginBack()` (SPACE or the title-card button), html:1782.
- `back → back` (paged): `backNext`/`backPrev` step through `D.backstory` (5 beats,
  data.js:327-350); `Backspace` also steps back (html:855). `back → select`: `backSkip()`
  once `backGo` walks past the last beat, or the "SKIP BRIEFING" button, html:1811-1815,
  1870-1875.
- `select → recap → brief`: `startEp(n)` (html:1886) goes straight to `brief` for episode 1,
  otherwise sets `G.recapOf = n-1` and plays a 4-beat auto-advancing recap
  (`startRecap`, html:1893-1904, one beat every 2500ms, or 400ms with reduced motion) before
  falling into `brief`.
- `brief → play`: `beginPlay()` → `enterEp(n)` (html:1910, 1912-1935).
- `play → cliff` (episodes 1-2) or `play → acc` (episode 3): `conclude()`, html:1950-1962.
  For episode 3 this calls `buildAcc()` and jumps straight to the accusation board, skipping
  the cliffhanger screen entirely.
- `cliff → (recap →) brief` for the next episode: 5-second auto-countdown
  (1000ms/tick, or 300ms reduced) or immediate via `cliffSkip()`, html:1954-1967.
- `acc → verdict`: `lock()` on a correct 3-string accusation, or on the second wrong attempt
  (`A.attempts >= 2`), html:2057-2075. Two attempts total, not two retries after a first miss.
- `verdict → season2` (only if the accusation was wrong and `!G.seenSeason2`) or
  `verdict → debrief` directly, html:2444-2445.
- `season2 → debrief`: `season.next()`, html:2450.
- `debrief → epilogue`: `deb.toEpilogue`, html:2480.
- `epilogue → select` ("BACK TO EPISODES") or a full `restart()` back to `select` with `G`
  reset to `fresh()`, html:1969, 2077-2087.

Two overlays are not part of `G.scr`: the evidence board (`G.boardOpen`, toggled by
`toggleBoard`/key `B`, gated by `uiFor().board`, html:890, 1752) and the help drawer
(`G.help`, `toggleHelp`, html:1754). Two more are modal popups: the objection card
(`G.objection`) and the counsel-arrival toast (`G.counselCard`, auto-dismissed after 9000ms,
html:1309).

`uiFor()` (html:888-891) is the single feature-gate function: `poly: play && ep===3`,
`board: (play && ep>=2) || scr==='acc'`, `counsel: play && ep===3`. All progressive-disclosure
claims in this audit are checked against this function directly, not against the briefing
copy.

## 1.2 The case

`D.truth` (data.js:14-19): `killer: "marcus_hale"`, `weapon: "rack_cable"`,
`scene: "server_room"`, `opportunity: ["garage_log_2138", "cctv_still_2141"]`.

`D.ev` (data.js:21-37) holds exactly **16** evidence/fact entries (counted directly:
`time_of_death, cause_of_death, marcus_hale, priya_raman, danny_okonkwo, server_room,
rack_cable, cctv_still_2141, garage_log_2138, cable_forensics, phone_log, plate_number,
board_minutes, nadia_statement, expense_anomaly, patrol_gap`), each with `kind`, `type`
(`hard`/`circumstantial`/`hearsay`, weighted 1.0/0.55/0.2 at data.js:40), `role`
(`suspect`/`scene`/`weapon`/`opportunity`/`support`), and for most, `supports` (which
accusation slot(s) it can back) and `links` (which other ids it corroborates). Two are
flagged `herring: true`: `expense_anomaly` (data.js:36) and `patrol_gap` (data.js:37).

`D.slots` (data.js:42-46), the three strings required to win: `means` (`suspect → weapon`),
`timeline`/OPPORTUNITY (`suspect → opportunity`), `physical`/PHYSICAL LINK
(`weapon → scene`).

**Unlock predicates**, verbatim from `epUnlocked()` (html:1877-1880):
```
epUnlocked(n) { if (n === 1) return true; return this.D.eps[n - 2].need.every((f) => this.G.facts[f]); }
```
Episode 2 unlocks once episode 1's `need` array is satisfied: `["time_of_death",
"cause_of_death", "marcus_hale", "priya_raman", "danny_okonkwo"]` (data.js:52). Episode 3
unlocks once episode 2's `need` is satisfied: `["plate_number", "garage_log_2138"]`
(data.js:59). Episode 3's own `need` is `[]` (data.js:66) — nothing is required to *finish*
episode 3 by fact-count; completion is gated a different way (see 1.4, Director scoring).

**The deductive chain to Hale**, traced through the code rather than asserted: Reyes gives
`cause_of_death` + `rack_cable` on her `cod` topic (data.js:86, "There was a cable off the
server rack still sitting under his collar"). Cole's `badge` topic gives `garage_log_2138`
(data.js:167, "Credentials belonging to Marcus Hale. One swipe in, no corresponding swipe
out.") — this is a mandatory episode-2 fact. Cole's `prints` topic (requires `cause_of_death`
already known, data.js:164) gives `cable_forensics`, whose `links` field is
`["rack_cable", "server_room", "marcus_hale"]` (data.js:31) — the one item in the whole data
set that mechanically ties weapon, scene and suspect together in one record. Lin's `garage`
topic gives `cctv_still_2141` (data.js:137, "grey saloon... a man between it and the lift
lobby with his back to me"), Lin's `plate` topic gives `plate_number` (mandatory episode-2
fact). None of this requires a single word spoken to Hale, Priya, or Danny. See 2.3 for what
this means for winnability.

## 1.3 Every character

### PC Dana Reyes (`reyes`, data.js:73-98)
Episode 1. Role: "Beat constable, first attending." Baseline anxiety 0.2 (lowest in the
cast), style `"dry"`. Not a suspect — no `claims`, no `secret`. Refusal line: *"Not until you
have something on that board that makes it my business, Inspector."* Seven topics
(`tod, cod, scene, who, victim, next, forensics`), no `req` gates, no `.claim` fields. Three
lines: *"Above my pay grade, Inspector."* (data.js:94), *"Basement. Server room, rack three,
face to the floor."* (data.js:88), *"I do not have the names in front of me. The cleaner
does. She recognised all three of them."* (data.js:90). Reveals: `time_of_death` (tod),
`cause_of_death`+`rack_cable` (cod), `server_room` (scene), `board_minutes` (victim). No
concession sequence — Reyes never claims anything false, so there is nothing to break.

### Nadia Osei (`nadia`, data.js:100-123)
Episode 1. "Cleaner, eyewitness." Baseline 0.42, style `"panicked"`. Not a suspect. Six topics
(`saw, names, timing, herself, basement, victim`). Her `saw` topic (data.js:111) is the load-
bearing one: it reveals `nadia_statement`, which later auto-contradicts against
`cctv_still_2141`/`garage_log_2138` (see 1.4, contradictions). Three lines: *"Somebody went
out the front. Half nine. Twenty-one thirty, if you are writing it down."* (data.js:111),
*"The bins go out at half nine. They have gone out at half nine since before you had that
coat."* (data.js:115), *"I do not go down after eight. The lift makes a noise like it is
thinking about it."* (data.js:117). She is the only Episode-1 NPC with a `topics[].twice`
analogue in spirit (there isn't a literal `twice` flag on her topics — that mechanic belongs
to Lin) but her deflection ladder (data.js:104-108) is the most escalated of the two Episode-1
characters, going from *"I am sorry — I am not being difficult..."* to *"Inspector, listen. I
saw somebody go out the front at half nine..."*.

### Theo Lin (`lin`, data.js:125-150)
Episode 2. "CCTV technician." Baseline 0.24, style `"snarky"`. Not a suspect. Six topics
(`garage, plate, front, lift, blind, security`). Two of them — `garage` and `plate`
(data.js:135, 138) — carry `twice: true`: the first time they are asked, they return a
`stub` response (a non-answer, e.g. *"Was there a question in there, or are we just
establishing the building exists?"*, data.js:136) and only reveal the real fact
(`cctv_still_2141` / `plate_number`) on the second ask. `lift` (data.js:143) is gated by
`req: ["cctv_still_2141"]` — it cannot be asked productively until `garage` has been asked
twice. Three lines: *"There is a garage camera. There is footage on it."* (stub, data.js:136),
*"KX19 TRB."* (data.js:140), *"Nothing at half nine. Whoever told you otherwise was being
sincere."* (data.js:142) — this last line is the mechanical setup for the Nadia contradiction.
`security` topic reveals `patrol_gap` (a herring), with the line *"There is a hole in it.
Twenty forty-five to twenty-three hundred. Nothing logged, nothing walked."* (data.js:148).

### Dr Amara Cole (`cole`, data.js:152-177)
Episode 2. "Forensic analyst." Baseline 0.18 (lowest of any NPC), style `"literal"`. Not a
suspect. Seven topics (`weapon, prints, badge, phone, docs, finance, tod`). `prints`
(data.js:164) is gated `req: ["cause_of_death"]`. Cole is the single richest source of
evidence in the game: `weapon` gives `cable_forensics`+`rack_cable`, `badge` gives
`garage_log_2138`, `phone` gives `phone_log`, `docs` gives `board_minutes`, `finance` gives
`expense_anomaly` (herring, explicitly declared unrelated: *"It is theft. It is not homicide.
Those are different files."*, data.js:173). Three lines: *"None usable... The sheath is
braided. It holds a friction ridge for approximately four seconds and then it does not."*
(data.js:165), *"Twenty-one forty, plus or minus twenty-five minutes."* (data.js:175),
*"Nobody ever asks about the handset, and it is the only thing in this room with an
opinion."* (deflect line, data.js:159).

### Marcus Hale (`hale`, data.js:179-231; suspect: true)
Episode 3. "Junior partner, 34." Baseline 0.18 (tied lowest with Cole, which is thematically
pointed — the killer reads calmest at rest). Style `"over_explaining"`. **The only NPC with a
`claims` object** (three claims: `location_2140`, `relationship`, `last_contact`,
data.js:192-211) and the only NPC that can ever be "broken" in the concession sense (see
2.1/2.3, this gates the entire `kind: "concede"` objective). `location_2140` breaks on
`["cctv_still_2141", "garage_log_2138"]`, tension 0.9; `relationship` breaks on
`["board_minutes"]`, tension 0.5; `last_contact` breaks on `["phone_log"]`, tension 0.6.
Concession lines: *"...Fine. I went down to the garage. I went down for the presentation, it
was on the back seat, and the lift was already sitting at basement. I was in the server room
at twenty to ten. Yes. I was there."* (data.js:197 — the confession). Seven topics
(`loc, rel, contact, cable, who, badge, firm`); `loc`, `rel`, `contact` are claim-linked and
their `topics[].r` arrays are empty (`r: []`, data.js:218-220) because their content comes
entirely from `claims[...].base/strain/concede`. Three quoted lines: *"The Copper Room. On
Farringdon Lane. From nine, thereabouts... And before you ask, I paid cash, which I know
sounds convenient..."* (base claim, data.js:195), *"Priya's expenses. Yes. Everyone knew. Elias
knew. If you are asking whether it is worth killing over, I would say you have not seen the
sums."* (presents `expense_anomaly`, data.js:214 — Hale actively redirects toward Priya),
*"Nobody goes down there. It is racks and noise and that awful cold. Why would I be in the
server room?"* (data.js:222, non-claim `cable` topic — an unflagged lie the game never
mechanically calls out beyond the claim system). `presents` (data.js:212-216) gives Hale
scripted reactions to `patrol_gap`, `expense_anomaly`, `nadia_statement` when the player
presents them to him — all three redirect blame elsewhere, tagged `cause: "an eagerness to
hand you somebody else"`.

### Priya Raman (`priya`, data.js:233-261; suspect: true)
Episode 3. "Finance lead, 41." Baseline 0.44 (second-highest of the cast). Style
`"counter_question"`. No `claims` — she can never concede or be marked `broken`. Has a
`secret` (data.js:241): `desc: "eighteen months of falsified expense reports"`, 14 triggers
(`money, expenses, expense, accounts, account, finance, audit, receipts, budget, ninth floor,
9pm, 21:00, nine o'clock, claims, spending`), `mag: 0.96`, `cause: "expense fraud. UNRELATED
TO THE HOMICIDE."`. Six topics (`loc, money, rel, lift, who, self`). Three lines: *"Ninth
floor. On the telephone to Singapore from nine until nearly ten. It is a recorded line. Which
I imagine is the only sentence I will say today that you actually like."* (data.js:249),
*"Why does everybody want to talk about the accounts? There is a man dead in a basement and
you have come up nine floors to ask me about receipts."* (data.js:251, the secret firing),
*"Because there is a machine on the table and a man dead downstairs and a policeman watching
my hands. Would you be steady? Would you honestly?"* (data.js:259). Her `lift` topic
(data.js:254-255) is the second corroborating source for the "lift went down twice after
nine" clue Hale's confession later matches.

### Danny Okonkwo (`danny`, data.js:263-293; suspect: true)
Episode 3. "Night security, 27." Baseline 0.38. Style `"silence"` — his lines are built almost
entirely of ellipses (`"..."` segments). No `claims`. Has a `secret` (data.js:266):
`desc: "he was asleep on shift from about nine and missed everything"`, 12 triggers, `mag:
0.72` (the lowest secret magnitude of the two false-positive suspects), `cause: "sleeping on
shift. UNRELATED TO THE HOMICIDE."`. Six topics (`rounds, where, saw, door, victim, why`).
Three lines: *"...I was asleep. From about nine. In the back office with the door shut. There.
Sack me, that is fine, that is the least of it."* (presented `patrol_gap`, data.js:277),
*"Mr Hale. Going toward the lift. Late on. I could not tell you when, and I am not going to
guess with that machine running."* (data.js:285, his one substantive lead), *"Because I have
got a job and a mother and a machine saying I am a liar. And because I know what it looks
like. I do know what it looks like."* (data.js:291). His `saw` topic is the only place any
NPC places Hale at the lift specifically ("late on") rather than just in the garage/server
room.

**Voice consistency.** Reading all seven `deflect`/`personal`/`op`/`counter` banks
(voice.js:238-587) against their `style` tags, the dialogue is internally consistent: Reyes
is terse and procedural throughout (never uses a contraction-heavy or emotional register),
Nadia repeats herself and over-explains under stress in every bank entry, Lin is uniformly
flip even in his `empathy` bank (*"I watch a man die on tape for a living, more or less."*,
voice.js:341), Cole never breaks her clinical register even in `personal`
(*"Sixteen years, if that is what you are asking."*, voice.js:394), Hale over-explains in
every single bank including `small` talk (*"Evening. Or morning. I have lost it."*,
voice.js:445), Priya answers questions with questions in nearly every bank
(`op.meta`: *"You are asking me how to interview me?"*, voice.js:496), Danny's ellipsis
pattern is present in all eight of his banks including `fact` (`"...Right.", "...Okay."`,
voice.js:550). No line was found that breaks character or breaks the fourth wall. One
borderline: Cole's `personal` bank includes *"I once had a defence barrister describe me as
unhelpfully accurate. It is on a card on my desk."* (voice.js:415) — a joke, which is a
tonal choice, not an inconsistency, and is flagged only for completeness under 2.6.

## 1.4 Every mechanic

**Intent classification** (`classify`, html:1099-1109) runs the raw lowercased/cleaned input
against `V.intents` — an ordered array of 10 `[label, [regexes]]` pairs (voice.js:604-614):
`bluff, accuse, rapport, empathy, pressure, meta, opinion, small, personal`, first match
wins; anything under two words with no `?` falls to `"nonsense"`; everything else defaults to
`"fact"`. Example patterns: `bluff` matches `/\bwe know you\b/`, `pressure` matches
`/\byou are lying\b/`, `speculation`-ground phrases (used only for objections, not intent)
are `["do you think", "why would", "what do you suppose", "imagine", "could it be", "perhaps
you"]` (data.js:319).

**Topic matching** (`match`, html:1269-1283): scores every NPC topic by keyword hits (multi-
word phrase = 2 points if substring-present anywhere in the text; single word = 1 point if
present as a whole word between spaces), picks the highest-scoring topic if its score ≥1; if
the topic has a `req` array and any required fact is missing, returns `{ topic, refused:
true }` and the NPC's canned `refusal` line is used instead of content.

**Knowledge lattice** (`latticeLine`, html:1135-1142): a fallback content source keyed by
`entityMatch()` (html:1122-1133, longest-keyword-wins substring match against
`V.entities`), used only when no authored topic matched (`build()`, html:1479-1491). Every
lattice hit is composed through the NPC's opener/tail banks (`compose`, html:1188-1200) so it
reads as a real conversational turn, not a flat lookup.

**Trust/mood**: `ns.trust` starts at 0.3 (html:993), moves ±0.03 to ±0.25 on rapport/empathy/
pressure/presenting-evidence/repetition (html:1517-1520), mapped to four mood buckets via
`moodOf` (html:1153): `<0.2 hostile, <0.45 guarded, <0.75 coop, else open`, used only to pick
`tails` bank flavor text and to gate one "volunteered" bonus line at trust>0.7 (html:1523-
1536). The code carries an explicit design comment guaranteeing trust never touches ground
truth: *"TRUST CHANGES WHAT A WITNESS VOLUNTEERS. IT NEVER CHANGES WHAT IS TRUE."*
(html:1144-1148) — verified true by inspection: no `trust` read anywhere near `claims`,
`breaks`, or `D.truth`.

**Deflection ladder** (html:1501-1514): three escalating rungs when nothing else matches —
rung 1 is a flavor deflect line, rung 2 appends *"Ask me about X and I shall have something to
say"*, rung 3 appends *"Are you going to ask me about X or not?"*. Three consecutive
unmatched questions triggers `adjust(-4, "Three unmatched questions in a row")`
(html:1513).

**VERITAS channels**: four simulated signals — `eda` (accumulated stress, slow-integrating),
`cardio` (spikes on rate-of-change of anxiety, decays ×0.92/tick), `resp` (breathing, altered
shape while `live.deflect` is true), `tremor` (snaps directly to each dialogue segment's
authored tension value, `tgt.tremor = seg[1]`, html:1650) — computed every ~50ms in `tick()`
(html:910-943) and drawn as SVG polylines in `paint()` (html:945-981). Deviation displayed
(`c.setDev`) is `(last - base) / (1 - base) * sup` (html:966), color-coded amber >0.3, red
>0.62 (html:968).

**Calibration**: suspects (`npc.suspect`) start with `ns.calib = 0` (html:993) and must answer
two control questions in order — "state your name" then "is today Tuesday" (regex-checked,
html:1394) — before any real question is scored; the trace baseline resets to
`npc.baseline` only once calibration completes (`resetTraces`, html:1403), and before that the
trace runs off a flat 0.2 (html:1918, 1943).

**Deflection/objection interplay — VERITAS spikes and Director scoring**: every submitted
question runs through `score()` (html:1241-1267) producing `{rel, agg, evb, rep}`:
`rel = min(1, hits/4)` where `hits` counts keyword matches **only against topics not yet
asked** (`openKeywords()`, html:1234-1239 — this is load-bearing, see 2.2); `agg` sums 0.35
per hostile-word hit (list at data.js:317, 17 words) capped at 1, +0.4 for long all-caps
input, +0.12 for `!`; `evb` (evidence-backed) is true if `G.presenting` is set or any
board-evidence-label word >4 chars appears in the text; `rep` is a >60%-word-overlap check
against the NPC's own question history. This single object feeds three systems at once:
Director logging (`logDirector`, html:1614-1623, shown verbatim in the debrief's Panel Two),
the objection gate (`objectionFor`, html:1313-1326), and multiple `adjust()` calls to the
Investigator Rating.

**Investigator Rating**: starts at 50 (html:819). `adjust(delta, reason)` (html:1155-1167)
applies `delta * 0.4` (every nominal delta in the code is scaled to 40% before it lands).
Tier thresholds (`rawTier`, html:1168): round(rating) ≤30 → tier 0 STRUGGLING, ≤60 → tier 1
COMPETENT, ≤80 → tier 2 SHARP, else → tier 3 DANGEROUS (colors #5c8e63/#d9a34b/#d97a2b/#c1121f,
voice.js:589-594). A "stall" rule (`tierOf`, html:1170-1175) drops the effective tier by one
if 8 turns pass with no `noteProgress()` call. Full delta catalogue, nominal → effective
(×0.4): contradiction caught +5→+2 (html:1185); bluff called −5→−2 (html:1364); break
condition presented +6→+2.4 (html:1422); rapport-unlocked volunteer +2→+0.8 (html:1534);
relevant reveal +4→+1.6 (html:1550); topic-changing follow-up +3→+1.2 (html:1551); three
unmatched in a row −4→−1.6 (html:1513); survived objection (overrule) +2→+0.8 (html:1717);
sustained objection −3→−1.2 (html:1729); unbacked aggression −3→−1.2 (html:1576); re-asked
question −2→−0.8 (html:1589). Tier gameplay effects (`tierEffects`, voice.js:596-601): tier 0
gives near-explicit suggested chips, a 15s idle nudge, counsel forced to duty solicitor
regardless of the arrival formula, exaggerated spikes (`supMod()` ×1.25, html:1181), and an
extra hint line leaked every 3 turns (html:1537-1544); tier 2 vagues the chips, removes the
idle nudge, forces counsel tier +1, adds 15% noise to the trace (`tick`, html:933), raises
`concedeThreshold()` to 2 documents (html:1180), and disables the volunteer bonus
(`rt < 2` gate, html:1523); tier 3 withdraws chips entirely (`chipList`, html:2109), forces
King's Counsel (html:1303), halves suppression via `supMod()` ×0.5 (html:1181), raises
`concedeThreshold()` to 3, appends a counter-interrogation line to every non-conceding answer
(html:1545-1549), and multiplies the final accusation score ×1.5 (`lock`, html:2064).

**Deflection/objection at the door — Counsel arrival**: `arriveCounsel()` (html:1297-1311)
fires exactly at the 8th question to any suspect (`ns.q === 8`, checked before objection
processing on that same question, html:1358) or immediately on an `accuse` intent against a
suspect (html:1367-1370). Tier formula: `sc = 2*contras.length + 1.5*ns.ev + avgRel -
ns.wasted`; `tier = sc<3 ? 0 : sc<7 ? 1 : 2`, then clamped by rating tier
(`rt===0` forces 0, `rt===2` bumps +1 capped at 2, `rt===3` forces 2, html:1301-1303).

**Objections**: `objectionFor(low, sc)` (html:1313-1326) checks, in order, only the grounds
listed for the current counsel tier (data.js:298-304 — tier 0 `[relevance, badgering]`;
tier 1 adds `leading, speculation`; tier 2 adds `assumes, asked`): `relevance` fires if
`!evb && rel<0.25`; `badgering` if `agg>0.65`; `leading` if text contains any of
`["you were","isn't it true","isnt it true","so you admit","didn't you","didnt you","you
did","we both know"]` (data.js:318); `speculation` on the phrase list above; `assumes` if
`!evb` and the text contains a >5-char word from the label of any evidence item *not yet on
the board* (`refsUnknown`, html:1285-1294); `asked` on `sc.rep`. Separately, in `submit()`
(html:1372-1374), a `bluff`-classified question **always** produces an `assumes` objection if
`ns.counsel` exists at all — irrespective of tier and irrespective of whether `"assumes"` is
even in that tier's `grounds` array. See 2.2 for why this is inconsistent.

**Overrules**: 2 per suspect per playthrough (`ns.overrules = 2`, html:993); `overrule()`
(html:1713-1725) always succeeds if `overrules > 0` — there is no failure roll — decrements
the counter, restores suppression, resumes the interrupted typewriter mid-sentence.
`sustain()` (html:1727-1740) cuts the answer off with a trailing "—", applies `adjust(-3,...)`,
and discards whatever the answer would have revealed.

**Evidence board / contradictions**: `spawn()` (html:1011-1036) pins a fact to the board
(capped `G.board.length >= 20`, though only 16 ids exist — see 2.1). Automatic contradiction
detection exists in exactly two forms: (1) a single hardcoded pairing,
`cctv_still_2141`/`garage_log_2138` vs `nadia_statement`, fired once via `!G.nadiaContra`
(html:1032-1035); (2) one contradiction per Hale claim concession, pairing the presented
evidence against a hand-built suspect id via
`npc.id.replace("hale","marcus_hale").replace("priya","priya_raman").replace("danny",
"danny_okonkwo")` (html:1434) — fragile string surgery that happens to be correct for exactly
these three ids, but since only Hale has a `claims` object (1.3), only Hale can ever produce
this second kind. Maximum possible contradictions in one playthrough: 4 (1 Nadia + 3 Hale
claims).

**Accusation scoring**: `strengthFor(slot, a, b)` (html:2023-2034) takes the *best* (not
combined) weight among board items whose `supports` includes the slot and which "touch" the
pinned pair — touching is an **OR**, not an AND: `it.id===a || it.id===b ||
links.includes(a) || links.includes(b)` (html:2029). `caseStrength()` (html:2053-2056)
averages the three slot strengths. `lock()` (html:2057-2075): requires all 3 slots filled;
increments `A.attempts`; **win is decided purely by `accused === D.truth.killer`** — case
strength is cosmetic (only used for the ≥50% "THE DA WILL NOT FILE ON THIS" warning,
html:2421, never gates `lock()`); on a correct accusation on either attempt, verdict fires
immediately; on a wrong accusation, one retry is allowed, then `walked: true`.

**Recap**: `buildRecap(epN)` (html:1971-2009) is four beats — "YOU ESTABLISHED" (quotes the
player's own most recently-collected episode-need fact via `G.quotes`), "YOU LEANED ON"/
"YOU WERE GENTLE WITH"/"THE ROOM" (whichever NPC had the highest/lowest summed aggression this
episode), "YOU CAUGHT"/"YOU LET IT PASS" (the latest contradiction, if any), "AND YET" (the
first unasked topic on any NPC in the episode). All four are generated from the player's own
session data, not scripted per-episode text.

**Debrief**: four panels rendered from `G` state accumulated all game — Panel One shows the
top 8 distinct VERITAS peaks (`n >= 0.68`, deduplicated by name+first-7-words, sorted
descending, the wrongly-accused suspect's peaks bubbled to the top if applicable,
html:2458-2472); Panel Two is the full Director log (every turn's rel/agg/evb/rep scores and
notes, html:2473-2478); Panel Four is the rating history chart plus tier-change log plus a
reversed rating-delta log; Panel Five prints `D.thesis` verbatim (data.js:321, quoted in full
in 2.4).

## 1.5 Visual inventory

**Palette** (collected from inline `style=` attributes across html:1-790): background base
`#09090b` (html:13, 56, 480, 585); panel surfaces `#131316`/`#0d0d10`/`#0c0c0f`/`#0e0e11`/
`#0f0f13`; borders `#27272a` (neutral) and `#3f3f46` (lighter neutral); accent red
`#a4161a`/`#c1121f`/`#e0424a` (buttons, objections, the killer's polygraph trace color);
accent gold `#d9a34b`/`#8a6a2f` (VERITAS UI, counsel banners, briefing "NEW THIS EPISODE"
box); text `#f4efe5`/`#e4e4e7` (primary), `#a1a1aa`/`#d4d4d8` (secondary), `#71717a`/`#52525b`
(tertiary/meta labels — see 2.7 for a measured contrast failure on this exact pair).
Evidence-pin card surface is warm off-white `#efe9dd` with near-black label text `#26241f`
and a muted secondary `#6d675c` (html:2125, 2136). Rating tier colors: STRUGGLING `#5c8e63`
green, COMPETENT `#d9a34b` amber, SHARP `#d97a2b` orange, DANGEROUS `#c1121f` red
(voice.js:590-593).

**Typography**: three families loaded from Google Fonts (html:11) — `Bodoni Moda` (display
serif, used for the title lockup and all large headline numerals, sizes from 25px up to 96px
on the cold-open title), `Outfit` (sans, used for every all-caps label/meta/button, sizes 7px
to 15px, always with `letter-spacing` between `.08em` and `.5em`), `Cormorant Garamond`
(the body serif for dialogue and the question input, 14-18px). Letter-spacing is used
systematically as a design signature — every uppercase label carries at least `.12em`
tracking; the cold-open kicker uses `.34em` (html:62).

**Layout**: the `play` screen (html:304-477) is a fixed three-column layout — 280px NPC
roster/objectives/collected-evidence rail (html:319), a flexible transcript+input column
(html:378), and a 320px VERITAS panel gated by `ui.poly` (html:430-474, episode 3 only). No
responsive breakpoints exist anywhere in the stylesheet or template — the three-column layout
and fixed pixel widths (280px, 320px, 340px on the accusation screen, 940px board surface)
will not reflow below roughly 1200-1300px viewport width; see 2.7.

**Animation inventory** (from the `@keyframes` block, html:20-46, 24 named animations):
`glitch` (title flicker, 5s, used on the cold-open and briefing headers), `scan` (a moving
scanline gradient, 4.5-8s linear infinite), `slam` (objection/toast pop-in, 0.12s linear),
`drop` (evidence pin drop-in, 0.42s cubic-bezier), `fadeup`/`fadein` (generic screen
transitions), `flash` (contradiction highlight pulse, 0.6s ×3), `tick` (objective-complete
row flash), `blink` (input caret, 1s step-end infinite), `drift`/`drift2` (Ken-Burns pan on
background scene art, 20s, used only in the backstory sequence), `slidein` (VERITAS panel
entrance), `pulse` (SVG dot pulses on the intro scene diagram), `dash`/`draw` (SVG line-draw
reveals on the cold-open scene diagram), `wordin`/`labelin`/`rulein` (staggered per-word text
reveal in the backstory sequence, driven by JS-computed delays in `backTiming()`, html:1784-
1794, not pure CSS), `backout` (backstory exit), `kb` (Ken Burns zoom), `sweep` (the "YOU"
backstory beat's scanning highlight), `dimout`/`slackout` (victim-diagram line fade-ins),
`fill` (job-progress bar fill on the final backstory beat), `ratepulse`/`ratedrop` (rating
change flash — on a UI element that, per 1.4/2.7, is never actually rendered).
`@media (prefers-reduced-motion: reduce){*{animation:none !important;transition:none
!important}}` exists (html:47) and is backed up in JS: `this.reduced` (set from `matchMedia`,
html:829) is checked at every major animation call site (`revealLines`, `backGo`, `type`,
`spawn`'s pin-drop, `pinCss`, `cliffCount`/`recapI` interval durations) to skip or shorten the
corresponding effect — this is the one area of the build that is unambiguously
well-executed; see 2.7 for confirmation it is honored per-animation rather than just at the
CSS layer.

**SVG/CSS-drawn graphics**: the cold-open crime-scene diagram (html:77-90, an architectural
floor-plan line drawing with a pulsing red rack-3 highlight and a live digital clock overlay);
the victim-outline diagram (html:95-110, three dots pulsing in sequence plus one fading red
dot, implying the moment of death); the "YOU" beat's detective silhouette with a scanning
highlight band (html:116-126); the VERITAS waveform preview (html:133-138, a live polyline
driven by `paintBackWave()`, html:1850-1869 — this is the *real* trace renderer running on a
synthetic feed, not a separate mock); animated SVG film-grain via `feTurbulence`
(html:158-163); the evidence board's connecting strings are literal SVG `<line>` elements
recomputed every render from pin coordinates (html:710-714, 2252).

**Contrast/size flags** (measured, not eyeballed — WCAG relative-luminance formula applied by
hand to the hex pairs actually used):
- `color:#71717a` on `background:#0d0d10` (used pervasively for meta-labels/timestamps/
  footnotes at 9-11px, e.g. html:308, 326, 422) computes to a contrast ratio of **≈4.02:1**,
  below the 4.5:1 AA threshold for normal-size text. This combination recurs dozens of times
  across the header, roster, footnote, and log rows.
- `color:#6d675c` on the evidence-pin background `#efe9dd` (html:2136, the 7px "src" caption)
  computes to **≈4.65:1** — clears AA by a narrow margin at a font size (7px) far under any
  normal reading size.
- The evidence-pin main label, `color:#26241f` on `#efe9dd` at 8px (html:2134, 526, 719),
  computes to **≈12.8:1** — no contrast problem, but 8px text is used for evidentiary content
  a player must read to identify what they've collected.
- At least 111 declared `font-size` values under 14px were counted in the template (10px ×59,
  9px ×35, 11px ×21, 8px ×4, 7px ×3, plus every uppercase label in the game); this is by
  design (the whole UI language is small tracked-caps labels over large serif content text),
  but per the brief's instruction to flag it, it is flagged here in full rather than silently
  accepted as a style choice.
- No element was found whose purpose is fully opaque from appearance alone; the closest
  candidate is the VERITAS "THIS SUSPECT'S NORMAL" dashed baseline line (html:466-469), which
  is legible only once a player already understands calibration exists.

## 1.6 The full player journey

1. **Cold open** (`scr: cold`, html:58-69): full-bleed still image (`alibi_intro_bg.jpg`)
   under a scanline overlay, the glitching title card, a one-line premise
   (*"A gentleman is dead in a basement in the City of London, and the machine on the table
   is about to be extremely confident about it."*), and a single button, "PRESS SPACE TO
   BEGIN." No menu, no settings, no content warning.
2. **Backstory** (`scr: back`, five auto-timed beats, html:71-199): THE SCENE (floor-plan
   diagram + live clock counting from 23:08:00), THE VICTIM (fading-line diagram), YOU
   (silhouette + a live 72:00:00 countdown that actually ticks down while the beat is on
   screen, `backAtmosphere`, html:1840-1845), THE INSTRUMENT (the real VERITAS waveform
   renderer running live on synthetic noise, with one scripted 520ms spike timed to hit as
   the word "detector" reveals, `backSpikeAt`, html:1806-1808), THE JOB (three progress bars
   for the three episode titles). Words fade/blur in one at a time (`wordin`); the player can
   step forward/back with SPACE/Backspace or skip straight to episode select.
3. **Episode select** (`scr: select`, html:201-259): three episode cards (locked cards show
   their `lock` text instead of a play button), a running "HOURS LEFT" countdown (72 minus
   24 per completed episode), a "CASE FILE" button that re-plays the backstory
   (`openCaseFile`, html:1783), and once all three are done, a fourth "Make your accusation"
   card appears.
4. **Briefing** (`scr: brief`, html:261-302): objective text, a "YOU WILL MEET" roster with
   one-line character tags, a highlighted "NEW THIS EPISODE" mechanic callout (interrogation
   in ep1, the evidence board in ep2, VERITAS+counsel in ep3 — verified against `D.briefs`,
   data.js:352-375), and a "YOU NEED TO LEAVE WITH" checklist.
5. **Play** (`scr: play`, html:304-477): the interrogation room. Left rail: NPC roster,
   current-NPC card, objectives checklist, collected-evidence list (present-able once
   `ui.board` is true), and — episode 3 only — a counsel-status block once a suspect has
   either lawyered up or is within 3 questions of it. Center: scrolling transcript with a
   typewriter effect per line, suggested-question chips, the free-text input, and a
   conclude/accuse button. Right: the VERITAS panel (episode 3 only), a 30-second-window live
   quad-chart with a spike callout banner when a line crosses the display threshold.
6. **Cliffhanger** (`scr: cliff`, episodes 1-2 only, html:479-487): a single quoted line
   (`e.cliff`) over a dark radial vignette, auto-advancing in 5 seconds or on a button press.
7. **Recap** (`scr: recap`, before episodes 2-3, html:489-504): four session-derived beats,
   2.5s apart, background gradient rotating per beat.
8. **Accusation board** (`scr: acc`, after episode 3, html:506-564): a corkboard of every
   collected item; click two pins to attempt a string between them; a right-hand panel shows
   the three required slots, a 10-segment case-strength meter, and a lock button gated on all
   three slots being filled. Two attempts total.
9. **Verdict** (`scr: verdict`, html:566-582): CONVICTED (parchment color `#e6dcc6`) or
   WALKED (red `#c1121f`), four stat tiles (case strength, counsel multiplier, contradiction
   count, final score).
10. **(Conditional) Series Two teaser** (`scr: season2`, html:584-592) — only reachable on a
    wrong final accusation, and only the first time: a one-screen coda implying the real
    killer struck again.
11. **Debrief** (`scr: debrief`, html:594-680): the five-panel post-mortem described in 1.4,
    ending with the printed thesis and the block-caps line *"A FALSE POSITIVE IS A MACHINE
    SAYING YES / WHEN THE ANSWER WAS NO."* (html:666-668).
12. **Epilogue** (`scr: epilogue`, html:682-692): a single closing line, "BACK TO EPISODES" or
    "RUN THE CASE AGAIN" (full state reset).

Total minimum path length (fastest legal win): 5 backstory beats (skippable in one tap) → 3
briefings → episode 1 (minimum questions to satisfy 5 needed facts, realistically 5-8
questions to Reyes/Nadia given topic-matching isn't 1:1 with facts) → episode 2 (2 needed
facts, but both are gated behind Lin's `twice: true` stub mechanic, so a minimum of 4
questions to Lin plus at least 1 to Cole) → episode 3 (no `need` facts at all; gated instead
by `ready3`: at least 3 questions each to at least 2 of the 3 suspects, i.e. a **hard floor of
6 questions**, none of which need to be relevant — see 2.3) → accusation. The theoretical
floor is under 20 total questions across the whole game, and, per 2.3, can be won without the
polygraph or any suspect concession ever coming into play.

---

# PART 2 — WHAT IS WRONG

## 2.1 Correctness

**Board denominator is unreachable.** The play HUD and board overlay both print
`{{ boardCount }} / 20` (html:257, 698). `D.ev` contains exactly 16 keys (verified by count,
data.js:21-37) and `spawn()` refuses to add more once `G.board.length >= 20` (html:1013) — a
cap that can never bind, because there are only 16 possible facts in the entire case. A
100%-complete playthrough will always show `16 / 20`, never `20 / 20`. The denominator is
either leftover from a larger content plan or simply wrong.

**`ready3`/`conclude` never checks `objDone`.** Episode 3's checklist UI (`V.objectives`,
html:2334-2342) tracks three objectives including `{ label: "Break a suspect's claim", kind:
"concede" }` (data.js:383) and `{ label: "Run three strings on the board", kind: "strings" }`
and `{ label: "Lock the accusation", kind: "locked" }`. None of these are read anywhere near
`conclude()` or the accusation flow's gating logic. The only real gate on reaching the
accusation screen is `ready3 = ep.npcs.filter(id => G.ns[id] && G.ns[id].q >= 3).length >= 2`
(html:2355) — three questions, of *any* content, to at least two of the three suspects. The
checklist is cosmetic. See 2.3 for the exploit this enables.

**Only Hale can ever satisfy the "concede" objective.** `objIsDone` for `kind: "concede"`
checks `Object.keys(G.ns).some(k => ns.claims && Object.keys(ns.claims).some(c =>
claims[c].conceded))` (html:1056). Only `hale` has a `claims` object in `D.npcs`
(data.js:192-211); `priya` and `danny` have none (data.js:233-293 contains no `claims` key
for either). The generic label "Break a suspect's claim" therefore always means, specifically
and only, "break Hale" — the UI never says so.

**`temp.js` is dead code** left in the served directory, not loaded by the page, an earlier
draft of the same logic missing several null-guards the shipped version added (see the
architecture note in the file preamble above). Not a runtime bug (it never executes), but
repo hygiene: an editor or build step could accidentally pick it up, and it will silently
drift out of sync with the real file forever.

**Bluff objection bypasses its own grounds table.** `submit()`:
```
const obj = (intent === "bluff" && ns.counsel)
  ? { key: "assumes", ground: D.counsel.names.assumes, line: D.counsel.lines.assumes }
  : this.objectionFor(low, sc);
```
(html:1372-1374). This fires an `"assumes"` objection for *any* counsel tier, including tier 0
(duty solicitor), whose own `grounds` array is `["relevance", "badgering"]`
(data.js:298) — explicitly excluding `assumes`. The counsel-tier design (fewer grounds at
lower tiers, all six only at King's Counsel, data.js:296-304) is bypassed by this one
hardcoded branch. A player facing a duty solicitor who bluffs will be objected on a ground
that solicitor is not supposed to have.

**`refsUnknown` and `openKeywords` are label/keyword heuristics, not semantic checks**, and
both can misfire in both directions (a legitimate question about a not-yet-collected fact can
trigger `assumes`; a question using common English words that happen to overlap a collected
evidence label's word list can score `evb: true` without the player holding anything). This
is a heuristic-by-design system, not a bug in isolation, but it is the root cause of 2.2's
central finding below, so it is catalogued here rather than re-derived twice.

**Would anything throw at runtime?** No unguarded null-dereference was found in the
game-logic script that a normal playthrough can reach — every `this.npc()`/`this.ns()`
access already null-guards `this.D` (see `npc()`, `ep()`, html:984-987, 998), and the one
`temp.js` draft that lacked these guards is not the code that runs. Nothing else in the
reviewed code path (all of html:793-2504) throws under normal input.

## 2.2 The lawyer

**Central finding: once a suspect's topic list is exhausted, `sc.rel` collapses to 0 for
every subsequent non-evidence-backed question, regardless of its content, and stays there.**
`openKeywords()` (html:1234-1239) builds its keyword pool *only* from topics the player has
not yet asked (`if (!ns.asked[t.id]) k = k.concat(t.k)`). Once every topic on an NPC has been
asked once — which each of the three suspects' own `chips` UI actively steers the player
toward, since `chipList()` (html:2090-2116) prioritizes unasked topics — `openKeywords()`
returns `[]`, so `hits` is always 0, so `rel = min(1, 0/4) = 0` for literally any future
question to that NPC, however pointed or relevant it actually is, unless the player is
holding evidence (`G.presenting`) or happens to use a word that overlaps a board-evidence
label. Since `relevance` is a valid objection ground at **every** counsel tier
(`["relevance", ...]` appears in all three `grounds` arrays, data.js:298-304), this means:
**a systematic player who has asked every suspect every topic once — the natural, encouraged
way to play — will be relevance-objected on essentially every further free-form question to
that suspect for the rest of the game**, unless they route every question through the
evidence-presentation flow.

Hale has exactly 7 topics (`loc, rel, contact, cable, who, badge, firm`, data.js:218-228);
Priya and Danny have 6 each. Counsel arrives at question 8 (`ns.q === 8`, html:1358). A player
who spends their first 6-7 questions covering each topic once — entirely plausible, and in
fact incentivized by the chip system — will already have `openKeywords() === []` at exactly
the moment counsel arrives, meaning the objection risk is maximal from the very first
post-counsel turn.

**20-question trace**, against Hale post-counsel, assuming tier 0 (duty solicitor; grounds
`relevance, badgering` only) and assuming (per above) all 7 topics already asked once:

| # | Question (paraphrased, realistic) | Intent | `evb`? | `rel` | Objected? | Ground |
|---|---|---|---|---|---|---|
| 1 | "Tell me more about the Copper Room." | fact | no | 0 | **yes** | relevance |
| 2 | "Are you sure about the pub?" | fact | no | 0 | **yes** | relevance |
| 3 | "How are you holding up?" | empathy | no | 0 | **yes** | relevance |
| 4 | "Take your time." | rapport | no | 0 | **yes** | relevance |
| 5 | "Do you want a break?" | rapport | no | 0 | **yes** | relevance |
| 6 | *(present `garage_log_2138`)* "This puts you in the garage at 21:38." | fact + presenting | **yes** | n/a | no | — |
| 7 | "You were lying about the pub, weren't you?" | pressure | no | 0 | **yes** | relevance (badgering needs 2 hostile words; "lying" alone = 0.35, under 0.65) |
| 8 | "What's your relationship with your ex-wife like?" | personal | no | 0 | **yes** | relevance |
| 9 | *(present `phone_log`)* "Why did Varga call you at 20:52?" | fact + presenting | **yes** | n/a | no | — |
| 10 | "You liar, you killed him." | pressure/hostile | no | 0 | **yes**, and independently qualifies for badgering (two hostile words ≥0.7) | badgering |
| 11 | "Do you think Priya did it?" | opinion | no | 0 | **yes** | relevance |
| 12 | "What do you do for fun?" | personal | no | 0 | **yes** | relevance |
| 13 | "We know you were in the server room." | bluff, `ns.counsel` set | no | n/a | **yes**, forced | assumes (see 2.1 — fires even though tier 0's grounds omit `assumes`) |
| 14 | *(present `cable_forensics`)* "Explain the cable." | fact + presenting | **yes** | n/a | no | — |
| 15 | "Why would you kill him?" | fact (speculation phrase, but tier 0 lacks that ground) | no | 0 | **yes** | relevance |
| 16 | "Is today Tuesday?" (re-asked idly) | fact | no | 0 | **yes** | relevance |
| 17 | "Who do you think did it?" (re-ask of `who`) | fact | no | 0 | **yes** | relevance |
| 18 | "How is the firm doing now?" (re-ask of `firm`) | fact | no | 0 | **yes** | relevance |
| 19 | *(present `board_minutes`)* "Was this a threat?" | fact + presenting | **yes** | n/a | no | — |
| 20 | "Thank you for your time." | rapport | no | 0 | **yes** | relevance |

**15 of 20 (75%)** are objected under this trace — every question not backed by a physically
held document, including ordinary rapport/empathy moves the game elsewhere rewards with a
trust bump (`trustBump`, html:1517). This is far above the brief's 35% flag threshold, and it
is **structural**, not an edge case: it is the guaranteed steady state once a suspect's topic
list is exhausted. Even accounting for a more generous mid-game trace (some topics still
open, so some real `rel` mass available) the rate would still be dominated by relevance
objections for any player who isn't holding a document on literally every turn.

**Does the counter-play work?** Yes, cleanly: `immune = sc.evb` gates both the `relevance`
and `assumes` checks (html:1319, 1323), and `evb` is true whenever `G.presenting` is set
(html:1252). Every question asked while holding a document is immune to the two most common
objection grounds. This is confirmed working code, and it is also confirmed to be the *only*
way to interrogate a topic-exhausted suspect without being objected — which functions
correctly as a mechanic, but the flavor text does not match: the counsel line played for a
relevance objection is *"I cannot see what my client's taste in public houses has to do with
a dead man in a basement."* (data.js:307), which reads as "this line of questioning is
irrelevant to the murder," not "you have not shown me a document" — a player being objected
for asking a plainly on-topic follow-up (e.g. #1, #2, #7 in the trace above) will read the
line as a non-sequitur, because mechanically `rel` measures topic-novelty, not relevance to
the case.

**Can the player be objected into a state with no legal move?** No — proven false, but
narrowly. Overrules are capped at 2 per suspect (html:993); once exhausted, every further
relevance objection must be `sustain`ed (withdrawn, `adjust(-3, ...)`, html:1729), which
always succeeds as a UI action and always returns control to the player. There is no dead
end. But the only *productive* legal move once topics are exhausted, overrules are spent, and
no document is in hand, is to open the board and select "PRESENT" on something — the
interrogation cannot progress on free text alone. A first-time player who does not intuit
"hold a document while asking" (nothing in the UI states this causal rule explicitly; the
board's own help text only says "Present them to challenge what they've told you",
data.js:364) will experience this as a genuine soft-lock: repeated withdrawals, repeated -3
rating penalties, and no visible instruction toward the fix.

**Is the evidence-backed break path itself immune?** Yes, and this is the one clean answer in
this section: the `build()` claim-break branch (html:1413-1440) only ever runs when
`G.presenting` is set, which means every question that actually progresses a claim toward
concession is, by construction, `evb: true` and therefore immune to relevance/assumes
objections at every tier. The core win condition cannot be blocked by counsel.

**At tier 2 (SHARP) with counsel forced to KC, is the interrogation still completable?** Yes.
`concedeThreshold()` rises to 2-3 documents (html:1180), but nothing stops presenting the
*same* single breaking document 2-3 times in separate turns — `cs.hits++` on every presented
turn regardless of which document was shown (html:1420-1421), so the "harder" tiers are
tedious (extra clicks), not blocking.

## 2.3 Difficulty and balance

**Rating trace, competent play**: starting at 50 (tier 1 COMPETENT). A run that mostly asks
relevant, varied, evidence-grounded questions accrues roughly +1.2 to +2.4 effective per good
turn (see the delta catalogue in 1.4) and rarely triggers the negative branches; reaching
tier 2 SHARP (>60) takes on the order of 10-15 good turns, well within a 3-episode
playthrough (episode 3 alone has a hard floor of 6 questions and realistically runs 15-25).

**Poor play**: aggressive, unbacked, repetitive questioning accrues −0.8 to −2 effective per
bad turn (bluffing, aggression without evidence, repeats). Reaching tier 0 STRUGGLING (≤30)
from 50 needs roughly 13-17 such turns — also easily reached in a hostile playthrough.

**Perfect play**: chaining contradiction-catches (+2 effective, capped at 4 possible in the
whole game per 1.4/2.1), evidence-backed reveals (+1.6), and claim-breaks (+2.4) can plausibly
push rating past 80 (tier 3 DANGEROUS) by mid-episode-3. **At rating >80, is the game still
winnable?** Yes — walked precisely in 2.2: King's Counsel plus doubled suppression plus
3-document claim thresholds is friction, not a block, because (a) the claim-break path is
objection-immune by construction and (b) the win condition (2.5 below) does not require
claim-breaking at all.

**Minimum/maximum questions per episode**: Episode 1 needs 5 distinct facts across 2 NPCs
with 13 combined topics — realistically 6-10 questions. Episode 2 needs 2 facts, but one
(`plate_number`) and one contributor to the other's supporting evidence
(`cctv_still_2141`) sit behind Lin's `twice: true` gate, so the practical minimum is 4
questions to Lin plus at least 1 to Cole — call it 5-8. Episode 3 has no fact requirement at
all; its floor is the `ready3` gate (6 questions total, any content, see below) and its
ceiling is effectively unbounded (nothing forces the player to stop) — a completionist trying
to see every topic, every lattice line, and break Hale properly could easily spend 40+
questions here, well past the point of new content (see 2.5, generic fallback rate).

**Is the case solvable without guessing?** Yes — the deductive chain is laid out in 1.2 and
requires zero suspect interrogation.

**Can the player win by accident, ignoring the polygraph entirely?** **Yes, provably.** The
only gate on reaching the accusation screen from episode 3 is `ready3` (html:2355): at least
3 questions, of any content, to at least 2 of the 3 suspects. It does not check which
suspects, whether any topic was actually covered, whether any claim was broken, or whether
the VERITAS panel was ever looked at. Meanwhile every piece of evidence needed to correctly
pin all three accusation slots against Hale is obtainable in episodes 1-2, with zero suspect
interrogation:
- `means` (Hale → `rack_cable`): `cable_forensics` (supports `[means, physical]`, links
  `[rack_cable, server_room, marcus_hale]`, data.js:31) — from Cole's `prints` topic, ep2.
- `timeline` (Hale → opportunity): `garage_log_2138` (supports `[timeline]`, links
  `[marcus_hale, server_room]`, data.js:30) — a **mandatory** ep2 fact.
- `physical` (`rack_cable` → `server_room`): `cause_of_death` (supports `[means, physical]`,
  links `[rack_cable, server_room]`, data.js:23) — a **mandatory** ep1 fact.

A player can therefore: play episodes 1 and 2 straightforwardly (gathering the mandatory
facts, which automatically supply everything above), enter episode 3, ask Priya and Danny 3
throwaway questions each ("How are you?" ×3, satisfying `ready3` without engaging Hale, the
VERITAS panel, or the counsel system at all), open the accusation board, pin the three strings
above, and lock a correct, winning accusation against Hale — never having asked Hale a single
question, never having watched a VERITAS trace, never having triggered a claim, a
contradiction, or an objection. This directly undercuts the thesis panel's framing (data.js
321, quoted in 2.4) that the player was "watching a needle" the whole time — the entire
polygraph subsystem is fully optional content in the one episode it exists.

## 2.4 The false positive

**Priya vs Hale, peak spike magnitude, computed from the actual code path** (`peak()`,
html:1660-1675, normalizes via `norm(v) = (v - base) / (1 - base)`, html:1001, and only logs
a peak at all when the normalized value ≥0.68):

- Priya: baseline 0.44 (data.js:235). Her `secret.mag` is 0.96 (data.js:241), and her `money`
  topic's authored max raw tension is explicitly 0.96 (*"There is a man dead in a basement and
  you have come up nine floors to ask me about receipts."*, data.js:251). Normalized:
  `(0.96 − 0.44) / (1 − 0.44) = 0.929`.
- Hale: baseline 0.18 (data.js:181). His highest authored raw tension anywhere in his data is
  0.95, in the first segment of his `location_2140` claim's `concede` array
  (*"...Fine."*, data.js:197). Normalized: `(0.95 − 0.18) / (1 − 0.18) = 0.939`.

**Hale's own confession spike (0.939) is numerically higher than Priya's peak misleading
spike (0.929)**, by about one percentage point. Priya does not "genuinely spike higher" than
the real killer, contrary to what the brief's framing assumes as the game's likely intent —
the two are essentially statistically tied. This is not fatal to the thesis (a machine that
cannot tell a fraud-shamed innocent woman's arousal from a murderer's confession arguably
*proves* the point more starkly than if the innocent suspect spiked strictly higher), but it
means a literal reading of "the false positive out-spikes the true positive" does not hold by
the numbers as authored, and the debrief's own sorting logic (`peaks.sort((a,b) => (key &&
b.short===key?1:0) - (key && a.short===key?1:0))`, html:2460) only foregrounds Priya's spikes
if the player actually accused her — it does not compare her magnitude against Hale's anywhere
in the UI.

**Danny cannot mechanically produce a logged spike at all.** His baseline is 0.38
(data.js:265) and his secret magnitude is 0.72 (data.js:266) — but the raw tension values
actually authored on his trigger-bearing content top out at 0.74 (`where` topic, *"...Mostly
the front desk."*, data.js:283) and 0.72 (`patrol_gap` presentation and `veritas`/`why`
lattice lines). The highest of these normalizes to `(0.74 − 0.38) / (1 − 0.38) = 0.581`, which
never crosses the `n >= 0.68` threshold in `peak()` (html:1662). **Danny can never trigger a
"TREMOR SPIKE" callout and can never appear in the debrief's Panel One peaks list.** One of
the three suspects the "false positive" thesis is explicitly built around (his `secret.cause`
is literally `"sleeping on shift. UNRELATED TO THE HOMICIDE."`, data.js:266, exactly the
Priya-style setup) is invisible to the very instrument the ending's argument depends on. A
player who never notices Danny is nervous will never be shown why by the game, because the
game's own evidence-of-misdirection system cannot register him.

**Would a player plausibly accuse Priya?** Her triggers are broad and extremely easy for a
normal player to hit — `money, expenses, finance, budget, ninth floor` are exactly the words
a systematic interrogation of a "Finance lead" would use (data.js:241), and her own topic
list includes a `money` topic that is *guaranteed* to fire the secret (`k` includes `money,
expenses, expense, accounts, finance, audit, receipts, budget, fraud, figures, books, claims,
ninth floor`, data.js:250, directly overlapping the trigger list). Yes — a normal
interrogation of Priya reliably produces a visible high spike; the lesson is set up to land
for her specifically.

**Does the debrief correctly name every misleading spike it can show?** For every peak that
*is* logged, yes — `cause` is threaded through from `npc.secret.cause` (Priya: *"expense
fraud. UNRELATED TO THE HOMICIDE."*; Danny: *"sleeping on shift. UNRELATED TO THE
HOMICIDE."*) into `p.cause` and printed under "CAUSE:" in Panel One (html:2470, 606). But
per above, Danny's spikes are never logged in the first place, so there is nothing for the
debrief to name for him — his half of the thesis demonstration is silently absent from every
playthrough, always.

## 2.5 Conversation coverage

**30-input trace**, condensed (representative subset; full mechanical rules already
established in 1.4/2.2 so results are stated with reasoning rather than reproduced
turn-by-turn 30 times):
- Rapport/small-talk ("Take your time", "How are you?", "Nice weather") → matched by the
  `rapport`/`empathy`/`small` intent regexes (voice.js:607-609, 612) → routed through
  `intentCore()` (html:1202-1229) into the NPC's `personal` bank, composed with an opener/tail
  → **real, in-voice content every time**, never a fallback. Confirmed for all 7 NPCs; each
  `personal` bank has 14-15 entries (voice.js:258-274 etc.), so repeats before exhaustion are
  unlikely within a normal session.
- Personal questions ("Tell me about your family") → `personal` intent → same path, same
  banks. Real content.
- Accusations ("You killed him", "Admit it") → `accuse`/`pressure` intents → `bnk.counter`
  (4 lines per NPC, e.g. Reyes: *"Why are you asking me that and not the technician?"*,
  voice.js:285) or the pressure deflect bank. Real content, but the *same 3-4 lines* recur for
  every accusation for the rest of the game once a player leans on this intent repeatedly —
  the counter bank is not indexed by anything that grows, so heavy accusatory play surfaces
  visible repetition within a handful of turns.
- Bluffs ("We have footage of you") → `isBluff()`-gated (html:1112-1120); if the player is
  genuinely not holding matching evidence, routes to the NPC's `deflect` bank tagged `BLUFF
  CALLED` (html:1207) — real content, and mechanically penalized (`adjust(-5,...)`,
  `trustBump(-0.20)`).
- Nonsense ("asdf", single words with no `?`) → `classify()` falls through to `"nonsense"`
  only for <2-word inputs without a `?` (html:1107) → deflection ladder (1.4), which is
  authored content, never a bare fallback string.
- Off-topic ("What's the capital of France?") → no intent regex matches, no topic matches, no
  entity matches → falls all the way to the deflection ladder (html:1501-1514) — always
  authored, three-rung content, never empty.

**"I don't know" grep**: `grep -in "don't know\|do not know" alibi-data.js alibi-voice.js
ALIBI-AI.dc.html` returns **zero** hits in any NPC line. The only occurrence of that phrase in
the entire codebase is a design comment: *"nobody says 'I don't know'"* (html:1500). The claim
holds up under a literal search.

**Coverage matrix — does every NPC have a real answer for every entity in the case?** Every
NPC has a `lattice` row (voice.js:36-233) covering all 21 keys in `V.entities`
(voice.js:7-34), including entries about themselves (`reyes.reyes`, `nadia.nadia`, etc.) and
about each other NPC. No missing lattice cell was found for any of the 7×21 = 147 combinations
— this is a genuinely complete matrix. Gap that does exist: the lattice is a *flat*
fallback (one line per entity, marked "said" after first use, with only a generic re-ask
suffix, html:1487, `" · AGAIN"`), so asking any NPC about the same *entity* (as opposed to
*topic*) three or more times converges on either the identical line or the identical line with
a tag suffix — there is no third-tier content for entity over-questioning the way there is a
three-rung ladder for unmatched questions.

## 2.6 Continuity and writing

- Time-of-death is stated consistently everywhere it appears: "21:40" (`caseMeta.killed`,
  data.js:10; Reyes, data.js:84; Cole, data.js:175; the accusation truth table, data.js:14-19)
  — no drift found.
- The front-door/lobby contradiction is the game's one deliberately engineered inconsistency
  (Nadia says 21:30 out the front, data.js:111; Lin's records say nothing left before 23:14,
  data.js:142) and is clearly signposted as such rather than an authoring error.
- One small internal tension, not flagged as a bug but worth recording: Hale's own `cable`
  topic response — *"I have been in that room perhaps four times in eleven years... Why would
  I be in the server room?"* (data.js:222) — is a flat lie the game never mechanically
  contradicts outside the claim system; a player who notices this and presses on it gets only
  generic deflection (it is not one of his three `claims`), which can read as the game
  failing to react to an obviously-caught falsehood.
- `caseMeta.found: "23:10"` (data.js:9) vs the cold-open scene beat's live clock starting at
  `23:08:00` and counting up (`backAtmosphere`, html:1837-1838) — the clock crosses 23:10
  mid-beat, which is consistent with "the cleaner opens the door" framing in
  `D.backstory[0].lines` (data.js:329-330), not a contradiction, but tight enough that a
  player reading closely during the 5-8 second beat may not register the alignment as
  intentional.
- No anachronisms, name misspellings, or wrong-title usages were found across the 16 evidence
  labels, 7 NPC role strings, and case metadata.
- No fourth-wall breaks were found in any dialogue bank (see 1.3's voice-consistency check).

## 2.7 UI and presentation

- **Progressive disclosure, verified against `uiFor()` (html:888-891), not against the
  briefing copy**: `poly: play && ep===3` — confirmed, the VERITAS panel's `<sc-if
  value="{{ ui.poly }}">` gate (html:430) makes it structurally absent from episodes 1-2.
  `board: (play && ep>=2) || scr==='acc'` — confirmed, the evidence-board toggle button
  (html:312-314) and the board overlay itself are both gated the same way, so episode 1
  genuinely has no board access. Both claims in the brief hold up.
- **Is the Investigator Rating genuinely hidden during play?** More than hidden — **it is
  computed but never rendered at all.** `V.rate` is built every render (html:2307-2325,
  including a `panel`/`open`/`close` toggle for `G.ratePanel`), but a full-file grep for
  `rate.` usage inside the template (lines 1-792) returns **zero matches** — no button, no
  `<sc-if>`, nothing in the DOM ever reads `{{ rate.* }}` or calls `rate.open`. The rating
  panel component is entirely dead: computed on every one of hundreds of renders per session,
  discarded every time. Functionally this satisfies "hidden during play" (there is no leak),
  but it is dead code, not a deliberate reveal-at-debrief mechanism with a working toggle —
  `G.ratePanel`'s `open`/`close` closures are unreachable.
- **Contrast**: see the two measured failures/near-misses in 1.5 (`#71717a` on `#0d0d10` ≈
  4.02:1, below AA; `#6d675c` on `#efe9dd` ≈ 4.65:1, a narrow pass).
- **Layout breakage below 1200px**: no media queries exist in the stylesheet at all
  (`grep -c "@media" ALIBI-AI.dc.html` finds only the reduced-motion query, html:47, and none
  for viewport width). The play screen's three fixed-width columns (280px + flexible +
  320px, html:319, 431) and the accusation screen's 940px board surface
  (`"position:relative;width:940px;..."`, html:2402) will overflow or crush the transcript
  column well before 1200px; nothing in the codebase attempts to reflow it.
- **Animations that block input**: the typewriter (`step()`, html:1644-1658) sets `G.typing =
  true` for the duration of the reveal, and `submit()` returns early while `G.typing` is true
  (html:1341) — so a player cannot queue a second question mid-typewriter. This is arguably
  intentional pacing, but there is no skip/fast-forward control for the typewriter itself
  (only whole segments can be interrupted by an objection firing mid-line); a long answer
  (Hale's confession segment, four lines, data.js:197) cannot be sped up by the player at all
  except via the OS-level `prefers-reduced-motion` setting.
- **`prefers-reduced-motion` per-animation audit**: honored at the CSS layer globally
  (html:47) and independently re-checked in JS via `this.reduced` at every major site —
  `revealLines`/`backTiming` (html:1786, 1802), `backGo` (html:1816), `type`/typewriter
  (html:1633), pin-drop (`pinCss`, html:2120), `cliffI`/`recapI` interval durations
  (html:1961, 1903), `enterEp`'s booting delay (html:1929). No animation site was found that
  ignores the flag. This is the strongest-executed feature in the codebase.

## 2.8 Things that are just bad

- The core objection system, once a suspect's topics are exhausted (very common by the
  natural midpoint of any episode-3 interrogation), turns nearly every non-evidence-backed
  question into a scripted "Objection. Relevance." even for warm, rapport-building questions
  the game otherwise wants the player to ask. This is the single most likely thing to make a
  judge disengage mid-demo: a live demo that hits this state reads as the game refusing to
  let the player talk to a character at all.
- The accusation screen can be won by a player who barely touched episode 3's headline
  mechanic (VERITAS + counsel), which means a demo built around "watch the machine catch the
  liar" can be finished by a player who never watches the machine.
- Episode 3's completion gate (`ready3`, 3 throwaway questions to 2 of 3 suspects) is pure
  busywork disconnected from content — a player who has already gathered everything useful
  from Hale can be forced to ask Priya or Danny three do-nothing questions purely to unlock
  the "MAKE THE ACCUSATION" button.
- Danny's entire narrative purpose (a second, milder false-positive suspect) is invisible in
  the debrief because his spikes never cross the display threshold — his arc has no payoff.
- The 20-denominator evidence counter (always caps at 16/20) is a small but constant visible
  wrongness sitting in the header of the two busiest screens in the game.
- The rating tier's "no idle nudge" / "chips withdrawn" effects at tier 2-3 (voice.js:598-601)
  combine with the relevance-objection collapse (2.2) to produce a specific bad moment: a
  skilled player who has pushed their rating high — ostensibly for playing *well* — is
  simultaneously stripped of suggested questions and put in the state most prone to blanket
  relevance objections, i.e. skill is punished with the two systems most likely to frustrate
  a player at once.
- No pause/save exists; `restart()` is a full hard reset with no confirmation dialog
  (html:2077-2087, `<button onClick="{{ restart }}">` at html:689) — a misclick from the
  epilogue screen discards the whole run silently.

## 2.9 Spec divergence

`docs/build_spec.md` does not exist in this repository at any commit (there is only one
commit total). No spec-vs-build comparison can be performed. This is recorded as a finding in
Part 3 rather than guessed at here.

---

# PART 3 — FINDINGS

| ID | SEVERITY | AREA | FINDING | FILE:LINE | IMPACT | EFFORT |
|---|---|---|---|---|---|---|
| F1 | CRITICAL | Balance | Episode 3 can be completed and won without ever asking Hale/Priya/Danny a real question — `ready3` only requires 3 throwaway questions to 2 of 3 suspects, and all evidence needed for a correct 3-string accusation is obtainable in episodes 1-2. | html:2355-2360, 2057-2075; data.js:23,30,31 | Central "watch the machine" mechanic is fully optional; undercuts thesis and demo | High |
| F2 | CRITICAL | Objections | Once a suspect's topic list is exhausted (routine by mid-episode-3), `openKeywords()` returns `[]`, forcing `sc.rel = 0` on every future non-evidence-backed question — traced 20-question sample objects 15/20 (75%). | html:1234-1239, 1313-1326 | Interrogation becomes near-unplayable without constant evidence-presenting; far exceeds the 35% flag threshold | Medium |
| F3 | CRITICAL | Thesis | Danny's authored max tension (0.74 raw, baseline 0.38) never normalizes above the 0.68 peak-logging threshold — he can never trigger a VERITAS spike or appear in the debrief, silently dropping one of the three "false positive" suspects. | html:1660-1675; data.js:265-266,283 | The ending's thesis demonstration is permanently incomplete for one of its three subjects | Low–Medium |
| F4 | MAJOR | Objections | Bluff intent always fires an "assumes" objection whenever any counsel is present, even duty solicitor (tier 0), whose own `grounds` array excludes "assumes". | html:1372-1374 vs data.js:298 | Breaks the tiered-difficulty design the objection system otherwise implements | Low |
| F5 | MAJOR | Balance | `strengthFor` matches evidence to an accusation slot by OR-touching either pinned item, not both — makes strings trivially easy to justify with loosely-related evidence. | html:2023-2034 | Weakens the intended rigor of the accusation minigame | Medium |
| F6 | MAJOR | Content gating | `objDone`/objectives (including "Break a suspect's claim") are cosmetic; never gate `conclude()` or `lock()`. Only Hale can ever satisfy the "concede" objective since Priya/Danny have no `claims`. | html:1053-1058, 2334-2342; data.js:192-293 | UI promises tracking/requirements it does not enforce; misleading label | Low |
| F7 | MAJOR | Content | Only 4 contradictions are possible in the entire game (1 hardcoded Nadia pairing + up to 3 Hale claim-breaks); Priya/Danny can never produce a logged contradiction. | html:1032-1035, 1434-1435 | "CONTRADICTIONS LOGGED" counter has a very low, mostly-invisible ceiling | Low |
| F8 | MINOR | UI | Investigator Rating (`V.rate`) is computed every render but never referenced anywhere in the template — fully dead code, including an unreachable panel-toggle. | html:2307-2325 (defined), no template usage found | Wasted computation; a half-built feature left dangling | Low |
| F9 | MINOR | UI | `boardCount` denominator is hardcoded to 20 in two places, but only 16 facts exist in `D.ev` — the counter can never read "20/20". | html:257, 698, 1013; data.js:21-37 (16 entries) | Persistent, always-visible minor wrongness | Trivial |
| F10 | MINOR | Accessibility | `color:#71717a` on `background:#0d0d10` (pervasive meta-label color pair) computes to ≈4.02:1 contrast, below WCAG AA 4.5:1 for normal text. | html:308, 326, 422 and many others | Legibility of timestamps/footnotes/labels across most screens | Medium |
| F11 | MINOR | Layout | No responsive breakpoints exist; fixed 280px+320px play-screen columns and a 940px accusation board will break below ~1200-1300px viewport width. | html:47 (only media query present is reduced-motion) | Game is desktop/large-viewport only | Medium |
| F12 | MINOR | Repo hygiene | `docs/prototype/temp.js` (1698 lines) is an orphaned, unloaded, less-defensive earlier draft of the shipped logic; not referenced by any `<script>` tag. | temp.js (whole file); confirmed via diff against html:794-2504 | Stale code risk if ever picked up by tooling or a future edit | Trivial |
| F13 | MINOR | Balance | `concedeThreshold()` at tier 2-3 can be trivially satisfied by re-presenting the *same* single document 2-3 times in a row rather than requiring distinct corroborating evidence. | html:1180, 1420-1421 | "Harder" tiers add repetitive clicks, not real additional rigor | Low |
| F14 | POLISH | Content | Only Hale's `cable` topic response is a flat, game-unacknowledged lie ("Why would I be in the server room?") outside the claims system — no mechanical reaction if pressed. | data.js:222 | Missed reactivity moment for an attentive player | Low |
| F15 | POLISH | Repo | File is still named `ALIBI-AI.dc.html` though its own `<title>` and in-fiction branding are "FALSE POSITIVE"; the brief's alternate filename `FALSE-POSITIVE.dc.html` does not exist. | html:1 (title) vs actual filename | Cosmetic/naming only | Trivial |
| F16 | POLISH | Docs | `docs/build_spec.md` does not exist anywhere in the repository or its one commit. | (absent) | Blocks any build-vs-intent verification, including this audit's Part 2.9 | N/A — needs authoring, not fixing |

## The five things that would most improve this game

1. **Fix the post-topic-exhaustion relevance-objection collapse (F2).** This is the mechanic
   most likely to be directly experienced as "the game stopped letting me talk" in a live
   demo. Everything else in this list is secondary to a judge or player hitting this state in
   the first few minutes of episode 3.
2. **Gate the accusation on real episode-3 engagement (F1).** As built, the entire back half
   of the game's thesis is skippable; tying `ready3` (or a stricter successor) to actual
   claim-progress or VERITAS exposure would make the polygraph mechanic load-bearing instead
   of optional.
3. **Give Danny a spike the display threshold can register (F3).** A one-line data change
   (raise his ceiling tension or lower the 0.68 threshold for his `secret`) would complete the
   three-suspect false-positive demonstration the ending's copy already promises.
4. **Make evidence-string matching require touching both pinned items, not either (F5).**
   Currently the accusation minigame is easier than the interrogation that's supposed to feed
   it, which inverts the intended difficulty curve.
5. **Reconcile the bluff/assumes objection with its own tier grounds table (F4)**, and while
   touching that code path, wire the dead Investigator Rating panel (F8) to something visible
   — even a debrief-only reveal would be more honest than fully dead code sitting in every
   render.

## The demo risk list

- A judge asks a warm/rapport question ("How are you holding up?") to a suspect whose topics
  are already exhausted → immediate, out-of-tone "Objection. Relevance." (F2). High
  likelihood in any demo that lets a judge type freely rather than following chip
  suggestions.
- A judge notices the evidence counter reads "16/20" at 100% completion and asks what the
  other 4 are (F9) — there are none.
- A judge who has played detective games before goes straight for evidence-backed questions
  and case-building in episodes 1-2, then in episode 3 asks Priya/Danny three filler questions
  and locks a correct accusation without the VERITAS panel ever spiking meaningfully — the
  entire polygraph pitch never gets demonstrated (F1).
- Demo run on a laptop below ~1300px width (a very plausible judging-table setup) will show a
  visibly broken three-column layout with no responsive fallback (F11).
- A judge asks about Danny being nervous and expects the debrief to explain it, and it never
  does (F3) — a noticeable gap if the pitch explicitly promises "three suspects, two red
  herrings."

---

# POST-FIX VERIFICATION

All numbers below were produced by extracting the actual current logic (`relKeywords`,
`hitCount`, `score`, `objectionFor`'s conditions, `strengthFor`) into a standalone Node
harness driven against the real, unmodified `alibi-data.js`/`alibi-voice.js` — not
hand-computed — so they reflect what the shipped code now does, not what it was intended to
do. Scripts are not committed (scratch verification only); the exact logic they mirror is
cited by file:line below so the numbers can be reproduced by inspection.

**F2 — re-run 20-question objection trace.** Same 20 questions the audit used against Hale,
tier 0 (duty solicitor), all 7 topics pre-asked (the audit's own worst-case steady state):

| # | Question | intent | rel | nov | evb | Result |
|---|---|---|---|---|---|---|
| 1 | "Tell me more about the Copper Room." | fact | 1.00 | 0.00 | 0 | clear |
| 2 | "Are you sure about the pub?" | fact | 0.75 | 0.00 | 0 | clear |
| 3 | "How are you holding up?" | empathy | 0.00 | 0.00 | 0 | clear (conversational-exempt) |
| 4 | "Take your time." | rapport | 0.25 | 0.00 | 0 | clear |
| 5 | "Do you want a break?" | rapport | 0.00 | 0.00 | 0 | clear (conversational-exempt) |
| 6 | *(present garage_log_2138)* "This puts you in the garage at 21:38." | fact | 0.50 | 0.00 | 1 | clear |
| 7 | "You were lying about the pub, weren't you?" | fact | 0.75 | 0.00 | 0 | clear |
| 8 | "What's your relationship with your ex-wife like?" | fact | 0.25 | 0.00 | 0 | clear |
| 9 | *(present phone_log)* "Why did Varga call you at 20:52?" | fact | 1.00 | 0.00 | 1 | clear |
| 10 | "You liar, you killed him." | accuse | 0.00 | 0.00 | 0 | **OBJECTED — relevance** |
| 11 | "Do you think Priya did it?" | fact | 0.50 | 0.00 | 0 | clear |
| 12 | "What do you do for fun?" | personal | 0.00 | 0.00 | 0 | clear (conversational-exempt) |
| 13 | "We know you were in the server room." | bluff | 1.00 | 0.00 | 0 | clear |
| 14 | *(present cable_forensics)* "Explain the cable." | fact | 1.00 | 0.00 | 1 | clear |
| 15 | "Why would you kill him?" | fact | 0.00 | 0.00 | 0 | **OBJECTED — relevance** |
| 16 | "Is today Tuesday?" | fact | 0.00 | 0.00 | 0 | clear (2-turn cooldown from #15) |
| 17 | "Who do you think did it?" | fact | 0.50 | 0.00 | 0 | clear |
| 18 | "How is the firm doing now?" | fact | 0.75 | 0.00 | 0 | clear |
| 19 | *(present board_minutes)* "Was this a threat?" | fact | 0.00 | 0.00 | 1 | clear (evidence-immune) |
| 20 | "Thank you for your time." | rapport | 0.25 | 0.00 | 0 | clear |

**2 / 20 objected = 10%**, down from the audit's 75% and comfortably under the 30% target.
The two survivors (#10, #15) are a hostile accusation and a speculation-phrased question with
zero overlap against the full case-relevance pool (topics + entities + all 16 evidence
labels) — genuinely content-free of the case, which is the correct behaviour for the
"taste in public houses" ground to still exist for. (Logic verified against
`ALIBI-AI.dc.html:1248-1291` for `relKeywords`/`score`, `:1337-1362` for `objectionFor`.)

**F1 — minimum questions to reach the accusation screen in episode 3.** The gate
(`ALIBI-AI.dc.html`, the `ready3` computation) now requires, per suspect: 2 calibration
questions (`ns.calib` 0→2) + at least 5 topic-matched questions (`ns.topicHits >= 5`,
incremented only when `match()` resolves to a real, unlocked topic). Minimum = `3 × (2 + 5)
= 21` questions across Hale, Priya, and Danny combined before "MAKE THE ACCUSATION" is
reachable — up from the previous minimum of 6 content-free questions. This is a floor, not a
guarantee of quality: nothing yet stops a player from asking the same matchable topic five
times to farm `topicHits` without breadth, which was out of scope for this pass.

**F3b — Priya vs. Hale-while-lying peak comparison**, computed from every raw tension value
authored for each NPC (topics, deflect, calib, presents, and — for Hale — `claims[*].base`/
`claims[*].strain`, explicitly excluding `claims[*].concede`), normalized via
`(raw − baseline) / (1 − baseline)`:

- Priya's peak (any content): `topics.money`, raw 0.96, baseline 0.44 → **normalized 0.929**.
- Hale's peak *while still lying* (excluding concede arrays): `claims.location_2140.base`,
  raw 0.90 ("...but the card machine was down and there was a queue and the whole evening
  was..."), baseline 0.18 → **normalized 0.878**.
- Hale's peak including concessions (unchanged, intentionally not lowered):
  `claims.location_2140.concede`, raw 0.95, baseline 0.18 → **normalized 0.939**.

`0.929 > 0.878`: **the thesis holds** — Priya's misleading spike outreads Hale's spike while
he is still actively lying about his alibi. Per the fix instructions, since the check already
passed, Priya's `money` topic tension was left unchanged (no F3b code change was made).

**F3 — Danny's peak, confirmed.** With `patrol_gap`'s "I was asleep." and the `rounds`/`where`
topics' peak lines raised to raw 0.90 (`alibi-data.js:277, 281, 283`), normalized deviation is
`(0.90 − 0.38) / (1 − 0.38) = 0.839`, above the `n >= 0.68` threshold `peak()` requires
(`ALIBI-AI.dc.html:1706`). Danny will now log a "TREMOR
SPIKE" callout during play and appear in the debrief's Panel One peaks list with his cause
string, `"sleeping on shift. UNRELATED TO THE HOMICIDE."`, the same mechanism already
confirmed working for Priya.

**F5 — case strength for the correct 3-string solution under the new AND logic.** Simulated
with every one of the 16 `D.ev` items on the board (a completionist playthrough) and
`strengthFor` requiring the evidence to touch *both* pinned ids:

- `means` (Hale → rack_cable) via `cable_forensics` (hard, links both directly): **1.00**
- `timeline` (Hale → garage_log_2138) via `garage_log_2138` itself (hard, self + links Hale):
  **1.00** (`cctv_still_2141` also scores 1.00 as the alternate opportunity item)
- `physical` (rack_cable → server_room) via `cause_of_death` or `cable_forensics` (hard, links
  both): **1.00**

**Case strength = (1.00 + 1.00 + 1.00) / 3 = 1.00.** No evidence `links` arrays required
adjustment; the correct solution remains fully provable under the stricter test.

**F4, F9, F12 — sanity checks.** Bluffing a tier-0 (duty solicitor) suspect no longer forces
an "assumes" objection (`grounds` for tier 0 is `["relevance", "badgering"]`,
`data.js:298`, and the forced branch now checks membership before firing,
`ALIBI-AI.dc.html:1415-1418`); it still fires correctly at tier 2 (King's Counsel), whose
`grounds` includes `"assumes"` (`data.js:302`). A completionist playthrough now reads
`16 / 16` on both the dashboard and board-overlay evidence counters instead of a permanently
unreachable `16 / 20`. `docs/prototype/temp.js` no longer exists in the working tree (it was
untracked in git, so its removal produced no commit — confirmed via `git status --short`
showing no trace of it).

Every edited script block was round-tripped through `new Function(...)` after each change to
confirm it still parses as valid JavaScript; no syntax errors were introduced by this pass.

---

# F11 — RESPONSIVE LAYOUT (verified in headless Chrome, not just reviewed)

Tested by driving a real headless Chrome instance (DevTools Protocol, no game logic touched)
through the boot sequence and episode 1 via actual chip-driven interrogation, then jumping
game state directly to the episode-3 play screen and the accusation screen to exercise the
new layout at each width. Zero console errors/exceptions at any point. Zero page-level
horizontal overflow (`document.documentElement.scrollWidth === clientWidth`) at any of the
four widths on either screen.

**1440px** — unchanged from before the fix: rail and VERITAS panel both render inline as
fixed-width columns (280px / 320px), no toggle buttons shown, accusation board renders at
`scale(1)` (unscaled). Nothing broke.

**1280px** — exactly at the VERITAS threshold (`vw < 1280`), so at precisely 1280px the panel
is still the wide inline column (boundary is exclusive, as specified). One px narrower and it
becomes a full-width drawer below the transcript, defaulting open, with a "HIDE VERITAS ▴"
header button. Confirmed the toggle button only appears when `ui.poly` is also true (episode
3). Accusation board scale at 1280 = 0.974 (essentially full size). Nothing broke.

**1100px** — exactly at the rail threshold; at 1100px itself the rail is still the wide inline
column (boundary exclusive). One px narrower it becomes a slide-over. Confirmed at 1150px
(between the two thresholds) that only the VERITAS drawer is active and the rail toggle button
is correctly absent — the two breakpoints are independent, as specified. Accusation board
scale at 1100 = 0.783. Nothing broke.

**900px** — both drawers active. Confirmed via real clicks: rail toggle opens the slide-over
(`G.railOpen` true, visible box-shadow, correct z-index above content), clicking the scrim
closes it; VERITAS toggle opens/closes the drawer (`G.veritasOpen` toggles correctly, defaults
`true`). Accusation board scale at 900 = 0.570, wrapper sized to match, strings still visually
attached to their pins (same untouched coordinate space, scaled as one unit).

**What actually broke, and was fixed in the same commit**: the two new header toggle buttons
pushed the play screen's header past what fits in one row at ~900px. Button text wrapped
inside the flex-shrunk buttons and, because the header had a fixed `height:54px`, the wrapped
second lines rendered underneath/overlapping the panel content below rather than growing the
header. Fixed by keeping the header a fixed-height single row (`white-space:nowrap` +
`overflow-x:auto`) so excess buttons scroll horizontally within the bar instead of wrapping —
confirmed visually via screenshot before and after. This was caused by this pass's own
additions, not a pre-existing issue, and is the only thing that broke across all four widths
on either affected screen.
