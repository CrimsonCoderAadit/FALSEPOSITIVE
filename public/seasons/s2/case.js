window.FP_SEASONS = window.FP_SEASONS || {};
// §1c — see the matching comment in s1/case.js: the runtime's own
// helmet-script re-injection can run this file a second time after voice.js
// has already attached `.voice`. Object.assign onto whatever's already there
// instead of replacing the object outright, so a re-run never erases it.
window.FP_SEASONS.s2 = Object.assign(window.FP_SEASONS.s2 || {}, {
  id: "s2",
  number: 2,
  title: "A Clean Reading",
  caseMeta: {
    no: "CASE No. 8812-R",
    title: "A CLEAN READING",
    victim: "ROSALIND ACHEBE, 47",
    where: "ARDWICK FORENSIC SERVICES, SOUTHWARK — COLD STORE 2",
    found: "22:15",
    killed: "20:50",
    force: "SERIOUS CRIME COMMAND"
  },

  truth: {
    killer: "amara_cole",
    weapon: "override_fob",
    scene: "cold_store",
    opportunity: ["door_log_2047", "early_recovery"]
  },

  ev: {
    time_of_death: { label: "Time of death, 20:50", kind: "fact", type: "hard", role: "opportunity", supports: ["timeline"], links: ["amara_cole", "tomas_iddon", "nils_brandt"] },
    cause_of_death: { label: "Hypothermia, blunt head trauma", kind: "fact", type: "hard", role: "support", supports: ["means", "physical"], links: ["override_fob", "cold_store"] },
    amara_cole: { label: "Dr Amara Cole, senior analyst", kind: "person", type: "circumstantial", role: "suspect" },
    tomas_iddon: { label: "Tomas Iddon, exonerated 2025", kind: "person", type: "circumstantial", role: "suspect" },
    nils_brandt: { label: "Nils Brandt, operations director", kind: "person", type: "circumstantial", role: "suspect" },
    cold_store: { label: "Scene: Cold Store 2", kind: "scene", type: "hard", role: "scene" },
    override_fob: { label: "Cold-store override fob", kind: "weapon", type: "hard", role: "weapon" },
    door_log_2047: { label: "Door log, 20:47, A. Cole", kind: "record", type: "hard", role: "opportunity", supports: ["timeline", "means"], links: ["amara_cole", "cold_store", "override_fob"] },
    fob_audit: { label: "Fob audit, single override 20:47", kind: "record", type: "hard", role: "opportunity", supports: ["timeline", "means"], links: ["amara_cole", "override_fob"] },
    iddon_file: { label: "R v IDDON 2022, fibre report", kind: "document", type: "hard", role: "support", supports: ["means"], links: ["amara_cole", "tomas_iddon"] },
    ccrc_draft: { label: "Achebe's draft findings", kind: "document", type: "hard", role: "support", supports: ["means"], links: ["amara_cole"] },
    coat_fibres: { label: "Victim's coat fibres, rack 4", kind: "forensic", type: "hard", role: "support", supports: ["physical"], links: ["cold_store", "amara_cole"] },
    early_recovery: { label: "Sample logged 21:10, rack 4", kind: "record", type: "hard", role: "support", supports: ["timeline"], links: ["amara_cole"] },
    regulator_audit: { label: "Failed regulator audit, Ardwick", kind: "document", type: "circumstantial", role: "support", herring: true, supports: ["means"], links: ["nils_brandt"] },
    iddon_visitor_log: { label: "T. Iddon signed in 19:55", kind: "record", type: "circumstantial", role: "opportunity", herring: true, supports: ["timeline"], links: ["tomas_iddon"] },
    brandt_severance: { label: "Brandt severance, £400k trigger", kind: "document", type: "circumstantial", role: "support", herring: true, supports: ["means"], links: ["nils_brandt"] }
  },

  weights: { hard: 1.0, circumstantial: 0.55, hearsay: 0.2 },

  slots: [
    { id: "means", label: "MEANS", desc: "SUSPECT → WEAPON", from: "suspect", to: "weapon" },
    { id: "timeline", label: "OPPORTUNITY", desc: "SUSPECT → OPPORTUNITY", from: "suspect", to: "opportunity" },
    { id: "physical", label: "PHYSICAL LINK", desc: "WEAPON → SCENE", from: "weapon", to: "scene" }
  ],

  slotHints: {
    means: "you have nothing tying your suspect to the weapon",
    timeline: "you have nothing putting your suspect there at the time",
    physical: "you have nothing tying the weapon to the scene"
  },
  epHints: {
    1: "The first hour on the scene was never fully worked",
    2: "The digital trail was never followed to the end",
    3: "The suspects were never pressed on it"
  },

  objectives: {
    1: [
      { label: "ESTABLISH THE KEY WITNESSES", facts: ["amara_cole", "tomas_iddon", "nils_brandt"], desc: "Find who had access to the facility" },
      { label: "LOCK TIME OF DEATH", facts: ["time_of_death"], desc: "Establish the window" },
      { label: "MAP THE SCENE", facts: ["cold_store"], desc: "Document the location" }
    ],
    2: [
      { label: "IDENTIFY THE AUDIT TRAIL", facts: ["fob_audit"], desc: "Trace credential usage" },
      { label: "MAP THE ACCESS OVERRIDE", facts: ["door_log_2047"], desc: "Establish movement" },
      { label: "RECOVER THE SAMPLES", facts: ["iddon_file"], desc: "Examine CCRC records" }
    ],
    3: [
      { label: "CALIBRATE EVERY WITNESS", kind: "calibrated", desc: "Two baseline readings each" },
      { label: "ESTABLISH CONTACT", kind: "contact", desc: "Build rapport before charging" },
      { label: "BREAK A CLAIM", kind: "concede", desc: "Force a retraction under pressure" },
      { label: "RUN THE THREE STRINGS", kind: "strings", desc: "Link suspect, weapon, scene" },
      { label: "SUBMIT THE FILE", kind: "locked", desc: "Charge the suspect before morning" }
    ]
  },

  eps: [
    {
      n: 1, title: "Twenty-Two Fifteen", npcs: ["reyes", "whitlock"],
      brief: "Southwark. A woman is dead in a freezer inside a forensic laboratory. The temperature makes the timeline a guess.",
      cliff: "Three people were inside that building. One of them called it in.",
      lock: null
    },
    {
      n: 2, title: "R v IDDON", npcs: ["lin", "boyd"],
      brief: "The victim worked for the Criminal Cases Review Commission. She came to Ardwick to look for a mistake, and she found it.",
      cliff: "Somebody came back at ten to nine and did not sign for it.",
      lock: "Available once the technicians and the victim's history are both established."
    },
    {
      n: 3, title: "A Clean Reading", npcs: ["cole", "iddon", "brandt"],
      brief: "A man wrongly convicted. A director covering his tracks. An analyst with a perfect record. Bring them in.",
      cliff: null,
      lock: "Available once the access logs are secured."
    }
  ],

  npcs: {
    reyes: {
      id: "reyes", name: "DC Dana Reyes", role: "Detective Constable", initials: "DR", ep: 1,
      baseline: 0.2, style: "dry",
      refusal: "Not until you have something on that board that makes it my business, sir.",
      deflect: [
        [["I only know what we recovered.", 0.14], [" Try me on the scene.", 0.12]],
        [["Still not on my sheet.", 0.14], [" You could try me on the deceased, or on the names in the building.", 0.13]],
        [["Sir. The time of death. The cause. The names of the three people who were here.", 0.16], [" I have them if you want them.", 0.14]]
      ],
      topics: [
        { id: "tod", recap: "the time of death", cause: "professional boredom", k: ["time of death", "when did she die", "time of death", "what time", "when exactly", "time window", "tod", "estimated time", "when was she killed", "what time", "pathologist", "time", "when", "temperature", "cold", "thermostat", "room temperature", "time window", "exact time", "time of death", "died", "tod"],
          r: [["Pathologist says the cold store ruins the standard algorithm.", 0.12], [" Based on core temp and the cooling curve, he is giving us twenty-fifty.", 0.14], [" Give or take twenty minutes.", 0.15]], rev: ["time_of_death"] },
        { id: "cod", recap: "the cause of death", cause: "professional boredom", k: ["cause of death", "how did she die", "how was she killed", "what killed her", "what killed", "killed her", "cause", "marks", "wounds", "the cause", "method of murder", "cause of death", "how did she die", "how was she killed", "what killed her", "what killed", "killed her", "weapon", "cause", "wounds", "hypothermia", "frozen"],
          r: [["Hypothermia. The door sealed behind her.", 0.16], [" But she did not fight it. Blunt force trauma to the occipital bone. She was out before it got cold.", 0.24]], rev: ["cause_of_death", "override_fob"] },
        { id: "scene", recap: "the state of the room", cause: "professional boredom", k: ["scene", "the room", "cold store", "freezer", "where was she found", "the body", "struggle", "tidy", "the scene", "crime scene", "where exactly"],
          r: [["Cold Store 2. Minus twenty degrees.", 0.13], [" The door is magnetically sealed and takes an override fob to lock from the outside.", 0.18], [" The fob is missing.", 0.3]], rev: ["cold_store"] },
        { id: "who", recap: "who was in the building", cause: "professional boredom", k: ["who was in the building", "who else", "anyone else", "signed in", "ledger", "staff", "how many people", "building", "present", "witnesses", "names"],
          r: [["Three names on the premises.", 0.16], [" Amara Cole. Senior analyst.", 0.15], [" Nils Brandt. Operations director.", 0.12], [" And a visitor. Tomas Iddon.", 0.14]], rev: ["amara_cole", "nils_brandt", "tomas_iddon"] },
        { id: "victim", recap: "the victim herself", cause: "professional boredom", k: ["victim", "rosalind", "achebe", "who was she", "about her", "background", "enemies", "motive", "the deceased", "the victim", "who was she"],
          r: [["Rosalind Achebe. Forty-seven. Worked for the CCRC.", 0.13], [" Criminal Cases Review Commission. She was here auditing an old conviction.", 0.2]], rev: [] }
      ]
    },

    whitlock: {
      id: "whitlock", name: "Sana Whitlock", role: "Night Technician", initials: "SW", ep: 1,
      baseline: 0.52, style: "panicked",
      refusal: "I don't know, I swear. I just want to go home.",
      deflect: [
        [["I can't follow what you're asking me. I just found her.", 0.5]],
        [["I don't know. Please, ask me about the door. I know about the door.", 0.55]],
        [["I just check the logs and run the overnight cycles. That's all I do.", 0.52]]
      ],
      topics: [
        { id: "found", recap: "finding the body", cause: "fear of being blamed", k: ["found", "body", "find her", "when did you find", "discover"],
          r: [["Twenty-two fifteen. The alarm was going on the thermostat.", 0.6], [" I opened it and she was just lying there by rack four.", 0.65]], rev: [] },
        { id: "fob", recap: "the override fob", cause: "fear of being blamed", k: ["fob", "override", "lock", "key", "how did it lock", "locked"],
          r: [["You need a master fob to seal it from the outside without the timer. Nobody uses it.", 0.55], [" I didn't touch it. It wasn't me.", 0.6]], rev: ["override_fob"] },
        { id: "saw", recap: "who she saw", cause: "fear of being blamed", k: ["see anyone", "who did you see", "saw", "notice", "people"],
          r: [["Nobody. I was in the sequencing lab all evening. It's soundproofed.", 0.5]], rev: [] }
      ]
    },

    lin: {
      id: "lin", name: "Theo Lin", role: "Systems Contractor", initials: "TL", ep: 2,
      baseline: 0.24, style: "snarky",
      refusal: "I don't work for the Met anymore. Give me a parameter.",
      deflect: [
        [["That is not a parameter.", 0.2]],
        [["Still not a parameter.", 0.2], [" Try doors, fobs, or audits. I like those.", 0.22]]
      ],
      topics: [
        { id: "door", recap: "the door log", cause: "enjoying himself", twice: true, k: ["door log", "log", "door", "who went in", "who locked it", "access", "swipe", "cold store door"],
          stub: [["I have the door logs. They are very interesting.", 0.2], [" Do you want to ask a specific question?", 0.22]],
          r: [["Cold store 2. Twenty-forty-seven.", 0.2], [" The door sealed. The credential used was A. Cole.", 0.28]], rev: ["door_log_2047"] },
        { id: "fob", recap: "the fob audit", cause: "enjoying himself", twice: true, k: ["fob", "override", "fob audit", "audit", "master fob", "who has the fob"],
          stub: [["I checked the audit.", 0.18], [" Do you want to know what it said?", 0.22]],
          r: [["One override command all night.", 0.2], [" Twenty-forty-seven. Exactly matching Cole's credential.", 0.24]], rev: ["fob_audit"] },
        { id: "regulator", recap: "the regulator audit", cause: "enjoying himself", k: ["regulator", "audit", "brandt", "accreditation", "operations", "failed"],
          r: [["I pulled the server backups on Brandt.", 0.2], [" He's been deliberately failing the internal audits. Triggers a severance clause if the lab loses accreditation.", 0.24]], rev: ["regulator_audit", "brandt_severance"] },
        { id: "visitor", recap: "the visitor log", cause: "enjoying himself", k: ["visitor", "iddon", "signed in", "when did he arrive", "tomas"],
          r: [["Tomas Iddon. Signed the front desk at nineteen-fifty-five.", 0.2], [" Achebe signed him in.", 0.24]], rev: ["iddon_visitor_log"] },
        { id: "varga", recap: "the Varga case", cause: "enjoying himself", k: ["varga", "meridian", "old case", "last time", "how are you"],
          r: [["I left Meridian. Contracting pays double and I don't have to wear a lanyard.", 0.2], [" How is the lie detector?", 0.24]], rev: [] }
      ]
    },

    boyd: {
      id: "boyd", name: "Fenella Boyd", role: "CCRC Colleague", initials: "FB", ep: 2,
      baseline: 0.3, style: "professional",
      refusal: "I don't have that information. Rosalind was handling it.",
      deflect: [
        [["I can only tell you what was in her draft findings.", 0.3]],
        [["I can only tell you about the Iddon file.", 0.3]]
      ],
      topics: [
        { id: "iddon", recap: "the Iddon case", cause: "professional duty", k: ["iddon", "r v iddon", "file", "case", "exonerated", "tomas iddon"],
          r: [["R v Iddon, 2022. He served three years for murder.", 0.3], [" Rosalind proved the conviction was unsafe. He was released last month.", 0.35]], rev: ["iddon_file"] },
        { id: "draft", recap: "the draft findings", cause: "professional duty", k: ["draft", "findings", "report", "achebe", "what did she find", "review", "mistake"],
          r: [["Her draft findings were brutal.", 0.32], [" The fibre analysis was overstated. The analyst wrote 'matches' instead of 'is consistent with'.", 0.35], [" The analyst was Dr. Amara Cole.", 0.4]], rev: ["ccrc_draft"] }
      ]
    },

    cole: {
      id: "cole", name: "Dr Amara Cole", role: "Senior analyst", initials: "AC", ep: 3, suspect: true,
      baseline: 0.16, style: "literal",
      refusal: "That is outside what I can state.",
      calib: [
        [["Senior analyst. You already have that on file, I imagine.", 0.14]],
        [["Tuesday. Yes.", 0.12]]
      ],
      deflect: [
        [["I cannot answer that as put.", 0.16]],
        [["I cannot answer that as put. You may ask me about my movements, or my work.", 0.15]],
        [["Inspector. Ask me about the evening.", 0.18]]
      ],
      claims: {
        departure_1930: {
          topic: "loc", tension: 0.72, breaks: ["door_log_2047", "fob_audit"],
          base: [["I left at half seven. I always leave at half seven.", 0.16], [" I went home.", 0.16]],
          strain: [["The logs can be mistaken. I was not there.", 0.6]],
          concede: [["...Fine.", 0.72], [" I was in the building. I came back to check a reference.", 0.7]]
        },
        iddon_case: {
          topic: "iddon", tension: 0.93, breaks: ["iddon_file", "ccrc_draft"],
          base: [["My report said what the fibres supported. The court did the rest.", 0.2], [" I stand by my analysis.", 0.25]],
          strain: [["I did not lie. I expedited a conclusion.", 0.85]],
          concede: [["It was a mistake. One mistake in sixteen years.", 0.93], [" He went to prison. I know. It shames me every day.", 0.93], [" But I did not kill Rosalind Achebe over it.", 0.9]]
        },
        recovery_2110: {
          topic: "recovery", tension: 0.88, breaks: ["early_recovery", "coat_fibres"],
          base: [["I recovered the sample when I attended, as anyone would.", 0.16], [" It was standard procedure.", 0.16]],
          strain: [["I logged the sample when I found it.", 0.75]],
          concede: [["...I logged rack four at ten past nine.", 0.88], [" Nobody had been to rack four. I know that because I had been to rack four.", 0.88], [" There. That is the sentence you wanted and I have been holding it since Tuesday.", 0.85]]
        }
      },
      presents: {
        early_recovery: { r: [["I logged it.", 0.7], [" I logged it when I found it.", 0.75]], cause: "clinical precision" },
        coat_fibres: { r: [["They were on the rack.", 0.2]], cause: "clinical precision" }
      },
      topics: [
        { id: "loc", claim: "departure_1930", recap: "where she was", cause: "clinical precision", k: ["where were you", "alibi", "leave", "left", "time", "movements", "half seven"], r: [] },
        { id: "iddon", claim: "iddon_case", recap: "the Iddon case", cause: "genuine shame", k: ["iddon", "tomas", "file", "case", "mistake", "prison", "draft", "findings", "ccrc"], r: [] },
        { id: "recovery", claim: "recovery_2110", recap: "the fibre recovery", cause: "clinical precision", k: ["recovery", "fibres", "coat", "rack 4", "sample", "logged", "21:10"], r: [] },
        { id: "varga", recap: "the Varga case", cause: "clinical precision", k: ["varga", "meridian", "cable", "last time", "how are you"],
          r: [["I remember the cable. A clean ligature. No usable prints.", 0.16], [" I hope you are well, Inspector.", 0.14]] }
      ],
      broken: [["Yes.", 0.16], [" That is correct.", 0.16]]
    },

    iddon: {
      id: "iddon", name: "Tomas Iddon", role: "Exonerated, 39", initials: "TI", ep: 3, suspect: true,
      baseline: 0.61, style: "hostility",
      secret: { desc: "he was outside the cold store and heard voices", triggers: ["corridor", "hear", "heard", "voices", "outside", "cold store", "argue"], mag: 0.94, cause: "fear of not being believed" },
      refusal: "I've got nothing to say to a cop.",
      calib: [
        [["You know exactly who I am.", 0.65]],
        [["It's Thursday. Like you don't know.", 0.68]]
      ],
      deflect: [
        [["What's that supposed to mean?", 0.65]],
        [["Ask a straight question.", 0.65]],
        [["Look at this machine. You think this proves anything?", 0.7]]
      ],
      presents: {
        iddon_visitor_log: { r: [["Yeah, I signed in. I had a meeting.", 0.7], [" Compensation claim. Not that I'll ever see it.", 0.75]], cause: "anger" }
      },
      topics: [
        { id: "loc", recap: "where he was", cause: "anger", k: ["where were you", "alibi", "time", "movements"],
          r: [["In the waiting room.", 0.65], [" For two hours.", 0.7]] },
        { id: "achebe", recap: "Achebe", cause: "anger", k: ["achebe", "rosalind", "victim", "meeting"],
          r: [["She was supposed to help me.", 0.7], [" She was the only one who actually looked at the file.", 0.75]] },
        { id: "cole", recap: "Cole", cause: "pure rage", k: ["cole", "amara", "analyst", "fibres"],
          r: [["She put me away. Three years.", 0.9], [" You think I wouldn't want her dead? I do.", 0.94], [" But I didn't touch Rosalind.", 0.9]] },
        { id: "police", recap: "the police", cause: "anger", k: ["police", "cops", "you", "machine", "veritas"],
          r: [["You lot don't care about the truth.", 0.8], [" You just want a name to write down.", 0.85]] }
      ]
    },

    brandt: {
      id: "brandt", name: "Nils Brandt", role: "Operations Director", initials: "NB", ep: 3, suspect: true,
      baseline: 0.34, style: "over_explaining",
      secret: { desc: "he was running down the accreditation for a severance payout", triggers: ["severance", "accreditation", "audit", "regulator", "fail", "money", "fraud"], mag: 0.81, cause: "fraud coverup" },
      refusal: "I'm sure I don't know what you mean.",
      calib: [
        [["Operations Director. As if you didn't know that already.", 0.35]],
        [["Thursday, yes.", 0.34]]
      ],
      deflect: [
        [["I'm just trying to run a facility here.", 0.38]],
        [["You have to understand the pressure we are under.", 0.4]],
        [["Is this really relevant to a tragic accident?", 0.42]]
      ],
      presents: {
        regulator_audit: { r: [["It's a tough regulatory environment.", 0.6], [" Everyone struggles.", 0.65]], cause: "defensiveness" },
        brandt_severance: { r: [["That's a standard executive clause.", 0.7], [" It has nothing to do with this.", 0.75]], cause: "defensiveness" }
      },
      topics: [
        { id: "loc", recap: "where he was", cause: "defensiveness", k: ["where were you", "alibi", "time", "movements"],
          r: [["In my office. Working on the quarterly reports.", 0.4], [" Until the alarm went off.", 0.45]] },
        { id: "achebe", recap: "Achebe", cause: "defensiveness", k: ["achebe", "rosalind", "victim"],
          r: [["A tragedy. Simply a tragedy.", 0.4], [" She was very thorough. Very demanding.", 0.45]] },
        { id: "fob", recap: "the override fob", cause: "defensiveness", k: ["fob", "override", "master"],
          r: [["There are strict protocols for the master fobs.", 0.45], [" I don't micromanage them.", 0.5]] }
      ]
    }
  },

  counsel: {
    tiers: [
      { n: 0, name: "A. PRYCE", rep: "DUTY SOLICITOR", mult: 1.0, sup: 1.0, grounds: ["relevance", "badgering"],
        arrive: "Duty solicitor. I have had four hours sleep and a vending machine dinner. Carry on, Inspector." },
      { n: 1, name: "V. SARR", rep: "COMPETENT", mult: 1.4, sup: 0.75, grounds: ["relevance", "badgering", "leading", "speculation"],
        arrive: "Retained counsel. I have read your file on the way over. It is thin in one interesting place." },
      { n: 2, name: "V. SARR KC", rep: "FORMIDABLE", mult: 2.0, sup: 0.45, grounds: ["relevance", "badgering", "leading", "speculation", "assumes", "asked"],
        arrive: "King's Counsel. My client will answer proper questions all night. He will not answer the other sort at all." }
    ],
    teach: "A word, Inspector, as we shall be here some time. Put a document in front of my client and I cannot object on relevance, nor on facts not in evidence. Wave your suspicions about and I shall object all evening.",
    lines: {
      relevance: "Objection. I cannot see what my client's taste in public houses has to do with a dead woman in a freezer.",
      relevancePaper: "Objection. My client has answered that. If you have something on paper, show it.",
      badgering: "Objection — badgering. My client is a witness, Inspector, not a coconut at a fair.",
      leading: "Objection. The Inspector has put the answer into the question and left my client to sign it.",
      speculation: "Objection. You are inviting my client to imagine. Charge his imagination, if you like.",
      assumes: "Objection. That fact is not in evidence. It is not even in the building.",
      asked: "Objection. Asked, answered, and asked again, in case it improved."
    },
    names: { relevance: "RELEVANCE", badgering: "BADGERING THE WITNESS", leading: "LEADING", speculation: "SPECULATION", assumes: "ASSUMES FACTS NOT IN EVIDENCE", asked: "ASKED AND ANSWERED" },
    allow: "I'll allow it, briefly.",
    capped: "I have made my objections and they are on the record. Ask what you like now, Inspector — I shall save the rest of it for a judge.",
    pressureModel: {
      weights: {
        evidence: 25, reveal: 30, contra: 30, claimBreak: 35, aggression: 20, relevant: 22, social: 3, deflected: 6
      },
      arrive: 90, floor: 5, ceiling: 14, notice: 50
    }
  },

  hostile: ["liar", "lying", "lie", "killed", "murderer", "admit it", "admit", "you did it", "confess", "scum", "bloody", "damn", "shut up", "guilty", "coward", "monster", "filth", "obviously you"],
  leadingPhrases: ["you were", "isn't it true", "isnt it true", "so you admit", "didn't you", "didnt you", "you did", "we both know"],
  speculationPhrases: ["do you think", "why would", "what do you suppose", "imagine", "could it be", "perhaps you"],

  motives: [
    { npc: "cole", ev: "amara_cole", name: "Amara Cole", role: "Senior analyst",
      line: "Achebe found the mistake that put an innocent man in prison. Cole's sixteen-year unblemished record was going to be destroyed.",
      strength: "strong", real: true, reveals: ["iddon_file", "ccrc_draft", "door_log_2047", "early_recovery"] },
    { npc: "iddon", ev: "tomas_iddon", name: "Tomas Iddon", role: "Exonerated",
      line: "Three years in prison for a crime he didn't commit. He was angry, unstable, and in the building.",
      strength: "strong", real: false, reveals: ["iddon_visitor_log"] },
    { npc: "brandt", ev: "nils_brandt", name: "Nils Brandt", role: "Operations Director",
      line: "He was deliberately failing audits for a £400k payout. Achebe's review would have exposed the fraud.",
      strength: "plausible", real: false, reveals: ["regulator_audit", "brandt_severance"] }
  ],
  motiveLead: "Three suspects. Two innocent men carrying enormous stress, and one killer who felt none. The instrument on the table scored none of this. It scored sweat.",

  thesis: "A polygraph measures arousal, not deception. It cannot distinguish guilt from shame, fear, or anger. This is why polygraph evidence is inadmissible in most courts. You watched a confident machine. It was never measuring what you thought it was."
});

