"""Extract/register imagegen drawings at one scale per sheet; never resize by pose silhouette."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from statistics import median
import json,shutil,sys
SRC=Path(__file__).resolve().parent
ROOT=Path(sys.argv[1]) if len(sys.argv)>1 else SRC.parents[1]
N=352;BASELINE=342
TARGET_FOOT_SPAN={'elephant':140,'mouse':118}

def cells(image):
    w,h=image.size
    return [image.crop((round(i%4*w/4),round(i//4*h/2),round((i%4+1)*w/4),round((i//4+1)*h/2))).convert('RGBA') for i in range(8)]

def anatomy(cell):
    mask=cell.getchannel('A').point(lambda v:255 if v>=128 else 0)
    box=mask.getbbox();assert box,'Empty frame'
    # Feet occupy the bottom strip; neither ears, raised hands nor trunk may
    # determine registration. Both feet are planted in these source drawings.
    bottom=box[3]
    feet=mask.crop((0,bottom-max(8,round(cell.height*.035)),cell.width,bottom)).getbbox()
    assert feet,'Missing feet'
    return {'bottom':bottom,'x':(feet[0]+feet[2])/2,'span':feet[2]-feet[0],'bounds':box}

def build(animal):
    sheets=[];raw=[];geo=[];factors=[]
    for name in ['main','bridges-1','bridges-2','bridges-3']:
        meta=json.loads((SRC/'generated'/(animal+'-'+name+'.json')).read_text())
        original=SRC/'originals'/(animal+'-'+name+'.png')
        if Path(meta['path']).exists():shutil.copy2(meta['path'],original)
        assert original.exists(),'Missing retained source sheet '+str(original)
        with Image.open(original) as image:
            assert image.convert('RGBA').getchannel('A').getextrema()[0]==0
            group=cells(image)
        measurements=[anatomy(cell) for cell in group]
        # A single scale for all eight cells on this sheet. No independently
        # fitted poses, no animated CSS scale, and no skull-width correction.
        scale=TARGET_FOOT_SPAN[animal]/median(g['span'] for g in measurements)
        raw+=group;geo+=measurements;factors += [scale]*8
    order=list(range(7))+list(range(8,32))+[7]
    frames=[];report=[]
    for index,source_index in enumerate(order):
        cell=raw[source_index];g=geo[source_index];scale=factors[source_index]
        scaled=cell.resize((round(cell.width*scale),round(cell.height*scale)),Image.Resampling.LANCZOS)
        # Align the resized opaque sole on integer pixels, not a rounded
        # projection of its source bounds (which introduced a 1px foot wobble).
        drawn=anatomy(scaled)
        x=round(N/2-drawn['x']);y=BASELINE-drawn['bottom']
        canvas=Image.new('RGBA',(N,N));canvas.alpha_composite(scaled,(x,y))
        box=canvas.getchannel('A').point(lambda v:255 if v>=64 else 0).getbbox()
        # Fail rather than silently shrinking an over-large individual frame.
        sourcebox=g['bounds'];intended=(x+sourcebox[0]*scale,y+sourcebox[1]*scale,x+sourcebox[2]*scale,y+sourcebox[3]*scale)
        assert min(intended[:2])>=3 and intended[2]<N-3 and intended[3]<=BASELINE+1,(animal,index,intended)
        frames.append(canvas)
        report.append({'frame':index,'source_cell':source_index,'sheet':source_index//8,'scale':scale,'source_foot_span':g['span'],'drawn_foot_span':g['span']*scale,'bounds':box,'baseline':BASELINE})
    assert len(frames)==32
    atlas=Image.new('RGBA',(N*len(frames),N))
    preview=Image.new('RGB',(N*6,N*6),'#fff8ed');draw=ImageDraw.Draw(preview)
    for i,f in enumerate(frames):
        atlas.alpha_composite(f,(N*i,0));preview.paste(f,((i%6)*N,(i//6)*N),f);draw.text(((i%6)*N+8,(i//6)*N+8),str(i),fill='#402617')
    target=ROOT/'icons'/'mascot-poses'/(f'wb-{animal}-choice-v3.webp');target.parent.mkdir(parents=True,exist_ok=True)
    atlas.save(target,'WEBP',quality=92,method=6,alpha_quality=100)
    preview.resize((1056,1056),Image.Resampling.LANCZOS).save(SRC/(animal+'-review.jpg'),quality=94)
    # Playback reviews are QA artifacts only; the game uses the small WebP atlas.
    route=[0,*range(19,23),4,*reversed(range(19,23)),0,*range(15,19),3,*reversed(range(15,19)),0,31,0]
    review=[]
    for i in route:
        f=Image.new('RGB',(N,N),'#fff8ed');f.paste(frames[i],(0,0),frames[i]);review.append(f)
    review[0].save(SRC/(animal+'-review.gif'),save_all=True,append_images=review[1:],duration=[700 if i<7 else 80 for i in route],loop=0)
    spans=[r['drawn_foot_span'] for r in report]
    return {'animal':animal,'cell':N,'frames':32,'bytes':target.stat().st_size,'registration':report,'foot_span_range':[min(spans),max(spans)]}

(SRC/'originals').mkdir(exist_ok=True)
report=[build(a) for a in ['elephant','mouse']]
(SRC/'registration.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps([{k:v for k,v in r.items() if k!='registration'} for r in report],indent=2))
