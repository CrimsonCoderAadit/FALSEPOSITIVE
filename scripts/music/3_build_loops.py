"""Build the five seamless score beds from CC0 sources.

Loop construction: given source x of length N and crossfade C, the output is
  y = x[0:L]  with  y[0:C] = x[0:C]*fade_in + x[L:L+C]*fade_out,  L = N-C
so the head of y already contains the crossfaded tail. y[end] therefore joins
y[0] continuously, which is exactly the join AudioBufferSourceNode(loop=true)
makes. Measured afterwards as the discontinuity at the seam.
"""
import json, os, subprocess, wave, sys
import numpy as np

SR = 44100
XF = 4.0                     # seam crossfade, seconds
TARGET_S = float(sys.argv[2]) if len(sys.argv) > 2 else 75.0
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
PLAN = json.load(open("/tmp/fpmusic/plan.json"))

def decode(mp3):
    tmp = "/tmp/fpmusic/_d.wav"
    subprocess.run(["lame", "--quiet", "--decode", mp3, tmp], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    with wave.open(tmp, "rb") as w:
        n, ch, sr = w.getnframes(), w.getnchannels(), w.getframerate()
        a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64) / 32768.0
    if ch == 2: a = a.reshape(-1, 2).mean(axis=1)
    if sr != SR:                                     # linear resample to 44.1k
        t = np.arange(int(len(a) * SR / sr)) * sr / SR
        a = np.interp(t, np.arange(len(a)), a)
    return a

def trim_silence(a, thresh_db=-50):
    e = np.abs(a); thr = (10 ** (thresh_db / 20)) * (e.max() or 1)
    idx = np.where(e > thr)[0]
    return a[idx[0]:idx[-1] + 1] if len(idx) else a

def make_loop(a, target_s, xf=XF):
    """Tile to >= target, then fold the tail into the head so the file loops."""
    C = int(xf * SR)
    if len(a) < 3 * C: C = max(int(0.5 * SR), len(a) // 3)
    need = int(target_s * SR)
    # tile with equal-power joins until long enough
    while len(a) < need + C:
        C2 = min(C, len(a) // 3)
        x = np.linspace(0, np.pi / 2, C2)
        head, tail = a[:C2], a[-C2:]
        joined = tail * np.cos(x) + head * np.sin(x)
        a = np.concatenate([a[:-C2], joined, a[C2:]])
    L = need
    if L + C > len(a): L = len(a) - C
    x = np.linspace(0, np.pi / 2, C)
    y = a[:L].copy()
    # head = incoming head faded up + outgoing tail faded down (equal power)
    y[:C] = a[:C] * np.sin(x) + a[L:L + C] * np.cos(x)
    return y

def norm(a, target_rms_db=-26.0):
    rms = np.sqrt((a ** 2).mean()) or 1e-9
    g = (10 ** (target_rms_db / 20)) / rms
    a = a * g
    peak = np.abs(a).max()
    if peak > 0.97: a = a * (0.97 / peak)             # no clipping
    return a

def seam_error(y):
    """Discontinuity at the loop join, as dB below the track's own RMS."""
    n = 256
    end, start = y[-n:], y[:n]
    step = abs(float(y[-1] - y[0]))                   # sample-level jump
    # spectral/level continuity across the join
    de = abs(float(np.sqrt((end ** 2).mean()) - np.sqrt((start ** 2).mean())))
    rms = float(np.sqrt((y ** 2).mean())) or 1e-9
    return dict(sample_jump=step, jump_db=20 * np.log10(step / rms + 1e-12),
                rms_delta_db=20 * np.log10(de / rms + 1e-12))

def write_wav(path, a):
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())

report = []
for name, meta in PLAN.items():
    src = meta["file"]
    a = decode(src)
    a = trim_silence(a)
    y = make_loop(a, TARGET_S)
    y = norm(y)
    wav = os.path.join(OUT, name + ".wav"); mp3 = os.path.join(OUT, name + ".mp3")
    write_wav(wav, y)
    subprocess.run(["lame", "--quiet", "-b", "128", "-m", "m", "--resample", "44.1",
                    wav, mp3], check=True)
    os.remove(wav)
    se = seam_error(y)
    report.append(dict(name=name, dur=len(y) / SR, bytes=os.path.getsize(mp3),
                       src_dur=len(a) / SR, **se, **{k: meta[k] for k in
                       ("title", "url", "license", "license_version", "license_url",
                        "creator", "foreign_landing_url")}))
    print(f"{name:12s} {len(y)/SR:6.1f}s  {os.path.getsize(mp3)/1024:7.1f} KB  "
          f"seam jump {se['jump_db']:7.1f} dB below RMS   <- {meta['title'][:38]}")

total = sum(r["bytes"] for r in report)
print(f"\nTOTAL {total/1048576:.2f} MB  (cap 6.00 MB)  {'OK' if total <= 6*1048576 else 'OVER'}")
json.dump(report, open("/tmp/fpmusic/build_report.json", "w"), indent=1)
