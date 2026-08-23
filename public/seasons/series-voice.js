/* FALSE POSITIVE — series-level voice data.
 *
 * §1c — rating tiers, their effects, intent classification, and the
 * technique-noticed counter-lines are mechanics shared by every season, not
 * content that belongs to Season 1. S2 used to borrow them by reading
 * window.FP_SEASONS.s1.voice.tiers (etc.) at its own script-load time — a
 * genuine cross-season dependency, and the load-order race that produced it
 * is now understood to trace back further, to the runtime's own
 * helmet-script re-injection (see the Object.assign comments in both
 * seasons' case.js). This file is the single, load-order-independent source
 * both seasons' voice.js reference directly: neither reads the other's data
 * at all any more, because neither owns this data — the series does.
 *
 * Loaded before either season's voice.js (see index.html's script order).
 */
window.FP_SERIES = window.FP_SERIES || {};

window.FP_SERIES.techniqueCounter = {
    reyes: ["You are working up to something, Inspector Everest. I can hear you doing it.",
            "That is a question with another question behind it. Above my pay grade, but I noticed."],
    nadia: ["You are circling, if you do not mind me saying. I have been circled before, in a different room.",
            "You are working round to something and I would rather you just asked me it."],
    lin:   ["Is this you fishing, or is this you knowing something? Genuinely, I cannot tell any more.",
            "You are building a case in here and using me for the bricks. Which is fine. I am just saying I can see it."],
    cole:  ["That is a leading question and I will answer the one you meant instead.",
            "You are working towards a conclusion. I am not going to help you arrive at it early."],
    hale:  ["You are getting at something. I wish you would simply get at it.",
            "Ask me the thing you have been building up to. Please. I would rather have it than this."],
    priya: ["You are circling something. Circle the sale — half that floor was going by Christmas.",
            "What are you driving at? Say it. I would find that easier than whatever this is."],
    danny: ["...You are trying to catch me out.",
            "...You keep asking it different ways. I have noticed that."]
  };

window.FP_SERIES.tiers = [
    { id: 0, name: "STRUGGLING", note: "They are helping you along.", colour: "#5c8e63" },
    { id: 1, name: "COMPETENT",  note: "They are answering as they would anybody.", colour: "#d9a34b" },
    { id: 2, name: "SHARP",      note: "Suspects are guarding their answers.", colour: "#d97a2b" },
    { id: 3, name: "DANGEROUS",  note: "They have stopped answering and started asking.", colour: "#c1121f" }
  ];

  /* Tier effects. There is no suggested-question strip any more, so the help the
     rating gives — or takes away — is entirely a matter of how long a silence a
     subject will sit through before naming a topic themselves. */
window.FP_SERIES.tierEffects = [
    ["Idle prompt at 15 seconds", "They name an unasked topic every third turn", "Counsel held at duty solicitor", "VERITAS spikes exaggerated", "Witnesses volunteer an extra line"],
    ["Idle prompt at 25 seconds", "Counsel tier by formula", "VERITAS as calibrated"],
    ["Idle prompt at 40 seconds", "Counsel tier raised by one", "VERITAS gains 15% noise", "Claims need TWO documents before they crack", "No volunteering"],
    ["No idle prompt at all", "Counsel forced to King's Counsel", "VERITAS suppression doubled", "Claims need THREE documents before they crack", "Suspects counter-interrogate", "Score multiplier ×1.5"]
  ];

  /* Intent classification patterns. Order matters — first match wins. */
