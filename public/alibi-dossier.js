/* GENERATED — do not edit. Rebuild with `npm run dossier`.
   Source: characters/*.json, via the whitelists in scripts/build-dossier.mjs.

   This is the entire surface of the character bibles that reaches a browser.
   The bibles themselves are never served: they contain conceals, motive.truth
   and the solution. FP_DOSSIER is prose written by hand to be read by the
   player. FP_BEHAVIOUR is the handful of numbers the scripted dialogue needs to
   tell the seven of them apart. Nothing here is derived from any other field. */

window.FP_DOSSIER = {
  "cole": {
    "photo_initials": "AC",
    "title": "Forensic Analyst, Crown-instructed",
    "age": 44,
    "known_from_start": "External examiner, sixteen years in fibre and trace transfer. Called to Meridian at 23:40. Not police staff.",
    "unlocks": [
      {
        "id": "cole_ligature",
        "requires": "fact:cable_forensics",
        "text": "The ligature is a 41cm category-six patch cable taken from rack three, two metres from the body. The braid pattern matches the impression on the neck. She states there is no reasonable second candidate."
      },
      {
        "id": "cole_prints",
        "requires": "topic:prints",
        "text": "No usable prints. A braided sheath holds a friction ridge for about four seconds, and she will not be pushed past that."
      },
      {
        "id": "cole_badge",
        "requires": "fact:garage_log_2138",
        "text": "It was Cole who pulled the basement garage reader: one swipe in at 21:38, and no swipe out."
      },
      {
        "id": "cole_phone",
        "requires": "fact:phone_log",
        "text": "She recovered the deceased's handset. One outgoing call after eight o'clock: 20:52, four minutes and eleven seconds."
      },
      {
        "id": "cole_expenses",
        "requires": "fact:expense_anomaly",
        "text": "She produced the expense irregularities unprompted, and said out loud, on the record, that they were theft and not homicide."
      },
      {
        "id": "cole_motive",
        "requires": "topic:tod",
        "text": "None available. Crown-instructed, external to Meridian, and her first contact with anybody in this case was a cable in an evidence bag."
      }
    ]
  },
  "danny": {
    "photo_initials": "DO",
    "title": "Night Security Officer, agency-contracted",
    "age": 27,
    "known_from_start": "Two years on the Meridian night desk, nine until seven, four nights on and three off. Employed by the agency rather than by the building.",
    "unlocks": [
      {
        "id": "danny_hours",
        "requires": "topic:rounds",
        "text": "Nine at night to seven in the morning. Two night buses each way, an hour and ten each. He is behind on a part-time building services course."
      },
      {
        "id": "danny_door",
        "requires": "topic:door",
        "text": "The basement door was propped when he came on and propped when the police arrived. It gets propped because the aircon has been out since June."
      },
      {
        "id": "danny_sighting",
        "requires": "topic:saw",
        "text": "He saw Mr Hale going toward the lift, late on. He will not put a clock on it and will not be pushed to."
      },
      {
        "id": "danny_mother",
        "requires": "topic:why",
        "text": "Lives with his mother, Grace, eleven minutes' walk from the flat he grew up in. Her heart condition makes the nights the hours she should not be alone."
      },
      {
        "id": "danny_gap",
        "requires": "fact:patrol_gap",
        "text": "There is no patrol entry at all between 20:45 and 23:00. Two years on that desk and never once late before tonight."
      },
      {
        "id": "danny_motive",
        "requires": "topic:where",
        "text": "He asked twice for a daytime shift. The deceased refused him twice — the second time inside the hour, with no reason given — and never learnt his name in two years."
      }
    ]
  },
  "hale": {
    "photo_initials": "MH",
    "title": "Junior Partner, Meridian Data Group",
    "age": 34,
    "known_from_start": "Junior partner at Meridian Data Group. Signed the ground-floor ledger at nine o'clock and has been in the building since.",
    "unlocks": [
      {
        "id": "hale_tenure",
        "requires": "topic:firm",
        "text": "Eleven years at Meridian, from a nine-person brokerage in a rented office off Old Street. Made partner this quarter."
      },
      {
        "id": "hale_card",
        "requires": "topic:badge",
        "text": "His access card is his own and lives in his wallet. He has never reported it lost, mislaid, or lent."
      },
      {
        "id": "hale_contact",
        "requires": "fact:phone_log",
        "text": "The deceased telephoned him at 20:52 on the evening of the death. Four minutes and eleven seconds."
      },
      {
        "id": "hale_garage",
        "requires": "fact:garage_log_2138",
        "text": "His credentials opened the basement garage at 21:38. One swipe in. No swipe out."
      },
      {
        "id": "hale_camera",
        "requires": "fact:cctv_still_2141",
        "text": "A man walks to the lift lobby at 21:37 by the lobby camera's clock, and does not walk back."
      },
      {
        "id": "hale_motive",
        "requires": "fact:board_minutes",
        "text": "The buyout would have paid him a fraction of what four years of rooms with the blinds down had promised him as junior partner. The board minutes are annotated in the deceased's own hand: 'not while I am breathing.' Eleven years, and a mortgage priced against a number one man could change in an afternoon."
      }
    ]
  },
  "lin": {
    "photo_initials": "TL",
    "title": "CCTV Technician, Building Systems",
    "age": 31,
    "known_from_start": "Runs the building's cameras and door systems from the second floor. Four years at Meridian. On shift the whole evening.",
    "unlocks": [
      {
        "id": "lin_monitors",
        "requires": "topic:blind",
        "text": "Nineteen monitors, and he can list the building's blind spots from memory — including the one room that has no camera in it at all."
      },
      {
        "id": "lin_garage",
        "requires": "fact:cctv_still_2141",
        "text": "Camera four, 21:41: a grey saloon in the garage, nose out, driver door open, and a man between it and the lift lobby with his back to the lens."
      },
      {
        "id": "lin_plate",
        "requires": "fact:plate_number",
        "text": "Partial plate KX19 TRB, leased to a company that leases to Meridian. He had it ready before anybody asked him for it."
      },
      {
        "id": "lin_front",
        "requires": "topic:front",
        "text": "The front doors log every open, sixty times a day, including the wind. He states there was nothing between 20:15 and the response units at 23:14."
      },
      {
        "id": "lin_gap",
        "requires": "fact:patrol_gap",
        "text": "It was Lin who produced the hole in the night security log — 20:45 to 23:00 — and he did not enjoy producing it as much as he pretended to."
      },
      {
        "id": "lin_motive",
        "requires": "topic:security",
        "text": "He applied twice to transfer to the security team. The deceased blocked him both times personally, and called him 'not serious' where it would get back to him. He has the run of every camera, every door log and every blind spot in the building, and he keeps a record of everything."
      }
    ]
  },
  "nadia": {
    "photo_initials": "NO",
    "title": "Cleaner, Halcyon Facilities (contracted to Meridian)",
    "age": 52,
    "known_from_start": "Cleans the Meridian building four nights a week, six until eleven. Eleven years on the contract. She found the body at 23:10.",
    "unlocks": [
      {
        "id": "nadia_tenure",
        "requires": "topic:herself",
        "text": "Thirty-three years in London, eleven of them in this building. She knows which floors leave their lights on and which doors stick."
      },
      {
        "id": "nadia_doors",
        "requires": "fact:nadia_statement",
        "text": "She heard the front doors go at half past nine and looked up and saw a long coat going through them. She is certain of the time because of the bins."
      },
      {
        "id": "nadia_faces",
        "requires": "topic:names",
        "text": "She recognised all three of the people in the building after nine and can name them without hesitating."
      },
      {
        "id": "nadia_lift",
        "requires": "topic:basement",
        "text": "She heard the lift shaft go down twice after nine, which she says it does not usually do."
      },
      {
        "id": "nadia_widow",
        "requires": "topic:victim",
        "text": "Widowed in 2019. Of everybody in the building, the deceased was the one man who never returned a good evening."
      },
      {
        "id": "nadia_motive",
        "requires": "fact:board_minutes",
        "text": "The board papers carry a proposal to move the cleaning contract to a cheaper outfit. Eleven years, four nights a week, and no guarantee the incoming firm would have taken her on. She heard it discussed through a door she was mopping outside."
      }
    ]
  },
  "priya": {
    "photo_initials": "PR",
    "title": "Finance Lead, Meridian Data Group",
    "age": 41,
    "known_from_start": "Eight years at Meridian, financial controller and then finance lead. Chartered accountant. Working late on the ninth floor on the night of the death.",
    "unlocks": [
      {
        "id": "priya_hours",
        "requires": "topic:money",
        "text": "Eleven-hour days. At her desk at eight and rarely out before seven, and on the nights Singapore needs her she is on a recorded line until ten."
      },
      {
        "id": "priya_call",
        "requires": "topic:loc",
        "text": "A recorded line is a document, and she said so before anybody thought to ask her for it."
      },
      {
        "id": "priya_lift",
        "requires": "topic:lift",
        "text": "She heard the lift go down twice after nine, which after eight that building does not do. She has told two officers and says neither wrote it down."
      },
      {
        "id": "priya_varga",
        "requires": "topic:rel",
        "text": "She declines to perform grief and says so outright. 'He was rude to everybody equally. There was something almost fair about it.'"
      },
      {
        "id": "priya_leicester",
        "requires": "topic:self",
        "text": "Eldest of four, from Leicester. There is a private care arrangement there that only her salary sustains, and nobody in her family has been told what it costs."
      },
      {
        "id": "priya_motive",
        "requires": "fact:expense_anomaly",
        "text": "Eighteen months of irregular expense claims authorised under her own name. The deceased had begun asking finance questions two weeks before he died, with the wrong kind of specificity. Exposure meant prosecution, her licence to practise, and the arrangement in Leicester."
      }
    ]
  },
  "reyes": {
    "photo_initials": "DR",
    "title": "Police Constable, Metropolitan Police",
    "age": 26,
    "known_from_start": "Uniformed constable, three years' service. First officer through the door at Meridian Data Group tonight. She holds the scene log.",
    "unlocks": [
      {
        "id": "reyes_log",
        "requires": "topic:scene",
        "text": "Her scene log runs from 23:14 and accounts for every person in and out of the building since. Complete and legible; the forensic examiner has said so in a corridor, in passing."
      },
      {
        "id": "reyes_pathology",
        "requires": "fact:time_of_death",
        "text": "It was Reyes who put the pathologist's window on the file: 21:40, give or take twenty-five minutes, because the room was eleven degrees."
      },
      {
        "id": "reyes_ligature",
        "requires": "fact:cause_of_death",
        "text": "She logged the cable still under the collar and recorded the time it was found without touching it."
      },
      {
        "id": "reyes_ledger",
        "requires": "topic:who",
        "text": "She has the ground-floor ledger. Three signatures after nine o'clock and none signed out."
      },
      {
        "id": "reyes_ambition",
        "requires": "topic:victim",
        "text": "Two years of a criminology degree at Greenwich, unfinished for money. Three years in uniform, eleven times first through a door. She has not submitted a CID application and will not say why."
      },
      {
        "id": "reyes_motive",
        "requires": "topic:forensics",
        "text": "None available to her. She was not in the building until the call came in at 23:10, and the document that proves it is one she wrote herself."
      }
    ]
  }
};

