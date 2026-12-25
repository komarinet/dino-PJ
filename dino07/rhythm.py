"""Run once from dino07 on original audio. Requires praat-parselmouth, numpy and soundfile."""
from pathlib import Path
import numpy as np
import soundfile as sf
import parselmouth as pm
from parselmouth.praat import call
import sys

def adjust(path):
    x,r=sf.read(path)
    assert x.ndim==1 and r==24000
    # Keep a margin around quiet consonants.
    active=np.flatnonzero(abs(x)>max(.002,abs(x).max()*.009))
    x=x[max(0,active[0]-2400):active[-1]+3120]
    sound=pm.Sound(x,r)
    obj=call(sound,'To Manipulation',.01,85,430)
    tier=call(obj,'Extract pitch tier')
    count=call(tier,'Get number of points')
    times=[call(tier,'Get time from index',i+1) for i in range(count)]
    pitches=np.array([call(tier,'Get value at index',i+1) for i in range(count)])
    assert count>3
    question=path.stem.startswith('q')
    contour=[-.6,1.2,.4,1.6] if question else [.2,1,.1,-1.8]
    call(tier,'Remove points between',0,sound.duration)
    for t,h in zip(times,pitches):
        phase=(t-times[0])/(times[-1]-times[0])
        shift=np.interp(phase,[0,.32,.68,1],contour)
        call(tier,'Add point',t,h*(np.median(pitches)/h)**.23*2**(shift/12))
    call([tier,obj],'Replace pitch tier')
    duration=call(obj,'Extract duration tier')
    speed=np.clip((.86 if question else 1.24)/sound.duration,.89,1.04)
    call(duration,'Add point',sound.duration/2,speed)
    call([duration,obj],'Replace duration tier')
    y=call(obj,'Get resynthesis (overlap-add)').values[0]
    y*=min(.84/max(abs(y)),.095/np.sqrt(np.mean(y*y)),2)
    y[:120]*=np.linspace(0,1,120)
    y[-240:]*=np.linspace(1,0,240)
    sf.write(path,y,r,format='OGG',subtype='VORBIS')
    z,s=sf.read(path)
    assert s==r and max(abs(z))<1 and len(z)>6000
    print(path.name,round(sound.duration,2),round(len(z)/r,2),round(np.median(pitches)))

for p in sorted(Path('audio/voice').glob('[qa]_?x?.ogg')):
    if p.stem[2] in sys.argv[1]:
        adjust(p)

# Reviewed boundaries before the result in the full recitation.
for pair,end in {'2x2':.812,'3x3':.59,'7x8':.93}.items():
    if pair[0] in sys.argv[1]:
        root=Path('audio/voice')
        x,r=sf.read(root/f'a_{pair}.ogg')
        y=x[:int(end*r)]
        y[-1200:]*=np.linspace(1,0,1200)
        sf.write(root/f'q_{pair}.ogg',np.pad(y,(0,1920)),r,subtype='VORBIS')
