"""Pack five empty-handed follow-up gestures after the approved acorn release.
Register by the cream muzzle, neck and planted feet, never a raised hand/tail.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
from collections import deque
import json
ROOT=Path(__file__).resolve().parents[2];HERE=Path(__file__).resolve().parent
ORDER=['proud','pump','shrug','think','sheepish']

def bounds(im):return im.getchannel('A').point(lambda a:255 if a>180 else 0).getbbox()
def face(im):
    bb=bounds(im);todo=set()
    for y in range(bb[1],round(bb[1]+(bb[3]-bb[1])*.54)):
        for x in range(im.width):
            r,g,b,a=im.getpixel((x,y))
            if a>220 and r>200 and g>160 and b>90 and g/r>.65 and b/g<.9:todo.add((x,y))
    best=[]
    while todo:
        start=todo.pop();q=deque([start]);part=[start]
        while q:
            x,y=q.popleft()
            for p in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
                if p in todo:todo.remove(p);q.append(p);part.append(p)
        if len(part)>len(best):best=part
    return min(x for x,y in best),min(y for x,y in best),max(x for x,y in best)+1,max(y for x,y in best)+1

old=Image.open(ROOT/'icons/mascot-poses/monthlyrefined.webp').convert('RGBA')
ref=old.crop((0,0,256,256));fx0,fy0,fx1,fy1=face(ref)
SPAN=fx1-fx0;CX=(fx0+fx1)/2;CY=(fy0+fy1)/2
def register(im):
    bb=bounds(im);x0,y0,x1,y1=face(im);s=SPAN/(x1-x0);dx=CX-(x0+x1)/2*s;dy=CY-(y0+y1)/2*s
    neck=(132-dy)/s;top=round(bb[1]*s+dy);out=Image.new('RGBA',(256,256))
    for sourceTop,sourceBottom,targetTop,targetBottom in [(bb[1],neck,top,132),(neck,bb[3],132,248)]:
        part=im.crop((0,round(sourceTop),im.width,round(sourceBottom))).resize((round(im.width*s),targetBottom-targetTop),Image.Resampling.LANCZOS)
        out.alpha_composite(part,(round(dx),targetTop))
    return out,{'sourceFaceSpan':x1-x0,'registeredFaceSpan':SPAN,'faceCenter':[CX,CY],'neck':132,'foot':248,'bounds':bounds(out)}

def run():
    frames=[];report=[]
    for name in ORDER:
        source=Image.open(HERE/(name+'-original.png')).convert('RGBA');assert source.getchannel('A').getextrema()[0]==0
        parts=[]
        for i in range(4):
            im=source.crop((round(i*source.width/4),0,round((i+1)*source.width/4),source.height));cell,r=register(im);parts.append(cell);report.append({'name':name,'frame':len(frames)+i,'emptyHands':True,**r})
        mask=Image.new('L',(256,256));ImageDraw.Draw(mask).rectangle((120,65,229,131),fill=255);mask=mask.filter(ImageFilter.GaussianBlur(1))
        parts[2]=Image.composite(parts[2],parts[1],mask);parts[2].paste(parts[1].crop((0,132,256,256)),(0,132))
        for i in [0,3]:parts[i].paste(parts[1].crop((0,224,256,256)),(0,224))
        frames.extend(parts)
    atlas=Image.new('RGBA',(256*len(frames),256))
    for i,im in enumerate(frames):atlas.alpha_composite(im,(i*256,0))
    target=ROOT/'icons/mascot-poses/monthly-variants-v23.webp';atlas.save(target,quality=90,method=6,alpha_quality=100)
    review=Image.new('RGB',(1024,1536),'#fff8ed')
    for i,n in enumerate([0,3,6,7]):
        im=old.crop((n*256,0,(n+1)*256,256));review.paste(im,(i*256,0),im)
    for i,im in enumerate(frames):review.paste(im,(i%4*256,(i//4+1)*256),im)
    review.save(HERE/'review.jpg',quality=94)
    (HERE/'registration.json').write_text(json.dumps({'bytes':target.stat().st_size,'referenceFaceSpan':SPAN,'frames':report},indent=2)+'\n')
    print('Extra runtime art:',target.stat().st_size,'bytes; 20 cells; five empty-handed gestures')
if __name__=='__main__':run()
