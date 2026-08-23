/* FALSE POSITIVE — live dialogue client.
   One job: ask /api/speak for a line, and return null the instant anything at
   all goes wrong. Every caller treats null as "use the script", so this file is
   allowed to fail as often as it likes and the game does not notice.

   No key, no prompt and no character bible exists on this side of the wire. */

// §1c-audit — this file lives inside <helmet>, so the runtime's script
// re-injection can execute it a second time. Unlike the season case.js files
// this isn't a flat data record another script attaches to — it's a stateful
// singleton (demo mode, the circuit-breaker's coldUntil, latency stats) held
// in closure variables. Object.assign can't save that: calling the IIFE
// again to get a merge source would build a second module around a *fresh*
// set of those variables, so even the "same" functions on the result would
// close over reset state. The only correct guard is to skip the second
// call entirely and keep the module — and its live state — that already
// exists.
window.FP_LLM = window.FP_LLM || (function () {

  /* 5s, raised from 3.5s. Eight of 280 answers in the live audit were lost to
     the old abort while the server was still holding a perfectly good reply;
     p95 was 2.0s, so the extra second and a half costs nothing in the common
     case and recovers most of those. The server's own upstream budget is a
     separate 3.5s per call — this one covers the network and the one retry the
     handler is allowed to make when a draft comes back malformed. */
  var TIMEOUT_MS = 5000;
  var demo = false;                 // Ctrl+Shift+D — forces the whole game scripted
  var cache = null;                 // sessionStorage, resolved lazily
  var stats = [];                   // latency samples, for the debug panel
  var coldUntil = 0;                // circuit breaker — see below

  var session = (function () {
    try {
      var k = "fp_session";
      var s = sessionStorage.getItem(k);
      if (!s) { s = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem(k, s); }
      return s;
    } catch (e) { return Math.random().toString(36).slice(2); }
  })();

  function store() {
    if (cache !== null) return cache;
    try { sessionStorage.setItem("fp_probe", "1"); sessionStorage.removeItem("fp_probe"); cache = sessionStorage; }
    catch (e) { cache = false; }
    return cache;
  }

  /* Cheap 32-bit string hash. Cache keys only — nothing here is security. */
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h.toString(36);
  }

  function normalise(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  }

  /* Repeated small talk at a similar mood is the same exchange. Cooperation is
     banded to 0.2 so a trust drift of a hundredth does not miss the cache. */
  function keyFor(characterId, input, cooperation) {
    var band = (Math.round((cooperation || 0) / 0.2) * 0.2).toFixed(1);
    return "fp_llm_" + hash(characterId + "|" + normalise(input) + "|" + band);
  }

  function readCache(key) {
    var s = store();
    if (!s) return null;
    try {
      var v = s.getItem(key);
      if (!v) return null;
      var o = JSON.parse(v);
      return (o && o.segments && o.segments.length) ? o : null;
    } catch (e) { return null; }
  }

  function writeCache(key, value) {
    var s = store();
    if (!s) return;
    try { s.setItem(key, JSON.stringify(value)); }
    catch (e) {
      // Quota. Drop our own keys and give up quietly.
      try { for (var i = s.length - 1; i >= 0; i--) { var k = s.key(i); if (k && k.indexOf("fp_llm_") === 0) s.removeItem(k); } } catch (e2) {}
    }
  }

  function shaped(j) {
    if (!j || j.error || !Array.isArray(j.segments) || !j.segments.length || j.segments.length > 4) return null;
    var segs = [];
    for (var i = 0; i < j.segments.length; i++) {
      var s = j.segments[i];
      if (!s || typeof s.text !== "string" || !s.text.trim()) return null;
      var t = Number(s.tension);
      segs.push({ text: s.text.trim(), tension: isFinite(t) ? Math.max(0, Math.min(1, t)) : 0.2 });
    }
    var d = Number(j.cooperationDelta);
    return {
      segments: segs,
      volunteered: j.volunteered === true,
      cooperationDelta: isFinite(d) ? Math.max(-0.05, Math.min(0.05, d)) : 0
    };
  }

  /* Returns { segments:[{text,tension}], volunteered, cooperationDelta } or null.
     Never throws, never rejects. */
  async function speak(payload) {
    if (demo || !payload || !payload.characterId) return null;

    var key = keyFor(payload.characterId + ":" + (payload.counselTier || 0), payload.playerInput, payload.cooperation);
    var hit = readCache(key);
    if (hit) { stats.push({ ms: 0, cached: true }); return hit; }

    /* Circuit breaker. The upstream free tier is 15 requests a minute, which a
       quick player can outrun; once it says no, every further call this minute
       costs a round trip to be told no again. So after a failure we stop asking
       for a while and serve script instantly, which is what the player would
       have got anyway — only sooner. A quota refusal carries the upstream's own
       retry hint; anything else gets a short pause in case it was a blip. */
    if (Date.now() < coldUntil) { stats.push({ ms: 0, cold: true }); return null; }

    var ac = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ac ? setTimeout(function () { ac.abort(); }, TIMEOUT_MS) : null;
    var t0 = (typeof performance !== "undefined" ? performance.now() : Date.now());
    try {
      var res = await fetch("/api/speak", {
        method: "POST",
        headers: { "content-type": "application/json", "x-fp-session": session },
        body: JSON.stringify(payload),
        signal: ac ? ac.signal : undefined
      });
      if (!res.ok) { coldUntil = Date.now() + 5000; return null; }
      var body = await res.json();
      var out = shaped(body);
      var ms = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
      stats.push({ ms: Math.round(ms), cached: false, ok: !!out });
      if (stats.length > 200) stats.shift();
      if (out) writeCache(key, out);
      else coldUntil = Date.now() + (body && body.reason === "quota" ? Math.max(5, body.retryAfter || 20) : 5) * 1000;
      return out;
    } catch (e) {
      stats.push({ ms: Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0), cached: false, ok: false });
      coldUntil = Date.now() + 5000;
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  return {
    speak: speak,
    isDemo: function () { return demo; },
    setDemo: function (v) { demo = !!v; coldUntil = 0; return demo; },
    toggleDemo: function () { demo = !demo; coldUntil = 0; return demo; },
    isCold: function () { return Date.now() < coldUntil; },
    clearCold: function () { coldUntil = 0; },
    latency: function () {
      var live = stats.filter(function (s) { return !s.cached; }).map(function (s) { return s.ms; }).sort(function (a, b) { return a - b; });
      if (!live.length) return null;
      var at = function (q) { return live[Math.min(live.length - 1, Math.floor(q * live.length))]; };
      return { n: live.length, median: at(0.5), p95: at(0.95), cached: stats.length - live.length };
    },
    session: session
  };
})();

window.dispatchEvent(new Event("fp-llm-ready"));
