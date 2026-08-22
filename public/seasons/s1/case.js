/* FALSE POSITIVE — case data. All dialogue, topics, evidence and counsel behaviour.
   Segments are [text, tension 0..1]. Nothing here calls out to a network. */
window.FP_SEASONS = window.FP_SEASONS || {};
window.FP_SEASONS.s1 = {
  id: "s1",
  number: 1,
  title: "The Black Box Murders",
  caseMeta: {
    no: "CASE No. 7741-M",
    title: "THE BLACK BOX MURDERS",
    victim: "ELIAS VARGA, 54",
    where: "MERIDIAN DATA GROUP, BASEMENT SERVER ROOM",
    found: "23:10",
    killed: "21:40",
    force: "METROPOLITAN POLICE · SERIOUS CRIME"
  },

  truth: {
    killer: "marcus_hale",
    weapon: "rack_cable",
    scene: "server_room",
    opportunity: ["garage_log_2138", "cctv_still_2141"]
  },

  ev: {
    time_of_death: { label: "Time of death, 21:40", kind: "fact", type: "hard", role: "opportunity", supports: ["timeline"], links: ["marcus_hale", "priya_raman", "danny_okonkwo"] },
    cause_of_death: { label: "Cause: ligature strangulation", kind: "fact", type: "hard", role: "support", supports: ["means", "physical"], links: ["rack_cable", "server_room"] },
    marcus_hale: { label: "Marcus Hale, junior partner", kind: "person", type: "circumstantial", role: "suspect" },
    priya_raman: { label: "Priya Raman, finance lead", kind: "person", type: "circumstantial", role: "suspect" },
    danny_okonkwo: { label: "Danny Okonkwo, night security", kind: "person", type: "circumstantial", role: "suspect" },
    server_room: { label: "Scene: basement server room", kind: "scene", type: "hard", role: "scene" },
    rack_cable: { label: "Server rack cable, ligature", kind: "weapon", type: "hard", role: "weapon" },
    cctv_still_2141: { label: "CCTV still, garage, 21:41", kind: "record", type: "hard", role: "opportunity", supports: ["timeline"], links: ["marcus_hale"] },
    garage_log_2138: { label: "Badge swipe log, 21:38, M. Hale", kind: "record", type: "hard", role: "opportunity", supports: ["timeline"], links: ["marcus_hale", "server_room"] },
    cable_forensics: { label: "Cable, no usable prints", kind: "forensic", type: "hard", role: "support", supports: ["means", "physical"], links: ["rack_cable", "server_room", "marcus_hale"] },
    phone_log: { label: "Call log, victim to Hale, 20:52", kind: "record", type: "hard", role: "support", supports: ["means"], links: ["marcus_hale"] },
    plate_number: { label: "Partial plate, KX19 TRB", kind: "fact", type: "hard", role: "opportunity", supports: ["timeline"], links: ["marcus_hale"] },
    board_minutes: { label: "Board minutes, buyout dispute", kind: "document", type: "circumstantial", role: "support", supports: ["means"], links: ["marcus_hale"] },
    nadia_statement: { label: "Witness statement, N. Osei", kind: "statement", type: "hearsay", role: "opportunity", supports: ["timeline"], links: ["marcus_hale", "priya_raman", "danny_okonkwo"] },
    expense_anomaly: { label: "Expense flags, P. Raman", kind: "document", type: "circumstantial", role: "opportunity", herring: true, supports: ["means", "timeline"], links: ["priya_raman"] },
    patrol_gap: { label: "Patrol log gap, 20:45–23:00", kind: "record", type: "circumstantial", role: "opportunity", herring: true, supports: ["timeline"], links: ["danny_okonkwo"] }
  },

  weights: { hard: 1.0, circumstantial: 0.55, hearsay: 0.2 },

  slots: [
    { id: "means", label: "MEANS", desc: "SUSPECT → WEAPON", from: "suspect", to: "weapon" },
    { id: "timeline", label: "OPPORTUNITY", desc: "SUSPECT → OPPORTUNITY", from: "suspect", to: "opportunity" },
    { id: "physical", label: "PHYSICAL LINK", desc: "WEAPON → SCENE", from: "weapon", to: "scene" }
  ],

  // Shown on the accusation board when a slot cannot be filled with anything the
  // player collected. Names the episode and the kind of source, never the fact or
  // the witness — enough to send them back, not enough to solve it for them. The
  // episode number is worked out from what is actually missing, not hardcoded.
  slotHints: {
    means: "you have nothing tying your suspect to the weapon",
    timeline: "you have nothing putting your suspect there at the time",
    physical: "you have nothing tying the weapon to the scene"
  },
  // The second half of the card is keyed to the episode the missing material is
  // actually in, so the redirect and the sentence never disagree.
  epHints: {
    1: "The first hour on the scene was never fully worked",
    2: "Forensics had more to say",
    3: "The suspects were never pressed on it"
  },

  eps: [
    {
      n: 1, title: "The Golden Hour", npcs: ["reyes", "nadia"],
      brief: "The building is sealed, the body is cold, and the first hour is the only honest one you will get.",
      need: ["time_of_death", "cause_of_death", "marcus_hale", "priya_raman", "danny_okonkwo"],
      cliff: "Three people left that building. One of them is lying about how.",
      lock: null
    },
    {
      n: 2, title: "The Paper Trail", npcs: ["lin", "cole"],
      brief: "Paper does not panic and paper does not flatter you. It also does not volunteer.",
      need: ["plate_number", "garage_log_2138"],
      cliff: "The front doors never opened. Someone went down instead.",
      lock: "Available once the pathologist and the witness are both on your board."
    },
    {
      n: 3, title: "The Box", npcs: ["hale", "priya", "danny"],
      brief: "Three chairs, one lie, and a machine that cannot tell shame from murder.",
      need: [],
      cliff: null,
      lock: "Available once forensics confirm the vehicle."
    }
  ],

  npcs: {
    reyes: {
      id: "reyes", name: "PC Dana Reyes", role: "Beat constable, first attending", initials: "DR", ep: 1,
      baseline: 0.2, style: "dry",
      refusal: "Not until you have something on that board that makes it my business, Inspector.",
      deflect: [
        [["I only know what is in my notebook.", 0.14], [" Try me on something that is in it.", 0.12]],
        [["Still not in the notebook.", 0.14], [" You could try me on the deceased, or on the state of the room.", 0.13]],
        [["Inspector. The time of death. The cause. Who signed the ledger after nine.", 0.16], [" Those are the three things I have and the three things you have not asked for.", 0.14]]
      ],
      topics: [
        { id: "tod", recap: "the time of death", cause: "professional boredom", k: ["time of death", "when did he die", "time of death", "what time", "when exactly", "time window", "tod", "estimated time", "when was he killed", "what time", "pathologist", "time", "when", "temperature", "cold", "thermostat", "room temperature", "time window", "exact time", "time of death", "died", "tod"],
          r: [["Pathologist has had him since eleven.", 0.12], [" The window is half nine to ten.", 0.14], [" If you want a figure for the file: twenty-one forty.", 0.15]], rev: ["time_of_death"] },
        { id: "cod", recap: "the cause of death", cause: "professional boredom", k: ["cause of death", "how did he die", "how was he killed", "what killed him", "what killed", "killed him", "strangled", "ligature", "murder weapon", "cause", "throat", "marks", "wounds", "the cause", "method of murder", "strangulation", "cause of death", "how did he die", "how was he killed", "what killed him", "what killed", "killed him", "strangled", "ligature", "murder weapon", "cause", "throat", "marks", "wounds"],
          r: [["Ligature. Not another mark on him worth the ink.", 0.16], [" There was a cable off the server rack still sitting under his collar when we came in.", 0.24]], rev: ["cause_of_death", "rack_cable"] },
        { id: "scene", recap: "the state of the room", cause: "professional boredom", k: ["scene", "the room", "server room", "basement", "where was he found", "the body", "struggle", "tidy", "the scene", "crime scene", "where exactly", "server room condition", "server room", "basement", "where was he found", "the body", "struggle", "tidy"],
          r: [["Basement. Server room, rack three, face to the floor.", 0.13], [" Cold as a chapel down there, which is why the pathologist will not give me better than half an hour either side.", 0.18], [" No struggle to speak of. Whoever it was, he let them stand behind him.", 0.3]], rev: ["server_room"] },
        { id: "who", recap: "who was in the building", cause: "professional boredom", k: ["who was in the building", "who else", "anyone else", "signed in", "ledger", "staff", "how many people", "building", "present", "witnesses"],
          r: [["Three signed the ledger after nine and none of them signed out before we sealed it.", 0.16], [" I do not have the names in front of me. The cleaner does. She recognised all three of them.", 0.15], [" Osei. Nadia Osei. She is in the van drinking my tea.", 0.12]], rev: [] },
        { id: "victim", recap: "the victim himself", cause: "professional boredom", k: ["victim", "elias", "varga", "who was he", "managing partner", "meridian", "about him", "background", "enemies", "motive", "the deceased", "mr varga", "the victim", "who was he", "managing partner", "meridian", "about him", "background", "enemies", "motive"],
          r: [["Elias Varga. Fifty-four. Managing partner, for whatever that is worth to him now.", 0.13], [" Half that building is on record disagreeing with him about a buyout.", 0.2], [" The board minutes are in the case file. I have put them on your board, since you will only ask.", 0.14]], rev: ["board_minutes"] },
        { id: "next", recap: "what she would do next", cause: "professional boredom", k: ["what should i do", "where do i start", "advice", "help", "suggest", "what next", "your opinion"],
          r: [["Above my pay grade, Inspector.", 0.15], [" But the lab has the cable and the second floor has the cameras, and neither will talk to a constable.", 0.16]], rev: [] },
        { id: "forensics", recap: "the forensic position", cause: "professional boredom", k: ["forensics", "lab", "prints", "fingerprints", "dna", "trace", "gloves", "clean", "wiped", "forensic evidence", "usable prints", "finger print", "evidence", "cctv", "camera", "footage", "technician"],
          r: [["Cable has gone to Dr Cole. She will tell you the truth and nothing whatever beside it.", 0.14], [" Cameras are Lin, second floor. He enjoys being asked twice.", 0.13]], rev: [] }
      ]
    },

    nadia: {
      id: "nadia", name: "Nadia Osei", role: "Cleaner, eyewitness", initials: "NO", ep: 1,
      baseline: 0.42, style: "panicked",
      refusal: "I could not say. I really could not, not without getting somebody in trouble.",
      deflect: [
        [["I am sorry — I am not being difficult, I simply cannot follow what you are asking me. Ask me about the doors and I shall not stumble.", 0.4]],
        [["I could not say, I could not, I am sorry.", 0.42], [" Ask me about the doors. Ask me about the doors, I know about the doors.", 0.5]],
        [["Inspector, listen. I saw somebody go out the front at half nine, and I know the three faces that were in that building.", 0.48], [" Those are my two facts and I am holding onto them.", 0.44]]
      ],
      topics: [
        { id: "saw", recap: "what she saw at the front doors", cause: "eleven years of certainty about a lobby", k: ["what did you see", "see anything", "saw", "witness", "front doors", "the doors", "leave", "left", "who went out", "someone"],
          r: [["Somebody went out the front. Half nine. Twenty-one thirty, if you are writing it down.", 0.5], [" I heard the doors go and I looked up and there was a coat going through them. A long coat.", 0.62], [" I have cleaned that lobby eleven years, Inspector. I know those doors like I know my own gate.", 0.44]], rev: ["nadia_statement"] },
        { id: "names", recap: "the three faces she recognised", cause: "eleven years of certainty about a lobby", k: ["who did you see", "names", "recognise", "recognised", "three people", "who was there", "which people", "faces", "staff", "who exactly", "identify them", "who were they", "names", "recognise", "recognised", "three people", "who was there", "which people", "faces", "staff"],
          r: [["Mr Hale came through about nine. He always says good evening, he is very good like that.", 0.3], [" Miss Raman was on the ninth. I could hear her through the door, on the telephone, cross with somebody abroad.", 0.28], [" And Danny — Mr Okonkwo — he was on the desk. Though he was not on it, if you follow me.", 0.34]], rev: ["marcus_hale", "priya_raman", "danny_okonkwo"] },
        { id: "timing", recap: "how sure she is of the time", cause: "eleven years of certainty about a lobby", k: ["how sure", "certain", "sure about the time", "could you be wrong", "clock", "how do you know the time", "mistaken", "half nine"],
          r: [["The bins go out at half nine. They have gone out at half nine since before you had that coat.", 0.55], [" So it was half nine. I am not confused, I am only upset, and those are different things.", 0.66]], rev: [] },
        { id: "herself", recap: "her own movements", cause: "a fear of being blamed", k: ["where were you", "your shift", "yourself", "what were you doing", "your movements", "your floor"],
          r: [["Fourth landing, then the lobby, then the fourth again because somebody had been at the carpet with a chair.", 0.4], [" I never went down. I do not go down after eight.", 0.5]], rev: [] },
        { id: "basement", recap: "the lift and the basement", cause: "a fear of being blamed", k: ["basement", "lift", "downstairs", "server", "stairs", "did anyone go down", "elevator"],
          r: [["I do not go down there after eight. The lift makes a noise like it is thinking about it.", 0.36], [" It went down twice, though. After nine. I heard the shaft.", 0.3]], rev: [] },
        { id: "victim", recap: "what she thought of Mr Varga", cause: "a fear of being blamed", k: ["varga", "elias", "the deceased", "mr varga", "him", "victim", "know him"],
          r: [["He worked late and he never once said good evening. That is not a crime, is it.", 0.34], [" He was in a temper on Tuesday. Shouting in the glass room with the blinds down.", 0.3]], rev: [] }
      ]
    },

    lin: {
      id: "lin", name: "Theo Lin", role: "CCTV technician", initials: "TL", ep: 2,
      baseline: 0.24, style: "snarky",
      refusal: "Come back when you know what you are looking for and I will find it in nine seconds.",
      deflect: [
        [["That is not a question, that is a mood.", 0.2]],
        [["Still not a question.", 0.2], [" I have cameras, plates, and a lobby that logs every time the front doors so much as sigh. Pick one.", 0.22]],
        [["Right. The garage still. The partial plate. The front doors. Those are the three things on my desk.", 0.24], [" Ask me about the front doors. Honestly. Ask me about the front doors.", 0.26]]
      ],
      topics: [
        { id: "garage", recap: "the garage still", cause: "enjoying himself", twice: true, k: ["garage", "still", "image", "photograph", "garage camera", "car", "vehicle", "basement camera", "footage"],
          stub: [["There is a garage camera. There is footage on it.", 0.2], [" Was there a question in there, or are we just establishing the building exists?", 0.22]],
          r: [["Twenty-one forty-one. Grey saloon, nose out, driver door standing open.", 0.2], [" And a man between it and the lift lobby with his back to me, which is either bad luck or very good practice.", 0.28]], rev: ["cctv_still_2141"] },
        { id: "plate", recap: "the partial plate", cause: "enjoying himself", twice: true, k: ["plate", "number plate", "registration", "reg", "licence", "kx19", "partial plate", "the car", "licence plate", "license plate", "the plate number", "what was the plate", "read the plate", "plate on the car", "car registration", "registration", "reg", "licence", "kx19", "partial plate", "the car"],
          stub: [["Partially.", 0.18], [" Which is my favourite word, because it means I cannot be wrong.", 0.22]],
          r: [["KX19 TRB.", 0.2], [" Four characters I would swear to and three I would not. Registered to a leasing company that leases to Meridian.", 0.24]], rev: ["plate_number"] },
        { id: "front", recap: "the front doors", cause: "enjoying himself", k: ["front doors", "lobby", "entrance", "main doors", "front", "21:30", "half nine", "who left", "exit"],
          r: [["The front doors log every open. Every single one, sixty times a day, including the wind.", 0.2], [" Nothing between twenty fifteen and your response units at twenty-three fourteen.", 0.24], [" Nothing at half nine. Whoever told you otherwise was being sincere.", 0.28]], rev: [] },
        { id: "lift", recap: "the lift lobby", cause: "enjoying himself", req: ["cctv_still_2141"], k: ["lift", "elevator", "who went down", "lift lobby", "shaft", "stairs"],
          r: [["Lobby camera has somebody walking at the lift at twenty-one thirty-seven and not walking back.", 0.22], [" The lift log itself belongs to building management, who answer the telephone on Tuesdays.", 0.2]], rev: [] },
        { id: "blind", recap: "the blind spots", cause: "enjoying himself", k: ["blind spot", "coverage", "cameras", "how many cameras", "server room camera", "no camera", "gaps"],
          r: [["Basement corridor is covered. The server room is not — data protection, apparently.", 0.22], [" The irony is filed with everything else.", 0.2]], rev: [] },
        { id: "security", recap: "the security desk", cause: "enjoying himself", k: ["security", "guard", "danny", "okonkwo", "patrol", "rounds", "danny", "okonkwo", "security", "guard", "where was he", "doing his job", "patrols", "security logs", "patrol route", "security rounds", "monitors", "night desk"],
          r: [["Okonkwo logs his rounds on the same system I do.", 0.2], [" There is a hole in it. Twenty forty-five to twenty-three hundred. Nothing logged, nothing walked.", 0.26], [" Make of that what you like. Everyone does.", 0.22]], rev: ["patrol_gap"] }
      ]
    },

    cole: {
      id: "cole", name: "Dr Amara Cole", role: "Forensic analyst", initials: "AC", ep: 2,
      baseline: 0.18, style: "literal",
      refusal: "That is outside what I can state. Bring me the finding and I will confirm it.",
      deflect: [
        [["I cannot answer that as put.", 0.16]],
        [["I cannot answer that as put.", 0.16], [" You may ask me about the ligature, the prints, the access logs or the handset.", 0.15]],
        [["Inspector. The handset. Nobody ever asks about the handset, and it is the only thing in this room with an opinion.", 0.18]]
      ],
      topics: [
        { id: "weapon", recap: "the ligature", cause: "clinical precision", k: ["cable", "weapon", "ligature", "murder weapon", "what killed him", "strangled", "rack", "how was he killed"],
          r: [["Category six patch cable. Forty-one centimetres. Taken from rack three, two metres from the body.", 0.16], [" The braid pattern matches the impression on the neck. There is no reasonable second candidate.", 0.18]], rev: ["cable_forensics", "rack_cable"] },
        { id: "prints", recap: "the prints", cause: "clinical precision", req: ["cause_of_death"], k: ["prints", "fingerprints", "dna", "trace", "forensics", "touch", "gloves", "who handled it"],
          r: [["None usable.", 0.16], [" The sheath is braided. It holds a friction ridge for approximately four seconds and then it does not.", 0.18], [" I will not speculate about gloves. You may.", 0.2]], rev: ["cable_forensics"] },
        { id: "badge", recap: "the access logs", cause: "clinical precision", k: ["badge", "swipe", "access", "logs", "door log", "entry", "garage log", "credentials", "who came in", "card"],
          r: [["Basement garage reader. Twenty-one thirty-eight.", 0.18], [" Credentials belonging to Marcus Hale. One swipe in, no corresponding swipe out.", 0.22]], rev: ["garage_log_2138"] },
        { id: "phone", recap: "the victim's handset", cause: "clinical precision", k: ["phone", "call", "calls", "mobile", "handset", "telephone", "contact", "last contact", "records", "messages"],
          r: [["The handset shows one outgoing call after twenty hundred.", 0.18], [" Twenty fifty-two. Four minutes eleven. A number registered to Marcus Hale.", 0.22]], rev: ["phone_log"] },
        { id: "docs", recap: "the papers on the desk", cause: "clinical precision", k: ["documents", "desk", "papers", "minutes", "buyout", "board", "motive", "office", "files"],
          r: [["Recovered from the desk: board minutes, three sets, annotated in the deceased hand.", 0.18], [" The annotation on the buyout resolution reads, and I quote, not while I am breathing.", 0.24]], rev: ["board_minutes"] },
        { id: "finance", recap: "the finance flags", cause: "clinical precision", k: ["finance", "finances", "expenses", "money", "finance", "theft", "stealing", "priya", "raman", "irregular", "claims", "expense claims", "money stolen", "financial anomaly", "audit", "accounts", "raman", "fraud", "receipts", "irregular", "anything odd"],
          r: [["Unrelated to the ligature, but you will want it on the board and I would rather you had it from me.", 0.18], [" Eighteen months of irregular expense claims authorised under P. Raman. Small sums, consistently.", 0.2], [" It is theft. It is not homicide. Those are different files.", 0.18]], rev: ["expense_anomaly"] },
        { id: "tod", recap: "the pathology window", cause: "clinical precision", k: ["time of death", "pathology", "when did he die", "temperature", "window", "when"],
          r: [["Twenty-one forty, plus or minus twenty-five minutes.", 0.16], [" The room was eleven degrees. That is the whole reason you get a window at all.", 0.16]], rev: ["time_of_death"] }
      ]
    },

    hale: {
      id: "hale", name: "Marcus Hale", role: "Junior partner, 34", initials: "MH", ep: 3, suspect: true,
      baseline: 0.18, style: "over_explaining",
      refusal: "I would honestly rather my solicitor were here before I answered that one, if it is all the same to you.",
      calib: [
        [["Marcus Hale. H-A-L-E. Junior partner. Eleven years.", 0.16]],
        [["Tuesday. Yes. All day, I should think.", 0.14]]
      ],
      deflect: [
        [["Sorry — I want to be helpful, I do, I am just not certain what it is you want from me here, and I would hate to guess and have it written down.", 0.34]],
        [["Again, I am not being obstructive. Ask me about the evening. Ask me about the firm. I will talk about either until you are sick of me.", 0.36]],
        [["Look. You want to ask me where I was at twenty to ten. Everybody has wanted to ask me that since eleven o'clock. So ask.", 0.42]]
      ],
      claims: {
        location_2140: {
          topic: "loc", tension: 0.9, breaks: ["cctv_still_2141", "garage_log_2138"],
          base: [["The Copper Room. On Farringdon Lane. From nine, thereabouts.", 0.28], [" Until they put the lights up on us, which is half eleven on a Thursday.", 0.32], [" And before you ask, I paid cash, which I know sounds convenient, but the card machine was down and there was a queue and the whole evening was", 0.9], [" perfectly ordinary.", 0.26]],
          strain: [["Then your log is wrong. Logs are wrong constantly — I have filed tickets on that reader, ask facilities, ask anybody on the floor—", 0.86], [" I was at the Copper Room.", 0.9]],
          concede: [["...Fine.", 0.95], [" I went down to the garage. I went down for the presentation, it was on the back seat, and the lift was already sitting at basement.", 0.95], [" I was in the server room at twenty to ten. Yes. I was there.", 0.92]]
        },
        relationship: {
          topic: "rel", tension: 0.5, breaks: ["board_minutes"],
          base: [["Purely professional. We disagreed about strategy. Partners do.", 0.3], [" It was never personal. He was a difficult man to like and I did not take that personally either.", 0.44]],
          strain: [["Minutes are minutes. Somebody writes them and somebody else initials them.", 0.62], [" We disagreed. That is all that is.", 0.5]],
          concede: [["He was going to sell the firm out from under me and put my name on the announcement.", 0.9], [" So yes. I minded. Wildly. Is that the word you wanted?", 0.72]]
        },
        last_contact: {
          topic: "contact", tension: 0.6, breaks: ["phone_log"],
          base: [["Email. Three weeks ago, maybe more. Something about the quarterly.", 0.36], [" We were not exactly telephoning one another.", 0.6]],
          strain: [["Then it was a missed call, or he rang the office line, or — I do not memorise my telephone, Inspector.", 0.7]],
          concede: [["He rang me at ten to nine.", 0.9], [" He asked me to come in. He said he wanted it settled tonight, and he used that word. Settled.", 0.94]]
        }
      },
      presents: {
        patrol_gap: { r: [["Danny? God, no. Danny sleeps through fire drills.", 0.4], [" Which — I suppose that is not helpful to him, is it. Sorry, Danny.", 0.36]], cause: "an eagerness to hand you somebody else" },
        expense_anomaly: { r: [["Priya's expenses. Yes. Everyone knew. Elias knew.", 0.42], [" If you are asking whether it is worth killing over, I would say you have not seen the sums.", 0.5]], cause: "an eagerness to hand you somebody else" },
        nadia_statement: { r: [["The cleaner. Right. She sees me every night, she is very sweet.", 0.44], [" If she says I went out the front then I went out the front. Put her in the box, not me.", 0.72]], cause: "a witness who suits him" }
      },
      topics: [
        { id: "loc", claim: "location_2140", recap: "where he was at twenty to ten", cause: "the basement", k: ["where were you", "21:40", "twenty to ten", "nine forty", "alibi", "that night", "copper room", "pub", "evening", "your movements", "location", "whereabouts"], r: [] },
        { id: "rel", claim: "relationship", recap: "his relationship with Varga", cause: "the buyout", k: ["relationship", "get on", "argue", "argument", "dispute", "disagree", "buyout", "strategy", "how did you know him", "elias", "varga", "personal"], r: [] },
        { id: "contact", claim: "last_contact", recap: "when he last spoke to Varga", cause: "a four minute telephone call", k: ["last spoke", "last speak", "last contact", "when did you speak", "speak to him", "spoke to him", "email", "call", "phone", "telephone", "talk to him", "hear from him"], r: [] },
        { id: "cable", recap: "the server room", cause: "the basement", k: ["cable", "server room", "basement", "rack", "the room", "downstairs", "ligature", "do you go down there"],
          r: [["I have been in that room perhaps four times in eleven years and every time somebody made me sign for a key.", 0.62], [" It is not — nobody goes down there. It is racks and noise and that awful cold.", 0.74], [" Why would I be in the server room?", 0.68]] },
        { id: "who", recap: "who he thinks did it", cause: "an eagerness to hand you somebody else", k: ["who do you think", "who killed", "suspect", "any idea", "who would", "accuse", "somebody else"],
          r: [["I am not going to do your job badly for you.", 0.4], [" But the finance floor was lit at nine and Danny has not been awake on a night shift since March.", 0.44]], rev: [] },
        { id: "badge", recap: "his access card", cause: "the basement", k: ["badge", "pass", "card", "swipe", "credentials", "access", "your card", "lost"],
          r: [["In my wallet. It has always been in my wallet.", 0.8], [" People borrow them, of course. The whole floor borrows them. That is a known problem, ask facilities—", 0.86]] },
        { id: "firm", recap: "the state of the firm", cause: "the buyout", k: ["firm", "meridian", "company", "partners", "work", "job", "business", "money", "shares"],
          r: [["Eleven years. Two of them good.", 0.34], [" We are being circled, if you want the truth. Elias called it interest. It was not interest.", 0.5]] }
      ],
      broken: [["Yes.", 0.5], [" That is right.", 0.48]]
    },

    priya: {
      id: "priya", name: "Priya Raman", role: "Finance lead, 41", initials: "PR", ep: 3, suspect: true,
      baseline: 0.44, style: "counter_question",
      refusal: "Is that a question you are allowed to ask me without something in your hand? I do not think it is.",
      calib: [
        [["Priya Raman. Finance lead. Do you need my payroll number as well?", 0.42]],
        [["It is Thursday. Was that the test? Was that it?", 0.46]]
      ],
      secret: { desc: "eighteen months of falsified expense reports", triggers: ["money", "expenses", "expense", "accounts", "account", "finance", "audit", "receipts", "budget", "ninth floor", "9pm", "21:00", "nine o'clock", "claims", "spending"], mag: 0.96, cause: "expense fraud. UNRELATED TO THE HOMICIDE." },
      deflect: [
        [["Why are you asking me that? Genuinely — what does that get you?", 0.5]],
        [["Again: what does that get you? Ask me where I was. Ask me about the lift. I heard the lift.", 0.52]],
        [["Inspector, I have told two of your colleagues about the lift going down twice after nine and not one of you has written it down.", 0.54]]
      ],
      topics: [
        { id: "loc", recap: "where she was at twenty to ten", cause: "being naturally frightened of policemen", k: ["where were you", "21:40", "twenty to ten", "alibi", "that night", "evening", "your movements", "location", "whereabouts"],
          r: [["Ninth floor. On the telephone to Singapore from nine until nearly ten.", 0.5], [" It is a recorded line. Which I imagine is the only sentence I will say today that you actually like.", 0.56]] },
        { id: "money", recap: "the finance floor", cause: "expense fraud. UNRELATED TO THE HOMICIDE.", k: ["money", "expenses", "expense", "accounts", "finance", "audit", "receipts", "budget", "fraud", "figures", "books", "claims", "ninth floor"],
          r: [["Why does everybody want to talk about the accounts?", 0.94], [" There is a man dead in a basement and you have come up nine floors to ask me about receipts.", 0.96], [" Ask me about the murder. Ask me anything about the murder.", 0.92]] },
        { id: "rel", recap: "her relationship with Varga", cause: "being naturally frightened of policemen", k: ["relationship", "varga", "elias", "get on", "argue", "dispute", "know him", "personal", "how was he"],
          r: [["He was rude to everybody equally. There was something almost fair about it.", 0.46], [" We were not friends. I am not going to perform grief for you.", 0.52]] },
        { id: "lift", recap: "what the lift was doing after nine", cause: "being naturally frightened of policemen", k: ["lift", "hear", "heard", "anything unusual", "noise", "elevator", "who went down", "sounds", "notice"],
          r: [["The lift went down twice after nine.", 0.4], [" I noticed because it does not, usually. After eight that building is a stairwell with ambitions.", 0.42], [" Second time was around twenty to ten. I remember because Singapore was shouting.", 0.44]] },
        { id: "who", recap: "who she thinks did it", cause: "being naturally frightened of policemen", k: ["who do you think", "who killed", "suspect", "any idea", "who would", "accuse"],
          r: [["Am I supposed to name somebody? Is that how this works?", 0.58], [" Marcus was in a state last week. That is not an accusation, that is a description.", 0.5]] },
        { id: "self", recap: "why she is nervous", cause: "expense fraud. UNRELATED TO THE HOMICIDE.", k: ["nervous", "shaking", "why are you frightened", "calm down", "sweating", "you seem", "polygraph", "machine", "hiding"],
          r: [["Because there is a machine on the table and a man dead downstairs and a policeman watching my hands.", 0.9], [" Would you be steady? Would you honestly?", 0.94]] }
      ]
    },

    danny: {
      id: "danny", name: "Danny Okonkwo", role: "Night security, 27", initials: "DO", ep: 3, suspect: true,
      baseline: 0.38, style: "silence",
      secret: { desc: "he was asleep on shift from about nine and missed everything", triggers: ["rounds", "patrol", "21:00", "monitors", "where were you", "asleep", "sleep", "desk", "shift", "nine o'clock", "screens", "watching"], mag: 0.72, cause: "sleeping on shift. UNRELATED TO THE HOMICIDE." },
      calib: [
        [["Daniel Okonkwo.", 0.36]],
        [["...Thursday.", 0.38]]
      ],
      deflect: [
        [["...", 0.4], [" ...I could not tell you what you want from me there.", 0.42]],
        [["...", 0.4], [" Ask me about the door. The basement door. I will tell you about the door.", 0.46]],
        [["You are going to ask me about my rounds eventually.", 0.5], [" Everybody does. So ask me and let us be finished.", 0.48]]
      ],
      presents: {
        patrol_gap: { r: [["...", 0.7], [" I was asleep.", 0.9], [" From about nine. In the back office with the door shut. There. Sack me, that is fine, that is the least of it.", 0.66]], cause: "sleeping on shift. UNRELATED TO THE HOMICIDE." }
      },
      topics: [
        { id: "rounds", recap: "his rounds", cause: "sleeping on shift. UNRELATED TO THE HOMICIDE.", k: ["rounds", "patrol", "21:00", "monitors", "screens", "shift", "your job", "walk", "checks", "logged"],
          r: [["...Rounds.", 0.7], [" I did my rounds.", 0.9], [" Half nine and half eleven, like it says.", 0.68]] },
        { id: "where", recap: "where he was", cause: "sleeping on shift. UNRELATED TO THE HOMICIDE.", k: ["where were you", "twenty to ten", "21:40", "alibi", "location", "whereabouts", "at the time"],
          r: [["Front desk.", 0.7], [" ...Mostly the front desk.", 0.9]] },
        { id: "saw", recap: "who he saw going down", cause: "not wanting to be the one who says it", k: ["who did you see", "who went down", "saw", "notice", "visitors", "people", "lift"],
          r: [["Mr Hale. Going toward the lift.", 0.45], [" Late on. I could not tell you when, and I am not going to guess with that machine running.", 0.52]] },
        { id: "door", recap: "the basement door", cause: "not wanting to be the one who says it", k: ["door", "basement door", "server room door", "locked", "unlocked", "keys", "propped"],
          r: [["Basement door was propped. It gets propped when the aircon is out.", 0.44], [" It was propped when I came on and it was propped when your lot arrived.", 0.4]] },
        { id: "victim", recap: "the victim", cause: "not wanting to be the one who says it", k: ["varga", "elias", "victim", "know him", "the body", "found him", "deceased"],
          r: [["He never learnt my name in two years.", 0.42], [" I do not say that like it means anything. It just sits there.", 0.4]] },
        { id: "why", recap: "why he seems frightened", cause: "sleeping on shift. UNRELATED TO THE HOMICIDE.", k: ["nervous", "frightened", "why are you like this", "hiding", "guilty", "sweating", "shaking", "machine", "polygraph"],
          r: [["Because I have got a job and a mother and a machine saying I am a liar.", 0.72], [" And because I know what it looks like. I do know what it looks like.", 0.7]] }
      ]
    }
  },

  counsel: {
    tiers: [
      { n: 0, name: "A. PRYCE", rep: "DUTY SOLICITOR", mult: 1.0, sup: 1.0, grounds: ["relevance", "badgering"],
        arrive: "Duty solicitor. I have had four hours sleep and a vending machine dinner. Carry on, Mr Everest." },
      { n: 1, name: "V. SARR", rep: "COMPETENT", mult: 1.4, sup: 0.75, grounds: ["relevance", "badgering", "leading", "speculation"],
        arrive: "Vivian Sarr. I have read your file on the way over. It is thin in one interesting place." },
      { n: 2, name: "V. SARR KC", rep: "FORMIDABLE", mult: 2.0, sup: 0.45, grounds: ["relevance", "badgering", "leading", "speculation", "assumes", "asked"],
        arrive: "Vivian Sarr, King's Counsel. My client will answer proper questions all night. He will not answer the other sort at all." }
    ],
    teach: "A word, Inspector, as we shall be here some time. Put a document in front of my client and I cannot object on relevance, nor on facts not in evidence. Wave your suspicions about and I shall object all evening.",
    lines: {
      relevance: "Objection. I cannot see what my client's taste in public houses has to do with a dead man in a basement.",
      relevancePaper: "Objection. My client has answered that. If you have something on paper, show it.",
      badgering: "Objection — badgering. My client is a witness, Inspector, not a coconut at a fair.",
      leading: "Objection. The Inspector has put the answer into the question and left my client to sign it.",
      speculation: "Objection. You are inviting my client to imagine. Charge his imagination, if you like.",
      assumes: "Objection. That fact is not in evidence. It is not even in the building.",
      asked: "Objection. Asked, answered, and asked again, in case it improved."
    },
    names: { relevance: "RELEVANCE", badgering: "BADGERING THE WITNESS", leading: "LEADING", speculation: "SPECULATION", assumes: "ASSUMES FACTS NOT IN EVIDENCE", asked: "ASKED AND ANSWERED" },
    // Counsel waving a question through because the room has stopped moving. Two
    // sustained objections with no challenges left and the next question goes in
    // whatever its grounds — the interrogation must never be able to stall.
    allow: "I'll allow it, briefly.",
    // The objection budget is spent for this interrogation. Counsel says so, and
    // means it: nothing else fires until the player moves to another suspect.
    capped: "I have made my objections and they are on the record. Ask what you like now, Inspector — I shall save the rest of it for a judge.",
    // How the room decides counsel is worth calling. Every question adds; counsel
    // arrives the moment the total crosses `arrive`, never before `floor`
    // questions, always by `ceiling`. `notice` is the first warning state in the
    // left panel. Kept as data so the balance sim reads the same numbers the
    // game does.
    /* What summons counsel. Weighted so that a detective who is asking good
       questions gets a solicitor even with nothing on the board — the old
       numbers made documents the only thing that counted, and every player
       without them simply waited out the fourteen-question ceiling. */
    pressureModel: {
      weights: {
        evidence: 25,   // a document put in front of the subject
        reveal: 30,     // a question that turned up a new fact
        contra: 30,     // a contradiction caught (per contradiction)
        claimBreak: 35, // a break condition presented against a standing claim
        aggression: 20, // agg > 0.6
        relevant: 22,   // scaled by how relevant, from rel 0.25 upward
        social: 3,      // rapport, empathy, small talk, personal
        deflected: 6    // unmatched or deflected
      },
      arrive: 90, floor: 5, ceiling: 14, notice: 50
    }
  },

  hostile: ["liar", "lying", "lie", "killed", "murderer", "admit it", "admit", "you did it", "confess", "scum", "bloody", "damn", "shut up", "guilty", "coward", "monster", "filth", "obviously you"],
  leadingPhrases: ["you were", "isn't it true", "isnt it true", "so you admit", "didn't you", "didnt you", "you did", "we both know"],
  speculationPhrases: ["do you think", "why would", "what do you suppose", "imagine", "could it be", "perhaps you"],

  // The six people in the building's orbit and what each of them stood to lose.
  // The full character bibles live in characters/*.json at the repo root, out of
  // the served directory and reachable only from the function; this is the
  // runtime-facing summary the debrief reads. `real` is the only one that led to
  // a cable off rack three — everything else here is a true reason to want a man
  // gone that had nothing whatever to do with his death. `ev` links a suspect to
  // their pin on the accusation board; witnesses have none.
  motives: [
    { npc: "hale", ev: "marcus_hale", name: "Marcus Hale", role: "Junior partner",
      line: "The buyout would have made Varga rich and paid Hale, as junior partner, a fraction of four years of promises. The minutes are annotated in the dead man's hand: not while I am breathing.",
      strength: "strong", real: true, reveals: ["board_minutes", "phone_log", "garage_log_2138"] },
    { npc: "priya", ev: "priya_raman", name: "Priya Raman", role: "Finance lead",
      line: "Eighteen months of falsified expense claims in her own name, and Varga had started asking finance questions two weeks ago. Career, licence, prosecution, and a private care arrangement in Leicester that only her salary sustains.",
      strength: "strong", real: false, reveals: ["expense_anomaly"] },
    { npc: "danny", ev: "danny_okonkwo", name: "Danny Okonkwo", role: "Night security",
      line: "Varga personally overruled his request for a daytime shift twice, the second time inside an hour, while his mother's heart gives out at night eleven minutes' walk away.",
      strength: "plausible", real: false, reveals: ["patrol_gap"] },
    { npc: "nadia", ev: null, name: "Nadia Osei", role: "Cleaner",
      line: "Varga was pushing to move the cleaning contract to a cheaper outfit. Eleven years, four nights a week, and no guarantee the new firm would take her on.",
      strength: "weak", real: false, reveals: ["board_minutes"] },
    { npc: "lin", ev: null, name: "Theo Lin", role: "CCTV technician",
      line: "Varga blocked his transfer to the security team twice and called him not serious where it would get back to him. He has the run of every camera, every door log, and the one room with no camera in it.",
      strength: "weak", real: false, reveals: ["patrol_gap"] },
    { npc: "cole", ev: null, name: "Dr Amara Cole", role: "Forensic analyst, external",
      line: "None. Crown-instructed, external, and had never met Elias Varga. Her first contact with this case was a cable in an evidence bag at twenty-three forty.",
      strength: "none", real: false, reveals: [] }
  ],
  motiveLead: "Six people. Five reasons to want Elias Varga gone, every one of them true, and one person with no reason at all. The instrument on the table scored none of this. It scored sweat.",

  thesis: "A polygraph measures arousal, not deception. It cannot distinguish guilt from shame, fear, or anger. This is why polygraph evidence is inadmissible in most courts. You watched a confident machine. It was never measuring what you thought it was."
};
/* ---- Added layer: opening act, briefings, objectives, assists, nudges, hues ---- */
(function (D) {
  D.review = "VERITAS PILOT PROGRAM — CASE REVIEW 0447";

  D.backstory = [
    { kicker: "YOUR FIRST CASE WITH SERIOUS CRIME", vis: "drift", stamp: "MERIDIAN DATA GROUP, SUBLEVEL 2 — 23:10",
      lines: ["A cleaner opens the server room door because the air handling has been screaming for an hour.",
              "Elias Varga has been dead since 21:40."] },
    { kicker: "THE VICTIM", vis: "plan",
      lines: ["Varga built Meridian out of a rented office in nine years. Data brokerage.",
              "He knew what four million people bought, borrowed, and searched for.",
              "Last month he moved to sell the company.",
              "Three people stood to lose everything in that sale.",
              "All three were in the building when he died."] },
    { kicker: "YOU", vis: "grid",
      lines: ["You are a detective with the Metropolitan Homicide Division.",
              "You have seventy-two hours before Meridian's lawyers wall off every witness in the building.",
              "After that, this case belongs to a filing cabinet."] },
    { kicker: "THE INSTRUMENT", vis: "wave",
      lines: ["You are also the fourth detective cleared to use VERITAS.",
              "It reads vocal stress, hesitation, and physiological arousal in real time, and renders it as a waveform.",
              "The department calls it a decision-support instrument.",
              "Everyone else calls it a lie detector.",
              "This is its pilot deployment. Your case is being reviewed."] },
    { kicker: "THE JOB", vis: "three", stamp: "THREE EPISODES.",
      lines: ["Establish the timeline.", "Verify it against the record.", "Break the one who is lying — and name them."],
      cta: "BEGIN INVESTIGATION" }
  ];

  D.briefs = {
    1: {
      objective: "The body is still warm and the building is still sealed. Get the shape of the night before anybody has had time to agree on a story.",
      meet: [["PC Dana Reyes", "First attending. Bored, exact, will not speculate."],
             ["Nadia Osei", "Cleaner. Frightened of being blamed, certain about the doors."]],
      mech: ["INTERROGATION", "Type any question in your own words. They answer what they are asked, and nothing they are not."],
      leave: ["The time of death", "The cause of death", "The three names in the building"]
    },
    2: {
      objective: "Nadia Osei swears the front doors opened at 21:30. The building's own records disagree. Find out which is lying.",
      meet: [["Theo Lin", "CCTV technician. Doesn't volunteer anything."],
             ["Dr. Amara Cole", "Lab analyst. Answers exactly what you ask."]],
      mech: ["THE EVIDENCE BOARD", "Records you collect become physical evidence. Present them to a witness to challenge what they've told you."],
      leave: ["The partial plate from the garage camera", "The badge swipe log"]
    },
    3: {
      objective: "Three chairs and one lie. The record puts Marcus Hale in the basement at twenty to ten. He puts himself in a public house on Farringdon Lane.",
      meet: [["Marcus Hale", "Junior partner. Over-explains, then over-explains the explanation."],
             ["Priya Raman", "Finance lead. Answers questions with questions."],
             ["Danny Okonkwo", "Night security. Says as little as a man can say."]],
      mech: ["VERITAS + COUNSEL", "The machine reads arousal, not honesty — shame spikes exactly like guilt. Solicitors come when you start getting somewhere — press hard and they arrive early."],
      leave: ["A suspect who concedes their claim", "Three strings run on the board", "A locked accusation"]
    }
  };

  D.objectives = {
    1: [{ label: "Establish the time of death", facts: ["time_of_death"] },
        { label: "Establish the cause of death", facts: ["cause_of_death"] },
        { label: "Name the three in the building", facts: ["marcus_hale", "priya_raman", "danny_okonkwo"] }],
    2: [{ label: "The partial plate from the garage", facts: ["plate_number"] },
        { label: "The badge swipe log", facts: ["garage_log_2138"] }],
    3: [{ label: "Calibrate all three suspects", kind: "calibrated" },
        // Three questions each, and the two calibration controls count towards
        // them — calibration plus one real question opens the accusation.
        { label: "Three questions to each suspect", kind: "contact" },
        { label: "Run three strings on the board", kind: "strings" },
        { label: "Lock the accusation", kind: "locked" }]
  };

  var hue = { reyes: "#7f9fc4", nadia: "#c98f6a", lin: "#84b6a2", cole: "#9aa6cb", hale: "#c1121f", priya: "#d9a34b", danny: "#a58ac6" };
  var idle = {
    reyes: ["Inspector. I have a cordon to hold and you have not asked me about {t}."],
    nadia: ["Are we finished? Only — you never asked me about {t}, and I have been sitting here thinking about it."],
    lin: ["I can hear you thinking. Ask me about {t} and we can both go home."],
    cole: ["I have other samples waiting, Inspector. You have not asked about {t}."],
    hale: ["Are we done? You have not asked me about {t}. I assumed that was rather the point of all this."],
    priya: ["Is the silence the technique? Ask me about {t} and I will answer it."],
    danny: ["...You have not asked about {t}. I am not going to volunteer it."]
  };
  /* Authored question text. Used ONLY by the WHAT DO I DO NOW? assist panel —
     there is no suggested-question strip above the input any more, because a row
     of ready-made questions told the player which answers existed. */
  var suggests = {
    reyes: { tod: "What time did he die?", cod: "What killed him?", scene: "What state was the room in?", who: "Who was in the building after nine?", victim: "Who was Elias Varga?", forensics: "Who has the forensics?", next: "Where should I start?" },
    nadia: { names: "Who did you recognise that night?", saw: "What did you see at the front doors?", timing: "How sure are you about the time?", basement: "Did anyone go down to the basement?", herself: "Where were you working?", victim: "What was Mr Varga like?" },
    lin: { garage: "Show me the garage camera.", plate: "Do you have a number plate?", front: "Did the front doors open at 21:30?", lift: "Who walked to the lift?", security: "What about the security desk?", blind: "Where are your blind spots?" },
    cole: { badge: "Show me the access logs.", weapon: "What was the ligature?", prints: "Any prints on the cable?", phone: "Anything on his phone?", docs: "What was on his desk?", finance: "Anything odd in the finances?", tod: "What is your pathology window?" },
    hale: { loc: "Where were you at 21:40?", rel: "How did you know Varga?", contact: "When did you last speak to him?", cable: "Do you ever go down to the server room?", badge: "Where is your access card kept?", firm: "How is the firm doing?", who: "Who do you think killed him?" },
    priya: { loc: "Where were you at 21:40?", lift: "Did you hear anything unusual?", money: "Tell me about the finance floor.", rel: "How did you know Varga?", self: "Why are you so nervous?", who: "Who do you think did it?" },
    danny: { rounds: "Talk me through your rounds.", where: "Where were you at 21:40?", saw: "Who did you see going down?", door: "Was the basement door locked?", victim: "Did you know Varga?", why: "Why are you frightened?" }
  };
  Object.keys(D.npcs).forEach(function (k) {
    D.npcs[k].hue = hue[k];
    D.npcs[k].idle = idle[k];
    (D.npcs[k].topics || []).forEach(function (t) { t.suggest = (suggests[k] || {})[t.id] || null; });
  });

  D.calibSuggest = ["State your name for the record.", "Is today Tuesday?"];
  D.spareSuggest = ["Is there anything I have not asked you?", "Take me through it once more, from nine o'clock.", "Who else should I be talking to?"];
  /* ---- Fact signatures: registration by content, not by route ----
     A fact used to reach the board only if matchTopic() named the topic that
     declares it in `rev`. Every other route that says the same words out loud —
     a fuzzy rescue, a knowledge-lattice line, an intent bank, a rung of the
     deflection ladder, the model — said them and registered nothing, so the
     objective never ticked and the episode could not be completed.

     A signature is a string that only occurs in this fiction when the fact is
     genuinely being stated. `speakers` narrows it to the people who are actually
     in a position to state it; omit it and anybody counts. Matching is on a
     punctuation-stripped, space-padded copy of the line, so entries are matched
     at token boundaries and "kx19" will not fire inside a longer token.

     Two timestamps are prefixes of two others — twenty-one forty of twenty-one
     forty-one, twenty-one thirty of twenty-one thirty-eight — so those two are
     regexes with a negative lookahead rather than plain strings.

     THIS IS A NET, NOT A REPLACEMENT. Topic `rev` still fires first and still
     owns the authored beat. This only guarantees that a fact cannot be spoken
     aloud without being recorded. */
  D.factSignatures = [
    { id: "time_of_death",   speakers: ["reyes", "cole"],
      sig: [/\btwenty one forty\b(?! one)/, "21 40"] },
    { id: "cause_of_death",  speakers: ["reyes", "cole"],
      sig: ["ligature strangulation", "strangulation", "strangled", "under his collar", "impression on the neck"] },
    { id: "marcus_hale",     speakers: null,
      sig: ["marcus hale", "mr hale"] },
    { id: "priya_raman",     speakers: null,
      sig: ["priya raman", "miss raman", "p raman"] },
    { id: "danny_okonkwo",   speakers: null,
      sig: ["danny okonkwo", "mr okonkwo", "okonkwo", "danny"] },
    { id: "server_room",     speakers: ["reyes", "cole", "lin", "nadia"],
      sig: ["server room", "rack three"] },
    { id: "rack_cable",      speakers: ["reyes", "cole"],
      sig: ["patch cable", "category six", "cable off the server rack", "off the rack"] },
    { id: "cctv_still_2141", speakers: ["lin"],
      sig: ["twenty one forty one", "21 41", "grey saloon"] },
    { id: "garage_log_2138", speakers: ["reyes", "cole", "lin"],
      sig: ["twenty one thirty eight", "21 38"] },
    { id: "cable_forensics", speakers: ["cole"],
      sig: ["no usable prints", "none usable", "friction ridge", "braid pattern", "no reasonable second candidate"] },
    { id: "phone_log",       speakers: ["reyes", "cole"],
      sig: ["twenty fifty two", "20 52", "four minutes eleven"] },
    { id: "plate_number",    speakers: ["lin"],
      sig: ["kx19", "kx19 trb"] },
    { id: "board_minutes",   speakers: ["reyes", "cole"],
      sig: ["board minutes", "minutes three sets", "buyout resolution", "not while i am breathing"] },
    { id: "nadia_statement", speakers: ["nadia"],
      sig: [/\btwenty one thirty\b(?! eight)/, "21 30", "went out the front", "a long coat"] },
    { id: "expense_anomaly", speakers: ["cole"],
      sig: ["irregular expense claims", "eighteen months of irregular", "expense claims authorised"] },
    { id: "patrol_gap",      speakers: ["lin"],
      sig: ["twenty forty five to twenty three hundred", "nothing logged nothing walked", "patrol log gap", "20 45"] }
  ];

  D.keysHint = "ENTER SEND · B BOARD · D DOSSIER · ESC CLOSE · SPACE ADVANCE";
})(window.FP_SEASONS.s1);

window.dispatchEvent(new Event("fp-data-ready"));
