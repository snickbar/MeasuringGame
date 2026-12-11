from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,json,sys
P=Path(__file__).parent;root=Path(sys.argv[1]);gen=Image.open(P/'blink-original.png').convert('RGBA');report=[]
# Per-head masks: preserve every original pixel outside the visible eyes.
specs=[('rooster',[8,9,10],{
 0:[((136,66,228,146),[(176,113,14,11),(204,123,12,11)])],
 1:[((130,57,216,135),[(161,101,14,11),(189,110,12,11)])]}),
 ('cats',[9,10,11],{
 0:[((34,108,126,181),[(77,165,14,10),(109,163,13,10)]),((127,111,225,184),[(150,165,13,10),(181,168,14,10)])],
 1:[((48,66,127,138),[(65,112,11,11),(96,106,14,14)]),((131,66,212,140),[(193,112,10,12)])],
 2:[((42,118,130,187),[(81,167,14,11),(112,162,14,12)])]}),
 ('dogs',[9,10,11],{
 1:[((36,59,131,134),[(63,91,11,16),(94,91,13,17)]),((137,78,222,143),[(171,106,12,15),(200,101,10,13)])],
 2:[((109,112,197,181),[(125,151,14,13),(156,153,15,13)])]})]
def register(base,edit,box,eyes):
 a=np.array(base).astype(float);g=np.array(edit).astype(float);x0,y0,x1,y1=box
 yy,xx=np.mgrid[y0:y1:4,x0:x1:4];xx=xx.ravel();yy=yy.ravel();keep=a[yy,xx,3]>240
 for x,y,rx,ry in eyes:keep&=((xx-x)/(rx+3))**2+((yy-y)/(ry+3))**2>1
 xx=xx[keep];yy=yy[keep];expected=a[yy,xx,:3];cx=(x0+x1)/2;cy=(y0+y1)/2;best=None
 for s in np.arange(.92,1.081,.02):
  for dy in range(-10,11):
   for dx in range(-10,11):
    gx=np.clip(np.rint(cx+(xx-cx-dx)/s).astype(int),0,255);gy=np.clip(np.rint(cy+(yy-cy-dy)/s).astype(int),0,255)
    cost=np.mean(np.minimum(np.abs(g[gy,gx,:3]-expected),80))+np.mean(g[gy,gx,3]<200)*100
    if best is None or cost<best[0]:best=(float(cost),float(s),dx,dy)
 _,s,dx,dy=best
 return edit.transform((256,256),Image.Transform.AFFINE,(1/s,0,cx-(cx+dx)/s,0,1/s,cy-(cy+dy)/s),Image.Resampling.BICUBIC),best
for row,(name,ids,heads) in enumerate(specs):
 src=Image.open(root/f'icons/mascot-poses/{name}-motion.webp').convert('RGBA');atlas=Image.new('RGBA',(768,256));review=Image.new('RGB',(768,512),'#fff3de')
 for col,idx in enumerate(ids):
  base=src.crop((idx*256,0,(idx+1)*256,256));out=base.copy();combined=Image.new('L',(256,256))
  edit=gen.crop((round(col*gen.width/3),round(row*gen.height/3),round((col+1)*gen.width/3),round((row+1)*gen.height/3))).resize((256,256),Image.Resampling.LANCZOS)
  fits=[]
  for box,eyes in heads.get(col,[]):
   patch,fit=register(base,edit,box,eyes);mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask)
   for x,y,rx,ry in eyes:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
   mask=mask.filter(ImageFilter.GaussianBlur(.8));combined=Image.fromarray(np.maximum(np.array(combined),np.array(mask)))
   out=Image.composite(patch,out,mask);fits.append({'box':box,'eyes':eyes,'fit':fit})
  out.putalpha(base.getchannel('A'))
  a=np.array(base);b=np.array(out);m=np.array(combined)>0;assert np.array_equal(a[~m],b[~m]);assert np.array_equal(a[:,:,3],b[:,:,3])
  atlas.paste(out,(col*256,0));review.paste(base,(col*256,0),base);review.paste(out,(col*256,256),out)
  report.append({'id':name,'frame':idx,'eyes':fits,'outsideEyesIdentical':True,'alphaIdentical':True})
 dest=root/f'icons/mascot-poses/{name}-idle-eyes-v11.webp';atlas.save(dest,lossless=True,method=6);review.save(P/f'{name}-review.jpg',quality=96);print(name,dest.stat().st_size)
(P/'registration.json').write_text(json.dumps(report,indent=2))
