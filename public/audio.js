/* FALSE POSITIVE — audio bus.
 *
 * Web Audio rather than bare <audio> elements, because the whole point is gain
 * nodes: the score has to duck under narration and under every other moment
 * where the room should go quiet, and a "more weight" pass has to be layerable
 * on top of the score without ever switching to a different piece of music.
 *
 *   destination
 *     └── masterGain
 *           ├── musicGain          base 0.22, hard-capped at 0.30
 *           │     ├── trackGain    the one continuous score (pressure.mp3)
 *           │     └── layerGain    a second copy of the same buffer, silent
 *           │                      until counsel arrives / the board opens —
 *           │                      "same music, more weight", never a swap
 *           └── narrationGain      base 1.00
 *
 * §1 — one track for the whole session. The score used everywhere used to be
 * "interview.mp3", an eerie ambient texture that read as unpleasant rather
 * than tense; "pressure.mp3" (previously reserved for the accusation screen)
 * is the good one, so it is now the base score for every screen in the game.
 * "interview" is gone from TRACKS entirely — there is no path left that can
 * load or play it.
 *
 * §2 — ducking now covers every moment the music competes with something:
 * narration, NPC dialogue typing, an objection sustaining, a contradiction
 * firing, VERITAS crossing 0.85, counsel arriving, the accusation locking,
 * the verdict revealing. Ducks never stack: at any instant the target is the
 * LOWEST level among everything currently active, so overlapping events
 * merge into one dip instead of compounding, and letting go of one duck
 * while another is still held produces no audible change — the restore only
 * actually happens once the last active duck releases.
 *
 * Nothing here reads or writes localStorage. All state lives in G.audio, owned
 * by the component. Nothing starts before a user gesture; if the context cannot
 * be created or resumed, every call becomes a no-op and the game runs silently.
 */
