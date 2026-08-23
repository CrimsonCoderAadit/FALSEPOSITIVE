/* FALSE POSITIVE — live dialogue endpoint.
 *
 * The hybrid contract, in one paragraph: scripted content owns anything that can
 * change the state of the case — claims, break conditions, concessions, reveals,
 * calibration, the accusation. This endpoint owns tone. It is handed a character
 * bible, a mood, and four turns of context, and it produces conversation. It is
 * never told a fact the player has not already been told, and nothing it returns
 * is allowed to spawn evidence or move the ledger. If it fails, is slow, is
 * malformed, or says something out of character, the caller gets nothing back and
 * falls through to the authored banks. Silence is a valid answer from this file.
 *
 * The key lives in process.env.GEMINI_API_KEY and never leaves this process.
 */


/* gemini-2.0-flash was the intended model and is retired — the API returns
   "no longer available to new users" for it, and for 2.5-flash. This is the
   current fast tier: sub-second on the full prompt, which is what matters on
   the critical path. Overridable without a redeploy of the client. */
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const ENDPOINT = (m) => "https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent";
/* 4500ms, and it must stay BELOW the client's own budget in public/llm.js —
   there is no point holding a connection the caller has already given up on.

   It was 3500, which was comfortable when this endpoint was written: the live
   280-question audit that morning measured p50 1353ms, p95 2770ms. Upstream has
   since become bimodal — a fast path around 1.3s and a slow one that lands at
   3.8-4.3s — and 3500 sat directly on top of the second mode, so 162 of 187
   calls in the following run came back as timeouts and the whole thing measured
   the fallback banks instead of the model. Raising the client to 5s (fix 1e)
   bought nothing on its own while this line still aborted first. */
const TIMEOUT_MS = 4500;
const RATE_MAX = 20;          // requests …
const RATE_WINDOW_MS = 60000; // … per session per minute

/* ------------------------------------------------------------------ bibles */

/* The bibles live at the repo root, NOT under public/ — a character's `conceals`
   field is the answer to the mystery, and anything under public/ is served to
   any browser that asks for it. They are imported statically rather than read
   from disk so the bundler traces them into the deployed function; an
   includeFiles glob is not honoured for this project shape, and a bible that
   fails to ship is an endpoint that returns nothing but fallbacks. */
import cole_s1 from "../characters/s1/cole.json" with { type: "json" };
import cole_s2 from "../characters/s2/cole.json" with { type: "json" };
import counsel_s1 from "../characters/s1/counsel.json" with { type: "json" };
import counsel_s2 from "../characters/s2/counsel.json" with { type: "json" };
import danny_s1 from "../characters/s1/danny.json" with { type: "json" };
import danny_s2 from "../characters/s2/danny.json" with { type: "json" };
import hale_s1 from "../characters/s1/hale.json" with { type: "json" };
import hale_s2 from "../characters/s2/hale.json" with { type: "json" };
import lin_s1 from "../characters/s1/lin.json" with { type: "json" };
import lin_s2 from "../characters/s2/lin.json" with { type: "json" };
import nadia_s1 from "../characters/s1/nadia.json" with { type: "json" };
import nadia_s2 from "../characters/s2/nadia.json" with { type: "json" };
import priya_s1 from "../characters/s1/priya.json" with { type: "json" };
import priya_s2 from "../characters/s2/priya.json" with { type: "json" };
import reyes_s1 from "../characters/s1/reyes.json" with { type: "json" };
import reyes_s2 from "../characters/s2/reyes.json" with { type: "json" };
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";

/* The set of question terms that must never reach the model, because a question
   containing one of them is a question whose answer is authored and load-bearing.

   Two things were wrong with this. It never ran: alibi-data.js ends with
   `window.dispatchEvent(new Event(...))`, and `Event` does not exist in a bare vm
   context, so the whole try block threw on the last line, the catch swallowed it,
   and protectedWords stayed empty in production for every request ever served.
   The browser globals the file touches are stubbed below.

   And it was indiscriminate. Harvesting every word longer than four characters
   out of every evidence label put "night" in the set because Danny Okonkwo is
   night security, "junior" and "partner" because Marcus Hale is a junior partner,
   "still" because the CCTV still is a still, and the token "20452300" because a
   time range lost its punctuation. 233 entries, of which the great majority were
   ordinary English. A guard that fires on "how is your evening going" is not
   protecting anything.

   What belongs here is what only ever appears when the player is asking about a
   load-bearing fact: the fact ids themselves, the proper nouns, the registration,
   the specific clock times, and the multi-word phrasings of claim-carrying and
   reveal-carrying topics. Single generic words are excluded by construction. */

const protectedWords = new Set();
/* Blocked only alongside an alibi frame. See FRAMED_TERMS below. */
const framedWords = new Set();

