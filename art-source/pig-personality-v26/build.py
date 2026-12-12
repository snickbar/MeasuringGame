from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from collections import deque
import json, shutil

S=Path(__file__).resolve().parent; R=S.parents[1]
P=R/'icons/mascot-poses/pig-personality-v26'; P.mkdir(parents=True,exist_ok=True)

def main(im):
 alpha=im.getchannel('A'); pts={(x,y) for y in range(im.height) for x in range(im.width) if alpha.getpixel((x,y))>120};best=[]
 while pts:
  p=pts.pop();q=deque([p]);part=[p]
  while q:
   x,y=q.popleft()
   for p in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
    if p in pts:pts.remove(p);q.append(p);part.append(p)
  if len(part)>len(best):best=part
 mask=Image.new('L',im.size);mp=mask.load()
 for x,y in best:mp[x,y]=255
 mask=mask.filter(ImageFilter.MaxFilter(5)); out=im.copy();out.putalpha(ImageChops.multiply(alpha,mask))
 return out

parts=Image.open(S/'parts-original.png').convert('RGBA'); faces=Image.open(S/'expressions-original.png').convert('RGBA')
raw=[main(faces.crop((round(i*faces.width/4),0,round((i+1)*faces.width/4),faces.height))) for i in range(4)]
box=raw[0].getbbox();scale=180/(box[3]-box[1]);dx=128-(box[0]+box[2])/2*scale;dy=248-box[3]*scale
def normalize(im):
 out=Image.new('RGBA',(256,256));out.alpha_composite(im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS),(round(dx),round(dy)));return out
body=normalize(raw[0]);norm=[normalize(im) for im in raw]
def save(im,n):im.save(P/(n+'.webp'),lossless=True,method=6)
save(body,'body')
regions=[(640,0,1080,parts.height),(1080,0,1630,parts.height),(1630,0,parts.width,parts.height)]
for name,region,size in zip(['arm-left','arm-right','chip'],regions,[(27,34),(27,34),(30,30)]):
 im=main(parts.crop(region));save(im.crop(im.getbbox()).resize(size,Image.Resampling.LANCZOS),name)
# Only expression regions are rendered. Preserve all their pixels exactly,
# with one-pixel padding; shipping four redundant bodies is unnecessary.
keep=Image.new('L',(256,256)); kd=ImageDraw.Draw(keep)
for rect in [(93,121,116,136),(122,122,146,136),(101,159,145,197)]:kd.rectangle(rect,fill=255)
atlas=Image.new('RGBA',(1024,256))
for i,im in enumerate(norm):
 patch=im.copy();patch.putalpha(ImageChops.multiply(im.getchannel('A'),keep));atlas.paste(patch,(i*256,0))
save(atlas,'faces')
gold=Image.new('RGBA',(256,256));gp=gold.load();bp=body.load()
for y in range(256):
 for x in range(256):
  r,g,b,a=bp[x,y]
  if r>130 and g>80 and b<120 and g>b*1.35 and y>118:gp[x,y]=bp[x,y]
save(gold,'gold')
review=Image.new('RGB',(1024,512),'#fff2dd')
for i,im in enumerate(norm):review.paste(im,(i*256,0),im)
for i,n in enumerate(['arm-left','arm-right','chip']):
 im=Image.open(P/(n+'.webp')).convert('RGBA').resize((108,136) if i<2 else (120,120));review.paste(im,(80+i*256,300),im)
review.save(S/'review.jpg',quality=96)
grid=body.resize((768,768)); canvas=Image.new('RGB',(768,768),'#fff2dd');canvas.paste(grid,(0,0),grid);d=ImageDraw.Draw(canvas)
for a in range(0,256,16):d.line((a*3,0,a*3,768),fill='#999999');d.line((0,a*3,768,a*3),fill='#999999');d.text((a*3+2,3),str(a),fill='black');d.text((2,a*3+3),str(a),fill='black')
canvas.save(S/'registration-grid.jpg')
report={'sourceBounds':box,'scale':scale,'offset':[dx,dy],'bodyBounds':body.getbbox(),'runtimeBytes':sum(p.stat().st_size for p in P.glob('*.webp'))}
(S/'registration.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
