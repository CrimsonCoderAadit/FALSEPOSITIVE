/* FALSE POSITIVE — live dialogue client.
   One job: ask /api/speak for a line, and return null the instant anything at
   all goes wrong. Every caller treats null as "use the script", so this file is
   allowed to fail as often as it likes and the game does not notice.

   No key, no prompt and no character bible exists on this side of the wire. */

window.FP_LLM = (function () {

  var TIMEOUT_MS = 3500;
  var demo = false;                 // Ctrl+Shift+D — forces the whole game scripted
  var cache = null;                 // sessionStorage, resolved lazily
  var stats = [];                   // latency samples, for the debug panel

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
      if (!res.ok) return null;
      var body = await res.json();
      var out = shaped(body);
      var ms = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
      stats.push({ ms: Math.round(ms), cached: false, ok: !!out });
      if (stats.length > 200) stats.shift();
      if (out) writeCache(key, out);
      return out;
    } catch (e) {
      stats.push({ ms: Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0), cached: false, ok: false });
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  return {
    speak: speak,
    isDemo: function () { return demo; },
    setDemo: function (v) { demo = !!v; return demo; },
    toggleDemo: function () { demo = !demo; return demo; },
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
