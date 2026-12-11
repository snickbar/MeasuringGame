from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,json,sys,hashlib
P=Path(__file__).parent;root=Path(sys.argv[1]);reports=[]
specs=[('bluffrefined','raccoon-blinks',[0,1,2,3],{1:[(96,106,23,15),(138,105,23,15)],2:[(95,99,22,20),(138,90,22,21)],3:[(92,119,23,16),(138,110,23,17)]}),('monthlyrefined','squirrel-eyes',[1,3,6,7],{1:[(145,98,19,18),(192,92,19,19)],3:[(145,98,19,18),(192,92,19,19)],6:[(154,120,20,18),(195,130,18,18)],7:[(149,96,19,22),(187,76,19,22)]})]
def headbox(im,limit):
 a=np.array(im.getchannel('A'))[:limit]>128;ys,xs=np.where(a);return int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)
for name,editname,ids,eyes in specs:
 original=Image.open(root/f'icons/mascot-poses/{name}.webp').convert('RGBA');n=original.width//256
 frames=[original.crop((i*256,0,(i+1)*256,256)) for i in range(n)]
 gen=Image.open(P/f'originals/{editname}.png').convert('RGBA');gw,gh=gen.size
 for i,base in enumerate(ids):
  if base not in eyes:continue
  c=gen.crop((round(i%2*gw/2),round(i//2*gh/2),round((i%2+1)*gw/2),round((i//2+1)*gh/2))).resize((256,256),Image.Resampling.LANCZOS)
  # Register just the generated head to the existing head; generated bodies
  # never enter the runtime atlas. All original pixels outside the eyes remain.
  b=headbox(frames[base],136);g=headbox(c,136);s=(b[2]-b[0])/(g[2]-g[0]);dx=b[0]-g[0]*s;dy=b[1]-g[1]*s
  c=c.transform((256,256),Image.Transform.AFFINE,(1/s,0,-dx/s,0,1/s,-dy/s),Image.Resampling.BICUBIC)
  mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask)
  for x,y,rx,ry in eyes[base]:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
  mask=mask.filter(ImageFilter.GaussianBlur(1.2));out=Image.composite(c,frames[base],mask);out.putalpha(frames[base].getchannel('A'))
  a=np.array(frames[base]);z=np.array(out);m=np.array(mask)>0
  assert np.array_equal(a[~m],z[~m]),'A non-eye pixel changed'
  frames.append(out);reports.append({'animal':name,'base':base,'frame':len(frames)-1,'eyeBoxes':eyes[base],'headScale':1,'bodyOutsideEyes':True})
 variants=frames[n:];atlas=Image.new('RGBA',(256*len(variants),256))
 for i,f in enumerate(variants):atlas.paste(f,(i*256,0))
 dest=root/f'icons/mascot-poses/{name}-eyes-v9.webp';atlas.save(dest,lossless=True,method=6)
 sheet=Image.new('RGB',(len(eyes)*256,512),'#fff3de');d=ImageDraw.Draw(sheet)
 for j,base in enumerate(eyes):
  sheet.paste(frames[base],(j*256,0),frames[base]);f=frames[n+j];sheet.paste(f,(j*256,256),f);d.text((j*256+4,245),str(base),fill='#402617')
 sheet.save(P/f'{name}-eye-review.jpg',quality=94)
 print(name,len(frames),'frames',dest.stat().st_size,'bytes')
(P/'eye-registration.json').write_text(json.dumps(reports,indent=2))
