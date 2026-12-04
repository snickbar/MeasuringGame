"""Original short mono podium cues. No external samples or dependencies."""
from pathlib import Path
import math,random,struct,wave,json
root=Path(__file__).resolve().parent;out=root.parents[1]/'sfx/ui';out.mkdir(parents=True,exist_ok=True)
sr=22050;rng=random.Random(9417);report=[]
def write(name,values):
    peak=max(abs(x) for x in values);values=[x*.67/peak for x in values]
    path=out/(name+'.wav')
    with wave.open(str(path),'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(b''.join(struct.pack('<h',round(x*32767)) for x in values))
    assert all(math.isfinite(x) for x in values)
    report.append({'file':str(path.relative_to(root.parents[1])),'seconds':len(values)/sr,'peak':max(abs(x) for x in values),'rms':math.sqrt(sum(x*x for x in values)/len(values)),'bytes':path.stat().st_size})
# A soft, rising air puff with a tiny rounded pitch glide, without a sharp hiss.
duration=.24;values=[];low=0;phase=0
for i in range(round(sr*duration)):
    t=i/sr;u=t/duration;low+=.18*(rng.uniform(-1,1)-low);phase+=2*math.pi*(390+650*u)/sr
    env=math.sin(math.pi*u)**1.6
    values.append(env*(low*.7+math.sin(phase)*.055))
write('podium-enter',values)
# A light wooden/plucky landing, with enough midrange to read on a phone speaker.
duration=.2;values=[];phase=0;noise=0
for i in range(round(sr*duration)):
    t=i/sr;phase+=2*math.pi*(260+380*math.exp(-t/.022))/sr;noise+=.32*(rng.uniform(-1,1)-noise)
    attack=min(1,t/.003);release=min(1,(duration-t)/.025)
    body=(math.sin(phase)*.6+math.sin(phase*2.03)*.16)*math.exp(-t/.052)
    knock=noise*.2*math.exp(-t/.014)
    values.append((body+knock)*attack*release)
write('podium-land',values)
(root/'verification.json').write_text(json.dumps({'method':'Original synthesized audio','clips':report},indent=2)+'\n')
print(json.dumps(report))
