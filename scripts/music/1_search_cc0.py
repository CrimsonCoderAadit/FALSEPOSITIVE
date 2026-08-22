import json, urllib.parse, urllib.request, time, sys

QUERIES = [
 "dark ambient drone", "cinematic ambient", "sustained strings drone", "cello drone",
 "low drone tension", "ambient pad dark", "suspense ambient", "orchestral drone",
 "double bass drone", "eerie ambient", "cinematic tension", "heartbeat pulse low",
 "low pulse ambient", "ambient loop dark", "string pad", "atmosphere dark tension",
]
seen, pool = set(), []
for q in QUERIES:
    url = ("https://api.openverse.org/v1/audio/?q=" + urllib.parse.quote(q) +
           "&license=cc0&page_size=20")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "fp-score-builder"})
        d = json.load(urllib.request.urlopen(req, timeout=30))
    except Exception as e:
        print("skip", q, e, file=sys.stderr); continue
    for r in d.get("results", []):
        u = r.get("url") or ""
        dur = r.get("duration") or 0
        if not u.endswith(".mp3") or u in seen: continue
        if dur < 15000: continue          # need something to work with
        seen.add(u)
        pool.append({
            "q": q, "title": (r.get("title") or "")[:70], "url": u,
            "duration_ms": dur, "license": r.get("license"),
            "license_version": r.get("license_version"),
            "license_url": r.get("license_url"),
            "creator": r.get("creator"), "foreign_landing_url": r.get("foreign_landing_url"),
            "tags": [t.get("name") for t in (r.get("tags") or [])][:12],
        })
    time.sleep(0.4)
json.dump(pool, open("/tmp/fpmusic/pool.json","w"), indent=1)
print("candidates:", len(pool))
by = {}
for p in pool: by[p["license"]] = by.get(p["license"],0)+1
print("licences:", by)
print("duration spread:", sorted(round(p["duration_ms"]/1000) for p in pool)[:6], "...",
      sorted(round(p["duration_ms"]/1000) for p in pool)[-6:])
