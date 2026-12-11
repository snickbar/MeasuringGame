from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,json,sys
P=Path(__file__).parent;root=Path(sys.argv[1]);gen=Image.open(P/'blink-original.png').convert('RGBA');report=[]
specs=[('hlbird',[
 [(158,99,19,22),(191,111,12,17)],[(166,105,20,23),(198,121,12,18)],[(158,110,21,23),(190,130,14,18)],
 [(158,98,21,23),(191,105,12,18)],[(167,105,19,18),(198,116,13,17)],[(160,117,22,18),(195,129,15,17)]]),
 ('hlshark',[[(191,111,18,20)],[(183,107,18,20)],[(191,111,18,20)],[(190,108,18,20)],[(191,113,18,20)],[(191,116,18,16)]])]
def register(base,edit,box,eyes):
 a=np.array(base).astype(float);g=np.array(edit).astype(float);x0,y0,x1,y1=box;yy,xx=np.mgrid[y0:y1:4,x0:x1:4];xx=xx.ravel();yy=yy.ravel();keep=a[yy,xx,3]>240
 for x,y,rx,ry in eyes:keep&=((xx-x)/(rx+4))**2+((yy-y)/(ry+4))**2>1
 xx=xx[keep];yy=yy[keep];expected=a[yy,xx,:3];cx=(x0+x1)/2;cy=(y0+y1)/2;best=None
 for s in np.arange(.92,1.081,.02):
  for dy in range(-10,11):
   for dx in range(-10,11):
    gx=np.clip(np.rint(cx+(xx-cx-dx)/s).astype(int),0,255);gy=np.clip(np.rint(cy+(yy-cy-dy)/s).astype(int),0,255)
    cost=np.mean(np.minimum(np.abs(g[gy,gx,:3]-expected),80))+np.mean(g[gy,gx,3]<200)*100
    if best is None or cost<best[0]:best=(float(cost),float(s),dx,dy)
 _,s,dx,dy=best
 return edit.transform((256,256),Image.Transform.AFFINE,(1/s,0,cx-(cx+dx)/s,0,1/s,cy-(cy+dy)/s),Image.Resampling.BICUBIC),best
for animal,(name,eyeRows) in enumerate(specs):
 src=Image.open(root/f'icons/mascot-poses/{name}-motion-v5.webp').convert('RGBA');atlas=Image.new('RGBA',(1536,256));review=Image.new('RGB',(768,1024),'#fff3de')
 for i,eyes in enumerate(eyeRows):
  idx=i+1;row=animal*2+i//3;col=i%3;base=src.crop((idx*256,0,(idx+1)*256,256))
  edit=gen.crop((round(col*gen.width/3),round(row*gen.height/4),round((col+1)*gen.width/3),round((row+1)*gen.height/4))).resize((256,256),Image.Resampling.LANCZOS)
  box=(115,48,219,153) if name=='hlbird' else (155,77,228,139)
  patch,fit=register(base,edit,box,eyes);mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask)
  for x,y,rx,ry in eyes:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
  mask=mask.filter(ImageFilter.GaussianBlur(.8));out=Image.composite(patch,base,mask);out.putalpha(base.getchannel('A'))
  a=np.array(base);b=np.array(out);m=np.array(mask)>0;assert np.array_equal(a[~m],b[~m]);assert np.array_equal(a[:,:,3],b[:,:,3])
  atlas.paste(out,(i*256,0));review.paste(base,(col*256,(i//3)*512),base);review.paste(out,(col*256,(i//3)*512+256),out)
  report.append({'id':name,'frame':idx,'eyes':eyes,'fit':fit,'outsideEyesIdentical':True,'alphaIdentical':True})
 dest=root/f'icons/mascot-poses/{name}-idle-eyes-v12.webp';atlas.save(dest,lossless=True,method=6);review.save(P/f'{name}-review.jpg',quality=96);print(name,dest.stat().st_size)
(P/'registration.json').write_text(json.dumps(report,indent=2))