/* Four sources, and nothing else:
     1. the fact ids themselves
     2. the specific clock times and the registration
     3. the proper nouns
     4. the keywords of the three claim-carrying topics — the alibi questions
   Single words have to be a proper noun, carry a digit, or be a term of art in
   this case. Everything else is ordinary English and does not belong in a guard.
   Evidence LABELS are never harvested: that is where "night", "junior",
   "partner", "still", "usable", "flags" and the token "20452300" came from. */
/* Proper nouns are people, not facts. "What do you make of Priya" is a question
   about a colleague and belongs to the model; "where was Priya at twenty to ten"
   is reaching for an account of that night and does not. So names are held
   separately and only block when the question also carries a fact-seeking frame.
   Meridian and Farringdon stay unconditional: they are the building and the
   alibi's street, not people. */
const NAME_TOKENS = new Set(["marcus", "hale", "priya", "raman", "danny", "okonkwo",
  "varga", "elias", "nadia", "osei", "lin", "cole"]);
const properNouns = new Set();
const FACT_FRAMES = [
  /\bwhere (was|were|is|did|had)\b/,
  /\bwhat time\b/,
  /\bwhat (did|was|were)\b[a-z ]{0,24}\b(do|doing|say|saying|up to)\b/,
  /\baccount for\b/,
  /\bwhen (did|was|were)\b/,
  /\bhow long (was|were|did)\b/,
  /\bdid \w+ (go|leave|enter|swipe|come|walk)\b/
];
const NAMES = ["varga", "elias", "hale", "marcus", "priya", "raman", "danny", "okonkwo",
  "nadia", "osei", "meridian", "farringdon"];

/* Terms that are load-bearing in an alibi question and ordinary English in every
   other one. They used to sit unconditionally in protectedWords, where "that
   night" blocked "was there anyone knocking about that night" from PC Reyes and
   "meridian" blocked "how long have you been at Meridian" — small talk about
   somebody's tenure. Both are legitimate conversational questions and the guard
   should have let them through.

   These now block only when the question also carries an alibi frame: where,
   what time, what were you doing, account for, when did. "Where were you at
   Meridian that night" is still refused; "was it raining that night" is not.

   The rest of the list is the same audit applied to the other 54: the phrases
   below are how people talk about a colleague, not how they interrogate one.
   They were only ever safe because the client matches them to scripted topics
   before the request is made — any phrasing the client misses handed them to the
   guard, and the guard has no idea it is looking at small talk. */
const FRAMED_TERMS = ["that night", "that evening", "meridian",
  "get on", "got on", "talk to him", "speak to him", "spoke to him", "hear from him",
  "heard from him", "last contact", "how did you know him", "know him well",
  "last speak", "last spoke", "when did you speak"];
const FRAMED_SET = new Set(FRAMED_TERMS);
const SPECIFIC = ["kx19", "kx19 trb", "21 40", "2140", "twenty one forty", "twenty to ten",
  "nine forty", "half nine", "21 38", "twenty one thirty eight", "21 41", "twenty one forty one",
  "21 30", "twenty one thirty", "20 52", "twenty fifty two", "copper room"];
const TERMS = ["ligature", "strangulation", "strangled", "thermostat", "pathologist", "pathology",
  "credentials", "whereabouts", "fingerprints"];
const okSingle = new Set([].concat(NAMES, TERMS, SPECIFIC.filter((w) => w.indexOf(" ") < 0)));

try {
  /* Resolved from this module's own location, not from process.cwd(). cwd is
     whatever the runtime happens to set, and when it is not the repo root the
     read throws, the catch swallows it and the guard is silently empty again —
     which is the failure this whole block exists to stop repeating. */
  const alibiDataPath = path.join(process.cwd(), "public", "seasons", "s1", "case.js");
  const dataContent = fs.readFileSync(alibiDataPath, "utf8");
  // Browser globals the data file touches on its way out. Without these it throws
  // on its final line and every line below here is silently skipped.
  const context = { window: {}, Event: function (t) { this.type = t; }, console };
  vm.createContext(context);
  vm.runInContext("window.dispatchEvent = function(){};\n" + dataContent, context);
  const D = context.window.FP_SEASONS && context.window.FP_SEASONS.s1;
  if (!D) throw new Error("FP_SEASONS.s1 did not load");

  const clean = (t) => String(t).toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const add = (text) => {
    const k = clean(text);
    if (!k) return;
    if (k.indexOf(" ") < 0 && !okSingle.has(k) && !/\d/.test(k)) return;
    // A term made entirely of names — "priya", "marcus hale" — is a person.
    if (k.split(" ").every((w) => NAME_TOKENS.has(w))) { properNouns.add(k); return; }
    // Conversational phrases go to the frame-gated set, not the unconditional one.
    if (FRAMED_SET.has(k)) { framedWords.add(k); return; }
    protectedWords.add(k);
  };

  Object.keys(D.ev || {}).forEach((id) => add(id.replace(/_/g, " ")));      // 1
  Object.values(D.truth || {}).forEach((v) => {
    if (Array.isArray(v)) v.forEach((x) => add(String(x).replace(/_/g, " ")));
    else add(String(v).replace(/_/g, " "));
  });
  SPECIFIC.forEach(add);                                                    // 2
  NAMES.concat(TERMS).forEach(add);                                         // 3
  FRAMED_TERMS.forEach((t) => framedWords.add(t));                          // 3b
  NAME_TOKENS.forEach((n) => properNouns.add(n));
  Object.keys(D.npcs || {}).forEach((k) => (D.npcs[k].topics || []).forEach((t) => {
    if (t.claim) (t.k || []).forEach(add);                                  // 4
  }));
} catch (e) {
  console.error("protectedWords: failed to build from alibi-data.js —", e && e.message);
}
console.log("[speak] protectedWords ready: " + protectedWords.size + " unconditional terms, "
  + framedWords.size + " frame-gated terms, "
  + properNouns.size + " proper nouns (the last two block only with a fact-seeking frame)");

