"""Register generated in-betweens to the existing mascot feet and export choice atlases.
Only sprite extraction, registration and encoding; all new drawings are imagegen art.
"""
from pathlib import Path
from PIL import Image, ImageFilter
import json, shutil
from collections import deque

ROOT=Path(__file__).resolve().parents[2]
SRC=Path(__file__).resolve().parent
POSES=['','waiting','relaxed','proud','focused','nervous','breath']
N=352

def extract(im, index):
    w,h=im.size
    x,y=index%4,index//4
    cell=im.crop((round(x*w/4)+6,round(y*h/2)+6,round((x+1)*w/4)-6,round((y+1)*h/2)-6)).convert('RGBA')
    # Keep the connected character, removing isolated generation flecks in empty space.
    a=cell.getchannel('A'); width,height=cell.size
    pix=a.load(); seen=set(); largest=[]
    for yy in range(height):
        for xx in range(width):
            if pix[xx,yy]<64 or (xx,yy) in seen: continue
            comp=[]; q=deque([(xx,yy)]);seen.add((xx,yy))
            while q:
                px,py=q.popleft();comp.append((px,py))
                for nx,ny in [(px-1,py),(px+1,py),(px,py-1),(px,py+1)]:
                    if 0<=nx<width and 0<=ny<height and (nx,ny) not in seen and pix[nx,ny]>=64:
                        seen.add((nx,ny));q.append((nx,ny))
            if len(comp)>len(largest):largest=comp
    assert len(largest)>5000, 'Missing character'
    mask=Image.new('L',cell.size);mp=mask.load()
    for p in largest:mp[p]=255
    mask=mask.filter(ImageFilter.MaxFilter(5))
    from PIL import ImageChops
    cell.putalpha(ImageChops.multiply(a,mask))
    return cell.crop(cell.getbbox())

def registered(piece,height):
    scale=height/piece.height
    if piece.width*scale>332:scale=332/piece.width
    piece=piece.resize((round(piece.width*scale),round(piece.height*scale)),Image.Resampling.LANCZOS)
    canvas=Image.new('RGBA',(N,N))
    canvas.alpha_composite(piece,((N-piece.width)//2,342-piece.height))
    return canvas

def blink(animal,pose):
    suffix='-'+pose if pose else ''
    prefix=ROOT/'icons'/('mascot-'+animal+suffix)
    body=Image.open(str(prefix)+'-blink.webp').convert('RGBA')
    out=Image.new('RGBA',body.size)
    for part in ['tail']+(['ear'] if animal=='mouse' else []):
        layer=Image.open(str(prefix)+'-'+part+'.webp').convert('RGBA').resize(body.size,Image.Resampling.LANCZOS)
        out.alpha_composite(layer)
    out.alpha_composite(body)
    h=248 if animal=='mouse' else (224 if not pose else 328)
    out=out.resize((round(out.width*h/out.height),h),Image.Resampling.LANCZOS)
    canvas=Image.new('RGBA',(N,N));canvas.alpha_composite(out,((N-out.width)//2,342-h))
    return canvas

def build():
    manifest=json.loads((SRC/'generations.json').read_text())
    original=SRC/'originals';original.mkdir(exist_ok=True)
    for item in manifest:
        path=Path(item['path']); dest=original/f"{item['animal']}-{item['sheet']}.png"
        if path.exists():shutil.copyfile(path,dest)
    target=ROOT/'icons/mascot-poses';target.mkdir(exist_ok=True)
    report=[]
    for animal in ['elephant','mouse']:
        frames=[Image.open(SRC/'references'/f'{animal}-{pose or "base"}.png').convert('RGBA') for pose in POSES]
        sheets=[Image.open(original/f'{animal}-{n}.png').convert('RGBA') for n in [1,2]]
        assert all(im.getchannel('A').getextrema()[0]==0 for im in sheets), 'Real transparency required'
        bridges=[]
        for n,pose in enumerate(POSES[1:]):
            sheet=sheets[0 if n<4 else 1]
            pair=(n if n<4 else n-4)*2
            h0=frames[0].getbbox()[3]-frames[0].getbbox()[1]
            end=frames[n+1].getbbox();h1=end[3]-end[1]
            for step in range(2):bridges.append(registered(extract(sheet,pair+step),round(h0+(h1-h0)*(step+1)/3)))
        frames+=bridges+[blink(animal,pose) for pose in POSES]
        h0=frames[0].getbbox()[3]-frames[0].getbbox()[1]
        frames += [registered(extract(sheets[1],n),h0) for n in range(4,8)]
        assert len(frames)==30
        atlas=Image.new('RGBA',(N*len(frames),N))
        preview=Image.new('RGBA',(N*6,N*5),(255,248,237,255))
        for n,frame in enumerate(frames):
            bbox=frame.getbbox();assert bbox and bbox[0]>1 and bbox[1]>1 and bbox[2]<N-1 and bbox[3]<=343,(animal,n,bbox)
            atlas.alpha_composite(frame,(n*N,0));preview.alpha_composite(frame,((n%6)*N,(n//6)*N))
        file=target/f'wb-{animal}-choice-v2.webp';atlas.save(file,'WEBP',quality=90,method=6,alpha_quality=100)
        preview.convert('RGB').resize((1056,880),Image.Resampling.LANCZOS).save(SRC/f'{animal}-review.jpg',quality=92)
        report.append({'animal':animal,'frames':30,'cell':N,'bytes':file.stat().st_size,'bounds':[f.getbbox() for f in frames]})
    (SRC/'registration.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))
if __name__=='__main__':build()
