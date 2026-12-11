"""Register only the four missing reactions; the approved original bank stays intact.
Head, neck and planted-foot landmarks use the existing 256px raccoon canvas.
Blink cells reuse the endpoint everywhere outside the eye region.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import json
ROOT=Path(__file__).resolve().parents[2]
HERE=Path(__file__).resolve().parent
ORDER=['scratch','study','fist','facepalm']
NECK={'scratch':350,'study':365,'fist':350,'facepalm':367}
CELL=256

def bounds(im):return im.getchannel('A').point(lambda a:255 if a>180 else 0).getbbox()
def landmark(im):
    bb=bounds(im);pts=[]
    for y in range(bb[1],round(bb[1]+(bb[3]-bb[1])*.48)):
        for x in range(im.width):
            r,g,b,a=im.getpixel((x,y))
            if a>220 and r>210 and g>140 and b>100:pts.append((x,y))
    return min(x for x,y in pts),max(x for x,y in pts)

reference=Image.open(ROOT/'icons/mascot-poses/bluffrefined.webp').convert('RGBA').crop((0,0,256,256))
left,right=landmark(reference);FACE_SPAN=right-left+1;FACE_CENTER=(right+left)/2

def register(im,name):
    bb=bounds(im);left,right=landmark(im);scale=FACE_SPAN/(right-left+1);cx=(left+right)/2
    neck=NECK[name];out=Image.new('RGBA',(CELL,CELL))
    # Register the head and body to fixed anatomical landmarks once at build
    # time. Playback never fits, scales or stretches a drawing.
    sections=[(bb[1],neck,29,137),(neck,bb[3],137,247)]
    for start,end,top,bottom in sections:
        part=im.crop((0,start,im.width,end));part=part.resize((round(im.width*scale),bottom-top),Image.Resampling.LANCZOS)
        out.alpha_composite(part,(round(FACE_CENTER-cx*scale),top))
    return out,{'sourceFaceSpan':right-left+1,'registeredFaceSpan':FACE_SPAN,'faceCenter':FACE_CENTER,'headTop':29,'neck':137,'foot':247,'xScale':scale}

def run():
    frames=[];report=[]
    for name in ORDER:
        source=Image.open(HERE/(name+'-original.png')).convert('RGBA')
        assert source.getchannel('A').getextrema()[0]==0,name+' must have real transparency'
        parts=[]
        for i in range(4):
            raw=source.crop((round(i*source.width/4),0,round((i+1)*source.width/4),source.height))
            cell,r=register(raw,name);parts.append(cell);report.append({'name':name,'frame':len(frames)+i,**r})
        # Eyes only: the blink never swaps independently generated hands,
        # notebook, torso or feet underneath the endpoint.
        mask=Image.new('L',(256,256));ImageDraw.Draw(mask).rectangle((65,68,185,126),fill=255)
        mask=mask.filter(ImageFilter.GaussianBlur(2))
        parts[2]=Image.composite(parts[2],parts[1],mask)
        parts[2].paste(parts[1].crop((0,132,256,256)),(0,132))
        # Plant the exact same feet in each connecting drawing as the endpoint.
        for i in [0,3]:parts[i].paste(parts[1].crop((0,224,256,256)),(0,224))
        frames.extend(parts)
    atlas=Image.new('RGBA',(256*len(frames),256))
    for i,im in enumerate(frames):atlas.alpha_composite(im,(i*256,0))
    target=ROOT/'icons/mascot-poses/bluff-variants-v22.webp'
    atlas.save(target,quality=90,method=6,alpha_quality=100)
    review=Image.new('RGB',(1024,1280),'#fff8ed')
    for i in range(4):review.paste(Image.open(ROOT/'icons/mascot-poses/bluffrefined.webp').convert('RGBA').crop((i*256,0,(i+1)*256,256)),(i*256,0),Image.open(ROOT/'icons/mascot-poses/bluffrefined.webp').convert('RGBA').crop((i*256,0,(i+1)*256,256)))
    for i,im in enumerate(frames):review.paste(im,(i%4*256,(i//4+1)*256),im)
    review.save(HERE/'review.jpg',quality=94)
    (HERE/'registration.json').write_text(json.dumps({'bytes':target.stat().st_size,'frames':report},indent=2)+'\n')
    print('Extra runtime art:',target.stat().st_size,'bytes; 16 cells; original three reactions unchanged')
if __name__=='__main__':run()
