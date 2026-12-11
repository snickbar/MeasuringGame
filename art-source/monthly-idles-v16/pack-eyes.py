from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,json
P=Path(__file__).parent;root=P.parents[1]
gen=Image.open(P/'blink-original.png').convert('RGBA');src=Image.open(root/'icons/mascot-poses/monthlyrefined.webp').convert('RGBA')
def register(base,edit,eyes):
 a=np.array(base).astype(float);g=np.array(edit).astype(float);x0,y0,x1,y1=110,50,224,166
 yy,xx=np.mgrid[y0:y1:3,x0:x1:3];xx=xx.ravel();yy=yy.ravel();keep=a[yy,xx,3]>240
 for x,y,rx,ry in eyes:keep&=((xx-x)/(rx+3))**2+((yy-y)/(ry+3))**2>1
 xx=xx[keep];yy=yy[keep];expected=a[yy,xx,:3];cx=(x0+x1)/2;cy=(y0+y1)/2;best=None
 for s in np.arange(.92,1.081,.02):
  for dy in range(-8,9):
   for dx in range(-8,9):
    gx=np.clip(np.rint(cx+(xx-cx-dx)/s).astype(int),0,255);gy=np.clip(np.rint(cy+(yy-cy-dy)/s).astype(int),0,255)
    cost=np.mean(np.minimum(np.abs(g[gy,gx,:3]-expected),80))+np.mean(g[gy,gx,3]<200)*100
    if best is None or cost<best[0]:best=(float(cost),float(s),dx,dy)
 _,s,dx,dy=best
 return edit.transform((256,256),Image.Transform.AFFINE,(1/s,0,cx-(cx+dx)/s,0,1/s,cy-(cy+dy)/s),Image.Resampling.BICUBIC),best
atlas=Image.new('RGBA',(512,256));review=Image.new('RGB',(512,512),'#fff3de');report=[]
for i,(frame,eyes)in enumerate([(0,[(145,103,19,19),(190,94,19,20)]),(4,[(154,120,20,18),(195,130,18,18)])]):
 base=src.crop((frame*256,0,(frame+1)*256,256));edit=gen.crop((i*gen.width//2,0,(i+1)*gen.width//2,gen.height)).resize((256,256),Image.Resampling.LANCZOS)
 patch,fit=register(base,edit,eyes);mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask)
 for x,y,rx,ry in eyes:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
 mask=mask.filter(ImageFilter.GaussianBlur(.65));out=Image.composite(patch,base,mask);out.putalpha(base.getchannel('A'))
 a=np.array(base);b=np.array(out);assert np.array_equal(a[np.array(mask)==0],b[np.array(mask)==0]);assert np.array_equal(a[:,:,3],b[:,:,3])
 atlas.paste(out,(i*256,0));review.paste(base,(i*256,0),base);review.paste(out,(i*256,256),out);report.append({'frame':frame,'eyes':eyes,'fit':fit,'bodyAcornAndAlphaUnchanged':True})
dest=root/'icons/mascot-poses/monthlyrefined-idle-eyes-v16.webp';atlas.save(dest,lossless=True,method=6);review.save(P/'review.jpg',quality=96);(P/'registration.json').write_text(json.dumps(report,indent=2));print(dest.stat().st_size)
