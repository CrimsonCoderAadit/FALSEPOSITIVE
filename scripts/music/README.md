# Rebuilding the score

Build-time only — none of this ships, and the game never runs it.

The five beds in `public/audio/music/` are built from CC0 sources. Requires
`lame` (decode + encode) and numpy:

    python3 -m venv /tmp/fpaudio && /tmp/fpaudio/bin/pip install numpy

    python3            scripts/music/1_search_cc0.py    # Openverse, license=cc0 -> pool.json
    /tmp/fpaudio/bin/python scripts/music/2_analyse.py  # download + measure each candidate
    # edit /tmp/fpmusic/plan.json to name the five chosen sources, then:
    /tmp/fpaudio/bin/python scripts/music/3_build_loops.py public/audio/music 75

## How tracks were chosen

They were chosen on **measured character**, not on titles, because whoever runs
this cannot listen to hundreds of candidates and the metrics are the honest
proxy:

| target        | selected for                                        |
|---------------|-----------------------------------------------------|
| `series`      | lowest spectral centroid, lowest pulse — a held note |
| `investigate` | dark, high low-band energy, a real envelope pulse    |
| `interview`   | flattest dynamics — must not compete with dialogue   |
| `pressure`    | dark with the strongest pulse, still low dynamics    |
| `resolve`     | dark, slow, unresolved, long source                  |

Anyone with ears should re-audition and swap sources in `plan.json`; the loop
construction and the licence bookkeeping are independent of which source is used.

## Loop construction

Given source `x` of length `N` and crossfade `C`, the output is `y = x[0:L]`
with `y[0:C] = x[0:C]*sin + x[L:L+C]*cos` and `L = N-C`. The head of `y`
therefore already contains the crossfaded tail, so `y[end]` joins `y[0]`
continuously — which is exactly the join `AudioBufferSourceNode(loop=true)`
makes. Measured seam discontinuity is 26–70 dB below each track's own RMS.
