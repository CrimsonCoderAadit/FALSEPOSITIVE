/* FALSE POSITIVE — voice layer (S2). */

window.FP_SEASONS.s2.voice = (function () {

  var entities = {
    cole:       { label: "Dr Amara Cole",      k: ["amara", "cole", "doctor", "analyst"] },
    iddon:      { label: "Tomas Iddon",        k: ["tomas", "iddon", "prisoner", "exonerated"] },
    brandt:     { label: "Nils Brandt",        k: ["nils", "brandt", "director"] },
    whitlock:   { label: "Sana Whitlock",      k: ["sana", "whitlock", "technician"] },
    boyd:       { label: "Fenella Boyd",       k: ["fenella", "boyd", "colleague"] },
    reyes:      { label: "DC Dana Reyes",      k: ["dana", "reyes", "constable", "detective"] },
    lin:        { label: "Theo Lin",           k: ["theo", "lin", "camera man", "contractor"] },
    achebe:     { label: "Rosalind Achebe",    k: ["rosalind", "achebe", "victim", "deceased"] },
    cold_store: { label: "Cold Store 2",       k: ["cold store", "freezer", "scene", "the room"] },
    fob:        { label: "the override fob",   k: ["fob", "override", "key", "master"] },
    door_log:   { label: "the door log",       k: ["door log", "log", "door", "swipe"] },
    fob_audit:  { label: "the fob audit",      k: ["audit", "fob log", "system log"] },
    iddon_case: { label: "the 2022 case",      k: ["2022", "iddon case", "old case", "fibre report", "mistake"] },
    ccrc:       { label: "the CCRC",           k: ["ccrc", "commission", "draft", "findings", "report"] },
    fibres:     { label: "the coat fibres",    k: ["fibres", "coat", "rack 4", "rack four"] },
    recovery:   { label: "the sample recovery",k: ["recovery", "logged", "21:10", "ten past nine"] },
    regulator:  { label: "the regulator",      k: ["regulator", "operations", "failed"] },
    severance:  { label: "the severance",      k: ["severance", "payout", "clause", "money", "fraud"] },
    varga:      { label: "Elias Varga",        k: ["varga", "elias", "meridian"] },
    hale:       { label: "Marcus Hale",        k: ["hale", "marcus", "junior partner"] },
    veritas:    { label: "VERITAS",            k: ["veritas", "machine", "polygraph", "lie detector", "this thing"] },
    everest:    { label: "Inspector Everest",  k: ["inspector", "everest", "you", "your"] }
  };

  var lattice = {
    reyes: {
      cole: "She is highly respected in the department. Her lab is immaculate.",
      iddon: "A month out of Belmarsh. His file says he's a flight risk, but he hasn't moved.",
      brandt: "He gave me a business card before I had my warrant card out.",
      whitlock: "She found the body. She is terrified of everything.",
      boyd: "We spoke briefly on the phone. She wants a result.",
      reyes: "DC Dana Reyes. Still taking notes, Inspector.",
      lin: "Contractor now. He still thinks the logs are his personal entertainment.",
      achebe: "Rosalind Achebe. Forty-seven. Locked in from the outside.",
      cold_store: "Minus twenty degrees. Not the place for a casual conversation.",
      fob: "A master credential. It isn't in her pockets.",
      door_log: "Logged at twenty-forty-seven. The machine is very specific.",
      fob_audit: "The audit matches the door log. One override.",
      iddon_case: "I have requested the file from 2022. It's thick.",
      ccrc: "The Criminal Cases Review Commission. They don't make friends here.",
      fibres: "The lab has the coat. They'll tell us what was on it.",
      recovery: "It was logged into evidence at 21:10.",
      regulator: "Ardwick has failed two audits this year.",
      severance: "Financials are above my pay grade, sir.",
      varga: "The Meridian victim. That case is closed.",
      hale: "Marcus Hale. We put him away.",
      veritas: "It's on the table. It is not on my sheet.",
      everest: "You're the Inspector. I follow your lead."
    },
    lin: {
      cole: "Dr Cole corrected my spelling once. I still check 'receive' before I send anything.",
      iddon: "He signed in and never signed out. Typical.",
      brandt: "He's running this place into the ground on purpose.",
      whitlock: "Sana is sweet. She listens to podcasts about murder while she sequences.",
      boyd: "I don't know her. Sounds angry.",
      reyes: "Your constable still hasn't touched anything on my desk. I appreciate that.",
      lin: "Theo Lin. I contract now. I don't wear the lanyard.",
      achebe: "I didn't know her. Only saw her name in the visitor log.",
      cold_store: "The one room in this place without a camera in it.",
      fob: "The master fobs are supposed to be locked up. They aren't.",
      door_log: "A beautiful piece of data. 20:47 exactly.",
      fob_audit: "I pulled the audit. One override command. It's conclusive.",
      iddon_case: "That was before my time servicing this place.",
      ccrc: "They look for mistakes. They usually find them.",
      fibres: "Not my department. Ask the lab coats.",
      recovery: "I don't track the physical evidence, just the digital.",
      regulator: "Brandt failed them deliberately. It's on his server.",
      severance: "Four hundred thousand reasons to fail an audit.",
      varga: "I don't work for Meridian anymore. Thank god.",
      hale: "The junior partner. He smiled at the cleaner.",
      veritas: "Still using the toy, Inspector?",
      everest: "Inspector Everest. You still need my help, I see."
    },
    cole: {
      cole: ["I am Dr Amara Cole. I have worked here for sixteen years.", 0.16],
      iddon: ["Tomas Iddon. I testified at his trial. It was a mistake.", 0.93, "iddon_case"],
      brandt: "Mr Brandt is our Operations Director. He manages the facility.",
      whitlock: "Sana is a capable technician. A bit nervous.",
      boyd: "I have not met Fenella Boyd. I know of her work.",
      reyes: "Your constable is very thorough. It is refreshing.",
      lin: "Mr Lin maintains our access systems. He is competent.",
      achebe: "Rosalind Achebe. She was a meticulous reviewer.",
      cold_store: ["Cold Store 2. It is sealed magnetically.", 0.16],
      fob: ["The master fobs can override the seal.", 0.16],
      door_log: ["The log records the credential used.", 0.6, "departure_1930"],
      fob_audit: ["The audit system is robust.", 0.6, "departure_1930"],
      iddon_case: ["It was my analysis. I overstated the certainty.", 0.93, "iddon_case"],
      ccrc: ["The CCRC provides a necessary function.", 0.85],
      fibres: ["The coat fibres were recovered from rack four.", 0.16],
      recovery: ["I logged the sample into evidence. It is standard procedure.", 0.75, "recovery_2110"],
      regulator: "The regulatory audits are handled by Mr Brandt.",
      severance: "I am not privy to executive compensation.",
      varga: "The victim at Meridian. A blunt force trauma, as I recall.",
      hale: "I analysed the ligature in the Hale case. No usable prints.",
      veritas: "Your instrument measures physiological arousal. It is very precise.",
      everest: "You are a very careful man, Inspector Everest. I have always thought so."
    },
    whitlock: {
      cole: "Dr Cole is so strict. I'm always worried I'll contaminate something around her.",
      iddon: "I didn't see anyone. I don't know who that is.",
      brandt: "He walked through earlier. He just looks at spreadsheets.",
      whitlock: "I'm Sana. I just run the cycles. I didn't do anything.",
      boyd: "Who? I don't know her.",
      reyes: "The lady police officer was nice to me.",
      lin: "The camera guy. He fixes the doors when they stick.",
      achebe: "I found her. She was just lying there.",
      cold_store: "I opened it because the alarm went off. I swear.",
      fob: "You need it to lock the door from the outside. I don't have one.",
      door_log: "I didn't swipe it! The logs will show that.",
      fob_audit: "I don't know how to audit a fob.",
      iddon_case: "I wasn't here in 2022.",
      ccrc: "I don't know what that is.",
      fibres: "I didn't touch anything in there.",
      recovery: "I don't log the evidence, I just run the cycles.",
      regulator: "We had an inspection last month. Everyone was stressed.",
      severance: "I don't get paid enough for this.",
      varga: "Who?",
      hale: "Who?",
      veritas: "Is that a lie detector? I'm not lying!",
      everest: "Please, Inspector. You have to believe me."
    },
    boyd: {
      cole: "Dr Cole. She wrote 'matches' instead of 'is consistent with'. It ruined a man's life.",
      iddon: "Tomas Iddon. We got him out. He's furious, and he has every right to be.",
      brandt: "I don't know who that is. An administrator?",
      whitlock: "I don't know the technicians.",
      boyd: "Fenella Boyd. CCRC. I worked closely with Rosalind.",
      reyes: "I spoke to a DC Reyes. She sounded competent.",
      lin: "I don't know any Theo Lin.",
      achebe: "Rosalind was brilliant. She wouldn't let go of a discrepancy.",
      cold_store: "She was found in a freezer? My god.",
      fob: "I don't know about their security systems.",
      door_log: "If there's a log, you should read it, Inspector.",
      fob_audit: "Audits are how you catch people hiding things.",
      iddon_case: "That case was a miscarriage of justice built on overstated forensics.",
      ccrc: "We review unsafe convictions. And we find a lot of them.",
      fibres: "The fibre analysis was the entire basis of the 2022 conviction.",
      recovery: "I don't know their evidence procedures.",
      regulator: "I'm not surprised they failed an audit.",
      severance: "Follow the money, Inspector.",
      varga: "I don't know that case.",
      hale: "I know the name from the news.",
      veritas: "Polygraphs are inadmissible for a reason. They measure stress, not lies.",
      everest: "I expect you to find who did this to her, Inspector Everest."
    },
    iddon: {
      cole: ["She put me in a cage for three years. I'll never forgive her.", 0.94],
      iddon: ["Tomas Iddon. Yeah, that's me. The guy you lot locked up.", 0.65],
      brandt: "I don't know him.",
      whitlock: "I didn't see any tech.",
      boyd: "Fenella helped me. She's a good one.",
      reyes: "Just another uniform.",
      lin: "Don't know him.",
      achebe: ["Rosalind was the only one who listened to me.", 0.75],
      cold_store: ["I wasn't in there. I wasn't.", 0.9, "loc"],
      fob: "I don't have any keys to this place.",
      door_log: "Look at your logs. They won't have my name on them.",
      fob_audit: "I don't care about your audits.",
      iddon_case: ["2022. The year you lot stole from me.", 0.85],
      ccrc: "They got me out. No thanks to the police.",
      fibres: ["She lied about the fibres. She lied.", 0.9],
      recovery: "I don't know what you're talking about.",
      regulator: "Don't care.",
      severance: "I'm the one who needs a payout.",
      varga: "Who?",
      hale: "Who?",
      veritas: ["That machine is a joke. It's a prop to scare people.", 0.8],
      everest: ["You're just like the rest of them, Inspector.", 0.8]
    },
    brandt: {
      cole: "Dr Cole is a star. Her lab is our main asset.",
      iddon: "I understand he was exonerated. Unfortunate business.",
      brandt: "Nils Brandt. I oversee operations here.",
      whitlock: "Sana is a junior tech. Very quiet.",
      boyd: "The CCRC? I don't deal with them directly.",
      reyes: "Your constable was very polite.",
      lin: "Lin is a contractor. He's expensive, but necessary.",
      achebe: "A terrible tragedy. Truly awful.",
      cold_store: "Cold Store 2. State of the art, usually.",
      fob: "The master fobs are meant for emergencies.",
      door_log: "I leave the access logs to Mr Lin.",
      fob_audit: "I haven't reviewed the fob audit.",
      iddon_case: "That was before my tenure as Director.",
      ccrc: "They serve an important purpose.",
      fibres: "I am not a scientist, Inspector.",
      recovery: "Evidence logging is strictly controlled.",
      regulator: ["The audits are... challenging. The standards change.", 0.65, "regulator_audit"],
      severance: ["My contract is standard for this level of management.", 0.75, "brandt_severance"],
      varga: "I read about that case. Unfortunate.",
      hale: "I believe that was one of our successful analyses.",
      veritas: "A fascinating piece of equipment.",
      everest: "I am fully cooperating, Inspector Everest."
    }
  };

  var openers = {
    reyes: ["Sir.", "Inspector.", "I have the scene secure.", "What do you need, sir?"],
    lin: ["Inspector. Still wearing the same tie?", "I have the data. Do you have a question?", "Let's see what you missed.", "I charge by the hour now, Inspector."],
    cole: ["Good evening, Inspector Everest. How may I assist you?", "Inspector. It is good to see you again.", "I am at your disposal.", "Please, ask what you must."],
    whitlock: ["Are you going to arrest me?", "I didn't do anything.", "Please, I just want to go home.", "I don't know what you want me to say."],
    boyd: ["Inspector. I expect this to be thorough.", "You have my statement. What else?", "Achebe deserves justice.", "I am listening."],
    iddon: ["What do you want?", "I'm not talking to you.", "You cops are all the same.", "Make it quick."],
    brandt: ["Inspector. A terrible evening.", "I am fully at your disposal.", "We are cooperating fully.", "How can Ardwick assist the investigation?"]
  };

  var tails = {
    reyes: ["Sir.", "If you need it.", "It's in the log.", "That's what the evidence says."],
    lin: ["Make of that what you like.", "It's all on the server.", "You're welcome.", "Don't say I never give you anything."],
    cole: ["Is there anything else?", "I hope that clarifies matters.", "That is the precise truth.", "As I stated."],
    whitlock: ["Please believe me.", "I swear.", "I didn't touch it.", "That's all I know."],
    boyd: ["Do not botch this, Inspector.", "Read the file.", "The truth is in her draft.", "That is all."],
    iddon: ["And you can write that down.", "Leave me alone.", "I didn't do it.", "Are we done?"],
    brandt: ["I hope that helps.", "It's a matter of record.", "We take security very seriously.", "As I said."]
  };

  var deflects = {
    reyes: ["Not on my sheet.", "Try me on the facts.", "Hearsay.", "I don't speculate."],
    lin: ["That's not a parameter.", "Try doors or cameras.", "I don't know, and I don't care.", "Not my department."],
    cole: ["I cannot answer that as put.", "That is outside my expertise.", "I would rather not guess.", "I only speak to the evidence."],
    whitlock: ["I don't know!", "I can't follow you.", "Please, stop.", "I don't understand!"],
    boyd: ["I don't have that information.", "Stick to the case.", "I won't speculate on that.", "Ask someone who knows."],
    iddon: ["What's that supposed to mean?", "Ask a straight question.", "I'm not playing your games.", "Shut up."],
    brandt: ["I'm sure I don't know.", "That's an internal matter.", "I couldn't say.", "You would have to ask someone else."]
  };

  var counters = {
    reyes: ["Why?", "Is that relevant?", "Show me the paper.", "And?"],
    lin: ["Why do you ask?", "Is that a guess?", "What does the machine say?", "Are you sure?"],
    cole: ["May I ask why you are pursuing this?", "Is that your hypothesis?", "Does the evidence support that?", "Are you certain, Inspector?"],
    whitlock: ["Why are you asking me that?!", "What does that mean?!", "Are you accusing me?", "Why me?"],
    boyd: ["Where are you going with this?", "What is your point?", "Explain yourself.", "Is that what you think?"],
    iddon: ["You think you're smart?", "What are you trying to pull?", "You calling me a liar?", "Yeah? So?"],
    brandt: ["Is this really necessary?", "Surely that's a minor detail?", "Are we focusing on the right things?", "What does that achieve?"]
  };

  var personal = {
    reyes: ["I am on duty, Inspector.", "My personal life is not on the board.", "Let's stick to the victim.", "I ran 10k this morning. Now can we focus?"],
    lin: ["I'm fine. The contract pays double.", "Leyton is the same. The commute is worse.", "I bought a new mug.", "Don't try to psychoanalyse me."],
    cole: ["I am quite well, thank you.", "My garden is thriving, despite the frost.", "I appreciate your concern, Inspector.", "I have always found my work fulfilling."],
    whitlock: ["I just want to go home to my cat.", "I need this job to pay my loans.", "I'm exhausted.", "I haven't slept."],
    boyd: ["I am working.", "My team is grieving.", "I don't have time for small talk.", "Justice is my concern."],
    iddon: ["Three years in a box. How do you think I am?", "I can't sleep. I can't breathe in this building.", "My life was ruined.", "Leave my life out of this."],
    brandt: ["I am managing the crisis as best I can.", "My pension is not your concern.", "I work very hard for this facility.", "I am under a lot of stress."]
  };

  var banks = {};
  for (var k in lattice) {
    banks[k] = {
      op: {
        rapport: openers[k] || [],
        empathy: openers[k] || [],
        pressure: openers[k] || [],
        bluff: openers[k] || [],
        personal: personal[k] || [],
        small: openers[k] || [],
        meta: openers[k] || [],
        opinion: openers[k] || [],
        accuse: counters[k] || [],
        nonsense: deflects[k] || [],
        fact: openers[k] || []
      },
      tails: {
        hostile: tails[k] || [],
        guarded: tails[k] || [],
        coop: tails[k] || [],
        open: tails[k] || []
      },
      opinionNone: deflects[k] || [],
      personal: personal[k] || [],
      deflect: deflects[k] || [],
      subjectDeflect: deflects[k] || [],
      counter: counters[k] || []
    };
  }
  
  var nudges = {};
  for (var k in lattice) {
    nudges[k] = {
      redirect: openers[k] || [],
      hint: openers[k] || [],
      impatient: tails[k] || []
    };
  }

  // §1c — these four fields are series-level mechanics (rating tiers, their
  // effects, intent classification), not Season 1 content. They used to
  // snapshot window.FP_SEASONS.s1.voice at module-evaluation time — a
  // cross-season read that raced the other season's script load — then
  // briefly a getter reading S1's copy lazily. Neither was right: S2 has no
  // business depending on S1 at all. Both seasons now read the same
  // series-voice.js module directly, so there is no cross-season dependency
  // left to race.
  return {
    entities: entities,
    lattice: lattice,
    banks: banks,
    tiers: window.FP_SERIES.tiers,
    tierEffects: window.FP_SERIES.tierEffects,
    intents: window.FP_SERIES.intents,
    techniqueCounter: window.FP_SERIES.techniqueCounter,
    nudges: nudges
  };

})();

window.dispatchEvent(new Event("fp-voice-ready"));
