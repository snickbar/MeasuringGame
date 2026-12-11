from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import json,shutil
from collections import deque
S=Path(__file__).resolve().parent;R=S.parents[1]
P=R/'icons/mascot-poses/pig-rig-v25';P.mkdir(parents=True,exist_ok=True)
def bounds(im):return im.getchannel('A').point(lambda a:255 if a>128 else 0).getbbox()
def mainbounds(im):
 points={(x,y) for y in range(im.height) for x in range(im.width) if im.getpixel((x,y))[3]>96};best=[]
 while points:
  start=points.pop();q=deque([start]);part=[start]
  while q:
   x,y=q.popleft()
   for p in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
    if p in points:points.remove(p);q.append(p);part.append(p)
  if len(part)>len(best):best=part
 return max(0,min(x for x,y in best)-2),max(0,min(y for x,y in best)-2),min(im.width,max(x for x,y in best)+3),min(im.height,max(y for x,y in best)+3)
def cells(name):
 im=Image.open(S/name).convert('RGBA');return [im.crop((round(i*im.width/4),0,round((i+1)*im.width/4),im.height)) for i in range(4)]
def goldbox(im):
 points=set()
 for y in range(round(im.height*.38),round(im.height*.75)):
  for x in range(im.width):
   r,g,b,a=im.getpixel((x,y))
   if a>220 and r>185 and g>110 and b<100 and g>b*1.5:points.add((x,y))
 best=[]
 while points:
  start=points.pop();q=deque([start]);part=[start]
  while q:
   x,y=q.popleft()
   for point in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
    if point in points:points.remove(point);q.append(point);part.append(point)
  if len(part)>len(best):best=part
 return min(x for x,y in best),min(y for x,y in best),max(x for x,y in best)+1,max(y for x,y in best)+1
raw=cells('parts-original.png');b=bounds(raw[0]);scale=180/(b[3]-b[1]);foot=raw[0].getchannel('A').crop((0,b[3]-15,raw[0].width,b[3])).point(lambda a:255 if a>128 else 0).getbbox();dx=128-(foot[0]+foot[2])/2*scale;dy=248-b[3]*scale
body=Image.new('RGBA',(256,256));body.alpha_composite(raw[0].resize((round(raw[0].width*scale),round(raw[0].height*scale)),Image.Resampling.LANCZOS),(round(dx),round(dy)))
def save(im,name):im.save(P/(name+'.webp'),lossless=True,method=6)
save(body,'body')
for name,im,size in [('arm-left',raw[1],(24,48)),('arm-right',raw[2],(24,48)),('chips',raw[3],(32,26))]:save(im.crop(mainbounds(im)).resize(size,Image.Resampling.LANCZOS),name)
# Register overlays by the gold monocle, never by the expression/hat margins.
bx0,by0,bx1,by1=goldbox(raw[0]);target=((bx0+bx1)/2*scale+dx,by0*scale+dy,(bx1-bx0)*scale)
faces=[];mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask);d.ellipse((96,122,124,138),fill=255);d.ellipse((132,124,158,137),fill=255);d.ellipse((122,173,164,206),fill=255);mask=mask.filter(ImageFilter.GaussianBlur(.65))
gold=Image.new('RGBA',(256,256));gp=gold.load();bp=body.load();mp=mask.load()
for y in range(256):
 for x in range(256):
  r,g,b,a=bp[x,y]
  if r>140 and g>80 and b<115 and g>b*1.3 and y>117:gp[x,y]=bp[x,y];mp[x,y]=0
for im in cells('expressions-original.png'):
 f=body.copy()
 for crop,dest in [((145,305,223,364),(96,122,125,139)),((230,492,340,585),(122,173,165,207))]:
  part=im.crop(crop).resize((dest[2]-dest[0],dest[3]-dest[1]),Image.Resampling.LANCZOS);f.paste(part,dest[:2])
 brow=im.crop((145,305,223,364)).transpose(Image.Transpose.FLIP_LEFT_RIGHT).resize((27,14),Image.Resampling.LANCZOS);f.paste(brow,(132,124))
 fp=f.load()
 for y in range(117,140):
  for x in range(90,165):
   r,g,b,a=fp[x,y]
   if (r>170 and g>155 and b>140) or (r>160 and g>100 and b<100 and g>b*1.25):fp[x,y]=bp[x,y]
 f=Image.composite(f,body,mask);f.putalpha(body.getchannel('A'));faces.append(f)
atlas=Image.new('RGBA',(1024,256))
for i,f in enumerate(faces):atlas.paste(f,(i*256,0))
save(atlas,'faces');save(gold,'gold')
review=Image.new('RGB',(1280,512),'#fff2dd')
for i,f in enumerate([body]+faces):review.paste(f,(i*256,0),f)
for i,name in enumerate(['arm-left','arm-right','chips']):
 im=Image.open(P/(name+'.webp')).convert('RGBA');im=im.resize((im.width*4,im.height*4));review.paste(im,(100+i*256,280),im)
review.save(S/'review.jpg',quality=96)
report={'bodyBounds':bounds(body),'bodyScale':scale,'faceRegistration':target,'fixedCanvas':[256,256],'bytes':sum(p.stat().st_size for p in P.glob('*.webp')),'files':{p.name:p.stat().st_size for p in P.glob('*.webp')}};(S/'registration.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