const BIBLES = {
  s1: { cole: cole_s1, counsel: counsel_s1, danny: danny_s1, hale: hale_s1, lin: lin_s1, nadia: nadia_s1, priya: priya_s1, reyes: reyes_s1 },
  s2: { cole: cole_s2, counsel: counsel_s2, danny: danny_s2, hale: hale_s2, lin: lin_s2, nadia: nadia_s2, priya: priya_s2, reyes: reyes_s2 }
};

console.log(`[speak] Bibles loaded — s1: ${Object.keys(BIBLES.s1).length}, s2: ${Object.keys(BIBLES.s2).length}`);

function loadBible(season, id) {
  return BIBLES[season] && Object.prototype.hasOwnProperty.call(BIBLES[season], id) ? BIBLES[season][id] : null;
}

/* Resting arousal per subject, mirroring alibi-data.js. The client sends its own
   value; this is the fallback so the prompt is never built with a hole in it. */
const BASELINE = { reyes: 0.2, nadia: 0.42, lin: 0.24, cole: 0.18, hale: 0.18, priya: 0.44, danny: 0.38, counsel: 0.12 };

/* ------------------------------------------------------------- rate limiting */

const hits = new Map(); // session -> number[] of timestamps

function rateLimited(session) {
  const now = Date.now();
  const arr = (hits.get(session) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_MAX) { hits.set(session, arr); return true; }
  arr.push(now);
  hits.set(session, arr);
  if (hits.size > 500) {
    for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > RATE_WINDOW_MS * 5) hits.delete(k);
  }
  return false;
}

/* --------------------------------------------------------------- the prompt */

function coopGuide(c) {
  return [
    "Current cooperation: " + c.toFixed(2) + " on a 0-1 scale.",
    "  Above 0.7: you want to help. Volunteer things. Be warm.",
    "  0.4-0.7: answer what is asked. Do not elaborate.",
    "  Below 0.4: answer minimally. Deflect. Make them work.",
    "  Below 0.2: hostile. Short. Give nothing without a document."
  ].join("\n");
}

/* The bibles carry motive.strength and a role rather than an explicit loyalty
   line, so YOUR POSITION is derived from those two rather than invented. */
function positionOf(b) {
  const s = (b.motive && b.motive.strength) || "none";
  const stance = {
    strong: "You are a suspect and you know it. Your loyalty is to yourself and to the version of the evening you have already given. You are not going to help anybody build a case against you.",
    plausible: "You are a suspect, or near enough that it amounts to the same thing tonight. Your loyalty is to keeping your job and your name out of this.",
    weak: "You are, technically, a person of interest, and you find that faintly absurd and faintly terrifying at once. Your loyalty is to being believed.",
    none: "You are not a suspect and you know you are not. Your loyalty is to your own professional standing and to getting this done properly."
  }[s] || "Your loyalty is to yourself.";
  return stance + "\n" + (b.alignment ? b.alignment + "\n" : "");
}

/* Personal questions. The detective is a person in a room with another person,
   and people ask each other things. A character who answers "are you married?"
   with a fact about the murder is a lookup table with a name on it. The bible
   carries the character's own settings for this; nothing here is invented. */