window.FP_SERIES.intents = [
    /* A follow-up is a question about the ANSWER JUST GIVEN, not a fresh subject.
       There was no intent for it, so "and after that?" and "go on" fell through to
       `fact`, matched no topic, and were answered as though the detective had
       walked in and said them cold. It sits above everything except the two
       intents that change the state of the room. `low` arrives space-padded. */
    ["follow", [
      /^\s*(and|so|well)\s*\??\s*$/,
      /^\s*and (then|after that|the rest|what|now|next)\b/,
      /^\s*(go on|carry on|keep going|continue)\b/,
      /^\s*(tell me more|anything else|what else|is that all|nothing else)\b/,
      /^\s*why not\b/,
      /^\s*(are you sure|are you certain|you sure|how sure)\b/,
      /^\s*(show me again|say that again|again please)\b/,
      /^\s*what happened (next|then|after)\b/,
      /^\s*(then what|and then what)\b/
    ]],
    /* A bluff is the detective ASSERTING they hold something they do not. It has
       to be a first-person claim of possession. The old second pattern was
       /(footage|log|record)s? (shows?|has|caught)/, which fires on "what does the
       garage camera show" and "what do the access logs show" — plain questions
       about what a record contains, answered by Cole refusing to be tricked and
       then telling the detective to ask the exact question they had just asked. */
    /* Reasoning about the case as a whole — "how many suspects", "could this have
       been an accident", "what is the strongest thing I have". Nobody owns a topic
       for these, so they fell to `fact`, matched nothing and laddered. They only
       reach the model when no authored topic matched; see llmEligible(). */
    ["case", [
      /\bhow many (suspects|people are you looking|of them)\b/,
      /\b(strongest|weakest|best|worst) (thing|part|bit|evidence|case)\b/,
      /\bcould (this|it) (have been|be) (an accident|accidental|a burglary|a robbery)\b/,
      /\bdoes (this|it) look like\b/,
      /\b(was|is) (this|it) (planned|premeditated|deliberate|a moment)\b/,
      /\bwhat does the (physical )?(evidence|forensics?) (\w+ )?(prove|say|tell|show)\b/,
      /\bwho do you (think|reckon) (did|killed)\b/,
      /\bwhat do you think happened\b/,
      /\bwhat (is|are) (your|the) (read|theory|view of the case)\b/,
      /\bif you were me\b/,
      /\bwho (had|has) (a|any) reason\b/,
      /\bwho (benefits|gains|profits)\b/,
      /\bwhy would anyone\b/,
      /\bwhere (should|would) i look\b/,
      /\bhow strong is\b/,
      /\bcan (this|it) be proved\b/,
      /\bdoes (the|any) (footage|evidence|record) rule (anyone|anybody|him|her) out\b/
    ]],
    ["bluff",    [/\b(we|i)('ve)? ?(have|have got|ve got|hold|already have|got)\b[^?]*\b(footage|film|video|tape|proof|evidence|witness|statement|prints?|dna|logs?|records?)\b/,
                  /\b(we|i)('ve)? ?(got|have) (you|him|her|it) on (camera|film|tape|cctv)\b/,
                  /\b(our|the|this) (footage|film|cctv|camera|logs?|records?|evidence) (shows?|proves?|has|caught) (that )?(you|him|her)\b/,
                  /\bwe know (you|that you)\b/,
                  /\byour (prints?|dna|badge|card) (is|are|was|were) (on|at|in)\b/,
                  /\bsomebody (saw|has said) you\b/,
                  /\b(i|we) can prove\b/]],
    ["accuse",   [/\byou killed\b/, /\byou murdered\b/, /\byou did it\b/, /\byou strangled\b/, /\bi am charging you\b/, /\byou are the killer\b/, /\bit was you\b/, /\byou are under arrest\b/]],
    ["rapport",  [/\btake your time\b/, /\bno rush\b/, /\byou are not a suspect\b/, /\byoure not a suspect\b/, /\bnot in any trouble\b/, /\bthank you for\b/, /\bi appreciate\b/, /\bwould you like (a |some )?(water|tea|coffee|break|minute)/, /\bdo you want a (break|minute|moment)/, /\bi am sorry (for|about|to)\b/, /\bim sorry\b/, /\bi understand\b/, /\byou are doing (well|fine)\b/, /\bwe can stop\b/]],
    ["empathy",  [/\bthis must be\b/, /\bmust be (hard|difficult|awful|horrible|frightening)/, /\bare you (all ?right|okay|ok|coping|holding up)/, /\bhow are you (holding|coping|feeling)/, /\byou (seem|look) (upset|shaken|frightened|tired|exhausted)/, /\bit is not your fault\b/, /\bi know this is\b/, /\byou must be (frightened|scared|shaken|exhausted)/]],
    ["pressure", [/\byou are lying\b/, /\byoure lying\b/, /\bstop lying\b/, /\badmit it\b/, /\bwe both know\b/, /\btell me the truth\b/, /\bi do not believe you\b/, /\bi dont believe you\b/, /\bthat is a lie\b/, /\bthats a lie\b/, /\byou are hiding\b/, /\bcut the\b/, /\benough of\b/]],
    ["meta",     [/\bwhat should i ask\b/, /\bwhat do i (ask|do)\b/, /\bwhere (should|do) i (start|begin)\b/, /\bwho else should i\b/, /\bany advice\b/, /\bhelp me\b/, /\bwhat now\b/, /\bwhat next\b/, /\bam i missing\b/, /\bwhat have i not asked\b/]],
    ["opinion",  [/\bwhat do you (think|make) of\b/, /\bdid you like\b/, /\bwhat was .* like\b/, /\bhow do you feel about\b/, /\byour opinion\b/, /\bdo you trust\b/, /\bwhat is your view\b/, /\bdo you believe\b/]],
    ["small",    [/^\s*(hello|hi|hey|good (evening|morning|afternoon)|evening|morning)\b/, /\bhow are you\b/, /\bhow is your (day|night|evening|morning)\b/, /\bhow'?s your (day|night|evening|morning|shift|week)\b/, /\bhow'?s (it going|things|tricks)\b/, /\bnice (weather|day)\b/, /\bcold out\b/, /\bterrible weather\b/, /\bhow was your (day|morning|night|evening|journey|commute)\b/, /\bhave you eaten\b/, /\bcup of tea\b/,
                 /* "long day?" is small talk and was classifying as `fact`, so it went to the
                    model as a question about the case and laddered into a headcount whenever
                    the model was unavailable. Same for the other one-line openers a detective
                    actually uses to start a room. */
                 /^\s*(been a )?(long|busy|rough|hard|quiet|slow) (day|night|shift|one)\b/, /\b(long|rough|busy) (day|night|shift)\b/,
                 /^\s*(you )?(all right|alright|ok|okay)\?\s*$/, /\bkeeping you (up|late)\b/, /\bstill here\b/]],
    /* Intrusive personal: the questions a stranger has no business asking, which
       is exactly why they are worth asking. Distinct from PERSONAL, which is a
       subject's life in general — where they grew up, how long they have done
       the job. This one is relationships, family, weekends, hobbies, looks, age,
       their own money, religion and politics, and it is the one the character's
       personal_boundaries block exists to answer. Sits above PERSONAL because
       first match wins. Routed to the model like every other tone-only intent. */
    ["personal_intrusive", [
      /\bare you (single|married|seeing anyone|seeing anybody|attached|divorced|widowed|spoken for)\b/,
      /\bare you (seeing|with) (anyone|anybody|someone|somebody)\b/,
      /\b(have|do) you (got|have) a (boyfriend|girlfriend|partner|husband|wife|fella|bloke)\b/,
      /\byour (boyfriend|girlfriend|partner|wife|husband|marriage|divorce|love life|sex life)\b/,
      /\bany (kids|children)\b/, /\byou (got|have|have got) (any )?(kids|children)\b/,
      /\bhow old are you\b/, /\bwhat age are you\b/, /\byour age\b/,
      /\bwhat do you do (at|on|of) (a |the )?weekends?\b/, /\bat the weekends?\b/, /\byour weekends?\b/,
      /\bany plans (for|this) (the )?(weekend|evening|tonight)\b/,
      /\b(hobbies|hobby)\b/, /\bwhat do you do for fun\b/, /\bin your (spare|free) time\b/,
      /\bdo you (follow|watch|play|support) (the )?(football|footie|cricket|rugby|tennis|sport|sports|telly|television)\b/,
      /\bdo you like (the )?(football|footie|cricket|rugby|sport|sports)\b/,
      /\bwho do you support\b/, /\bwhat team\b/,
      /\bhow much do you (earn|make|get paid)\b/, /\bwhat do they pay you\b/,
      /\byour (salary|wages|mortgage|rent|savings|overdraft)\b/,
      /\bdo you (believe in god|go to church|pray|vote)\b/, /\byour (religion|faith|politics)\b/,
      /\bwho do you vote for\b/, /\bhow do you vote\b/,
      /\byou look (well|nice|good|smart|knackered)\b/, /\bnice (suit|coat|shoes|jacket|watch|shirt|tie)\b/
    ]],
    ["personal", [/\byour (family|wife|husband|kids|children|mother|father|mum|dad|home|flat|house|life|job|career|shift|commute|weekend|hobby|hobbies)\b/, /\bhow long have you (worked|been)\b/, /\btell me about yourself\b/, /\bwhat do you do\b/, /\bdo you (have|like|enjoy|drink|smoke)\b/, /\bwhere do you live\b/, /\bhow old are you\b/, /\bare you married\b/, /\bwhat are you (afraid|frightened) of\b/, /\bhow did you sleep\b/]]
  ];
