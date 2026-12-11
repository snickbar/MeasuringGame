from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,json,sys
P=Path(__file__).parent;root=Path(sys.argv[1]);gen=Image.open(P/'blink-original.png').convert('RGBA');src=Image.open(root/'icons/mascot-poses/pig-motion-v4.webp').convert('RGBA')
specs=[(0,[(111,135,14,11),(149,140,14,14)]),(1,[(109,124,14,14),(137,136,13,14)]),(2,[(107,136,13,12),(136,143,13,15)]),(5,[(129,151,13,15)]),(25,[(108,133,13,12),(141,140,13,15)])]
def register(base,edit,eyes):
 a=np.array(base).astype(float);g=np.array(edit).astype(float);x0,y0,x1,y1=(83,103,180,174);yy,xx=np.mgrid[y0:y1:3,x0:x1:3];xx=xx.ravel();yy=yy.ravel();keep=a[yy,xx,3]>240
 for x,y,rx,ry in eyes:keep&=((xx-x)/(rx+3))**2+((yy-y)/(ry+3))**2>1
 xx=xx[keep];yy=yy[keep];expected=a[yy,xx,:3];cx=(x0+x1)/2;cy=(y0+y1)/2;best=None
 for s in np.arange(.92,1.081,.02):
  for dy in range(-9,10):
   for dx in range(-9,10):
    gx=np.clip(np.rint(cx+(xx-cx-dx)/s).astype(int),0,255);gy=np.clip(np.rint(cy+(yy-cy-dy)/s).astype(int),0,255)
    cost=np.mean(np.minimum(np.abs(g[gy,gx,:3]-expected),80))+np.mean(g[gy,gx,3]<200)*100
    if best is None or cost<best[0]:best=(float(cost),float(s),dx,dy)
 _,s,dx,dy=best
 return edit.transform((256,256),Image.Transform.AFFINE,(1/s,0,cx-(cx+dx)/s,0,1/s,cy-(cy+dy)/s),Image.Resampling.BICUBIC),best
atlas=Image.new('RGBA',(1280,256));review=Image.new('RGB',(768,1024),'#fff3de');report=[]
for i,(frame,eyes) in enumerate(specs):
 col=i%3;row=i//3;base=src.crop((frame*256,0,(frame+1)*256,256));edit=gen.crop((round(col*gen.width/3),round(row*gen.height/2),round((col+1)*gen.width/3),round((row+1)*gen.height/2))).resize((256,256),Image.Resampling.LANCZOS)
 patch,fit=register(base,edit,eyes);mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask)
 for x,y,rx,ry in eyes:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
 mask=mask.filter(ImageFilter.GaussianBlur(.65));a=np.array(base);m=np.array(mask)
 # The original gold monocle rim and chain are immutable, including highlights.
 gold=(a[:,:,0]>120)&(a[:,:,1]>78)&(a[:,:,2]<=120)&(a[:,:,1]>a[:,:,2]*1.16);m[gold]=0;mask=Image.fromarray(m)
 out=Image.composite(patch,base,mask);out.putalpha(base.getchannel('A'));b=np.array(out)
 assert np.array_equal(a[m==0],b[m==0]);assert np.array_equal(a[:,:,3],b[:,:,3]);assert np.array_equal(a[gold],b[gold])
 atlas.paste(out,(i*256,0));review.paste(base,(col*256,row*512),base);review.paste(out,(col*256,row*512+256),out)
 report.append({'frame':frame,'eyes':eyes,'fit':fit,'outsideEyesIdentical':True,'goldRimAndChainIdentical':True,'alphaIdentical':True})
dest=root/'icons/mascot-poses/pig-idle-eyes-v13.webp';atlas.save(dest,lossless=True,method=6);review.save(P/'review.jpg',quality=96);(P/'registration.json').write_text(json.dumps(report,indent=2));print(dest.stat().st_size)