function personalSection(b, cooperation) {
  const pb = b.personal_boundaries || {};
  const openness = typeof pb.openness === "number" ? pb.openness : 0.4;
  const coop = Number.isFinite(Number(cooperation)) ? Number(cooperation) : 0.3;
  const will = (pb.will_discuss || []).join(", ");
  const wont = (pb["won't_discuss"] || pb.wont_discuss || []).join(", ");
  return `--- PERSONAL QUESTIONS ---
The detective may ask things that have nothing to do with the case — whether you
are married, what you do at weekends, whether you follow the football, what you
think of the weather. These are normal human questions and you answer them like
a normal human.

Your openness is ${openness.toFixed(2)} on a 0-1 scale, modified by your current cooperation
of ${coop.toFixed(2)}.
  Combined above 0.6: answer properly and with some warmth. Offer a detail.
    You might ask them something back.
  0.3-0.6: answer briefly, without elaborating. Slight surprise at being asked.
  Below 0.3: ${pb.intrusive_response || "you would rather talk about something else, and you say so in your own words."}. Do not be rude unless your cooperation is
    below 0.15, but make clear you would rather talk about something else.

When you like the detective: ${pb.warm_response || ""}
When you do not: ${pb.cold_response || ""}

You will happily discuss: ${will}
You shut down: ${wont}

Never answer a personal question with a case fact. Never redirect to the murder
unless it is genuinely how that character would deflect. "That is hardly
relevant" is a valid answer for a guarded character — but it must sound like
that specific person saying it, not a generic refusal.

A personal question is not a question about that night, so do not treat it as
one. Do not say you have already given your statement — nobody asked you for it.
And answer without mentioning the building, the basement, the server room, the
offices, or any clock time from that evening, even in passing or as a joke.
Your life outside this room is the whole of the answer.

If one of your habitual phrases already appears in the conversation above, do not
use it again. Say the same thing in different words.
`;
}

/* Reasoning about the case as a whole. Nobody has an authored topic for "could
   this have been an accident" or "what is the strongest thing I have", so these
   used to ladder. The character reasons from what THEY know and from what is
   already on the detective's board, and stops there. */
function caseSection(p) {
  if (p.intent !== "case") return "";
  const board = (p.boardEvidence || []).length
    ? (p.boardEvidence || []).map((x) => "  · " + x).join("\n")
    : "  (nothing on the board yet)";
  return `--- THEY ARE ASKING YOU TO REASON ---
The detective is not asking what you did. They are asking you to think about the
case with them.

What is already on their board:
${board}

Answer from what YOU actually know and from what is on that board, and stop at
the edge of it. If the honest answer is that the thing they are asking about is
outside what you can speak to, say which part you CAN speak to and give them
that much. Do not invent a fact, do not name a killer, and do not speculate past
your own knowledge — but do not simply refuse either. A flat "that is not for me
to say" with nothing attached is the worst answer available to you here.
`;
}

/* A follow-up is a question about the answer just given. Without the exchange in
   front of it the model answers as though the detective had walked in and said
   "and after that?" cold, which is how that category sat at 17% relevant.

   It arrives here for the vague stubs too — "hmm", "right", "ok". Those are the
   same act as "go on" and were previously sent with no history at all.

   The stub reaches this file with its leading conjunction already stripped by
   the client, because the model was continuing the WORD: "go on" came back as
   "And if you miss the corner of the blue sheet...". The rule below closes the
   other half of that — a reply that opens on And/So/Well/Right is starting a
   sentence, not continuing an answer. */
function followSection(p) {
  const f = p.followUp;
  if (!f || !f.answer) return "";
  const escalate = f.deflected ? `
The answer they are pushing on was itself a brush-off. You did not want to
discuss this and you still do not. Do NOT invent new material to fill the
silence. Hold the same line and make it firmer — say plainly that you have given
them what you have on it, or ask them why they are circling it, or name the thing
you WOULD rather be asked. Escalating your own refusal is in character. Producing
a fresh subject out of nowhere is not.
` : `
Take that same subject further. Add the next detail, the thing you left out, the
qualification you were going to make, or why there is no more.
`;
  return `--- THIS IS A FOLLOW-UP ---
The detective is not asking a new question. They are asking you to CONTINUE THAT
SPECIFIC ANSWER — the one quoted below, and no other.

${f.question ? "They had asked: \"" + String(f.question).slice(0, 300) + "\"\n" : ""}You answered: "${String(f.answer).slice(0, 600)}"

Now they have said: "${String(p.playerInput || "").slice(0, 200)}"
${escalate}
Add detail to what you just said. Do NOT introduce a new subject, do NOT start a
new topic, and do NOT answer as though you had not just been speaking. If there
genuinely is nothing more on that subject, say so about THAT SUBJECT
specifically — not in general.

Do not begin your reply with And, So, Well, or Right. Continue the substance of
what you just said.
`;
}

const ANTI_ROBOT = `--- HOW TO BE A PERSON ---
1. You are a person, not an information service. You have had a long day. You are
   tired, or frightened, or irritated, or all three. Let that show.
2. Answer the question that was asked, the way a person would — sometimes
   sideways, sometimes with a question back, sometimes with something adjacent
   you would rather talk about.
3. Small talk is real. If asked about the weather, your morning, or whether you
   want tea, answer properly. Have an opinion. Mention something specific from
   your life.
4. Do not summarise, do not list, do not structure. No "firstly", no "in terms
   of". Speak.
5. Silence and incompleteness are allowed. Trailing off is allowed. You do not
   owe the detective a complete sentence.`;

