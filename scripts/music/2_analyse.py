import json, os, subprocess, wave, sys
import numpy as np
POOL = json.load(open("/tmp/fpmusic/pool.json"))
cands = [p for p in POOL if 30000 <= p["duration_ms"] <= 420000]
DL="/tmp/fpmusic/dl"; TMP="/tmp/fpmusic/tmp.wav"

def read_wav(path):
    with wave.open(path,"rb") as w:
        n,ch,sw,sr = w.getnframes(),w.getnchannels(),w.getsampwidth(),w.getframerate()
        raw=w.readframes(n)
    a=np.frombuffer(raw,dtype=np.int16).astype(np.float32)/32768.0
    if ch==2: a=a.reshape(-1,2).mean(axis=1)
    return a,sr

def analyse(a,sr):
    if a.size<sr: return None
    peak=float(np.max(np.abs(a))) or 1e-9
    a=a/peak
    hop,win=sr//20,sr//10
    nf=max(1,(len(a)-win)//hop)
    fr=np.lib.stride_tricks.as_strided(a,shape=(nf,win),strides=(a.strides[0]*hop,a.strides[0]))
    rms=np.sqrt((fr**2).mean(axis=1))+1e-9; db=20*np.log10(rms)
    spec=np.abs(np.fft.rfft(a*np.hanning(len(a)))); freqs=np.fft.rfftfreq(len(a),1/sr)
    cen=float((spec*freqs).sum()/(spec.sum()+1e-9))
    low=float(spec[(freqs>20)&(freqs<250)].sum()/(spec.sum()+1e-9))
    hi=float(spec[freqs>=4000].sum()/(spec.sum()+1e-9))
    env=rms-rms.mean(); ac=np.correlate(env,env,mode="full")[len(env)-1:]; ac=ac/(ac[0]+1e-9)
    lo,hl=int(.3*20),min(len(ac)-1,int(2.0*20))
    pulse=float(ac[lo:hl].max()) if hl>lo else 0.
    return dict(dur=len(a)/sr,centroid=cen,low=low,high=hi,
                silence=float((db<-35).mean()),rms_db=float(db.mean()),dyn=float(db.std()),pulse=pulse)

out=[]
for i,p in enumerate(cands):
    mp3=os.path.join(DL,f"{i:03d}.mp3")
    if not os.path.exists(mp3) or os.path.getsize(mp3)<20000: continue
    try:
        subprocess.run(["lame","--quiet","--decode",mp3,TMP],check=True,
                       stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        a,sr=read_wav(TMP); m=analyse(a,sr)
        if not m: continue
        p.update(m); p["file"]=mp3; p["idx"]=i; out.append(p)
    except Exception as e: pass
json.dump(out,open("/tmp/fpmusic/analysed_partial.json","w"),indent=1)
print(f"{len(out)} analysed\n")
print(f"{'idx':>4} {'title':38s} {'dur':>7} {'cen':>7} {'low':>5} {'sil':>5} {'dyn':>5} {'pulse':>5}")
for p in sorted(out,key=lambda x:x['centroid']):
    print(f"{p['idx']:4d} {p['title'][:38]:38s} {p['dur']:6.1f}s {p['centroid']:6.0f} {p['low']:5.2f} {p['silence']:5.2f} {p['dyn']:5.1f} {p['pulse']:5.2f}")