(function (D) {
  D.review = "VERITAS PILOT PROGRAM — CASE REVIEW 0447";

  D.backstory = [
    { kicker: "THE SCENE", vis: "drift", stamp: "ARDWICK FORENSIC SERVICES — 22:15",
      lines: ["A technician opens Cold Store 2 because the thermostat alarm is ringing.",
              "Rosalind Achebe has been dead since 20:50."] },
    { kicker: "THE VICTIM", vis: "plan",
      lines: ["Achebe worked for the Criminal Cases Review Commission.",
              "She was auditing an old case. She found a mistake that put an innocent man in prison.",
              "The man she freed was in the building.",
              "So was the analyst who made the mistake."] },
    { kicker: "THE PRESSURE", vis: "grid",
      lines: ["Your last case was a disaster. The instrument's reliability is being questioned.",
              "The department needs a clean reading."] },
    { kicker: "THE INSTRUMENT", vis: "wave",
      lines: ["It reads vocal stress, hesitation, and physiological arousal in real time.",
              "In your last case, it pointed at the most stressed person in the room.",
              "Tonight, the killer is the calmest."] },
    { kicker: "THE JOB", vis: "three", stamp: "THREE EPISODES.",
      lines: ["Establish the timeline.", "Follow the digital trail.", "Break the one who is lying — and name them."],
      cta: "BEGIN INVESTIGATION" }
  ];

  D.briefs = {
    1: {
      objective: "The body is frozen. The timeline is a guess. Find out what happened before the ice settled.",
      meet: [["DC Dana Reyes", "Promoted. Still exact, still will not speculate."],
             ["Sana Whitlock", "Night technician. Frightened and defensive."]],
      mech: ["INTERROGATION", "Type any question in your own words. They answer what they are asked, and nothing they are not."],
      leave: ["The time of death", "The cause of death", "The three names in the building"]
    },
    2: {
      objective: "The door magnetically sealed at twenty-forty-seven. Find out who used the fob.",
      meet: [["Theo Lin", "Now a contractor. Enjoys having access he shouldn't."],
             ["Fenella Boyd", "CCRC Colleague. Protective of her team's work."]],
      mech: ["THE EVIDENCE BOARD", "Records you collect become physical evidence. Present them to a witness to challenge what they've told you."],
      leave: ["The door access log", "The Iddon case file"]
    },
    3: {
      objective: "A man wrongly convicted. A director covering fraud. An analyst with a perfect record. One of them is lying.",
      meet: [["Dr Amara Cole", "Senior analyst. Clinical, precise, and completely calm."],
             ["Tomas Iddon", "Exonerated. Furious and volatile."],
             ["Nils Brandt", "Operations Director. Sweating over a spreadsheet."]],
      mech: ["VERITAS + COUNSEL", "The machine reads arousal, not honesty. A professional witness will not spike on a lie. They will only spike on shame."],
      leave: ["A suspect who concedes their claim", "Three strings run on the board", "A name for the Crown"]
    }
  };
})(window.FP_SEASONS.s2);
window.dispatchEvent(new Event("fp-data-ready"));
