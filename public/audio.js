/* FALSE POSITIVE — audio bus.
 *
 * Web Audio rather than bare <audio> elements, because the whole point is gain
 * nodes: the score has to duck under narration and under the four moments where
 * the room should go quiet.
 *
 *   destination
 *     └── masterGain
 *           ├── musicGain      base 0.22, hard-capped at 0.30
 *           │     ├── trackA gain   (equal-power crossfade pair)
 *           │     └── trackB gain
 *           └── narrationGain  base 1.00
 *
 * Nothing here reads or writes localStorage. All state lives in G.audio, owned
 * by the component. Nothing starts before a user gesture; if the context cannot
 * be created or resumed, every call becomes a no-op and the game runs silently.
 */
(function () {
  "use strict";

  var MUSIC_CAP = 0.30;          // §7 — score, not soundtrack
  var DUCK_NARRATION = 0.06;
  var DUCK_EVENT = 0.10;
  var DUCK_IN_MS = 400;
  var DUCK_OUT_MS = 900;
  var EVENT_DUCK_MS = 600;
  var XFADE_MS = 1200;
  var XFADE_COUNSEL_MS = 2000;   // §4 — the one swap that should be noticeable

  var BASE = "./audio/music/";
  var TRACKS = {
    series:      "series.mp3",
    investigate: "investigate.mp3",
    interview:   "interview.mp3",
    pressure:    "pressure.mp3",
    resolve:     "resolve.mp3"
  };

  // §1 screen -> track. `cliff` and `mbeki` are not named in the brief; cliff sits
  // between episodes so it takes the investigation bed, and the Mbeki call is an
  // overlay on the series frame.
  var SCREEN_TRACK = {
    cold: "series", agent: "series", hub: "series", mbeki: "series",
    select: "investigate", brief: "investigate", back: "investigate",
    interstitial: "investigate", recap: "investigate", cliff: "investigate",
    play: "interview",
    acc: "pressure",
    // §1 — "season2" (the S2-unlock reveal shown between a correct S1 verdict and
    // debrief) was missing from this map. trackFor() fell through to null, and
    // setScreen() treats "no track for this screen" as "stop the bus" — so the
    // score cut to silence at the reveal and had to restart from nothing on the
    // very next screen. Both neighbours play "resolve", so this screen does too.
    verdict: "resolve", season2: "resolve", debrief: "resolve", epilogue: "resolve"
  };

  var ctx = null, master = null, musicGain = null, narrationGain = null;
  var buffers = {};              // name -> AudioBuffer (decoded once, reused)
  var loading = {};              // name -> Promise (decode)
  var fetching = {};             // name -> Promise (byte fetch)
  var bytes = {};                // name -> ArrayBuffer, fetched before the context exists
  var current = null;            // { name, src, gain }
  var previous = null;
  var G = null;
  var dead = false;              // audio unavailable: every call is a no-op
  var armed = false;             // §6 — stays false until a real user gesture
  var narrating = false;
  var eventDuckUntil = 0;
  var eventTimer = null;
  var envelopeLog = [];          // §8 — gain envelope, for verification

  function now() { return ctx ? ctx.currentTime : 0; }
  function ms(x) { return x / 1000; }

  function logGain(label, from, to, dur) {
    envelopeLog.push({ t: Math.round((ctx ? ctx.currentTime : 0) * 1000),
                       label: label, from: +from.toFixed(4), to: +to.toFixed(4), ms: dur });
    if (envelopeLog.length > 200) envelopeLog.shift();
  }

  // §7 — respect an OS-level reduced-audio preference if the browser exposes one.
  // No such media feature is standardised yet, so this probes for the proposed
  // spellings and only applies one the browser actually understands. It is
  // deliberately independent of prefers-reduced-motion, which must not affect audio.
  function osPrefersReducedAudio() {
    if (typeof matchMedia !== "function") return false;
    var candidates = ["(prefers-reduced-audio: reduce)", "(prefers-reduced-sound: reduce)"];
    for (var i = 0; i < candidates.length; i++) {
      try {
        var mq = matchMedia(candidates[i]);
        // an unsupported feature parses to "not all"; only trust a real match
        if (mq && mq.media !== "not all" && mq.matches) return true;
      } catch (e) {}
    }
    return false;
  }

  function musicBase() {
    if (!G || !G.audio || !G.audio.musicOn) return 0;
    return Math.min(MUSIC_CAP, Math.max(0, G.audio.musicVol));
  }
  function narrationBase() {
    if (!G || !G.audio || !G.audio.narrationOn) return 0;
    var v = (typeof G.audio.narrationVol === "number") ? G.audio.narrationVol : 1;
    return Math.max(0, Math.min(1, v));
  }
  // Duck targets are absolute levels. If the user has set music quieter than the
  // duck floor, ducking must not make it louder.
  function musicTarget() {
    var base = musicBase();
    if (narrating) return Math.min(base, DUCK_NARRATION);
    if (eventDuckUntil > Date.now()) return Math.min(base, DUCK_EVENT);
    return base;
  }

  function rampMusic(durMs, label) {
    if (dead || !musicGain) return;
    var to = musicTarget(), from = musicGain.gain.value, t = now();
    try {
      musicGain.gain.cancelScheduledValues(t);
      musicGain.gain.setValueAtTime(from, t);
      musicGain.gain.linearRampToValueAtTime(to, t + ms(durMs));   // §3 — never abrupt
    } catch (e) {}
    logGain(label, from, to, durMs);
  }

  function ensure() {
    if (dead) return null;
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || osPrefersReducedAudio()) { dead = true; return null; }
    try {
      ctx = new AC();
      master = ctx.createGain();       master.gain.value = 1;
      musicGain = ctx.createGain();    musicGain.gain.value = musicBase();
      narrationGain = ctx.createGain();narrationGain.gain.value = narrationBase();
      musicGain.connect(master);
      narrationGain.connect(master);
      master.connect(ctx.destination);
    } catch (e) { dead = true; ctx = null; }
    return ctx;
  }

  // Byte fetch only — safe before any gesture, because it touches no AudioContext.
  function fetchBytes(name) {
    if (!TRACKS[name]) return Promise.resolve(null);
    if (bytes[name]) return Promise.resolve(bytes[name]);
    if (fetching[name]) return fetching[name];
    fetching[name] = fetch(BASE + TRACKS[name])
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (b) { bytes[name] = b; delete fetching[name]; return b; })
      .catch(function () { delete fetching[name]; return null; });
    return fetching[name];
  }

  function load(name) {
    if (dead || !TRACKS[name]) return Promise.resolve(null);
    if (buffers[name]) return Promise.resolve(buffers[name]);
    if (loading[name]) return loading[name];
    var c = ensure();
    if (!c) return Promise.resolve(null);
    loading[name] = fetchBytes(name)
      .then(function (buf) {
        if (!buf) throw new Error("no bytes");
        buf = buf.slice(0);        // decodeAudioData detaches the buffer
        return new Promise(function (res, rej) {
          var done = false;
          var ok = function (b) { if (done) return; done = true; res(b); };
          var fail = function (e) { if (done) return; done = true; rej(e); };
          try {
            var p = c.decodeAudioData(buf, ok, fail);
            if (p && p.then) p.then(ok, fail);
          } catch (e) { fail(e); }
        });
      })
      .then(function (b) { buffers[name] = b; delete loading[name]; return b; })
      .catch(function () { delete loading[name]; return null; });   // §6 — silent
    return loading[name];
  }

  // §5 — AudioBufferSourceNode + loop:true. The <audio> loop attribute gaps
  // audibly between iterations; a buffer source loops sample-accurately inside
  // the same decoded buffer, so there is no gap and no second decode.
  function startSource(buffer, gainValue) {
    var g = ctx.createGain();
    g.gain.value = gainValue;
    g.connect(musicGain);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = buffer.duration;
    src.connect(g);
    src.start(0);
    return { src: src, gain: g };
  }

  // Equal-power crossfade: cos/sin curves, so perceived loudness holds flat
  // across the fade instead of dipping in the middle the way a linear pair does.
  function curve(from, to, up) {
    var N = 48, a = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      var x = i / (N - 1);
      var k = up ? Math.sin(x * Math.PI / 2) : Math.cos(x * Math.PI / 2);
      a[i] = from + (to - from) * k * k;
    }
    // guarantee the endpoints land exactly
    a[0] = from; a[N - 1] = to;
    return a;
  }

  function killNode(node) {
    if (!node) return;
    try { node.src.stop(0); } catch (e) {}
    try { node.src.disconnect(); } catch (e) {}
    try { node.gain.disconnect(); } catch (e) {}
  }

  function stopNode(node, fadeMs) {
    if (!node) return;
    var t = now();
    try {
      node.gain.gain.cancelScheduledValues(t);
      node.gain.gain.setValueCurveAtTime(curve(node.gain.gain.value, 0.0001, false), t, ms(fadeMs));
    } catch (e) {}
    try { node.src.stop(t + ms(fadeMs) + 0.05); } catch (e) {}
    var n = node;
    setTimeout(function () {
      try { n.src.disconnect(); } catch (e) {}
      try { n.gain.disconnect(); } catch (e) {}
      if (previous && previous.node === n) previous = null;
    }, fadeMs + 200);
  }

  var API = {
    /* ---------------- lifecycle ---------------- */
    attach: function (gameState) { G = gameState; },

    // Called from the first user gesture. Browsers block audio before one.
    resume: function () {
      armed = true;
      var c = ensure();
      if (!c) return Promise.resolve(false);
      var p = (c.state === "suspended" && c.resume) ? c.resume() : Promise.resolve();
      return Promise.resolve(p).then(function () { return ctx.state === "running"; })
                               .catch(function () { return false; });   // §6 — silent
    },

    available: function () { return !dead && !!ctx; },
    state: function () { return ctx ? ctx.state : (dead ? "unavailable" : "uncreated"); },

    /* ---------------- track selection ---------------- */
    trackFor: function (scr, opts) {
      opts = opts || {};
      if (scr === "play" && opts.counsel) return "pressure";     // §4
      return SCREEN_TRACK[scr] || null;
    },

    // §4 — crossfade, never cut. If the target is already playing, do nothing:
    // the track must not restart when the player moves between screens that
    // share a bed.
    setScreen: function (scr, opts) {
      opts = opts || {};
      var want = API.trackFor(scr, opts);
      if (!want) { API.stopMusic(); return Promise.resolve(null); }
      if (current && current.name === want) return Promise.resolve(want);
      // §6 — creating a context or starting a source is forbidden until a gesture.
      if (!armed) { API.preload(want); return Promise.resolve(null); }
      var c = ensure();
      if (!c || c.state !== "running") { API.preload(want); return Promise.resolve(null); }
      var fade = opts.fadeMs || (want === "pressure" && current && current.name === "interview"
        ? XFADE_COUNSEL_MS : XFADE_MS);
      return load(want).then(function (buf) {
        if (!buf || dead) return null;
        if (current && current.name === want) return want;       // raced; leave it alone
        var old = current;
        if (previous && previous !== old) { killNode(previous.node); previous = null; }
        var node = startSource(buf, 0.0001);
        try {
          node.gain.gain.setValueCurveAtTime(curve(0.0001, 1, true), now(), ms(fade));
        } catch (e) { node.gain.gain.value = 1; }
        current = { name: want, src: node.src, gain: node.gain, node: node };
        if (old) { previous = old; stopNode(old.node, fade); }
        logGain("crossfade->" + want, 0, 1, fade);
        return want;
      });
    },

    // §5 lazy load: only series is fetched at boot, the rest when their screen
    // is first approached.
    // Before a gesture this warms the byte cache only; once the context is
    // running it decodes too. Either way it never forces a context into being.
    preload: function (name) {
      if (!ctx) return fetchBytes(name);
      return load(name);
    },
    preloadForScreen: function (scr, opts) {
      var n = API.trackFor(scr, opts);
      return n ? API.preload(n) : Promise.resolve(null);
    },

    stopMusic: function (fadeMs) {
      if (current) { stopNode(current.node, fadeMs == null ? 600 : fadeMs); current = null; }
    },

    /* ---------------- §3 ducking ---------------- */
    narrationStart: function () {
      narrating = true;
      rampMusic(DUCK_IN_MS, "duck:narration-start");
    },
    narrationEnd: function () {
      narrating = false;
      rampMusic(DUCK_OUT_MS, "duck:narration-end");
    },
    // an objection sustaining, a contradiction firing, VERITAS crossing 0.85,
    // the accusation locking — the room going quiet for 600ms
    duckEvent: function (reason) {
      eventDuckUntil = Date.now() + EVENT_DUCK_MS;
      rampMusic(DUCK_IN_MS, "duck:" + (reason || "event"));
      if (eventTimer) clearTimeout(eventTimer);
      eventTimer = setTimeout(function () {
        eventTimer = null;
        if (Date.now() >= eventDuckUntil) rampMusic(DUCK_OUT_MS, "restore:" + (reason || "event"));
      }, EVENT_DUCK_MS);
    },

    /* ---------------- narration routing ---------------- */
    // Routes a narration <audio> element through narrationGain so the mix is one
    // graph. Returns false if the bus is unavailable, in which case the caller
    // should just play the element directly.
    routeNarration: function (el) {
      var c = ensure();
      if (!c || c.state !== "running" || !el) return false;
      try {
        var src = c.createMediaElementSource(el);
        src.connect(narrationGain);
        el.__fpNode = src;
        return true;
      } catch (e) { return false; }
    },
    unrouteNarration: function (el) {
      if (el && el.__fpNode) { try { el.__fpNode.disconnect(); } catch (e) {} el.__fpNode = null; }
    },

    /* ---------------- §6 controls ---------------- */
    apply: function () {
      if (dead || !ctx) return;
      rampMusic(200, "settings");
      try {
        var t = now();
        narrationGain.gain.cancelScheduledValues(t);
        narrationGain.gain.setValueAtTime(narrationGain.gain.value, t);
        narrationGain.gain.linearRampToValueAtTime(narrationBase(), t + 0.2);
      } catch (e) {}
    },

    /* ---------------- §7 teardown ---------------- */
    stopAll: function () {
      if (eventTimer) { clearTimeout(eventTimer); eventTimer = null; }
      if (current) killNode(current.node || current);
      if (previous) killNode(previous.node || previous);
      current = previous = null;
      narrating = false;
      eventDuckUntil = 0;
    },
    close: function () {
      API.stopAll();
      if (ctx && ctx.close) { try { ctx.close(); } catch (e) {} }
      ctx = master = musicGain = narrationGain = null;
      buffers = {}; loading = {}; fetching = {};
      armed = false;
    },

    /* ---------------- verification hooks ---------------- */
    debug: function () {
      return {
        state: API.state(),
        current: current ? current.name : null,
        musicGain: musicGain ? +musicGain.gain.value.toFixed(4) : null,
        narrationGain: narrationGain ? +narrationGain.gain.value.toFixed(4) : null,
        musicTarget: +musicTarget().toFixed(4),
        narrating: narrating,
        eventDucked: eventDuckUntil > Date.now(),
        loaded: Object.keys(buffers),
        loadedDurations: Object.keys(buffers).reduce(function (o, k) { o[k] = +buffers[k].duration.toFixed(2); return o; }, {}),
        liveNodes: (current ? 1 : 0) + (previous ? 1 : 0),
        cap: MUSIC_CAP,
        envelope: envelopeLog.slice(-40)
      };
    },
    clearEnvelope: function () { envelopeLog = []; },
    constants: { MUSIC_CAP: MUSIC_CAP, DUCK_NARRATION: DUCK_NARRATION, DUCK_EVENT: DUCK_EVENT,
                 DUCK_IN_MS: DUCK_IN_MS, DUCK_OUT_MS: DUCK_OUT_MS, EVENT_DUCK_MS: EVENT_DUCK_MS,
                 XFADE_MS: XFADE_MS, XFADE_COUNSEL_MS: XFADE_COUNSEL_MS },
    tracks: TRACKS,
    screenTrack: SCREEN_TRACK
  };

  window.FP_AUDIO = API;
})();
