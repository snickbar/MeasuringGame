from pathlib import Path
from PIL import Image,ImageDraw
import hashlib,json
P=Path(__file__).parent
root=P.parents[1]
frames=[Image.open(P/f'rendered/{i}.png').convert('RGBA') for i in range(64)]
atlas=Image.new('RGBA',(240*64,255))
for i,f in enumerate(frames):atlas.paste(f,(240*i,0))
dest=root/'anim/mode-mascots/quick-robot-react-v7.webp'
atlas.save(dest,lossless=True,method=6)
for frame,name in [(0,'landing'),(7,'airborne')]:
 frames[frame].save(root/f'anim/mode-mascots/quick-robot-{name}.webp',lossless=True,method=6)
# A review movie also contains idle -> dance -> settled, the exact transition that shrank.
seq=[(0,1500),(1,140),(0,800),(2,600),(0,500),(3,600),(0,650)]
seq+=[(0,120)]+[(f,170 if (f-32)%4==3 else 70) for f in range(32,56)]+[(55,350)]+[(f,80) for f in range(56,60)]+[(0,1000)]
rgb=[]
for f,ms in seq:
 c=Image.new('RGB',(240,255),'#fff3de');c.paste(frames[f],mask=frames[f].getchannel('A'));rgb.append(c)
rgb[0].save(P/'robot-dance-v7.gif',save_all=True,append_images=rgb[1:],duration=[ms for f,ms in seq],loop=0,disposal=2)
ids=[0,7,12,17,22,27,35,39,43,47,51,55]
sheet=Image.new('RGB',(240*6,280*2),'#fff3de');d=ImageDraw.Draw(sheet)
for j,i in enumerate(ids):
 x=j%6*240;y=j//6*280;sheet.paste(frames[i],(x,y),frames[i]);d.text((x+5,y+258),str(i),fill='#402617')
sheet.save(P/'contact.jpg',quality=92)
# Exact fixed-body evidence: immutable visor edge, torso stripe and feet pixels,
# excluding facial overlays and areas legitimately crossed by articulated arms.
regions=[(99,37,140,68),(104,177,135,189),(67,229,174,238)]
registration=[]
for i,f in enumerate(frames):
 hashes=[hashlib.sha256(f.crop(r).tobytes()).hexdigest() for r in regions]
 registration.append({'frame':i,'bodyScale':218/1096,'bodyOrigin':[60.3,20],'fixedRegions':hashes,'bounds':f.getbbox()})
assert all(r['fixedRegions']==registration[0]['fixedRegions'] for r in registration),'Fixed body pixels changed'
(P/'registration.json').write_text(json.dumps({'version':7,'frameSize':[240,255],'regions':regions,'bytes':dest.stat().st_size,'frames':registration},indent=2))
print('Packed',dest.stat().st_size,'bytes; immutable head/torso/feet verified across 64 frames')
