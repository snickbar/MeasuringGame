from pathlib import Path
from PIL import Image,ImageDraw
import json,hashlib
root=Path(__file__).resolve().parent
manifest=json.loads((root/'manifest.json').read_text())
before=Image.open(root/'before.webp').convert('RGBA')
frames=[before.crop((i*256,0,(i+1)*256,256)) for i in range(36)]
def body_bounds(im):
    pts=[(x,y) for y in range(256) for x in range(256) if (lambda p:p[3]>180 and p[0]>100 and 25<p[1]<175 and p[0]>p[1]*1.45 and p[2]<100)(im.getpixel((x,y)))]
    return (min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts)+1,max(y for x,y in pts)+1)
def register(im,original,celebration=False):
    # Sprite registration only: preserve ground contact and original character scale.
    src=body_bounds(im);dest=body_bounds(original)
    if celebration:
        rest=body_bounds(frames[0]);dest=(dest[0],dest[3]-(rest[3]-rest[1]),dest[2],dest[3])
    scale=(dest[3]-dest[1])/(src[3]-src[1])
    size=round(256*scale);scaled=im.resize((size,size),Image.Resampling.LANCZOS)
    dx=round((dest[0]+dest[2])/2-(src[0]+src[2])/2*scale)
    dy=round(dest[3]-src[3]*scale)
    result=Image.new('RGBA',(256,256));result.alpha_composite(scaled,(dx,dy))
    return result
for sheet in range(3):
    grid=Image.open(root/('generated-'+str(sheet+1)+'.png')).convert('RGBA').resize((1024,768),Image.Resampling.LANCZOS)
    for cell in range(12):
        i=sheet*12+cell
        if i not in manifest['changedFrames']:continue
        im=grid.crop((cell%4*256,cell//4*256,cell%4*256+256,cell//4*256+256))
        frames[i]=register(im,frames[i],i in [3,18,19])
atlas=Image.new('RGBA',(9216,256))
for i,im in enumerate(frames):atlas.alpha_composite(im,(i*256,0))
target=root.parents[1]/'icons/mascot-poses/ant-motion.webp'
atlas.save(target,quality=90,alpha_quality=100,method=6)
decoded=Image.open(target).convert('RGBA');assert decoded.getchannel('A').tobytes()==atlas.getchannel('A').tobytes()
assert target.stat().st_size<650000
report=[]
for i,im in enumerate(frames):
    alpha=im.getchannel('A');bounds=alpha.point(lambda a:255 if a>32 else 0).getbbox()
    assert bounds and bounds[0]>0 and bounds[1]>0 and bounds[2]<256 and bounds[3]<=256,(i,bounds)
    if i not in manifest['changedFrames']:assert im.tobytes()==before.crop((i*256,0,(i+1)*256,256)).tobytes()
    purple=[p for p in im.getdata() if p[0]>35 and p[2]>100 and p[2]>p[0]*1.2 and p[2]>p[1]*1.5 and p[3]>240]
    if i in manifest['changedFrames']:assert len(purple)>35,(i,'missing opaque flag')
    if i in [0,3,12,13,18,19]:
        # One hand carries the flag on the same side throughout the celebration.
        xs=[x for y in range(256) for x in range(256) if (lambda p:p[3]>240 and p[2]>100 and p[2]>p[0]*1.2 and p[2]>p[1]*1.5)(im.getpixel((x,y)))]
        assert sum(xs)/len(xs)>130,(i,'flag changed hands')
    report.append({'frame':i,'changed':i in manifest['changedFrames'],'bounds':bounds,'opaquePurplePixels':len(purple)})
(root/'verification.json').write_text(json.dumps({'passed':True,'frames':report,'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()},indent=2)+'\n')
out=root.parents[1]/'output'/'ant-flag-fix-v1';out.mkdir(parents=True,exist_ok=True)
contact=Image.new('RGB',(1024,768),'#fff8ee')
for j,i in enumerate([0,12,13,18,19,3,4,20,21,8,9,31]):
    im=frames[i];contact.paste(im,(j%4*256,j//4*256),im)
contact.save(out/'flag-check.png')
print(json.dumps({'atlas':str(target),'bytes':target.stat().st_size,'changed':manifest['changedFrames'],'verified':True}))
