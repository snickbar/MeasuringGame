from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,json,sys
P=Path(__file__).parent;root=Path(sys.argv[1]);gen=Image.open(P/'blink-original.png').convert('RGBA');src=Image.open(root/'icons/mascot-poses/teamworlds-motion-v5.webp').convert('RGBA')
eyes=[[(70,104,12,13),(96,96,11,14),(157,100,12,13),(183,108,13,13)],[(72,106,12,13),(99,98,11,14),(158,99,12,13),(184,107,13,13)],[(67,103,12,13),(95,95,11,14),(155,100,12,13),(183,109,13,13)],[(70,104,12,13),(96,96,11,14),(156,100,12,13),(182,107,13,13)],[(76,116,13,10),(99,114,12,11),(157,114,12,11),(185,120,13,11)],[(70,116,13,10),(96,115,12,11),(155,116,12,11),(184,123,13,11)]]
def register(base,edit,box,eye):
 a=np.array(base).astype(float);g=np.array(edit).astype(float);x0,y0,x1,y1=box;yy,xx=np.mgrid[y0:y1:3,x0:x1:3];xx=xx.ravel();yy=yy.ravel();keep=a[yy,xx,3]>240
 for x,y,rx,ry in eye:keep&=((xx-x)/(rx+3))**2+((yy-y)/(ry+3))**2>1
 xx=xx[keep];yy=yy[keep];expected=a[yy,xx,:3];cx=(x0+x1)/2;cy=(y0+y1)/2;best=None
 for s in np.arange(.92,1.081,.02):
  for dy in range(-8,9):
   for dx in range(-8,9):
    gx=np.clip(np.rint(cx+(xx-cx-dx)/s).astype(int),0,255);gy=np.clip(np.rint(cy+(yy-cy-dy)/s).astype(int),0,255);cost=np.mean(np.minimum(np.abs(g[gy,gx,:3]-expected),80))+np.mean(g[gy,gx,3]<200)*100
    if best is None or cost<best[0]:best=(float(cost),float(s),dx,dy)
 _,s,dx,dy=best
 return edit.transform((256,256),Image.Transform.AFFINE,(1/s,0,cx-(cx+dx)/s,0,1/s,cy-(cy+dy)/s),Image.Resampling.BICUBIC),best
atlas=Image.new('RGBA',(1536,256));review=Image.new('RGB',(768,1024),'#fff3de');report=[]
for i,rowEyes in enumerate(eyes):
 frame=i+1;col=i%3;row=i//3;base=src.crop((frame*256,0,(frame+1)*256,256));edit=gen.crop((round(col*gen.width/3),round(row*gen.height/2),round((col+1)*gen.width/3),round((row+1)*gen.height/2))).resize((256,256),Image.Resampling.LANCZOS);out=base.copy();a=np.array(base);combined=np.zeros((256,256),dtype='uint8');fits=[]
 for j,box in enumerate([(46,76,114,137),(145,77,211,141)]):
  eye=rowEyes[j*2:j*2+2];patch,fit=register(base,edit,box,eye);mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask)
  for x,y,rx,ry in eye:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
  mask=mask.filter(ImageFilter.GaussianBlur(.65));m=np.array(mask);yy,xx=np.mgrid[:256,:256];pink=(xx>160)&(yy<101)&(a[:,:,0]>a[:,:,1]*1.3)&(a[:,:,2]>a[:,:,1]*.9);m[pink]=0;combined=np.maximum(combined,m);out=Image.composite(patch,out,Image.fromarray(m));fits.append(fit)
 out.putalpha(base.getchannel('A'));b=np.array(out);assert np.array_equal(a[combined==0],b[combined==0]);assert np.array_equal(a[:,:,3],b[:,:,3]);atlas.paste(out,(i*256,0));review.paste(base,(col*256,row*512),base);review.paste(out,(col*256,row*512+256),out);report.append({'frame':frame,'eyes':rowEyes,'fits':fits,'outsideEyesIdentical':True,'alphaIdentical':True})
dest=root/'icons/mascot-poses/teamworlds-idle-eyes-v14.webp';atlas.save(dest,lossless=True,method=6);review.save(P/'review.jpg',quality=96);(P/'registration.json').write_text(json.dumps(report,indent=2));print(dest.stat().st_size)