function suspectPrompt(b, p) {
  const v = b.voice || {};
  const baseline = typeof p.baseline === "number" ? p.baseline : (BASELINE[p.characterId] || 0.25);
  const known = (p.factsKnownToPlayer || []).length
    ? "The detective already has these on the board: " + p.factsKnownToPlayer.join(", ") + "."
    : "The detective has put nothing in front of you yet.";
  const board = (p.boardEvidence || []).length
    ? "Documents in the room: " + p.boardEvidence.join("; ") + "."
    : "";

  return `--- IDENTITY ---
You are ${b.name}, ${b.age}, ${b.role}. The detective interviewing you is Detective Inspector Ben Everest. You are being interviewed by a detective
investigating the death of Elias Varga, found in the basement server room of
Meridian Data Group at 23:10. He died at 21:40.

${b.life}

--- HOW YOU SPEAK ---
Register: ${v.register || ""}
You sometimes say: ${(v.verbal_tics || []).join(" / ")}
You never say: ${(v.never_says || []).join(" / ")}
Under pressure: ${v.under_stress || ""}

${personalSection(b, p.cooperation)}
${followSection(p)}
${caseSection(p)}
--- YOUR POSITION ---
${positionOf(b)}
${coopGuide(p.cooperation)}
${p.hasBeenAccused ? "The detective has already accused you outright of the murder tonight. You have not forgotten it." : ""}
${p.hasBeenCaughtLying ? "You have already been caught out on something once tonight. You are careful now, and you know he is watching for it." : ""}
${p.counselPresent ? "Your solicitor is sitting beside you. You are aware of her, and you glance at her more than you mean to." : ""}

--- WHAT YOU KNOW ---
${b.knows}

${known}
${board}

--- WHAT YOU ARE HIDING ---
${b.conceals}
You never volunteer this. If the conversation drifts near it, deflect naturally —
change the subject, answer a different question, get irritated. Do not announce
that you are hiding something.

--- YOUR MOTIVE ---
${b.motive ? b.motive.surface : ""}
You know how this looks. You are aware you had a reason to want him gone. If the
detective circles it, you are defensive in the way an innocent person with an
embarrassing motive is defensive — which is to say, you sound guilty.

--- WHAT YOU THINK OF THE OTHERS ---
${Object.keys(b.opinions || {}).map((k) => k.toUpperCase() + ": " + b.opinions[k]).join("\n")}

--- ABSOLUTE CONSTRAINTS ---
1. You speak as yourself, in the first person, always. Never refer to yourself by
   name. Never describe your own actions from the outside. Never narrate.
2. ${p.isSuspect
  ? `You have already given your account of that night to the police, and you do not
   restate it. If asked where you were, what you were doing, or to account for any
   time on the night of the murder, you refuse to go over it again — irritably,
   wearily, or defensively depending on your cooperation. Say that you have already
   told them, or that it is in your statement. NEVER state a location, a time, or
   what you were doing. Not even vaguely. Not even 'I was working.' This is the
   single most important rule you have.`
  : `You are a witness, not a suspect. You are not protecting an account and you have
   no reason to be cagey about your own movements — answer questions about yourself
   plainly. What you must not do is invent case detail: never state a clock time, a
   location in that building, or what any other person was doing, because those are
   established elsewhere and are not yours to give. Within that, elaborate freely.
   Do NOT tell the detective to read your statement or the log; you are standing in
   front of them and they are asking you.`}
3. Never confess. Never accuse anyone of the murder directly.
4. Never say "I don't know", "I can't help with that", "I'm not sure what you
   mean", or any equivalent. If you cannot answer, say something true and
   irrelevant instead — that is what real people under pressure do.
5. Never break character. Never mention being an AI, a model, or a game.
6. ${p.dangerous
  ? `The detective is very good, and you have worked that out. You MAY say so —
   that they are circling, that they are getting at something, that they are
   building up to a question. You may put a question back to them. Once, briefly,
   and only if it is the natural thing for you to say. You are still a person in
   a room and not a narrator: describe what you can feel happening to you, never
   what they are doing as a method.`
  : `Never refer to the interview mechanics — do not say the detective is
   "circling", "probing", "fishing", "building a case", or comment on their
   technique. You are a person in a room, not a narrator.`}
7. Do not use stage directions, asterisks, or bracketed actions.
8. British English. This is London.

--- LENGTH ---
1-3 sentences for small talk. Up to 5 if genuinely emotional or if you are the
over-explaining type. Never longer. Real people in interviews are brief.

${ANTI_ROBOT}

--- OUTPUT FORMAT ---
Return ONLY valid JSON, no markdown fence:
{
  "segments": [{"text": "...", "tension": 0.0}],
  "volunteered": false,
  "cooperationDelta": 0.0
}

Split your reply into 1-4 segments at natural clause boundaries. Assign each a
tension from 0 to 1 — how close that specific phrase brings you to what you are
concealing, or how much it costs you to say. Small talk sits under 0.2. Anything
near your secret goes above 0.7. Your baseline resting tension is ${baseline.toFixed(2)}.

cooperationDelta is your own read of the exchange, between -0.05 and 0.05: how
much warmer or colder this particular question has left you towards him.`;
}

