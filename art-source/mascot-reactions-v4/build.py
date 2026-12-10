"""Pack the retained imagegen drawings; one fixed scale per character, no pose fitting."""
from pathlib import Path
from PIL import Image, ImageDraw
import json

SRC=Path(__file__).resolve().parent
ROOT=SRC.parents[1]

def crop_cells(name):
    im=Image.open(SRC/'originals'/(name+'.png')).convert('RGBA')
    assert im.getchannel('A').getextrema()[0]==0,'Source must have real transparency'
    w,h=im.size
    assert w==2*h,(name,im.size)
    cells=[]
    for i in range(8):
        c=im.crop((i%4*w//4,i//4*h//2,(i%4+1)*w//4,(i//4+1)*h//2))
        # The generator leaves occasional faint pixels along sheet boundaries.
        # Exclude that empty gutter, without cutting into the actual drawing.
        alpha=c.getchannel('A');alpha.paste(0,(0,0,c.width,4));alpha.paste(0,(0,c.height-4,c.width,c.height))
        alpha.paste(0,(0,0,4,c.height));alpha.paste(0,(c.width-4,0,c.width,c.height));c.putalpha(alpha)
        cells.append(c)
    return cells

def geometry(im):
    mask=im.getchannel('A').point(lambda a:255 if a>=128 else 0)
    box=mask.getbbox();assert box
    foot=mask.crop((0,box[3]-max(6,round(im.height*.025)),im.width,box[3])).getbbox();assert foot
    return box,(foot[0]+foot[2])/2

def old_frame(path,n,frame=0):
    im=Image.open(ROOT/path).convert('RGBA');w=im.width//n
    return im.crop((frame*w,0,(frame+1)*w,im.height))

def registered(c,scale,size,baseline,center,lift=0,anchor_x=None):
    c=c.resize((round(c.width*scale),round(c.height*scale)),Image.Resampling.LANCZOS)
    box,cx=geometry(c);x=round(center-(anchor_x if anchor_x is not None else cx));y=baseline-box[3]+lift
    assert x+box[0]>=1 and y+box[1]>=1 and x+box[2]<size[0] and y+box[3]<size[1],(box,x,y,size)
    result=Image.new('RGBA',size);result.alpha_composite(c,(x,y))
    b=geometry(result)[0]
    return result,{'bounds':b,'baseline':b[3],'scale':scale}

def save(frames,target,name,report):
    w,h=frames[0].size;atlas=Image.new('RGBA',(w*len(frames),h))
    preview=Image.new('RGB',(w*8,h*((len(frames)+7)//8)),'#fff8ed');d=ImageDraw.Draw(preview)
    for i,f in enumerate(frames):
        atlas.alpha_composite(f,(w*i,0));preview.paste(f,((i%8)*w,(i//8)*h),f);d.text(((i%8)*w+4,(i//8)*h+4),str(i),fill='#402617')
    target=ROOT/target;atlas.save(target,'WEBP',quality=91,method=6,alpha_quality=100)
    preview.save(SRC/(name+'-review.jpg'),quality=94)
    report.update({'frames':len(frames),'cell':list(frames[0].size),'bytes':target.stat().st_size})
    return report

reports=[]
for animal,size,path,n in [('ant',(256,256),'icons/mascot-poses/ant-motion.webp',36),('robot',(240,255),'anim/mode-mascots/quick-robot-react-win-jump.webp',7)]:
    main=crop_cells(animal+'-main')
    previous=old_frame(path,n);previous_box,previous_x=geometry(previous)
    source_box,_=geometry(main[0])
    scale=(previous_box[3]-previous_box[1])/(source_box[3]-source_box[1])
    # All generator sheets use equal square cells. Normalize canvas resolution
    # only; a raised arm or leaning head never controls scale.
    raw=main[:7]
    for k in range(1,4):
        group=crop_cells(f'{animal}-bridges-{k}')
        raw.extend(c.resize(main[0].size,Image.Resampling.LANCZOS) if c.size!=main[0].size else c for c in group)
    raw.append(main[7]);assert len(raw)==32
    frames=[];registration=[]
    for i,c in enumerate(raw):
        lift={2:-14,13:-3,14:-10}.get(i,0) if animal=='ant' else 0
        f,r=registered(c,scale,size,previous_box[3],previous_x,lift)
        frames.append(f);registration.append({'frame':i,**r})
    path='icons/mascot-poses/ant-motion-v4.webp' if animal=='ant' else 'anim/mode-mascots/quick-robot-react-v4.webp'
    reports.append(save(frames,path,animal,{'animal':animal,'registration':registration}))
    # Review playback artifacts never ship to phones.
    route=[0,*range(7,11),1,*reversed(range(7,11)),0,*range(11,15),2,*reversed(range(11,15)),0,*range(23,27),5,*reversed(range(23,27)),0,31,0]
    imgs=[]
    for i in route:
        p=Image.new('RGB',size,'#fff8ed');p.paste(frames[i],(0,0),frames[i]);imgs.append(p)
    imgs[0].save(SRC/(animal+'-review.gif'),save_all=True,append_images=imgs[1:],duration=[650 if i in [0,1,5] else 100 if i==2 else 70 for i in route],loop=0)

source=crop_cells('pig-toss')
# The sixth source drawing sends chips across the soles and changes their
# travel direction. Omit it: the leftward toss exits, then the hand settles.
raw=[source[i] for i in [0,1,2,3,4,6,7,7]]
previous=old_frame('icons/mascot-poses/pig-motion.webp',18,2)
pb,px=geometry(previous);sb,_=geometry(raw[0]);scale=(pb[3]-pb[1])/(sb[3]-sb[1])
frames=[old_frame('icons/mascot-poses/pig-motion.webp',18,i) for i in range(18)]
registration=[]
for i,c in enumerate(raw):
    f,r=registered(c,scale,previous.size,pb[3],px)
    frames.append(f);registration.append({'frame':18+i,**r})
reports.append(save(frames,'icons/mascot-poses/pig-motion-v4.webp','pig',{'animal':'pig','registration':registration}))

# Match the podium's separate entrance drawings to the exact new reaction
# canvas. Registration follows the shared body center, not the planted foot:
# alternating which foot touches the ground must not make his body jump sideways.
walk=Image.open(SRC/'originals'/'ant-walk.png').convert('RGBA');assert walk.getchannel('A').getextrema()[0]==0
ww,wh=walk.size
walks=[walk.crop((i%2*ww//2,i//2*wh//2,(i%2+1)*ww//2,(i//2+1)*wh//2)) for i in range(4)]
neutral=old_frame('icons/mascot-poses/ant-motion-v4.webp',32)
nb,nx=geometry(neutral);wb,wx=geometry(walks[0]);scale=(nb[3]-nb[1])/(wb[3]-wb[1])
scaled=walks[0].resize((round(walks[0].width*scale),round(walks[0].height*scale)),Image.Resampling.LANCZOS)
_,anchor=geometry(scaled)
neutral.save(ROOT/'anim/mode-mascots/classic-ant-flag.webp','WEBP',quality=91,method=6,alpha_quality=100)
for i,name in [(1,'one'),(2,'two')]:
    frame,reg=registered(walks[i],scale,(256,256),nb[3],nx,anchor_x=anchor)
    frame.save(ROOT/f'anim/mode-mascots/classic-ant-step-{name}.webp','WEBP',quality=91,method=6,alpha_quality=100)
(SRC/'registration.json').write_text(json.dumps(reports,indent=2),encoding='utf-8')
print(json.dumps([{k:v for k,v in r.items() if k!='registration'} for r in reports],indent=2))
