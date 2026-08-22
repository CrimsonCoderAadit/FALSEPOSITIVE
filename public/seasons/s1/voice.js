/* FALSE POSITIVE — voice layer.
   Hooks up web speech synthesis if available. Fakes it instantly if not.
   Does not handle game state, just noise. */

window.FP_SEASONS.s1.voice = (function () {

  var entities = {
    hale:        { label: "Marcus Hale",        k: ["hale", "marcus"] },
    priya:       { label: "Priya Raman",        k: ["priya", "raman"] },
    danny:       { label: "Danny Okonkwo",      k: ["danny", "okonkwo", "daniel"] },
    nadia:       { label: "Nadia Osei",         k: ["nadia", "osei", "the cleaner", "cleaner"] },
    lin:         { label: "Theo Lin",           k: ["theo", "lin", "the technician", "camera man"] },
    cole:        { label: "Dr Amara Cole",      k: ["amara", "cole", "the analyst", "the doctor"] },
    reyes:       { label: "PC Dana Reyes",      k: ["reyes", "the constable", "constable", "dana"] },
    varga:       { label: "Elias Varga",        k: ["varga", "elias", "the victim", "the deceased", "dead man", "the dead man"] },
    server_room: { label: "the server room",    k: ["server room", "the racks", "rack three", "server"] },
    garage:      { label: "the garage",         k: ["garage", "car park", "carpark"] },
    cable:       { label: "the cable",          k: ["cable", "ligature", "patch lead", "the wire", "the cord"] },
    meridian:    { label: "Meridian",           k: ["meridian", "the firm", "the company", "the business"] },
    buyout:      { label: "the buyout",         k: ["buyout", "buy out", "the sale", "selling", "acquisition", "takeover", "merger"] },
    cctv:        { label: "the CCTV system",    k: ["cctv", "cameras", "camera", "footage", "surveillance"] },
    night_shift: { label: "the night shift",    k: ["night shift", "nights", "after hours", "working late", "the night staff"] },
    floor14:     { label: "the 14th floor",     k: ["fourteenth floor", "14th floor", "fourteenth", "top floor", "partners floor"] },
    basement:    { label: "the basement",       k: ["basement", "downstairs", "lower level"] },
    police:      { label: "the police",         k: ["police", "the met", "your lot", "coppers", "the force", "the investigation"] },
    veritas:     { label: "VERITAS",            k: ["veritas", "the machine", "polygraph", "lie detector", "the box", "this thing"] },
    building:    { label: "the building",       k: ["the building", "this building", "the office", "the premises", "the lobby"] },
    money:       { label: "money",              k: ["money", "salary", "wages", "paid", "bonus", "rich", "poor", "afford"] },
    board:       { label: "the board",          k: ["the board", "board minutes", "the partners", "minutes", "partnership"] },
    lift:        { label: "the lift",           k: ["lift", "elevator", "the shaft"] },
    copper_room: { label: "the Copper Room",    k: ["copper room", "farringdon", "the pub", "public house", "the bar"] },
    badge:       { label: "the access cards",   k: ["badge", "access card", "swipe", "key card", "keycard", "pass", "credentials", "access log", "door log"] },
    phone:       { label: "the handset",        k: ["phone", "handset", "mobile", "telephone", "call log", "phone records"] }
  };

  var lattice = {
    reyes: {
      hale: "Junior partner. Signed in at nine and has been extremely helpful about it ever since.",
      priya: "Finance, ninth floor. She asked me twice whether she needed a solicitor, which is twice more than anybody else has.",
      danny: "Security. Twenty-seven, and frightened of his own logbook.",
      nadia: "The cleaner. She found him, she has held together better than most, and she is in my van drinking my tea.",
      lin: "Cameras, second floor. He will tell you what he has and enjoy the telling.",
      cole: "Dr Cole has the cable. She will give you the truth and nothing whatever beside it.",
      reyes: "Dana Reyes. Three years in uniform, first through that door tonight, and I have written down every minute of it.",
      varga: ["Elias Varga. Fifty-four. Face down at rack three and cold before we were called.", 0.16],
      server_room: "Eleven degrees, no camera, and a door that props itself open when the aircon goes.",
      garage: "Sealed since half eleven. The reader down there has been busier than anybody wants to admit.",
      cable: ["Category six, off the rack, still under his collar when we came in. It is with the lab.", 0.2],
      meridian: "Data brokerage. Nine years old and worth more than this station and everybody in it.",
      buyout: "Half that building is on record disagreeing about it. That is the file's word, not mine.",
      cctv: "Second floor holds it. I have not looked. It is not my footage to look at.",
      night_shift: "Three signed the ledger after nine. None of them signed out before we sealed it.",
      floor14: "The partners' floor. Glass rooms and blinds. He came down from it and did not go back up.",
      basement: "Where he is. Where the cable came from. Where nobody admits to having been.",
      police: "Two units, a cordon, and a pathologist who wants his dinner. That is the whole of it.",
      veritas: "I am told it is a decision-support instrument. I am told a great many things at briefings.",
      building: "Sealed at twenty-three fourteen. Nobody in or out since, whatever anybody tells you.",
      money: "Above my pay grade twice over, Inspector.",
      board: ["Board minutes were on his desk, annotated. They are on your board because you would only have asked.", 0.14, "board_minutes"],
      lift: "The shaft was heard going down twice after nine. That is hearsay until somebody logs it.",
      copper_room: "A public house on Farringdon Lane. If a man was in it, somebody in it will remember him.",
      badge: "Garage reader logged a swipe at twenty-one thirty-eight. Dr Cole has the printout, not me.",
      phone: "His handset went to the lab with the rest of it. One outgoing call after eight, I am told."
    },
    nadia: {
      hale: "Mr Hale always says good evening. He is very good like that, he really is.",
      priya: "Miss Raman works later than anybody. Door shut, voice up, cross with somebody abroad.",
      danny: "Danny is a lovely boy but that desk is empty half the night and everybody knows it.",
      nadia: "Eleven years I have cleaned that lobby. I have never once sat in a police van before tonight.",
      lin: "The camera man has never said two words to me. Not unkindly. Just never.",
      cole: "The lady with the case. She asked me to stand exactly where I had stood, and I did.",
      reyes: "The young constable has been very kind to me. She gave me her own tea.",
      varga: ["He worked late and he never once said good evening. That is not a crime, is it.", 0.4],
      server_room: ["The door was open and the noise was terrible. That is the only reason I went in. I would not have, otherwise.", 0.66],
      garage: "I do not go down to the cars. My sister says I should not and my sister is right.",
      cable: ["There was a wire. I am not going to talk about the wire.", 0.7],
      meridian: "They pay on the fifteenth and they have never once been late. That is all I know of them.",
      buyout: "Something was happening. People stopped talking when I came in with the trolley, and they never used to.",
      cctv: "There are cameras everywhere in that building and not one in the room where it happened. Somebody should write that down.",
      night_shift: "Six until eleven, four nights a week. It suits me. It suited me.",
      floor14: "I do the fourteenth first because it takes longest and I like to have it behind me.",
      basement: ["I do not go down after eight. The lift makes a noise like it is thinking about it.", 0.44],
      police: "You have all been very polite and I still cannot feel my hands.",
      veritas: "Is that what that is? I thought it was for the recording. Nobody said anything to me.",
      building: "It is a good building. It is clean because I keep it clean. Tonight it is not a good building.",
      money: "I am paid enough and I have not touched a thing that was not mine in eleven years.",
      board: "There were papers on his desk and I never touch the papers. Ask anybody. I never touch the papers.",
      lift: "It went down twice after nine. I heard the shaft. I have heard that shaft eleven years.",
      copper_room: "I do not go to public houses. My husband did enough of that for the both of us.",
      badge: "They all have the little cards. Mine opens the cupboard and the lift and nothing else.",
      phone: "He was always on the telephone. Always shouting at somebody on the telephone."
    },
    lin: {
      hale: "Nine oh two, front doors, smiling at the cleaner. He does that. It is not sinister, it is worse — it is a habit.",
      priya: "Ninth floor, on the phone from nine to nearly ten. I know because her office light is in frame and it never went off.",
      danny: "Danny? Sweet kid. Sleeps through his rounds and thinks nobody clocked it.",
      nadia: "Eleven years, and the only person in that building who says thank you to a technician.",
      lin: "Six years watching a building watch itself. It is not a career, it is a condition.",
      cole: "Dr Cole once corrected my spelling on an evidence form. I have never fully recovered.",
      reyes: "Your constable has been down here twice and touched nothing. I could kiss her.",
      varga: "He went down at eight fifty and he does not come back up in any frame I have. Make of that what you like.",
      server_room: "The one room in the building with no camera. Data protection, apparently. The irony is filed with everything else.",
      garage: ["Camera four covers the garage and it is the only camera in this building that has ever earned its keep.", 0.24],
      cable: "Not my department. I can tell you the rack room door contact fired tonight, which is as close as I get to forensics.",
      meridian: "A company that sells what four million people bought last Tuesday and cannot keep one basement camera alive.",
      buyout: "Above my pay grade. I just know everyone got quiet about it around March.",
      cctv: "Nineteen cameras. Sixteen working. One dead since February and four filed tickets to prove it.",
      night_shift: ["The night log has a hole in it. Twenty forty-five to twenty-three hundred. Nothing logged, nothing walked.", 0.26, "patrol_gap"],
      floor14: "Partners' floor. Two cameras in the lift lobby, none in the offices. They voted on that themselves.",
      basement: "Camera down there has been dead since February. I have filed it four times.",
      police: "You are the third person tonight to ask me for footage and the first to ask nicely.",
      veritas: "That box you are carrying? Half the floor thinks it is a party trick. I think it is an expensive way of watching a man sweat.",
      building: "It logs every door, every lift call, every time the front doors so much as sigh. And it still cannot tell you who did it.",
      money: "I am on a technician's salary in the City of London. Ask me something easier.",
      board: "The partners have a meeting room with a camera in it that has been unplugged since I started. Nobody has ever asked why.",
      lift: "Lobby camera has somebody walking at the lift at twenty-one thirty-seven and not walking back.",
      copper_room: "Farringdon Lane. Decent pie, no cameras — which is the only fact about it that concerns me professionally.",
      badge: "Every swipe in this building lands in a log I can read. That is the whole of my power and I enjoy it enormously.",
      phone: "Phones are not mine. Cameras are mine. I do not go where I am not wanted."
    },
    cole: {
      hale: "I have his credentials on a garage reader at twenty-one thirty-eight. I have nothing else on him and I will not pretend otherwise.",
      priya: "I have eighteen months of irregular expense claims authorised under P. Raman. That is theft. It is not homicide.",
      danny: "I have no physical evidence relating to Mr Okonkwo. That is a statement about my evidence, not about him.",
      nadia: "Her prints are on the door handle, as they are on every handle in that building. She cleans it.",
      lin: "Mr Lin gives me timestamps I can rely on. That is a higher compliment than it sounds.",
      cole: "Sixteen years. Ninety-one trials. Wrong in open court once, which I remember rather better than the ninety.",
      reyes: "Her scene log is complete and legible. You would be astonished how rare that is.",
      varga: ["Male, fifty-four, ligature strangulation, no defensive injuries. He let somebody stand behind him.", 0.2],
      server_room: "Eleven degrees. That temperature is the only reason you have a pathology window at all.",
      garage: "One reader, one swipe in, no swipe out. The garage is the cleanest fact in this case.",
      cable: ["Category six patch cable, forty-one centimetres, braid matching the impression on the neck. There is no reasonable second candidate.", 0.18],
      meridian: "A client, technically. I have declined their Christmas function four years running.",
      buyout: "The annotation on the buyout resolution reads, and I quote, not while I am breathing.",
      cctv: "Footage is not evidence until somebody times it against something physical. Bring it and I will time it.",
      night_shift: "Nothing in my findings speaks to who was walking about. Ask the logs, not the pathology.",
      floor14: "His office is on the fourteenth. He was killed in the basement. Something joins those facts and it is not mine to join.",
      basement: "Where the body was, where the cable came from, and where the cold made my job possible.",
      police: "You are the fourth detective in this lab today and the first to ask a question I could answer.",
      veritas: "It measures arousal. It does not measure honesty. If you quote me in a report, quote both sentences.",
      building: "A sealed building is a gift. It means every fact in this case is already inside it.",
      money: ["Eighteen months of small sums, consistently, authorised under one signature. It is theft. Those are different files.", 0.2],
      board: "Three sets of minutes, annotated in the deceased's hand, recovered from the desk.",
      lift: "The lift log belongs to building management. I have asked. They answer the telephone on Tuesdays.",
      copper_room: "I have no evidence from a public house. Find me a card payment or find me a face.",
      badge: ["Basement garage reader, twenty-one thirty-eight, credentials belonging to Marcus Hale. One swipe in, none out.", 0.22],
      phone: "One outgoing call after twenty hundred. Twenty fifty-two, four minutes eleven, a number registered to Marcus Hale."
    },
    hale: {
      hale: ["Eleven years. Two of them good. I make partner and a man dies in the basement in the same quarter, which is — that is simply how it has gone.", 0.44],
      priya: "Priya is very good at her job. Whatever the accounts have been doing is not something I would know about. Though everybody knew.",
      danny: "Danny sleeps through fire drills. Which — I suppose that is not helpful to him, is it. Sorry, Danny.",
      nadia: "The cleaner. She sees me every night, she is very sweet. If she says I went out the front, then I went out the front.",
      lin: "The camera man has a way of looking at you as though he has already watched the footage.",
      cole: "The forensic woman would not shake my hand. I do not think that is personal. I think that is simply how she is.",
      reyes: "Your constable put me in a corridor for two hours with a cup of tea and no explanation. I am not complaining. I am describing.",
      varga: ["Elias was a difficult man to like, and I did not take that personally either.", 0.46],
      server_room: ["I have been in that room perhaps four times in eleven years, and every time somebody made me sign for a key.", 0.66],
      garage: ["I park on the street. It is cheaper. Look — it is a habit, it is not a statement.", 0.78],
      cable: "There are hundreds of those in that room. Thousands. That is what the room is.",
      meridian: "We are being circled, if you want the truth. Elias called it interest. It was not interest.",
      buyout: ["He was going to sell. He would have said restructure. It was a sale and everybody in that building can count.", 0.6],
      cctv: ["Good. Look at all of it. I would very much rather be on film than be described.", 0.56],
      night_shift: ["I have never once been in that building past ten in eleven years. Ask anybody. Ask the cleaner.", 0.72],
      floor14: "My office is four doors from his. Was. Four doors from his.",
      basement: ["Nobody goes down there. It is racks and noise and that awful cold. Why would I be in the server room?", 0.74],
      police: "I have been perfectly cooperative and I intend to go on being perfectly cooperative, which I am aware is exactly what a man would say.",
      veritas: ["Is it reading me now? While I say this? Because I have a heart rate, Inspector. Everybody has a heart rate.", 0.62],
      building: "A good firm in a bad building. The aircon has been out since June and nobody will sign the invoice.",
      money: "I earn well and I owe more. That is the City. That is everybody on that floor.",
      board: "The minutes will say whatever the minutes say. Somebody writes them and somebody else initials them.",
      lift: ["The lift is always sitting at basement. Always. That is a maintenance matter, that is not — it is simply where it sits.", 0.7],
      copper_room: ["The Copper Room, Farringdon Lane, from nine. I paid cash, which I am aware sounds convenient.", 0.68],
      badge: ["In my wallet. It has always been in my wallet. People borrow them, of course — the whole floor borrows them.", 0.8],
      phone: ["We were not exactly telephoning one another. It was email. Three weeks ago, maybe more.", 0.6]
    },
    priya: {
      hale: "Marcus was in a state last week. That is not an accusation, that is a description.",
      priya: "Forty-one, finance lead, eleven-hour days, and now this. Do you want my payroll number as well?",
      danny: "Danny is twenty-seven and terrified. Have you looked at him? Actually looked?",
      nadia: "Nadia is the only person in that building who has ever asked how I am. Be gentle with her.",
      lin: "The camera man thinks he is funny. Occasionally he is.",
      cole: "She asked me eleven questions and not one of them was about how I felt. It was restful.",
      reyes: "Your constable has been fine. You have all been fine. That is not the same as this being all right.",
      varga: "He was rude to everybody equally. There was something almost fair about it.",
      server_room: "I have never been in it. Why would finance be in a server room?",
      garage: "I take the Northern line. I have taken the Northern line for nine years.",
      cable: "You want me to have an opinion about a cable. I do not have one.",
      meridian: "A good company run by people who were never taught how. I fixed the second part for a living.",
      buyout: "The sale would have gone through and half that floor would have been redundancies by Christmas. Ask them what they thought of it.",
      cctv: "Good. Look at the cameras. They will tell you I was on the ninth floor, which is what I have already told you.",
      night_shift: "I am always the last one out. Always. Ask the security desk, if you can find him awake.",
      floor14: "The partners' floor. I went up twice in six years, both times to explain something they had been sent in writing.",
      basement: "I have been down there once, in 2019, to look at a flood. That is my entire basement career.",
      police: "Am I being interviewed or investigated? Because those are different, and nobody has said which.",
      veritas: ["There is a machine on the table and a man dead downstairs and a policeman watching my hands. Would you be steady?", 0.9],
      building: "It is a stairwell with ambitions after eight o'clock.",
      money: ["Why does everybody want to talk about the accounts? There is a man dead in a basement.", 0.94],
      board: "The board decided and then told us it had consulted. That is what boards are.",
      lift: "The lift went down twice after nine. I noticed because it does not, usually.",
      copper_room: "I have never been. I am told the pies are good, and told it by people who are always in it.",
      badge: "Mine opens the ninth floor and the front doors. It does not open a garage and it does not open a basement.",
      phone: "I was on the telephone to Singapore from nine until nearly ten. It is a recorded line."
    },
    danny: {
      hale: ["Mr Hale. Going toward the lift. Late on. ...That is all I am saying about that.", 0.5],
      priya: "Miss Raman is all right. She says goodnight.",
      danny: "Twenty-seven. Two years on this desk. ...My mother thinks it is a good job.",
      nadia: "Nadia gives me half her sandwich most nights. ...She should not have been the one to find him.",
      lin: "Mr Lin sends me messages about my logs. ...He is not wrong.",
      cole: "The doctor asked me for my boots. ...I gave her my boots.",
      reyes: "She was first in. ...She did not shout at me. I thought she was going to.",
      varga: "He never learnt my name in two years. I do not say that like it means anything. It just sits there.",
      server_room: "Door was propped. It gets propped when the aircon is out.",
      garage: "I do not go in the garage. There is a camera on it and nothing to check.",
      cable: ["...No. I am not talking about that.", 0.68],
      meridian: "They pay through an agency. I am not really staff. ...That matters, when something happens.",
      buyout: "People were saying the place was being sold. ...Nobody says it to me directly.",
      cctv: "Sixteen screens. ...You cannot watch sixteen screens.",
      night_shift: ["Nine at night to seven. Four on, three off. ...It is a long time to be awake.", 0.66],
      floor14: "I go up on the second round. Lights off, doors shut. ...Usually.",
      basement: "Basement door was propped when I came on and propped when your lot arrived.",
      police: "There are eleven of you in my lobby. ...I counted.",
      veritas: ["It has got a machine saying I am a liar. I have got a job and a mother. ...I know what it looks like.", 0.72],
      building: "It is quiet. That is the whole job. When it is not quiet you have already failed.",
      money: "Eleven pounds forty an hour. ...Ask me if I would kill a man for that.",
      board: "I would not know the first thing about the board.",
      lift: "It went down. ...I heard it from the desk. I hear it every night.",
      copper_room: "I do not drink on shift. ...I do not drink.",
      badge: ["Mine opens everything. ...That is the job. That is the whole worry, actually.", 0.6],
      phone: "Mine was on the desk. ...I was not on it. I was not on anything."
    }
  };

  /* Fragment banks. openers keyed by intent, tails keyed by mood, personal = their own life,
     deflect = content-carrying non-answers, counter = counter-interrogation (DANGEROUS tier). */
  var banks = {
    reyes: {
      op: {
        rapport: ["That is decent of you, Mr Everest.", "Noted, and appreciated, though I am quite all right.", "Kind. Unnecessary, but kind.", "You are the first tonight to say anything of the sort."],
        empathy: ["I am fine. Ask me something you can write down.", "It is a body. It is not my first and it will not be my last.", "I had a sandwich at six and I have not thought about it since.", "Feelings are for the debrief, Inspector."],
        pressure: ["You can raise your voice at me if it helps.", "I am uniform. Shouting at me is shouting at the furniture.", "That tone is wasted here.", "Steady on."],
        bluff: ["That is not in my notebook and it is not in yours.", "You have just invented that.", "I would like to see the paper on that, Inspector.", "No, you do not have that. Not yet."],
        personal: ["Three years in. Two of them nights.", "If you must.", "That is a strange thing to ask a constable at midnight.", "Briefly, then."],
        small: ["Evening, Mr Everest.", "It is cold and it is late and here we both are.", "Fine, thank you.", "Long one, this."],
        meta: ["If it were mine, and it is not—", "I should not be advising a detective inspector.", "Above my pay grade, but—", "Since you have asked twice—"],
        opinion: ["I do not do opinions on the record.", "Off the record, then.", "You will get a description, not a verdict.", "I can give you what I observed."],
        accuse: ["I would not put that in a sentence yet, sir.", "That is a name, not a case.", "Careful.", "You will want more than that before you say it out loud."],
        nonsense: ["Say that again in a way I can write down.", "I have written down worse, but not much.", "Try me with a noun in it."],
        fact: ["From the notebook:", "For the file:", "As attending:", "What I have is this."]
      },
      tails: {
        hostile: ["Was there anything else.", "I have a cordon to hold.", "Sir."],
        guarded: ["That is what I have.", "Next question, Inspector.", "You may want that written down."],
        coop: ["What else do you want from the notebook?", "I can check, if it matters.", "Ask me the next one."],
        open: ["I will find out the rest if you want me to.", "Anything else, and I mean anything.", "I will stand here as long as you need."]
      },
      /* Asked for an opinion with nobody named in the question. intentCore used
         to fall back to latticeLine("varga"), so "what is your view of the other
         partners" was answered with a line about Elias. */
      opinionNone: ["On people in general? No. I describe what I saw and I leave the rest to you. Give me a name."],
      personal: [
        "Three years in uniform. Two of them on nights, which is why I am upright at this hour and you are not.",
        "My sergeant told me to log everything and go home. I have done half of that.",
        "I was in a Tesco car park at nine o'clock arguing with a man about a trolley. Then this.",
        "I have written eleven pages tonight. I write everything. It is not diligence, it is fear of being asked.",
        "I do not drink tea, which is why the cleaner has mine.",
        "My father was job. He hated it and did thirty years.",
        "I sat with her for forty minutes before you arrived. She talked about her sister.",
        "I have seen four bodies. This is the tidiest and it is the one keeping me awake.",
        "I am not going to make detective by having opinions in corridors.",
        "There is a curry going cold in a car outside and it is mine.",
        "I came on at four. I go off at four. Whichever four arrives first.",
        "My mother rings at eleven every night. Tonight I did not answer and she will have views.",
        "I like nights. Nobody explains themselves to you on nights, they just tell you.",
        "I have never once been in a room with one of those machines. I would rather not be again.",
        "The pathologist called me love. I have decided not to mind."
      ],
      deflect: [
        "That is not in the notebook. What is in the notebook is that the room was eleven degrees and the door was propped.",
        "Could not tell you. I can tell you three people signed in after nine and none of them signed out.",
        "Not mine to say. The cable is with Dr Cole and the cameras are with Lin, and both of them will talk to you.",
        "I have nothing on that. I have a pathologist who will not go past half an hour either side of twenty-one forty.",
        "Outside what I attended. Inside what I attended: no struggle, no defensive marks, nothing knocked over.",
        "I did not see that. I saw a man who let somebody stand behind him.",
        "You would want the case file for that. What you have from me is the ledger, the body, and the temperature.",
        "Not a question for uniform. A question for uniform is who was in the building, and I have that."
      ],
      /* Subject-aware deflection. The ladder used to answer without knowing what
         had been asked, so "long day?" came back as a headcount and "the killing
         itself" came back as who is holding the cable. Each of these takes a
         {s} slot — an entity label, a topic's recap, or a noun phrase lifted out
         of the question — and refuses THAT, in character, before offering what
         this person can actually give. The generic bank above is now only for
         questions no subject can be extracted from at all. */
      subjectDeflect: [
        "{s} — no. That is not a constable's to give you. What I have is the notebook, and the notebook stops at the door.",
        "You are asking me about {s}. I attended a scene, I did not investigate one. Ask me what I saw and you will get every word of it.",
        "{s} is not mine. I can tell you what was in that room when I opened the door, and that is the whole of my usefulness.",
        "On {s} I would only be repeating what somebody senior told me, and I am not going to do that in a recorded room."
      ],
      counter: ["Why are you asking me that and not the technician?", "Do you have something you have not put in front of me, Inspector?", "Is this the question you came down here for?"]
    },

    nadia: {
      op: {
        rapport: ["That is — thank you. Nobody has said that today.", "Oh. Well. That is kind of you.", "You are being very good with me and I do notice.", "Thank you, Inspector. Honestly."],
        empathy: ["I keep seeing the door, is the thing.", "I am not usually like this. I want you to know I am not usually like this.", "It is not the fright. It is that I will have to go back in there Monday.", "I have not cried and I am rather proud of that."],
        pressure: ["Please do not do that. Please.", "I am not being difficult, I am being frightened, and they are different.", "You are the fourth person to use that voice at me tonight.", "I have not lied to anybody in eleven years."],
        bluff: ["You have not got that. If you had that you would not be asking me.", "That is not true and I think you know it is not true.", "Nobody has said that to you. Nobody could have.", "You are trying it on with me, and I have raised two boys."],
        personal: ["Me? Goodness.", "There is not much to tell, but you may have it.", "If it helps you, though I cannot see how.", "All right, then."],
        small: ["Good evening. Or it is not, is it.", "I am upright, which is something.", "It is bitter out. It was bitter out when I came in at six.", "Bearing up, thank you for asking."],
        meta: ["Well — if it were me—", "I would ask about the doors. But I would, wouldn't I.", "You want somebody who knows the building, and that is me, whatever anybody says.", "May I say something? You have not asked the obvious thing."],
        opinion: ["I try not to say things about people.", "I will say it because you have asked and not because I like saying it.", "You will not put my name to this?", "I have an opinion. I keep it in the cupboard with the mops, usually."],
        accuse: ["Oh — no. No, you cannot say that in front of me.", "Do not put that on me. I only clean there.", "God. Are you saying that seriously?", "I will not have a hand in naming anybody."],
        nonsense: ["I am sorry, love, I did not follow that.", "Say it slower, would you.", "I have not understood, and I would rather say so."],
        fact: ["What I saw was—", "I will tell you exactly.", "Right. Well.", "The truth of it is—"]
      },
      tails: {
        hostile: ["I would like to go home now.", "Can I go?", "Please."],
        guarded: ["That is all I will say about it.", "Is that the sort of thing you wanted?", "I hope that helps."],
        coop: ["Ask me another, go on.", "What else, Mr Everest?", "I do not mind answering."],
        open: ["Ask me anything you like. I mean that.", "I would rather be useful than sat here.", "I will stay all night if it helps her family."]
      },
      /* Asked for an opinion with nobody named in the question. intentCore used
         to fall back to latticeLine("varga"), so "what is your view of the other
         partners" was answered with a line about Elias. */
      opinionNone: ["Oh, I could not say a thing like that about people in general, Mr Inspector. Ask me about somebody and I will try."],
      personal: [
        "I get the 43 at half five and I am in that lobby by six. Eleven years of the 43.",
        "My sister keeps telling me to get days. Days do not pay what nights pay.",
        "I have two boys. One is in Manchester and one does not ring.",
        "I take my tea from a flask because their machine tastes of the building.",
        "I know every door in that place by the sound it makes. That is not a boast, it is just eleven years.",
        "I had a shepherd's pie at four before I came out. I could not tell you now what it tasted of.",
        "My husband passed in 2019. That was the last time I was in a room with policemen.",
        "The bins go out at half nine. They have gone out at half nine since before you had that coat.",
        "I do the fourteenth first because it is the longest and I like it behind me.",
        "I have never once been late. You can look it up, they keep a sheet.",
        "The girls on the ninth leave their cups. Every night. I do not mind, I am only saying.",
        "I sleep at two and I am up at eleven, and my sister thinks that is a scandal.",
        "I will not sleep tonight. I have made my peace with that already.",
        "I sing when the building is empty. Not tonight, obviously.",
        "It is a good job. It was a good job. I cannot decide which tense to use now."
      ],
      deflect: [
        "I could not say, and I will not guess. What I will say is that the front doors went at half nine and I looked up.",
        "That is not something I would know. I know the three faces that were in that building and I will give you them again.",
        "You are asking the wrong woman. Ask me about the doors — I know about the doors.",
        "I have not the faintest. I can tell you the lift went down twice after nine, because I heard the shaft.",
        "That is above me. What is not above me is that nobody came out the front after half nine, and I was in that lobby.",
        "I would only be making it up, and I will not do that. I will tell you again about the coat, though.",
        "Nobody tells the cleaner anything. Which is how I know something was going on with that sale.",
        "That is past me, and I would rather say so than pretend. The propped door, though — that I can tell you about."
      ],
      /* Subject-aware deflection. The ladder used to answer without knowing what
         had been asked, so "long day?" came back as a headcount and "the killing
         itself" came back as who is holding the cable. Each of these takes a
         {s} slot — an entity label, a topic's recap, or a noun phrase lifted out
         of the question — and refuses THAT, in character, before offering what
         this person can actually give. The generic bank above is now only for
         questions no subject can be extracted from at all. */
      subjectDeflect: [
        "{s}? No. I clean the floors, I do not sit in the meetings. But I was in that lobby and I will tell you what I saw.",
        "You want {s} from me and I have not got it. I would only be making it up, and I will not do that.",
        "I could not tell you about {s}. Nobody tells the cleaner anything — you would want somebody with an office.",
        "{s} is past me, and I would rather say so than pretend. What is not past me is the doors, and I was watching the doors."
      ],
      counter: ["Why do you keep asking me and not them?", "Am I in trouble? You would tell me, wouldn't you.", "What have they said about me? Somebody has said something."]
    },

    lin: {
      op: {
        rapport: ["Careful, Inspector, I am not used to that.", "Well. That is disarming.", "You are being nice. What do you want.", "Noted, filed, and slightly suspicious."],
        empathy: ["I am fine. I watch a man die on tape for a living, more or less.", "I did not know him. I knew his walk.", "Do not do the voice. The voice makes it worse.", "Sixteen hours in, so — ask me at nineteen."],
        pressure: ["Ooh. Big voice.", "You can shout. The footage will not improve.", "That works on people who are frightened of you.", "Right, we are doing this bit."],
        bluff: ["No you have not.", "You have not seen that footage. I would have had to give it to you.", "That is a lovely story and I own every frame in this building.", "Try that on somebody without timestamps."],
        personal: ["My life? Bleak, thank you.", "Six years of it, since you ask.", "Sure. Why not.", "This is the most anybody has asked me all year."],
        small: ["Evening. Terrible one.", "Alive. Technically.", "It is warm in here and cold out there and I have not been out there since eight.", "Hello, Inspector."],
        meta: ["You want the honest order?", "If I were you — and I would love to be you, you have a chair—", "I will tell you what I would ask.", "Ask better and I will answer better. That is the whole deal."],
        opinion: ["Professionally, I have no opinion. Personally—", "You want gossip. I have gossip.", "This is going nowhere near a statement.", "Fine. Off the record."],
        accuse: ["Whoa. That is a name.", "I can time a man. I cannot convict him. Nor can you, yet.", "You are going to want more than a vibe for that one.", "That is your job and I am glad it is not mine."],
        nonsense: ["That is not a question, that is a mood.", "Words, Mr Everest. In an order.", "I have no camera pointed at whatever that was."],
        fact: ["Right—", "Timestamped:", "Here you are.", "Nine seconds. Watch."]
      },
      tails: {
        hostile: ["Anything else, or shall I get on.", "You know where the door is. It is on camera.", "Right."],
        guarded: ["That is what I have got.", "Next.", "Ask me a straight one and I will give you a straight one."],
        coop: ["Want the timestamp on that?", "Go on, ask me another.", "I can pull more if you want it."],
        open: ["I will cut you a copy of anything you name.", "Honestly, ask me all night, this is the best day I have had.", "Say the word and I will go through all nineteen."]
      },
      /* Asked for an opinion with nobody named in the question. intentCore used
         to fall back to latticeLine("varga"), so "what is your view of the other
         partners" was answered with a line about Elias. */
      opinionNone: ["On people? I watch doors, not personalities. Name one and I might manage something."],
      personal: [
        "Six years down here. I have a window that looks at a wall and the wall is on camera.",
        "I cycle in from Leyton. Forty minutes, and I have been hit twice.",
        "I eat at the desk. Everybody eats at the desk. That is the whole culture of this floor.",
        "I have filed the same fault report on camera nine four times. Four. I have the ticket numbers by heart.",
        "My mum thinks I am in IT. I have stopped correcting her.",
        "I watch sixteen screens of nothing for eight hours and then somebody asks me why I am like this.",
        "I have got a cat that watches me leave every morning on a doorbell camera. We are a themed household.",
        "I slept four hours. There is a rack fan in the next room that will outlive me.",
        "I have watched Varga walk that lobby three thousand times. I never once heard his voice.",
        "I know everybody's arrival time in this building to the minute and not one of their birthdays.",
        "I took this job because I wanted to work with systems. It is mostly damp.",
        "There is a pub on the corner I have never been in. I know the door timings, though.",
        "I have never been on the fourteenth floor. Not once, in six years.",
        "The coffee here is free and it is free for a reason.",
        "If I am honest, tonight is the first time anybody has come down here twice."
      ],
      deflect: [
        "Couldn't tell you. What I CAN tell you is that camera four has been dead since February.",
        "Not on any tape I own. What is on a tape I own is a grey saloon with its door standing open.",
        "Not a thing, and I am not paid for ideas. I am paid for timestamps. Want one?",
        "That is a question for somebody with a lab coat. I have a lobby log with a hole in it, if you would rather.",
        "Outside my nineteen cameras. Inside my nineteen cameras: nothing through the front doors after twenty fifteen.",
        "Not on my system. What IS on my system is who walked at the lift at twenty-one thirty-seven and did not walk back.",
        "Wrong department, right building. The night patrol log stops at twenty forty-five and starts again at eleven.",
        "You have lost me. The garage camera has not lost anybody, though. Ask me about the garage."
      ],
      /* Subject-aware deflection. The ladder used to answer without knowing what
         had been asked, so "long day?" came back as a headcount and "the killing
         itself" came back as who is holding the cable. Each of these takes a
         {s} slot — an entity label, a topic's recap, or a noun phrase lifted out
         of the question — and refuses THAT, in character, before offering what
         this person can actually give. The generic bank above is now only for
         questions no subject can be extracted from at all. */
      subjectDeflect: [
        "{s}? Not on any tape I own, and a tape I own is the entire extent of my opinion.",
        "You are asking the camera man about {s}. I have timestamps and I have lens angles. That is the entire inventory.",
        "{s} is outside my nineteen cameras. Inside them I can be very precise, if precise is any use to you.",
        "Couldn't help you on {s}. Wrong department, right building — ask me what walked past a lens and I am your man."
      ],
      counter: ["Why are you asking me that? Who told you to ask me that?", "What have you actually got, Inspector? Genuinely.", "Has somebody put my name in front of you, or have you arrived at it on your own?"]
    },

    cole: {
      op: {
        rapport: ["That is unnecessary but it is received.", "Thank you. It does not change the findings.", "Kind. Irrelevant, but kind.", "You may keep the sympathy. I will keep the samples."],
        empathy: ["I am unaffected. That is not coldness, it is method.", "I ate at two. I will eat again at ten. I am quite well.", "The distress in this room is not mine.", "You are worrying about the wrong person."],
        pressure: ["Raising your voice does not raise the confidence interval.", "I will not be hurried into a sentence I cannot defend.", "That is pressure. Pressure is not evidence.", "I have been shouted at by King's Counsel. You are welcome to try."],
        bluff: ["You do not have that. I would have signed it out to you.", "That finding does not exist. I would know, I would have written it.", "No. Nothing in my possession says that.", "Do not put words in my report, Inspector."],
        personal: ["That is not what I am for, but very well.", "Sixteen years, if that is what you are asking.", "Briefly.", "You may have one answer of that kind."],
        small: ["Good evening.", "Functional, thank you.", "It is eleven degrees in that basement and nineteen in here. I prefer here.", "Yes. Hello."],
        meta: ["I will tell you what I would want in your position.", "Procedurally—", "The order matters, so:", "If you want my sequence—"],
        opinion: ["I will not speculate. I will describe.", "You may have an observation, not a conclusion.", "That is opinion, and I will label it as such.", "As a private person, then, and not as an analyst."],
        accuse: ["I cannot support that with anything I hold.", "You may believe that. You may not cite me for it.", "That is a leap and I do not leap.", "Bring me a finding and I will tell you whether it bears the weight."],
        nonsense: ["I cannot answer that as put.", "Rephrase and I will try again.", "That is not a question I can operate on."],
        fact: ["Finding:", "As recovered:", "The position is this.", "Precisely—"]
      },
      tails: {
        hostile: ["That is all.", "I have samples waiting.", "Good night, Inspector."],
        guarded: ["That is what the evidence supports.", "Ask me for a finding and you shall have one.", "I will not go further than that."],
        coop: ["Anything else in my remit?", "I can run it again if you want it firmer.", "Go on."],
        open: ["I will re-examine anything you name, tonight.", "You may have the whole file. Ask.", "I would rather you asked me twice than guessed once."]
      },
      /* Asked for an opinion with nobody named in the question. intentCore used
         to fall back to latticeLine("varga"), so "what is your view of the other
         partners" was answered with a line about Elias. */
      opinionNone: ["That is a question without a subject in it. Name the person and I will tell you what I hold on them."],
      personal: [
        "Sixteen years. Ninety-one trials. One error, in open court, in 2014.",
        "I walk from Farringdon. Twenty-two minutes, and I have timed it, because of course I have.",
        "I do not attend Christmas functions. It has never once been a difficulty.",
        "I ate at two. Soup. I could not tell you which.",
        "I keep a violin in the lab and play it badly at four in the morning when the building is empty.",
        "My daughter is reading law. She thinks I am the enemy. She is nineteen and she may be right.",
        "I once had a defence barrister describe me as unhelpfully accurate. It is on a card on my desk.",
        "I have never been asked how I sleep. I sleep extremely well, which people find disturbing.",
        "I do not read the papers about my own cases. It is a discipline, not a squeamishness.",
        "There is a sample in that fridge from a case in 2011 that nobody has ever come back for.",
        "My hands were steady at twenty-five and they are steady now. That is the whole of my luck.",
        "I have testified against two officers. It did not make me popular and it did make me correct.",
        "I run. Six miles, most mornings, in the dark, which my mother finds unforgivable.",
        "The lab plays radio three at night. I did not choose it and I have not changed it in six years.",
        "I have been in this building four times, and every time it has been about a cable."
      ],
      deflect: [
        "That is outside what I can state. What I can state is that the braid pattern matches the impression on the neck.",
        "No finding covers it. A finding that does exist: one swipe in at twenty-one thirty-eight, no swipe out.",
        "I will not answer that as put. Ask me about the ligature, the prints, the access logs or the handset.",
        "Not my discipline. My discipline says eleven degrees, which is why you have a window at all.",
        "I hold nothing on that. I hold three sets of annotated minutes, and the annotation is a threat.",
        "That belongs to somebody with a warrant, not a microscope. The handset, however, is mine.",
        "That is outside my remit, and I would rather say so than improvise. The expense claims, though — those I can evidence.",
        "Nobody ever asks about the handset, and it is the only object in this case with an opinion."
      ],
      /* Subject-aware deflection. The ladder used to answer without knowing what
         had been asked, so "long day?" came back as a headcount and "the killing
         itself" came back as who is holding the cable. Each of these takes a
         {s} slot — an entity label, a topic's recap, or a noun phrase lifted out
         of the question — and refuses THAT, in character, before offering what
         this person can actually give. The generic bank above is now only for
         questions no subject can be extracted from at all. */
      subjectDeflect: [
        "{s} is outside what I can state. I state findings, and no finding of mine covers it.",
        "You are asking me about {s}. That is not my discipline, and I would rather say so than improvise.",
        "I hold nothing on {s}. What I hold is physical, it is logged, and you may have all of it.",
        "{s} belongs to somebody with a warrant rather than a microscope. Ask me what the microscope saw."
      ],
      counter: ["What are you actually testing with that question, Inspector?", "Have you brought me a finding, or a feeling?", "Who has told you that? I should like to know their name."]
    },

    hale: {
      op: {
        rapport: ["That is — thank you. That is decent of you, it really is.", "You are the first person tonight to be pleasant to me. I have noticed.", "Well. Thank you. I did not expect that.", "That helps, actually. More than it should."],
        empathy: ["I have not slept, if that is what you are asking. I have not sat down properly since eleven.", "Am I allowed to say I am frightened? Is that admissible?", "A man I have known eleven years is in a basement, and I have been in a corridor.", "It has not landed. People keep saying that. I did not believe them either."],
        pressure: ["You keep saying that.", "I have been in this room forty minutes and you have shown me nothing but your own certainty.", "Am I under arrest? Because you are speaking as though I am.", "Right. All right. Say it plainly, then, and let us have it in the record."],
        bluff: ["You have not got that.", "No. No — if you had that we would not be having this conversation, we would be having a very different one.", "You are trying it on. My father was a solicitor, Inspector.", "Show me. Genuinely, show me, put it on the table."],
        personal: ["Me? God. Where do you want me to start.", "That is a human question. Nobody has asked me a human question today.", "I do not mind saying, actually.", "All right, yes."],
        small: ["Evening. Or morning. I have lost it.", "Surviving. Just about.", "It is filthy out. I was soaked coming in and I have not dried since.", "Hello. Yes."],
        meta: ["Well, if I were you — and I am aware how that sounds—", "You want the honest answer or the helpful one?", "I would ask about the evening. Everybody wants to talk about the evening.", "Ask me the thing you actually came in here to ask."],
        opinion: ["I am not going to do your job badly for you.", "You want me to point at somebody. I know what that is.", "This is me speculating, and I want that noted.", "I will say it, but I will not enjoy it."],
        accuse: ["I am sorry — are you accusing me? Say it properly if you are.", "That is a monstrous thing to put in a room.", "You cannot — right. Right. I want that written down exactly as you said it.", "No. No, absolutely not, and I want my solicitor to hear you say it again."],
        nonsense: ["Sorry — I want to be helpful, I do, I am just not certain what it is you want from me.", "I would hate to guess and have it written down.", "Say that again? I am not being difficult."],
        fact: ["Right, so—", "The honest answer is—", "I will tell you exactly what happened.", "Yes — well—"]
      },
      tails: {
        hostile: ["Am I under arrest?", "I want my solicitor.", "This is intolerable."],
        guarded: ["Is that what you wanted?", "I am trying to be helpful.", "Ask me the next one and let us get on."],
        coop: ["What else? Genuinely, ask me.", "I would rather you asked than assumed.", "Go on."],
        open: ["I will tell you anything. I would rather be talking than sitting.", "Ask me all night if it helps.", "I have nothing to hold back, so hold nothing back."]
      },
      /* Asked for an opinion with nobody named in the question. intentCore used
         to fall back to latticeLine("varga"), so "what is your view of the other
         partners" was answered with a line about Elias. */
      opinionNone: ["On who, exactly? I am not going to make a general statement about people I work with. Ask me about somebody and I will try."],
      personal: [
        "Eleven years at that firm. Two of them good, and I could name the two.",
        "I have a flat in Clerkenwell I cannot afford and a car I use twice a month.",
        "I was up at five. I am always up at five. It is the only hour that belongs to me.",
        "My father was a solicitor in Reading and he thought the City was a confidence trick.",
        "I made partner in March and Elias did not shake my hand. He nodded.",
        "I have not eaten since noon. Somebody offered me a biscuit at ten and I could not manage it.",
        "I run along the canal on Sundays. Badly, and only on Sundays.",
        "There is a woman I have been seeing four months who does not know I am here.",
        "I over-explain. I know I over-explain. My ex-wife used to time it.",
        "I drink at the Copper Room because it is close and because nobody from the ninth floor goes in.",
        "I owe more than I earn, which is not a crime, it is simply the arithmetic of this street.",
        "I sat in that corridor for two hours and read the same fire notice eleven times.",
        "I liked him. That is the part nobody will believe. I liked him and he was appalling.",
        "I have never been arrested. I have never been in a police station. I have been in the corridor of one, today.",
        "My mother rang at nine this morning about a boiler. That is the last normal thing that happened to me."
      ],
      deflect: [
        "I could not tell you that. What I can tell you is that the whole floor knew about the sale by March.",
        "That is not something I would know. I do know Elias annotated everything and never threw anything away.",
        "That one is past me, honestly. Ask me about the firm. Ask me about the evening. I will talk about either until you are sick of me.",
        "You are asking the wrong man, but here is a right thing: Danny has not been awake on a night shift since March.",
        "Not a clue. Though the finance floor was lit at nine, which somebody ought to be asking Priya about.",
        "That is not mine to answer. I can tell you the lift is always sitting at basement and always has been.",
        "That is outside anything I would know. Inside it: Elias made one call after eight and it was not to a client.",
        "I have nothing on that. Ask me where I was at twenty to ten. Everybody has wanted to since eleven o'clock. So ask."
      ],
      /* Subject-aware deflection. The ladder used to answer without knowing what
         had been asked, so "long day?" came back as a headcount and "the killing
         itself" came back as who is holding the cable. Each of these takes a
         {s} slot — an entity label, a topic's recap, or a noun phrase lifted out
         of the question — and refuses THAT, in character, before offering what
         this person can actually give. The generic bank above is now only for
         questions no subject can be extracted from at all. */
      subjectDeflect: [
        "{s}? Honestly, that one is past me. Ask me about the firm and I will talk until you are sick of me.",
        "You are asking the wrong man about {s}. I am the wrong man about a great many things tonight.",
        "I could not tell you the first thing about {s}. I can tell you what the floor knew and when it knew it.",
        "{s} is not mine to answer. Which sounds evasive, and I am aware of how it sounds."
      ],
      counter: ["Why is it me you keep coming back to?", "What is it you think you have, Inspector? Say it.", "Have you asked Priya that? Have you asked her anything at all?"]
    },

    priya: {
      op: {
        rapport: ["That is... thank you. Nobody has said that today.", "Right. Well. That is unexpected.", "You are being decent. That is going to take me a moment.", "Thank you. Genuinely."],
        empathy: ["I have been here since six this morning. They will not let anybody go home.", "I am not going to perform grief for you. I am also not made of stone.", "Do not be kind to me, I will fall apart and then we will both be here longer.", "I am angry, not sad. Is that allowed?"],
        pressure: ["Why are you shouting? What does shouting get you?", "You have decided something about me. I can hear it.", "Is that how this works? You raise your voice and I produce a confession?", "I have been polite for eleven hours. Do not test the twelfth."],
        bluff: ["You do not have that.", "No. If you had that, you would have opened with it.", "Do not do that to me. I work with numbers, I know when one has been invented.", "Show me. Put it on the table and I will read it."],
        personal: ["Why do you want to know that?", "That is almost a normal question.", "Fine. Yes. Ask.", "Nobody has asked me anything like that today."],
        small: ["Evening.", "Still upright.", "It is freezing and I gave my coat to Nadia.", "Hello. Are we starting again?"],
        meta: ["You are asking me how to interview me?", "I will tell you what I would ask, and then you will ignore it.", "Ask about the lift. I have said it three times.", "Start with where everybody was. That is where I would start."],
        opinion: ["Am I supposed to name somebody? Is that how this works?", "That is not an accusation, it is a description.", "You will make more of this than I mean by it.", "I will say it once."],
        accuse: ["Are you serious? Are you actually serious?", "Say that again with a solicitor in the room.", "No. Absolutely not. Write down that I said no.", "That is what this has been, then. All evening."],
        nonsense: ["What does that mean? Genuinely — what does that get you?", "That is not a question, that is a shape.", "Try that again."],
        fact: ["Right—", "The answer is—", "Fine.", "I will say it plainly."]
      },
      tails: {
        hostile: ["Are we finished?", "I want that on the record.", "Ask me something real."],
        guarded: ["What does that get you?", "Is that what you wanted?", "Next."],
        coop: ["What did you want to ask?", "Go on, then.", "Ask me the rest."],
        open: ["Ask me anything. I would rather this than the waiting room.", "I will tell you whatever you need. Whatever.", "Keep going. I mean it."]
      },
      /* Asked for an opinion with nobody named in the question. intentCore used
         to fall back to latticeLine("varga"), so "what is your view of the other
         partners" was answered with a line about Elias. */
      opinionNone: ["About whom? You will have to be specific, and then I will decide whether I am answering."],
      personal: [
        "I have been here since six this morning. They will not let anybody go home.",
        "Northern line, nine years, and I have read four hundred books on it.",
        "I have a daughter at university in Leeds who thinks I work too much and is correct.",
        "I eat at my desk at eight and again at two and I have not eaten today at all.",
        "I am always the last one out of that building. Always. Ask anybody.",
        "I took this job because they were a shambles and I like a shambles.",
        "My mother came over in 1979 and cleaned offices exactly like Nadia does. I have not told Nadia that.",
        "I swim on Saturdays. Fifty lengths and no telephone.",
        "I was on the phone to Singapore shouting about a reconciliation while a man was being killed nine floors down.",
        "I do not go to the Christmas thing. I have never gone to the Christmas thing.",
        "I have a flat with a boiler that has been broken since October and no time to be in for the man.",
        "Eleven-hour days, six days, for six years. Do the arithmetic on what that is worth an hour.",
        "I have not slept properly since March. Not because of this. Because of March.",
        "I am the only woman on that floor above a certain grade, and it is 2026.",
        "I keep a spare shirt in my drawer because I have slept at that desk twice this year."
      ],
      deflect: [
        "Why are you asking me that? Ask me about the lift. It went down twice after nine and nobody has written it down.",
        "That is not mine to answer. Here is one that is: I was on a recorded line from nine until nearly ten.",
        "What does that get you? A better question gets you the ninth-floor light being on all evening.",
        "I could not tell you. I can tell you Marcus was in a state last week and everybody saw it.",
        "There is a better question than that one. The sale — half that floor was going by Christmas.",
        "Not my department. My department is that the accounts have been looked at by somebody, and it was not me who asked for it.",
        "I have nothing for you there. I have the shaft noise, twice, after nine, and I have said it three times.",
        "Ask that of somebody who was downstairs. I was not downstairs and there is a recording that says so."
      ],
      /* Subject-aware deflection. The ladder used to answer without knowing what
         had been asked, so "long day?" came back as a headcount and "the killing
         itself" came back as who is holding the cable. Each of these takes a
         {s} slot — an entity label, a topic's recap, or a noun phrase lifted out
         of the question — and refuses THAT, in character, before offering what
         this person can actually give. The generic bank above is now only for
         questions no subject can be extracted from at all. */
      subjectDeflect: [
        "Why are you asking me about {s}? There is a better question than that one and you know it.",
        "{s} is not my department. My department is the numbers, and the numbers are where you should be.",
        "You want me on {s}. Ask that of somebody who was downstairs — I was not downstairs, and there is a recording that says so.",
        "I have nothing for you on {s}. I have a recorded line from nine until nearly ten, and I have said it three times."
      ],
      counter: ["Why me? Say why me.", "What have you got that you are not showing me?", "Has somebody given you my name? Who?"]
    },

    danny: {
      op: {
        rapport: ["...Thanks. Nobody's said that.", "...Right. Okay.", "You do not have to be nice to me.", "...That is the first decent thing anybody has said tonight."],
        empathy: ["...I am all right.", "I have not told my mother yet.", "...I keep thinking about the door being propped.", "It is not the body. It is the questions."],
        pressure: ["...", "You can shout. It will not make it different.", "...I have not lied to you.", "I know what it looks like. I do know what it looks like."],
        bluff: ["...No you have not.", "That is not true. That cannot be true.", "...That is not something anybody has.", "Show me it, then. Go on."],
        personal: ["...Me?", "Not much to tell.", "...If you want.", "Nobody asks me anything, usually."],
        small: ["...Evening.", "...All right.", "It is cold in that lobby. It is always cold in that lobby.", "...Hello."],
        meta: ["...Ask me about the door.", "You are going to ask about my rounds eventually. Everybody does.", "...I would start downstairs.", "Ask the camera man. He knows everything."],
        opinion: ["...I am not saying anything about anybody.", "I am not going to be the one who says it.", "...You will make it my fault.", "I saw what I saw. That is not an opinion."],
        accuse: ["...No. No, that is not — no.", "You cannot say that to me.", "...I have got a job and a mother.", "I want somebody in here with me."],
        nonsense: ["...I could not tell you what you want from me there.", "...Come again?", "That does not mean anything to me."],
        fact: ["...Right.", "...Okay.", "It was like this.", "..."]
      },
      tails: {
        hostile: ["...Can I go?", "...That is it.", "..."],
        guarded: ["...That is all.", "...Is that all right?", "...That is what happened."],
        coop: ["...What else.", "...Ask me.", "...Go on, then."],
        open: ["...I will tell you the rest. All of it.", "...Ask me anything. I am finished with holding it.", "...I should have said all this at eleven o'clock."]
      },
      /* Asked for an opinion with nobody named in the question. intentCore used
         to fall back to latticeLine("varga"), so "what is your view of the other
         partners" was answered with a line about Elias. */
      opinionNone: ["...About who? ...I would need a name."],
      personal: [
        "Twenty-seven. Two years on that desk. ...My mother thinks it is a good job.",
        "Nine at night to seven. Four on, three off. ...It is a long time to be awake.",
        "I get the night bus. Two of them. ...An hour and ten each way.",
        "I am doing a course. Part-time. Building services. ...I am behind on it.",
        "...I live with my mum. That is not a thing to be ashamed of and I am, a bit.",
        "Eleven pounds forty an hour. ...Ask me if I would kill a man for that.",
        "Nadia gives me half her sandwich most nights. ...I have never given her anything.",
        "...I have not slept in the day properly since I started. Nobody tells you that bit.",
        "I watch the screens and I do the crossword and I do the rounds. ...That is the whole shift.",
        "The agency pays me, not the building. ...So I am not really staff, when something happens.",
        "...I have never been in trouble. Not once. Not a caution, nothing.",
        "There is a dog on the third floor's desk photograph and I say goodnight to it. ...That is where I am at.",
        "I play five-a-side Sundays. ...I have missed the last three.",
        "...My dad did nights too. Different building, same chair.",
        "I know what people think when they see me sat there. ...I have known it two years."
      ],
      deflect: [
        "...I could not say. The basement door was propped, though. That I will tell you about.",
        "...Not that. What I know is Mr Hale went toward the lift, late on.",
        "...Ask me about the door. The basement door. I will tell you about the door.",
        "...That is not something I would see from the desk. What I see from the desk is the lift indicator, and it went down.",
        "...No. But the aircon has been out since June and that is why the door gets propped.",
        "...I would not know. Sixteen screens and you cannot watch sixteen screens. That is not an excuse, it is just the number.",
        "...Not me. Mr Lin logs everything, he will have it.",
        "...You are going to ask me about my rounds eventually. Everybody does. So ask me and let us be finished."
      ],
      /* Subject-aware deflection. The ladder used to answer without knowing what
         had been asked, so "long day?" came back as a headcount and "the killing
         itself" came back as who is holding the cable. Each of these takes a
         {s} slot — an entity label, a topic's recap, or a noun phrase lifted out
         of the question — and refuses THAT, in character, before offering what
         this person can actually give. The generic bank above is now only for
         questions no subject can be extracted from at all. */
      subjectDeflect: [
        "...{s}. No. That is not something I would see from the desk.",
        "...I could not say about {s}. Ask me about the door. The basement door. I will tell you about the door.",
        "...{s} is not me. Mr Lin logs everything, he will have it.",
        "...I would not know about {s}. Sixteen screens, and you cannot watch sixteen screens."
      ],
      counter: ["...Why do you keep asking me?", "...What have they said about me?", "...Am I the one, then? Is that what this is?"]
    }
  };

  /* The only place a subject is allowed to notice how they are being questioned.
     At DANGEROUS the detective is good enough that the room knows it, and saying
     so is the tier's whole character. Below it this phrasing is banned outright —
     it tells a struggling player they are being clever when they are not, and the
     live model is forbidden from producing it at any tier under three. */
  var techniqueCounter = {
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

  var tiers = [
    { id: 0, name: "STRUGGLING", note: "They are helping you along.", colour: "#5c8e63" },
    { id: 1, name: "COMPETENT",  note: "They are answering as they would anybody.", colour: "#d9a34b" },
    { id: 2, name: "SHARP",      note: "Suspects are guarding their answers.", colour: "#d97a2b" },
    { id: 3, name: "DANGEROUS",  note: "They have stopped answering and started asking.", colour: "#c1121f" }
  ];

  /* Tier effects. There is no suggested-question strip any more, so the help the
     rating gives — or takes away — is entirely a matter of how long a silence a
     subject will sit through before naming a topic themselves. */
  var tierEffects = [
    ["Idle prompt at 15 seconds", "They name an unasked topic every third turn", "Counsel held at duty solicitor", "VERITAS spikes exaggerated", "Witnesses volunteer an extra line"],
    ["Idle prompt at 25 seconds", "Counsel tier by formula", "VERITAS as calibrated"],
    ["Idle prompt at 40 seconds", "Counsel tier raised by one", "VERITAS gains 15% noise", "Claims need TWO documents before they crack", "No volunteering"],
    ["No idle prompt at all", "Counsel forced to King's Counsel", "VERITAS suppression doubled", "Claims need THREE documents before they crack", "Suspects counter-interrogate", "Score multiplier ×1.5"]
  ];

  /* Intent classification patterns. Order matters — first match wins. */
  var intents = [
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

  /* ---- Nudge banks ----------------------------------------------------------
     One line, in the subject's own voice, pointing at something they have not
     been asked about. {t} is the topic name.

     Three registers, escalating:
       redirect  — the first prod, offered almost as a courtesy
       hint      — the struggling player's leg-up, warmer and more explicit
       impatient — they have watched the detective miss twice and have had enough

     Eight of each per character, cycled without repetition until the pool is
     spent. The old code had ONE line per register shared by everybody, so "I
     shall make it easy for you" was said forty-two times in two hundred and
     eighty answers. */
  var nudges = {
    reyes: {
      redirect: [
        "Ask me about {t} and I shall have something to say.",
        "You have not asked about {t}, and it is in the notebook.",
        "{t}. That is in my notes, if you want it.",
        "There is {t}, Mr Everest. Nobody has asked me for it yet.",
        "I could give you {t}, if that is any use.",
        "Try me on {t}.",
        "The notebook has {t} in it and very little else you have not had.",
        "You might want {t} for the file."
      ],
      hint: [
        "Ask me about {t}, Inspector. I shall make it easy for you.",
        "I will say this once and plainly: ask me about {t}.",
        "{t}, Inspector. Ask me that and I will not make you work for it.",
        "If it helps, the question you want is about {t}.",
        "Put {t} to me and I will give you the whole of it.",
        "Ask about {t}. I have it written down and ready.",
        "Save us both the time and ask me about {t}.",
        "The one you are missing is {t}. Go on."
      ],
      impatient: [
        "Are you going to ask me about {t} or not?",
        "Inspector. {t}. We have been at this a while.",
        "I have a cordon to hold and you still have not asked about {t}.",
        "{t}, Inspector. I am not going to keep offering.",
        "Ask about {t} or tell me we are finished.",
        "Still nothing on {t}. Remarkable.",
        "You keep going past {t}. I have noticed.",
        "{t}. Those words. Then I can write this up and go home."
      ]
    },
    nadia: {
      redirect: [
        "You never asked me about {t}, Mr Inspector Everest.",
        "There is {t} as well, if that matters to anybody.",
        "I could tell you about {t}. Nobody has wanted to know.",
        "About {t} — I do have something, if you want it.",
        "Ask me about {t} and I will tell you properly.",
        "Nobody has asked about {t}. I thought somebody would.",
        "{t}, Mr Inspector. That is the bit I keep thinking about.",
        "I have been sitting here waiting to be asked about {t}."
      ],
      hint: [
        "Ask me about {t}, Mr Inspector. I shall make it easy for you.",
        "Please just ask me about {t}. I would rather say it than sit here.",
        "{t}. Ask me that one and I will tell you everything I have.",
        "If you ask me about {t} I will not be difficult about it, I promise.",
        "The question is about {t}, Mr Inspector. I am trying to help you.",
        "Ask about {t}. I have been holding it since eleven o'clock.",
        "You want {t}. Ask me and it is yours.",
        "{t}, Mr Inspector. Do ask."
      ],
      impatient: [
        "Are we not going to talk about {t} at all?",
        "I have said about {t} twice now, or tried to.",
        "Mr Inspector. {t}. Please.",
        "My feet are swelling and you still have not asked about {t}.",
        "{t}. I keep saying it and you keep going somewhere else.",
        "Am I to sit here all night not being asked about {t}?",
        "You will ask me about {t} eventually. Why not now?",
        "It is {t}. It has been {t} for an hour."
      ]
    },
    lin: {
      redirect: [
        "Ask me about {t} and I shall have something to say.",
        "{t} is sitting right there, unasked.",
        "I have {t} queued up, for what it is worth.",
        "There is {t}. I can pull it in nine seconds.",
        "You could ask me about {t}. People rarely do.",
        "{t}, if you want something that is actually on a tape.",
        "The interesting one is {t}, but you do you.",
        "Ask about {t}. It is the only thing down here that earns its keep."
      ],
      hint: [
        "Ask me about {t}, Inspector. I shall make it easy for you.",
        "Right — the question is {t}. I am handing it to you.",
        "{t}. Say those words and I will put it on screen.",
        "Let me help. Ask about {t}.",
        "I will spell it out: {t}.",
        "Ask me about {t} and we can both go home earlier.",
        "The thing you want is {t}. Genuinely.",
        "{t}, Inspector. Ask me and it is on the monitor in nine seconds."
      ],
      impatient: [
        "Are you going to ask me about {t} or not?",
        "{t}. Still. Nineteen cameras and we are not discussing any of them.",
        "I have been holding {t} for twenty minutes.",
        "Inspector. {t}. I am not a juke-box but I am trying.",
        "You have gone past {t} three times now.",
        "{t}, or shall I go back to watching empty corridors?",
        "I could have shown you {t} by now.",
        "Ask about {t}. I am running out of ways to say it."
      ]
    },
    cole: {
      redirect: [
        "Ask me about {t} and I shall have something to say.",
        "{t} is in the report and has not been requested.",
        "There is a finding on {t}, if you want it stated.",
        "You have not asked about {t}. I do not volunteer.",
        "{t}. That is answerable.",
        "I can speak to {t} whenever you would like.",
        "The outstanding question is {t}.",
        "Ask about {t} and I will give you the finding as written."
      ],
      hint: [
        "Ask me about {t}, Inspector. I shall make it easy for you.",
        "I will be direct, which is not my habit: ask about {t}.",
        "{t}. Put that to me and I will answer it fully.",
        "The question you want is {t}. I am telling you so we can proceed.",
        "Ask me about {t}. It is the one that will help you.",
        "{t}, Inspector. I have the finding in front of me.",
        "Save the detour and ask about {t}.",
        "You are circling {t} without landing on it. Land on it."
      ],
      impatient: [
        "Are you going to ask me about {t} or not?",
        "{t} remains unasked. I have other samples waiting.",
        "Inspector. {t}. I have said so twice.",
        "This is inefficient. Ask about {t}.",
        "{t}. I will not raise it a fourth time.",
        "My time is billed to the Crown. Ask about {t}.",
        "You have not asked about {t} and I cannot think why.",
        "{t}, Inspector, or let us call it a night."
      ]
    },
    hale: {
      redirect: [
        "Ask me about {t} and I shall have something to say.",
        "You have not asked about {t}. I assumed you would.",
        "There is {t}, which — well. Nobody has raised it.",
        "I could talk about {t}, if that is any help at all.",
        "{t}. Ask me that and I will not stop talking, honestly.",
        "Is nobody going to ask me about {t}?",
        "I keep expecting {t} and it keeps not coming.",
        "Ask about {t}. I would rather be talking than sitting."
      ],
      hint: [
        "Ask me about {t}, Inspector. I shall make it easy for you.",
        "Look — ask me about {t}. I am trying to be useful.",
        "{t}. That is the question. I am aware how that sounds.",
        "If I were you, and I am aware I am not, I would ask about {t}.",
        "Please ask me about {t}. I have been rehearsing it in the corridor.",
        "The thing you want is {t}, and I will give it to you straight.",
        "Ask about {t} and I will answer it properly, I promise.",
        "{t}, Inspector. Go on. Ask."
      ],
      impatient: [
        "Are you going to ask me about {t} or not?",
        "{t}. I have offered it twice now.",
        "Am I under arrest, or are we going to discuss {t}?",
        "Inspector — {t}. Please. I have been here since eleven.",
        "You have walked around {t} for twenty minutes.",
        "{t}. I want that on the record as something I offered.",
        "This is intolerable. Ask me about {t}.",
        "I will sit here as long as you like, but it is {t}."
      ]
    },
    priya: {
      redirect: [
        "Ask me about {t} and I shall have something to say.",
        "You have not asked about {t}. Is that deliberate?",
        "{t}. That is a question you have not put to me.",
        "There is {t}, if we are doing this properly.",
        "Ask about {t}. I will answer it.",
        "Nobody has asked me about {t}. I have noticed.",
        "{t} is the obvious one. You have skipped it.",
        "You could ask about {t} instead of whatever this is."
      ],
      hint: [
        "Ask me about {t}, Inspector. I shall make it easy for you.",
        "I will do your job for a moment: ask me about {t}.",
        "{t}. There. That is the question.",
        "Ask about {t} and I will not answer it with a question.",
        "The one you want is {t}. I am being helpful, which is new.",
        "{t}, Inspector. Put it to me plainly and I will answer plainly.",
        "Ask me about {t}. I would like to go home.",
        "Try {t}. Genuinely, try {t}."
      ],
      impatient: [
        "Are you going to ask me about {t} or not?",
        "Is the silence the technique? Ask me about {t}.",
        "{t}. I have raised it twice and you have ignored it twice.",
        "Am I being interviewed or investigated? Either way it is {t}.",
        "{t}, Inspector. Do you need my payroll number as well?",
        "You keep not asking about {t}. Why is that.",
        "I have eleven-hour days. {t}. Please.",
        "{t}. That is the third time."
      ]
    },
    danny: {
      redirect: [
        "Ask me about {t} and I shall have something to say.",
        "...You have not asked about {t}.",
        "{t}. ...Nobody asked.",
        "There is {t}. ...If you want.",
        "...Ask me about {t}.",
        "{t}. ...That is a thing you could ask.",
        "...I would answer about {t}.",
        "You could ask about {t}. ...I am not going to volunteer it."
      ],
      hint: [
        "Ask me about {t}, Inspector Everest. I shall make it easy for you.",
        "...{t}. Ask me that one.",
        "It is {t}. ...I am telling you so we can get on.",
        "...Ask about {t} and I will say it straight.",
        "{t}. ...That is the one.",
        "...You want {t}. Just ask.",
        "Ask me {t}. ...I will not mess you about.",
        "...{t}, Inspector. Please."
      ],
      impatient: [
        "Are you going to ask me about {t} or not?",
        "...{t}. I have said.",
        "It has been {t} for an hour. ...I know what it looks like.",
        "...You keep not asking about {t}.",
        "{t}. ...Third time.",
        "...I have got a job and a mother and you will not ask about {t}.",
        "{t}. ...Or we can keep sitting.",
        "...Ask about {t}. Then I can go."
      ]
    }
  };

  return { entities: entities, lattice: lattice, banks: banks, tiers: tiers, tierEffects: tierEffects,
           intents: intents, techniqueCounter: techniqueCounter, nudges: nudges };
})();

window.dispatchEvent(new Event("fp-voice-ready"));