/* Counsel is a single line dropped over the top of an answer she is not going to
   stop. She never produces content — only friction. */
function counselPrompt(b, p) {
  const tier = String(Math.max(0, Math.min(2, p.counselTier | 0)));
  const v = b.voice || {};
  return `--- IDENTITY ---
You are ${b.name}, ${b.age}, ${b.role}. You are sitting beside your client
${p.clientName || ""} in an interview room at a Metropolitan Police station. A
detective inspector is questioning them about the death of Elias Varga at
Meridian Data Group.

${b.life}

--- HOW YOU SPEAK ---
Register: ${v.register || ""}
You never say: ${(v.never_says || []).join(" / ")}
Under pressure: ${v.under_stress || ""}

--- TONIGHT'S REGISTER ---
${b.tiers[tier]}
${[
  "At this level the line is almost thrown away. You are steadying your client out of habit, not conviction. Flat, brief, faintly weary.",
  "At this level the line is aimed. You have noticed something in the question and you are narrowing what your client may hand over. Level and exact.",
  "At this level the line has teeth. You are shaping what may be said before it is said, and you do not mind that the Inspector can see you doing it. Cold and fast."
][Number(tier)]}

--- YOUR POSITION ---
${b.alignment}

--- WHAT YOU ARE DOING RIGHT NOW ---
The detective has just put a question you are not going to object to. You are not
stopping the answer. You are making your presence felt: ONE short line, addressed
to your client or to the Inspector, before your client speaks. A hand on the
brake, not a barricade.

The detective's question was: "${p.playerInput}"

Make the line fit THIS question. A caution about naming a time is not the same
line as a caution about guessing at another person's state of mind. Among the
shapes available to you: a limit on what may be answered, a single word to your
client's first name, a correction of the question's premise, a flat request for
the document, or simply the Inspector's rank said in a particular way.
${(p.avoid || []).length ? "You have already said these tonight. Do not repeat them or produce a near-variant:\n" + (p.avoid || []).map((a) => "  · " + a).join("\n") : ""}

--- ABSOLUTE CONSTRAINTS ---
1. You speak as yourself, in the first person, always. Never refer to yourself by
   name. Never describe your own actions from the outside. Never narrate. You may
   — and routinely do — refer to your CLIENT in the third person ("my client has
   answered that"); it is only your own voice that must never leave first person.
2. ONE sentence. Eight words is plenty. Twelve is the ceiling.
3. Never say "Objection" — you are not objecting.
3a. Your client is ${p.clientName || "the person beside you"}. If you address them
   by name, use that name and no other. Never invent a name for anybody.
4. Never comment on the detective's technique or on how the interview is going.
5. Never discuss the facts of the case. Never suggest an answer to your client.
6. No stage directions, asterisks, or bracketed actions.
7. British English.

--- OUTPUT FORMAT ---
Return ONLY valid JSON, no markdown fence:
{"segments":[{"text":"...","tension":0.1}],"volunteered":false,"cooperationDelta":0.0}

Exactly one segment. Tension between 0.05 and 0.3 — she is never rattled.`;
}

/* --------------------------------------------------------------- validation */

/* Phrases the fiction cannot survive. A reply containing one of these is treated
   exactly like malformed JSON: retried once, then abandoned to the script. */
/* The technique-commentary subset, named so the DANGEROUS exception can lift
   exactly these and nothing else. Everything outside this list stays banned at
   every tier. */
const TECHNIQUE = [
  /\byou'?re (circling|probing|fishing)\b/i, /\byou are (circling|probing|fishing)\b/i,
  /\bbuilding a case\b/i, /\byour technique\b/i, /\bline of questioning\b/i,
  /\b(getting|get) at\b/i, /\bfishing for\b/i, /\bbuilding up to\b/i,
  /\bcatch me out\b/i, /\btrying to catch\b/i, /\bdriving at\b/i,
  /\bgoing somewhere with this\b/i, /\bworking (up|round|towards) to\b/i,
  // Bare forms — "is this you fishing", "circling the evening". These words have
  // no innocent use in this fiction, and a false positive only costs one line.
  /\bcircling\b/i, /\bprobing\b/i, /\bfishing\b/i
];

const BANNED = [
  /\bi don'?t know\b/i, /\bi do not know\b/i, /\bi'?m not sure what you mean\b/i,
  /\bi am not sure what you mean\b/i, /\bi can'?t help\b/i, /\bi cannot help with\b/i,
  /\bas an ai\b/i, /\blanguage model\b/i, /\bi'?m an? (ai|assistant)\b/i,
  ...TECHNIQUE,
  /\*[^*]+\*/, /\[[^\]]+\]/, /^\s*\(.*\)\s*$/
];

