"""Pack approved endpoints and generated connecting drawings. Register by head
landmarks, never by a pose's changing total height. Runtime art is 2x display size.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import json,shutil,importlib.util,sys
from collections import deque
ROOT=Path(__file__).resolve().parents[2];SRC=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('extractor',ROOT/'art-source/wb-pose-motion-v2-2026-12-04/build.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)

def bounds(im):return im.getchannel('A').point(lambda a:255 if a>100 else 0).getbbox()
def crop(im):return im.crop(bounds(im))
def measure(im,animal):
    im=crop(im);w,h=im.size;px=im.load();pts=[]
    for y in range(h):
        for x in range(w):
            r,g,b,a=px[x,y]
            if a<220:continue
            ok=(y<h*.48) if animal=='raccoon' else (y<h*.54 and r>200 and g>160 and b>90 and g/r>.65 and b/g<.9) if animal=='squirrel' else (g>r*1.15 and g>b*1.5 and g>45 and y<h*.65)
            if ok:pts.append((x,y))
    assert pts,(animal,im.size)
    if animal=='squirrel':
        todo=set(pts);best=[]
        while todo:
            start=todo.pop();q=deque([start]);part=[start]
            while q:
                x,y=q.popleft()
                for p in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
                    if p in todo:todo.remove(p);q.append(p);part.append(p)
            if len(part)>len(best):best=part
        pts=best # Muzzle only: floating confetti must never determine character scale.
    return max(x for x,y in pts)-min(x for x,y in pts)+1

def pack(animal,frames,path,cell=256):
    cw,ch=(240,255) if animal=='robot' else (cell,cell)
    foot=ch-8
    head=[measure(f,animal) for f in frames];ref=crop(frames[0]);target=measure(ref,animal)*(ref.height if animal=='robot' else 220)/ref.height
    scales=[target/h for h in head]
    # One shared safety adjustment preserves landmark size across the whole strip.
    safety=min(1,min(min((cw-12)/(crop(f).width*s),(ch-12)/(crop(f).height*s)) for f,s in zip(frames,scales)))
    atlas=Image.new('RGBA',(cw*len(frames),ch));preview=Image.new('RGBA',(cw*6,ch*((len(frames)+5)//6)),(255,248,237,255));report=[]
    for n,(f,s,h) in enumerate(zip(frames,scales,head)):
        f=crop(f);s*=safety;f=f.resize((round(f.width*s),round(f.height*s)),Image.Resampling.LANCZOS)
        frame=Image.new('RGBA',(cw,ch));frame.alpha_composite(f,((cw-f.width)//2,foot-f.height))
        box=bounds(frame);assert box[0]>2 and box[1]>2 and box[2]<cw-2 and box[3]<=foot+1,(animal,n,box)
        atlas.alpha_composite(frame,(n*cw,0));preview.alpha_composite(frame,(n%6*cw,n//6*ch))
        report.append({'frame':n,'headSpan':h,'scale':s,'drawnHead':h*s,'bounds':box})
    path.parent.mkdir(exist_ok=True);atlas.save(path,quality=90,method=6,alpha_quality=100)
    preview.convert('RGB').resize((1152,round(preview.height*.75))).save(SRC/(animal+'-review.jpg'),quality=94)
    return {'animal':animal,'file':str(path.relative_to(ROOT)),'frames':len(frames),'bytes':path.stat().st_size,'registration':report}

def run():
    gen={}
    for item in json.loads((SRC/'generations.json').read_text()):
        dest=SRC/(item['id']+'-original.png');src=Path(item['path'])
        if src.exists():shutil.copyfile(src,dest)
        im=Image.open(dest).convert('RGBA');assert im.getchannel('A').getextrema()[0]==0
        cols,rows=(4,4) if item['id']=='squirrel' else (4,2)
        gen[item['id']]=[mod.extract(im.crop((0,round(n//8*im.height/2),im.width,round((n//8+1)*im.height/2))),n%8) if rows==4 else mod.extract(im,n) for n in range(cols*rows)]
    rac=[Image.open(ROOT/'anim/bluff-raccoon'/f'{p}.png').convert('RGBA') for p in ['notes','grin']]
    rac += [gen['raccoon'][6],Image.open(ROOT/'anim/bluff-raccoon/caught.png').convert('RGBA')]
    rac += [gen['raccoon'][i] for i in [0,1,2,3,4,5,7]]
    sq=[Image.open(ROOT/'anim/mode-mascots'/f'monthly-squirrel-{p}.webp').convert('RGBA') for p in ['ready','pleased','pleased-release','pleased-rest','deflated','deflated-release','deflated-rest','puzzled','cheer-v2']]+gen['squirrel']
    im=Image.open(ROOT/'anim/mode-mascots/quick-robot-idle-sheet.webp').convert('RGBA');w=im.width//12
    robot=[im.crop((n*w,0,(n+1)*w,im.height)) for n in range(12)]+gen['robot']
    report=[pack('raccoon',rac,ROOT/'icons/mascot-poses/bluffrefined.webp'),pack('squirrel',sq,ROOT/'icons/mascot-poses/monthlyrefined.webp'),pack('robot',robot,ROOT/'anim/mode-mascots/quick-robot-idle-v2.webp')]
    (SRC/'registration.json').write_text(json.dumps(report,indent=2)+'\n');print([(r['animal'],r['frames'],r['bytes']) for r in report])
if __name__=='__main__':run()
