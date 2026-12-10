"""Register imagegen drawings by stable body landmarks, with one scale per mascot."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
import json

SRC=Path(__file__).resolve().parent
ROOT=SRC.parents[1]
N=256

def cells(name):
    path=SRC/'originals'/(name+'.png')
    im=Image.open(path).convert('RGBA');assert im.getchannel('A').getextrema()[0]==0,(name,'No real transparency')
    w,h=im.size;assert abs(w/2-h)<2,(name,im.size)
    result=[]
    for i in range(8):
        c=im.crop((round(i%4*w/4),round(i//4*h/2),round((i%4+1)*w/4),round((i//4+1)*h/2)))
        # Normalize sheet resolution, never the size of an individual drawing.
        c=c.resize((448,448),Image.Resampling.LANCZOS)
        a=c.getchannel('A');a.paste(0,(0,0,448,3));a.paste(0,(0,445,448,448));a.paste(0,(0,0,3,448));a.paste(0,(445,0,448,448));c.putalpha(a)
        result.append(c)
    return result

def bounds(im):return im.getchannel('A').point(lambda a:255 if a>=128 else 0).getbbox()

def landmark(name,im,window=None):
    if name=='hlshark':
        # Nose/tail span and the fixed dorsal-fin tip do not change with a
        # smiling/open or sad/closed mouth. Belly pixels do, so never use them
        # to reposition the shark when his expression changes.
        box=bounds(im)
        return ((box[0]+box[2])/2,float(box[1]),{'body_width':box[2]-box[0]})
    p=np.array(im).astype(float);r,g,b,a=[p[:,:,i] for i in range(4)]
    yy,xx=np.indices(a.shape);h,w=a.shape
    if window:
        ox,oy,w,h=window;xx=xx-ox;yy=yy-oy
    if name=='teamworlds':
        mask=(a>=128)&(r>70)&(g>115)&(b>150)&(b>r+12)&(yy<h*.36)
        halves=[]
        for side in [xx<w/2,xx>=w/2]:
            y,x=np.where(mask&side);assert len(x)>20,(name,'Missing clear helmet')
            halves.append((float(x.mean()),float(y.mean())))
        return ((halves[0][0]+halves[1][0])/2,(halves[0][1]+halves[1][1])/2,{'helmet_gap':halves[1][0]-halves[0][0]})
    if name=='hlbird':
        # Pale breast feathers, excluding the eyes and orange/yellow wings.
        mask=(a>=128)&(r>225)&(g>210)&(b>80)&(b<210)&(yy>h*.47)&(xx>w*.28)&(xx<w*.82)
    else:
        # Lower white belly, away from the changing mouth and raised fins.
        mask=(a>=128)&(r>205)&(g>210)&(b>210)&(yy>h*.60)&(xx>w*.40)&(xx<w*.86)
    y,x=np.where(mask);assert len(x)>20,(name,'Missing body landmark')
    return (float(x.mean()),float(y.mean()),{'core_pixels':len(x)})

def old(name,n):
    im=Image.open(ROOT/f'icons/mascot-poses/{name}-motion.webp').convert('RGBA');w=im.width//n
    return im.crop((0,0,w,im.height))

reports=[]
for name,previous_count in [('teamworlds',24),('hlbird',18),('hlshark',18)]:
    main=cells(name+'-main');raw=main[:7]
    for group in range(1,4):raw.extend(cells(f'{name}-bridges-{group}'))
    raw.append(main[7]);assert len(raw)==32
    previous=old(name,previous_count);oldbox=bounds(previous);basebox=bounds(main[0]);tx,ty,_=landmark(name,previous)
    original_scale=min((oldbox[2]-oldbox[0])/(basebox[2]-basebox[0]),(oldbox[3]-oldbox[1])/(basebox[3]-basebox[1]))
    geometry=[];limits=[]
    for c in raw:
        box=bounds(c);ax,ay,extra=landmark(name,c);geometry.append((box,ax,ay,extra))
        for room,extent in [(tx-4,ax-box[0]),(N-4-tx,box[2]-ax),(ty-4,ay-box[1]),(N-4-ty,box[3]-ay)]:
            if extent>0:limits.append(room/extent)
    scale=min(original_scale,*limits)
    assert scale>=original_scale*.80,(name,'Drawing cannot fit at a consistent character scale',scale,original_scale)
    frames=[];registration=[]
    for index,c in enumerate(raw):
        c=c.resize((round(c.width*scale),round(c.height*scale)),Image.Resampling.LANCZOS)
        ax,ay,extra=landmark(name,c);x=round(tx-ax);y=round(ty-ay)
        box=bounds(c);assert min(x+box[0],y+box[1])>=2 and max(x+box[2],y+box[3])<=N-2,(name,index,box,x,y)
        frame=Image.new('RGBA',(N,N));frame.alpha_composite(c,(x,y));frames.append(frame)
        fx,fy,actual=landmark(name,frame,(x,y,c.width,c.height))
        registration.append({'frame':index,'scale':scale,'bounds':bounds(frame),'core_x':fx,'core_y':fy,**actual})
    atlas=Image.new('RGBA',(N*32,N));review=Image.new('RGB',(N*8,N*4),'#fff8ed');d=ImageDraw.Draw(review)
    for i,f in enumerate(frames):
        atlas.alpha_composite(f,(N*i,0));review.paste(f,((i%8)*N,(i//8)*N),f);d.text(((i%8)*N+4,(i//8)*N+4),str(i),fill='#402617')
    target=ROOT/f'icons/mascot-poses/{name}-motion-v5.webp';atlas.save(target,'WEBP',quality=89,method=6,alpha_quality=100)
    review.save(SRC/(name+'-review.jpg'),quality=93)
    route=[0,31,0,*range(7,11),1,*reversed(range(7,11)),0,*range(11,15),2,*reversed(range(11,15)),0,*range(23,27),5,26,5]
    imgs=[]
    for i in route:
        f=Image.new('RGB',(N,N),'#fff8ed');f.paste(frames[i],(0,0),frames[i]);imgs.append(f)
    imgs[0].save(SRC/(name+'-review.gif'),save_all=True,append_images=imgs[1:],duration=[650 if i<7 else 80 for i in route],loop=0)
    reports.append({'name':name,'cell':N,'frames':32,'bytes':target.stat().st_size,'original_scale':original_scale,'registration':registration})
(SRC/'registration.json').write_text(json.dumps(reports,indent=2),encoding='utf-8')
print(json.dumps([{k:v for k,v in r.items() if k!='registration'} for r in reports],indent=2))