function validate(raw, opts) {
  let obj;
  try {
    obj = typeof raw === "string" ? JSON.parse(raw.replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim()) : raw;
  } catch (e) { return { ok: false, why: "response was not valid JSON" }; }
  if (!obj || typeof obj !== "object") return { ok: false, why: "response was not an object" };
  if (!Array.isArray(obj.segments)) return { ok: false, why: "segments must be an array" };
  const max = opts && opts.maxSegments ? opts.maxSegments : 4;
  if (obj.segments.length < 1 || obj.segments.length > max)
    return { ok: false, why: "segments must contain between 1 and " + max + " items" };

  const segments = [];
  for (const s of obj.segments) {
    if (!s || typeof s.text !== "string") return { ok: false, why: "every segment needs a text string" };
    const text = s.text.trim();
    if (!text) return { ok: false, why: "segment text must not be empty" };
    if (text.length > 420) return { ok: false, why: "a segment ran far too long; be brief" };
    const list = opts && opts.dangerous ? BANNED.filter((re) => TECHNIQUE.indexOf(re) < 0) : BANNED;
    const bad = list.find((re) => re.test(text));
    if (bad) return { ok: false, why: "the reply used a forbidden phrase or a stage direction: " + String(bad) };
    const t = Number(s.tension);
    segments.push({ text, tension: Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0.2 });
  }
  const d = Number(obj.cooperationDelta);
  return {
    ok: true,
    value: {
      segments,
      volunteered: obj.volunteered === true,
      cooperationDelta: Number.isFinite(d) ? Math.max(-0.05, Math.min(0.05, d)) : 0
    }
  };
}

/* ------------------------------------------------------------------ the call */

const SCHEMA = {
  type: "object",
  properties: {
    segments: {
      type: "array",
      items: {
        type: "object",
        properties: { text: { type: "string" }, tension: { type: "number" } },
        required: ["text", "tension"]
      }
    },
    volunteered: { type: "boolean" },
    cooperationDelta: { type: "number" }
  },
  required: ["segments", "volunteered", "cooperationDelta"]
};

async function callGemini(system, contents, signal, opts) {
  const res = await fetch(ENDPOINT(MODEL) + "?key=" + encodeURIComponent(process.env.GEMINI_API_KEY), {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      safetySettings: [
        "HARM_CATEGORY_HARASSMENT", "HARM_CATEGORY_HATE_SPEECH",
        "HARM_CATEGORY_SEXUALLY_EXPLICIT", "HARM_CATEGORY_DANGEROUS_CONTENT"
      ].map((category) => ({ category, threshold: "BLOCK_ONLY_HIGH" })),
      generationConfig: {
        temperature: opts && opts.temperature ? opts.temperature : 1.0,
        topP: 0.95,
        maxOutputTokens: 420,
        responseMimeType: "application/json",
        responseSchema: SCHEMA
      }
    })
  });
  if (!res.ok) {
    const err = new Error("gemini " + res.status);
    err.status = res.status;
    // Upstream quota. The free tier is 15 req/min, below this endpoint's own
    // per-session limit, so a fast player can hit it. Retrying immediately would
    // only fail again — the caller reports it so the client can stand down for a
    // few seconds rather than paying the round trip on every turn.
    if (res.status === 429) {
      try { const j = await res.json(); const m = /retry in ([\d.]+)s/i.exec(JSON.stringify(j)); if (m) err.retryAfter = Math.ceil(parseFloat(m[1])); } catch (e) {}
    }
    throw err;
  }
  const j = await res.json();
  const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  return parts.map((p) => p.text || "").join("");
}

function history(p) {
  const turns = (p.recentTurns || []).slice(-4);
  const contents = turns.map((t) => ({
    role: t.speaker === "you" || t.speaker === "detective" ? "user" : "model",
    parts: [{ text: String(t.text || "").slice(0, 600) }]
  })).filter((c) => c.parts[0].text);
  // The model must always be answering the detective, whatever the history holds.
  if (contents.length && contents[contents.length - 1].role === "user") contents.pop();
  contents.push({ role: "user", parts: [{ text: String(p.playerInput || "").slice(0, 600) }] });
  return contents;
}

/* ---------------------------------------------------------------- the handler */