window.FP_BEHAVIOUR = {
  "cole": {
    "trust_start": 0.8,
    "trust_sensitivity": 0.5,
    "openness": 0.4
  },
  "danny": {
    "trust_start": 0.4,
    "trust_sensitivity": 1.3,
    "openness": 0.25
  },
  "hale": {
    "trust_start": 0.15,
    "trust_sensitivity": 1,
    "openness": 0.55
  },
  "lin": {
    "trust_start": 0.35,
    "trust_sensitivity": 0.8,
    "openness": 0.6,
    "institutional_triggers": [
      "camera",
      "cameras",
      "patrol",
      "budget",
      "security budget",
      "maintenance",
      "the buyout",
      "outsourcing",
      "negligence",
      "meridian failed",
      "cut corners"
    ],
    "institutional_deflect": [
      "That is a question for the department that buys the kit, not the one that watches it.",
      "I maintain what I am given. What I am given is a line item somebody else signed off.",
      "Sixteen working out of nineteen is not a scandal, it is a procurement cycle. Take it up with procurement.",
      "You are describing every building in this postcode, Inspector, and most of them have not had a death in them.",
      "I have filed a ticket on every one of those. Four on the same camera. The tickets are the job — the fixing is not mine.",
      "Meridian is not a bad building. It is an ordinary one that somebody has died in, and those are not the same thing."
    ]
  },
  "nadia": {
    "trust_start": 0.55,
    "trust_sensitivity": 1.4,
    "openness": 0.85
  },
  "priya": {
    "trust_start": 0.3,
    "trust_sensitivity": 0.9,
    "openness": 0.3
  },
  "reyes": {
    "trust_start": 0.85,
    "trust_sensitivity": 0.6,
    "openness": 0.5
  }
};

window.dispatchEvent(new Event("fp-dossier-ready"));
