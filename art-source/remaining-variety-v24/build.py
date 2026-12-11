from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import json,subprocess,shutil
S=Path(__file__).resolve().parent;R=S.parents[1]
def bb(im):return im.getchannel('A').point(lambda a:255 if a>160 else 0).getbbox()
def reg(im,scale,target,center=None):
 b=bb(im);c=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS);b=bb(c)
 cx=(b[0]+b[2])/2
 if center is not None:
  foot=c.getchannel('A').crop((0,b[3]-8,c.width,b[3])).point(lambda a:255 if a>160 else 0).getbbox();cx=(foot[0]+foot[2])/2
 out=Image.new('RGBA',(256,256));out.alpha_composite(c,(round(((target[0]+target[2])/2 if center is None else center)-cx),target[3]-b[3]));return out
def maskrect(rect):
 m=Image.new('L',(256,256));ImageDraw.Draw(m).rectangle(rect,fill=255);return m
def save(frames,name):
 atlas=Image.new('RGBA',(256*len(frames),256))
 for i,f in enumerate(frames):atlas.paste(f,(i*256,0))
 path=R/'icons/mascot-poses'/name
 if name=='monthlyrefined.webp':atlas.save(path,quality=92,method=6,alpha_quality=100)
 else:atlas.save(path,lossless=True,method=6)
 return path.stat().st_size
report={};review=Image.new('RGB',(1536,768),'#fff3de');draw=ImageDraw.Draw(review)
for row,(name,refno) in enumerate([('pig',5),('worlds',17)]):
 ref=Image.open(S/f'{name}-{refno}.png').convert('RGBA');src=Image.open(S/('pig-original.png' if name=='pig' else 'fox-original.png')).convert('RGBA');cells=[src.crop((round(i*src.width/4),0,round((i+1)*src.width/4),src.height)) for i in range(4)];b=bb(ref);a=bb(cells[0]);scale=(b[3]-b[1])/(a[3]-a[1]);foot=ref.getchannel('A').crop((0,b[3]-8,256,b[3])).point(lambda a:255 if a>160 else 0).getbbox();center=(foot[0]+foot[2])/2 if name=='pig' else None;frames=[reg(c,scale,b,center) for c in cells]
 if name=='pig':
  for f in frames:f.paste(frames[2].crop((0,233,256,256)),(0,233))
  frames[3]=Image.composite(frames[3],frames[2],maskrect((80,110,169,166)))
 else:
  for f in frames:
   for rect in [(0,0,256,137),(0,211,256,256),(0,137,99,211),(186,137,256,211)]:f.paste(ref.crop(rect),rect[:2])
  frames[3]=Image.composite(frames[3],frames[2],maskrect((101,149,152,191)))
  # Align the generated blink to the original face, using unchanged cap/muzzle pixels.
  blink=Image.open(S/'fox-blink-original.png').convert('RGBA');z=bb(blink);blink=reg(blink,(b[3]-b[1])/(z[3]-z[1]),b);a=ref.load();g=blink.load()
  eyes=[(113,165,7,8),(135,175,8,8)]
  samples=[(xx,yy,a[xx,yy]) for yy in range(145,194,3) for xx in range(102,152,3) if a[xx,yy][3]>240 and all(((xx-x)/(rx+2))**2+((yy-y)/(ry+2))**2>1 for x,y,rx,ry in eyes)];best=None
  for si in range(11):
   s=.9+si*.02
   for dy in range(-8,9):
    for dx in range(-8,9):
     cost=0
     for xx,yy,expected in samples:
      actual=g[max(0,min(255,round(127+(xx-127-dx)/s))),max(0,min(255,round(170+(yy-170-dy)/s)))];cost+=sum(min(abs(actual[k]-expected[k]),80) for k in range(3))/3+(100 if actual[3]<200 else 0)
     cost/=len(samples)
     if best is None or cost<best[0]:best=(float(cost),s,dx,dy)
  _,s,dx,dy=best;blink=blink.transform((256,256),Image.Transform.AFFINE,(1/s,0,127-(127+dx)/s,0,1/s,170-(170+dy)/s),Image.Resampling.BICUBIC);m=Image.new('L',(256,256));d=ImageDraw.Draw(m)
  for x,y,rx,ry in eyes:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
  m=m.filter(ImageFilter.GaussianBlur(.45));blink=Image.composite(blink,ref,m);blink.putalpha(ref.getchannel('A'));frames.append(blink)
 size=save(frames,f'{name}-variants-v24.webp');report[name]={'bytes':size,'scale':scale,'frames':len(frames),'bounds':[bb(f) for f in frames],'fixedFeet':True,'fixedBalloon':name=='worlds'}
 for i,f in enumerate([ref]+frames):review.paste(f,(i*256,row*256),f);draw.text((i*256+2,row*256+2),name+' '+str(i),fill='black')

