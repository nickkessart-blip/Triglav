"""Original modal score for Triglav. Deterministic offline synthesis, no samples.

Rebuild: Python 3 + numpy + ffmpeg. Runtime uses the encoded MP3s only.
All phrases have 16 bars; reverb/late notes wrap through the loop boundary.
"""
from pathlib import Path
import json, subprocess, wave
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/music'
OUT.mkdir(parents=True,exist_ok=True)
SR=32000
THEMES={
 'title':       (72, 50, .24, .25, .10),
 'hub':         (76, 50, .22, .28, .05),
 'caves':       (60, 50, .12, .18, .02),
 'arena_forest':(104,50, .20, .25, .21),
 'arena_swamp': (84, 48, .18, .18, .19),
 'arena_stone': (96, 46, .23, .16, .26),
 'arena_ice':   (112,53, .15, .26, .18),
 'boss':        (128,50, .27, .24, .31),
 'ritual':      (65, 45, .28, .17, .08),
}
MOTIF=[0,7,10,7,5,3,2,0,0,3,7,12,10,7,5,2]
SCALE=[0,2,3,5,7,8,10]

def note(hz,duration,kind,rng):
 t=np.arange(max(8,int(duration*SR)),dtype=np.float64)/SR
 if kind=='pad':
  s=sum(np.sin(2*np.pi*hz*k*t+(.2 if k%2 else -.2))*1/k**1.7 for k in range(1,7))
  s+=.18*np.sin(2*np.pi*hz*1.002*t)
  env=np.minimum(1,t/.45)*np.minimum(1,(duration-t)/.7)
 elif kind=='pluck':
  s=sum(np.sin(2*np.pi*hz*k*t)*np.exp(-t*(1.4+k*.5))/k**1.5 for k in range(1,9))
  env=np.minimum(1,t/.007)*np.minimum(1,(duration-t)/.08)
 elif kind=='flute':
  phase=2*np.pi*hz*t+.014*np.sin(2*np.pi*4.7*t)
  s=np.sin(phase)+.23*np.sin(phase*2)+.05*np.sin(phase*3)
  env=np.minimum(1,t/.13)*np.minimum(1,(duration-t)/.24)
 elif kind=='bass':
  s=np.sin(2*np.pi*hz*t)+.23*np.sin(4*np.pi*hz*t)
  env=np.minimum(1,t/.025)*np.exp(-t*1.8)*np.minimum(1,(duration-t)/.08)
 elif kind=='drum':
  s=np.sin(2*np.pi*(48*t+45*(1-np.exp(-t*22))/22))*np.exp(-t*12)
  noise=rng.normal(0,1,len(t)); s+=noise*.1*np.exp(-t*55)
  env=np.minimum(1,t/.001)*np.minimum(1,(duration-t)/.04)
 else:
  noise=rng.normal(0,1,len(t));s=(noise-np.roll(noise,1))*.3
  env=np.exp(-t*35)*np.minimum(1,t/.002)
 return (s*np.clip(env,0,1)).astype(np.float32)

def compose(name,cfg,seed):
 bpm,root,padvol,pluckvol,drumvol=cfg
 beat=60/bpm;duration=64*beat;n=round(duration*SR)
 mix=np.zeros((n,2),np.float32);rng=np.random.default_rng(seed)
 def add(midi,start,dur,kind,amp,pan=0):
  signal=note(440*2**((midi-69)/12),dur,kind,rng)*amp
  pos=round(start*beat*SR)%n;gains=np.sqrt([(1-pan)/2,(1+pan)/2])
  for offset,gain in [(0,1),(.173,.12),(.317,.075),(.593,.045)]:
   ix=(pos+round(offset*SR))%n
   sig=signal*gain
   for st in range(0,len(sig),n):
    chunk=sig[st:st+n];count=min(len(chunk),n-ix)
    mix[ix:ix+count]+=chunk[:count,None]*gains
    if count<len(chunk):mix[:len(chunk)-count]+=chunk[count:,None]*gains[::-1]
 chords=[0,-4,-2,-5,0,-4,3,-5]
 for bar in range(16):
  chord=root+chords[(bar//2)%8];minor=(bar//2)%8 not in (1,3,5,7)
  for degree in [0,3 if minor else 4,7]:add(chord+degree,bar*4,beat*4.4,'pad',padvol*.22,(degree-3)/10)
  for b in range(4):
   add(chord-12+(7 if b==2 else 0),bar*4+b,beat*.8,'bass',.13 if drumvol>.1 else .07)
  for sub in range(8):
   ix=bar*8+sub;phrase=[0,7,12,15 if minor else 16,7,12,19,7]
   amp=pluckvol*(.27 if sub%2 else .40)
   add(chord+12+phrase[sub],ix/2,beat*1.7,'pluck',amp,(-.35 if sub%2 else .35))
  if bar%4 in (1,2,3):
   for b in (0,1.5,2.5):
    step=MOTIF[(bar*3+round(b*2))%len(MOTIF)]
    add(root+24+step,bar*4+b,beat*1.2,'flute',.07 if name in ('hub','caves') else .11,-.12)
  for b in [0,2]+([3.5] if name=='boss' else []):add(40,bar*4+b,.45,'drum',drumvol)
  if drumvol>.1:
   for b in (1,3):add(40,bar*4+b,.2,'noise',drumvol*.30,.2)
   for b in range(8):add(40,bar*4+b*.5,.1,'noise',drumvol*.075,-.35)
 mix=np.tanh(mix*1.8)
 peak=float(abs(mix).max());mix*=.88/max(peak,1e-6)
 wav=OUT/(name+'.wav')
 with wave.open(str(wav),'wb') as f:
  f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((mix*32767).astype('<i2').tobytes())
 encoded=OUT/(name+'.tmp.mp3')
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),'-ar','44100','-codec:a','libmp3lame','-b:a','128k',str(encoded)],check=True)
 assert encoded.stat().st_size>10000, 'Empty music encoding'
 encoded.replace(OUT/(name+'.mp3'))
 wav.unlink()
 print(name,round(duration,2),'sec',flush=True)
 return {'track':name,'bpm':bpm,'bars':16,'duration':round(duration,3),'rootMidi':root,'method':'Original deterministic additive synthesis; no external samples'}

if __name__=='__main__':
 metadata=[compose(name,cfg,201 if name=='ritual' else 41+i) for i,(name,cfg) in enumerate(THEMES.items())]
 (OUT/'score.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2))