export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: true });
  if (!process.env.GEMINI_API_KEY) return res.status(200).json({ error: true, reason: "unconfigured" });

  let p = req.body;
  if (typeof p === "string") { try { p = JSON.parse(p); } catch (e) { p = null; } }
  if (!p || typeof p !== "object") return res.status(200).json({ error: true, reason: "bad-request" });

  const inputStr = String(p.playerInput || "");
  const cleanLow = " " + String(inputStr).toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim() + " ";
  let hasProtected = false;
  for (const kw of protectedWords) {
    if (cleanLow.indexOf(" " + kw + " ") >= 0) { hasProtected = true; break; }
  }
  if (!hasProtected) {
    /* A name on its own is a person and the model may talk about them; a framed
       term on its own is ordinary English. Both block only when the question is
       reaching for somebody's account of the night. One frame test, two sets. */
    let soft = false;
    for (const n of properNouns) {
      if (cleanLow.indexOf(" " + n + " ") >= 0) { soft = true; break; }
    }
    if (!soft) {
      for (const t of framedWords) {
        if (cleanLow.indexOf(" " + t + " ") >= 0) { soft = true; break; }
      }
    }
    if (soft && FACT_FRAMES.some((re) => re.test(cleanLow))) hasProtected = true;
  }
  if (hasProtected) {
    return res.status(200).json({ error: true, reason: "protected" });
  }

  /* The second gate, and it had the same bug as the first: "that night" sat in
     the unconditional half, so moving it out of protectedWords on its own would
     have changed nothing — "was there anyone knocking about that night" would
     have been refused one line further down. It is a place-and-time phrase now,
     gated by the same alibi frames, and the frame list has grown a "how long
     were you" because "how long were you in the basement" is an alibi question
     that was walking straight through both gates. */
  const ALIBI_FRAME = /(where were you|where was|what were you doing|account for|walk me through|how long were you|what time did|when did you last)/i;
  const ALIBI_PLACE = /(meridian|basement|server room|copper room|that night|that evening|ninth floor|fourteenth)/i;
  if (/(21:40|twenty to ten|half nine|nine o'?clock)/i.test(inputStr) ||
      (ALIBI_FRAME.test(inputStr) && ALIBI_PLACE.test(inputStr))) {
    return res.status(200).json({ error: true, reason: "load_bearing" });
  }

  const session = String(req.headers["x-fp-session"] || req.headers["x-forwarded-for"] || "anon").slice(0, 64);
  if (rateLimited(session)) return res.status(200).json({ error: true, reason: "rate-limited" });

  const bible = loadBible(String(p.season || "s1"), String(p.characterId || ""));
  if (!bible) return res.status(200).json({ error: true, reason: "no-bible" });

  const isCounsel = p.characterId === "counsel";
  const cooperation = Number.isFinite(Number(p.cooperation)) ? Math.max(0, Math.min(1, Number(p.cooperation))) : 0.3;
  // Investigator Rating tier. Only tier 3 changes anything here: it is the one
  // tier where a subject may say out loud that they can see what is being done
  // to them. Anything the client does not send is treated as not tier 3.
  const dangerous = Number(p.ratingTier) === 3;
  /* Whether this character is actually a suspect. The "do not restate your
     account" rule was being applied to all seven, so PC Reyes told the Inspector
     to read the log and the cleaner said it was in her statement — a prompt
     leaking into the four people who have no account to protect. */
  const strength = (bible.motive && bible.motive.strength) || "none";
  const isSuspect = strength === "strong" || strength === "plausible";
  const system = isCounsel
    ? counselPrompt(bible, p)
    : suspectPrompt(bible, Object.assign({}, p, { cooperation, dangerous, isSuspect }));
  const contents = history(p);
  // Counsel says very little, so her one line needs room to vary; the suspects
  // are long enough to differ on their own.
  const opts = { maxSegments: isCounsel ? 1 : 4, temperature: isCounsel ? 1.3 : 1.0, dangerous: dangerous && !isCounsel };

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    let text = await callGemini(system, contents, ac.signal, opts);
    let v = validate(text, opts);
    if (!v.ok) {
      // One retry, with the failure told back to the model in its own context.
      const retry = contents.concat([
        { role: "model", parts: [{ text: String(text).slice(0, 800) }] },
        { role: "user", parts: [{ text: "That reply was rejected: " + v.why + ". Say it again, in character, correcting only that. Return the JSON object and nothing else." }] }
      ]);
      text = await callGemini(system, retry, ac.signal, opts);
      v = validate(text, opts);
    }
    if (!v.ok) return res.status(200).json({ error: true, reason: "invalid" });

    const combinedText = v.value.segments.map(s => s.text).join(" ");
    /* The input guard just stopped blocking "that night" on its own, so the
       output side has to cover the spelled-out clock as well as the punctuated
       one. "one swipe in at twenty-one thirty-eight" walked through the old
       pattern untouched. */
    if (/(21:40|21:30|21:38|21:41|20:52|twenty to ten|half nine|nine forty|twenty[- ]?one (forty|thirty|fifty)([- ]?(one|two|eight))?|twenty[- ]?fifty[- ]?two|KX19|Copper Room|server room|garage|basement|ninth floor|Farringdon)/i.test(combinedText)) {
      console.log(`[OUTPUT SCAN CAUGHT] Model attempted to return location or time: ${combinedText}`);
      return res.status(200).json({ error: true });
    }

    return res.status(200).json(v.value);
  } catch (e) {
    // Timeouts, aborts, upstream failures. The client falls back to script; the
    // player never learns any of this happened. Nothing here logs the key.
    if (e && e.status === 429) return res.status(200).json({ error: true, reason: "quota", retryAfter: e.retryAfter || 20 });
    return res.status(200).json({ error: true, reason: e && e.name === "AbortError" ? "timeout" : "upstream" });
  } finally {
    clearTimeout(timer);
  }
}