# Register the replacement throw to the neutral face and keep its tail/legs fixed.
data=subprocess.check_output(['git','show','f35a92c:icons/mascot-poses/monthlyrefined.webp'],cwd=R);(S/'monthly-before.webp').write_bytes(data)
from io import BytesIO
old=Image.open(BytesIO(data)).convert('RGBA');parts=[old.crop((n*256,0,(n+1)*256,256)) for n in range(25)];anchor=parts[0]
# Reuse the established face registration helper; only its pure helper functions.
namespace={'__file__':str(R/'art-source/monthly-variety-v23/build.py')};exec((R/'art-source/monthly-variety-v23/build.py').read_text().split('def run():')[0],namespace)
src=Image.open(S/'monthly-throw-original.png').convert('RGBA');sad=[]
for i in range(4):
 cell=src.crop((round(i*src.width/4),0,round((i+1)*src.width/4),src.height));f,_=namespace['register'](cell)
 sad.append(f)
# One shared complete planted lower body in each corrected drawing.
for f in sad:
 f.paste(sad[0].crop((0,218,256,256)),(0,218))
 f.paste(sad[0].crop((0,0,116,218)),(0,0))
mapping={4:0,15:0,16:0,17:0,18:1,5:2,19:2,20:3,6:3}
for n,i in mapping.items():parts[n]=sad[i]
report['monthly']={'beforeBytes':len(data),'bytes':save(parts,'monthlyrefined.webp'),'fixedFeetFromY':218,'groundedFrames':list(mapping)}
blink,_=namespace['register'](Image.open(S/'monthly-blink-original.png').convert('RGBA'))
mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask)
for x,y,rx,ry in [(145,102,21,16),(190,102,19,16)]:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(.6));eyes=[Image.composite(blink,parts[n],mask) for n in [4,6]]
report['monthly']['eyesBytes']=save(eyes,'monthly-grounded-eyes-v24.webp')
# Refresh the older expression bank against the new decoded torso pixels. It
# remains the happy open-eye source and the puzzled blink source at runtime.
legacy=Image.open(BytesIO(subprocess.check_output(['git','show','f35a92c:icons/mascot-poses/monthlyrefined-eyes-v9.webp'],cwd=R))).convert('RGBA');updated=[]
decoded=Image.open(R/'icons/mascot-poses/monthlyrefined.webp').convert('RGBA')
for i,n in enumerate([1,3,6,7]):
 patch=eyes[1] if n==6 else legacy.crop((i*256,0,(i+1)*256,256))
 updated.append(Image.composite(patch,decoded.crop((n*256,0,(n+1)*256,256)),maskrect((120,65,229,146))))
report['monthly']['legacyEyesBytes']=save(updated,'monthlyrefined-eyes-v9.webp')
# The alternate sad follow-up shares those same planted feet too.
data=subprocess.check_output(['git','show','f35a92c:icons/mascot-poses/monthly-variants-v23.webp'],cwd=R);im=Image.open(BytesIO(data)).convert('RGBA');variants=[im.crop((n*256,0,(n+1)*256,256)) for n in range(20)]
for n in range(16,20):variants[n].paste(sad[0].crop((0,218,256,256)),(0,218))
packed=Image.new('RGBA',(5120,256))
for i,f in enumerate(variants):packed.paste(f,(i*256,0))
packed.save(R/'icons/mascot-poses/monthly-variants-v23.webp',quality=90,method=6,alpha_quality=100)
for i,n in enumerate([0,16,4,18,5,6]):review.paste(parts[n],(i*256,512),parts[n]);draw.text((i*256+2,514),'Monthly '+str(n),fill='black')
review.save(S/'review.jpg',quality=96);(S/'registration.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