(function () {
  "use strict";

  var MUSIC_CAP = 0.30;          // §7 — score, not soundtrack
  var DUCK_IN_MS = 400;          // shared attack for every duck — always linear, never abrupt
  var XFADE_MS = 1200;           // the one-time fade up from silence when the score first starts

  var BASE = "./audio/music/";
  // §1 — "interview.mp3" (the eerie ambient texture) has been removed from
  // this registry entirely. "pressure" is the only score in the game now;
  // series.mp3 / investigate.mp3 / resolve.mp3 / interview.mp3 stay on disk,
  // unreferenced, in case a future season wants source stems, but nothing in
  // this file can fetch, decode or play them any more.
  var TRACKS = {
    pressure: "pressure.mp3"
  };

  // §1b — every screen maps to the same single track. The table stays
  // explicit (rather than collapsing to "any screen plays pressure") so a
  // screen id typo'd elsewhere still shows up here instead of silently
  // resolving through a fallback.
  var SCREEN_TRACK = {
    cold: "pressure", agent: "pressure", hub: "pressure", mbeki: "pressure",
    select: "pressure", brief: "pressure", back: "pressure",
    interstitial: "pressure", recap: "pressure", cliff: "pressure",
    play: "pressure", acc: "pressure",
    verdict: "pressure", season2: "pressure", debrief: "pressure", epilogue: "pressure"
  };

  // §2 — level: the absolute gain floor while this reason is active.
  // outMs: how long the ramp back to base takes once this is the reason that
  // stops being active (state ducks: narration/typing) or once its hold
  // expires (event ducks: everything else, via holdMs).
  var DUCKS = {
    narration:     { level: 0.06, outMs: 900 },                    // state — narrationStart/End
    typing:        { level: 0.12, outMs: 600 },                    // state — type()/finish()
    objection:     { level: 0.08, outMs: 900, holdMs: 800 },       // event
    contradiction: { level: 0.08, outMs: 900, holdMs: 800 },       // event
    veritas:       { level: 0.10, outMs: 900, holdMs: 600 },       // event
    counsel:       { level: 0.08, outMs: 900, holdMs: 1200 },      // event
    accusation:    { level: 0.06, outMs: 900, holdMs: 1500 },      // event
    verdict:       { level: 0.06, outMs: 900, holdMs: 2000 }       // event
  };

  var LAYER_TARGET = 0.55;       // §1d — the layer's own gain when "on", relative to the base track
  var LAYER_RAMP_MS = 1200;

  var ctx = null, master = null, musicGain = null, narrationGain = null;
  var buffers = {};              // name -> AudioBuffer (decoded once, reused)
  var loading = {};              // name -> Promise (decode)
  var fetching = {};             // name -> Promise (byte fetch)
  var bytes = {};                // name -> ArrayBuffer, fetched before the context exists
  var current = null;            // { name, src, gain, node } — the base track
  var previous = null;
  var layerNode = null;          // { src, gain } — the "more weight" copy of the same buffer
  var layerOn = false;
  var G = null;
  var dead = false;              // audio unavailable: every call is a no-op
  var armed = false;             // §6 — stays false until a real user gesture
  var activeDucks = {};          // reason -> true, for every reason currently holding the floor down
  var duckTimers = {};           // reason -> timeout id, for event ducks' auto-release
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

  // §2 — the lowest level among every reason currently holding a duck, or
  // null if nothing is active. "Lowest" is "most ducked" since these are
  // absolute gain floors, so this is exactly "ducks don't stack — take the
  // lower value": two simultaneous ducks produce one target, not a compounded one.
  function activeDuckLevel() {
    var min = null;
    for (var k in activeDucks) {
      if (!activeDucks[k] || !DUCKS[k]) continue;
      if (min === null || DUCKS[k].level < min) min = DUCKS[k].level;
    }
    return min;
  }
  // Duck targets are absolute levels. If the user has set music quieter than the
  // duck floor, ducking must not make it louder.
  function musicTarget() {
    var base = musicBase();
    var duckLevel = activeDuckLevel();
    if (duckLevel !== null) return Math.min(base, duckLevel);
    return base;
  }

  function rampMusic(durMs, label) {
    if (dead || !musicGain) return;
    var to = musicTarget(), from = musicGain.gain.value, t = now();
    try {
      musicGain.gain.cancelScheduledValues(t);
      musicGain.gain.setValueAtTime(from, t);
      musicGain.gain.linearRampToValueAtTime(to, t + ms(durMs));   // §2 — always linear, never abrupt
    } catch (e) {}
    logGain(label, from, to, durMs);
  }

  // §2 — begin (or refresh) a duck. Always ramps in over the same DUCK_IN_MS
  // regardless of reason, so the attack is consistent everywhere; only the
  // restore duration is reason-specific.
  function duckBegin(reason) {
    if (!DUCKS[reason]) return;
    activeDucks[reason] = true;
    if (duckTimers[reason]) { clearTimeout(duckTimers[reason]); duckTimers[reason] = null; }
    rampMusic(DUCK_IN_MS, "duck:" + reason);
  }
  // End a state duck (narration, typing): the reason stops holding the floor
  // down. If another reason is still active the target does not actually
  // move — this IS "extend the restore" — and the ramp only becomes audible
  // once the last active duck releases, using THAT reason's own outMs.
  function duckEnd(reason) {
    if (!DUCKS[reason] || !activeDucks[reason]) return;
    activeDucks[reason] = false;
    rampMusic(DUCKS[reason].outMs, "restore:" + reason);
  }
  // One-shot event duck: duck now, hold at that level for DUCKS[reason].holdMs,
  // then auto-release exactly like duckEnd. Re-triggering while already held
  // (e.g. two contradictions close together) restarts the hold window rather
  // than layering a second duck.
  function duckPulse(reason) {
    if (!DUCKS[reason]) return;
    duckBegin(reason);
    if (duckTimers[reason]) clearTimeout(duckTimers[reason]);
    duckTimers[reason] = setTimeout(function () {
      duckTimers[reason] = null;
      duckEnd(reason);
    }, DUCKS[reason].holdMs);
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

  // §1d — "same music, more weight": a second, independent playback of the
  // exact same buffer already backing `current`, mixed in via its own gain
  // (silent until switched on). It feeds into musicGain like the base track
  // does, so every duck above still attenuates it proportionally — turning
  // the layer on never fights a duck in progress.
  function ensureLayer() {
    if (layerNode || dead) return Promise.resolve(layerNode);
    return load("pressure").then(function (buf) {
      if (!buf || dead || layerNode) return layerNode;
      var g = ctx.createGain();
      g.gain.value = 0;
      g.connect(musicGain);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(g);
      src.start(0);
      layerNode = { src: src, gain: g };
      return layerNode;
    });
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
    // §1 — always "pressure", for any mapped screen. `opts` is accepted for
    // call-site compatibility but no longer changes which track plays —
    // counsel/accusation no longer swap pieces, they use setPressureLayer.
    trackFor: function (scr) {
      return SCREEN_TRACK[scr] || null;
    },

    // §1 — crossfade only ever happens once, fading up from silence when the
    // score first starts. Every later call for a screen already mapped to
    // "pressure" is a no-op (current.name === want), so nothing crossfades
    // again for the rest of the session — one continuous piece of music.
    setScreen: function (scr) {
      var want = API.trackFor(scr);
      if (!want) { API.stopMusic(); return Promise.resolve(null); }
      if (current && current.name === want) return Promise.resolve(want);
      // §6 — creating a context or starting a source is forbidden until a gesture.
      if (!armed) { API.preload(want); return Promise.resolve(null); }
      var c = ensure();
      if (!c || c.state !== "running") { API.preload(want); return Promise.resolve(null); }
      var fade = XFADE_MS;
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

    // §5 lazy load: only the one track exists now, fetched at boot.
    // Before a gesture this warms the byte cache only; once the context is
    // running it decodes too. Either way it never forces a context into being.
    preload: function (name) {
      if (!ctx) return fetchBytes(name);
      return load(name);
    },
    preloadForScreen: function (scr) {
      var n = API.trackFor(scr);
      return n ? API.preload(n) : Promise.resolve(null);
    },

    stopMusic: function (fadeMs) {
      if (current) { stopNode(current.node, fadeMs == null ? 600 : fadeMs); current = null; }
      if (layerNode) { stopNode(layerNode, fadeMs == null ? 600 : fadeMs); layerNode = null; layerOn = false; }
    },

    // §1d — turn the "more weight" layer on or off. Idempotent: calling with
    // the same state twice does not re-ramp. Safe to call before the layer
    // exists yet (e.g. counsel arrives before the base track has finished
    // loading) — it creates the layer node first, silently, then ramps.
    setPressureLayer: function (active) {
      if (dead) return;
      active = !!active;
      if (active === layerOn && layerNode) return;
      layerOn = active;
      ensureLayer().then(function (node) {
        if (!node) return;
        var t = now(), from = node.gain.gain.value, to = active ? LAYER_TARGET : 0;
        try {
          node.gain.gain.cancelScheduledValues(t);
          node.gain.gain.setValueAtTime(from, t);
          node.gain.gain.linearRampToValueAtTime(to, t + ms(LAYER_RAMP_MS));
        } catch (e) {}
        logGain(active ? "layer:on" : "layer:off", from, to, LAYER_RAMP_MS);
      });
    },
    pressureLayerOn: function () { return layerOn; },

    /* ---------------- §2 ducking ---------------- */
    // State ducks: begin/end pairs, held for as long as the caller says the
    // condition is true.
    narrationStart: function () { duckBegin("narration"); },
    narrationEnd: function () { duckEnd("narration"); },
    typingStart: function () { duckBegin("typing"); },
    typingEnd: function () { duckEnd("typing"); },

    // Event ducks: one call, the bus times the hold and the release itself.
    // `reason` must be one of: objection, contradiction, veritas, counsel,
    // accusation, verdict.
    duckEvent: function (reason) { duckPulse(reason); },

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
      for (var k in duckTimers) { if (duckTimers[k]) { clearTimeout(duckTimers[k]); duckTimers[k] = null; } }
      activeDucks = {};
      if (current) killNode(current.node || current);
      if (previous) killNode(previous.node || previous);
      if (layerNode) killNode(layerNode);
      current = previous = null;
      layerNode = null; layerOn = false;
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
        activeDucks: Object.keys(activeDucks).filter(function (k) { return activeDucks[k]; }),
        layerOn: layerOn,
        layerGain: layerNode ? +layerNode.gain.gain.value.toFixed(4) : null,
        loaded: Object.keys(buffers),
        loadedDurations: Object.keys(buffers).reduce(function (o, k) { o[k] = +buffers[k].duration.toFixed(2); return o; }, {}),
        liveNodes: (current ? 1 : 0) + (previous ? 1 : 0) + (layerNode ? 1 : 0),
        cap: MUSIC_CAP,
        envelope: envelopeLog.slice(-60)
      };
    },
    clearEnvelope: function () { envelopeLog = []; },
    constants: { MUSIC_CAP: MUSIC_CAP, DUCK_IN_MS: DUCK_IN_MS, XFADE_MS: XFADE_MS,
                 DUCKS: DUCKS, LAYER_TARGET: LAYER_TARGET, LAYER_RAMP_MS: LAYER_RAMP_MS },
    tracks: TRACKS,
    screenTrack: SCREEN_TRACK
  };

  window.FP_AUDIO = API;
})();
