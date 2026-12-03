"""Register generated animation art, preserve its fixed shell, and export files."""
from pathlib import Path
from PIL import Image, ImageFilter, ImageDraw, ImageChops
from hashlib import sha256
import json, zipfile, html, shutil

root=Path(__file__).resolve().parent
manifest=json.loads((root/'manifest.json').read_text(encoding='utf-8'))
base=Image.open(root/'references/disco-silver.webp').convert('RGBA')
base_alpha=base.getchannel('A')
silhouette=base_alpha.point(lambda v:255 if v>128 else 0)
solid=Image.new('L',(1024,1024),0)
solid_draw=ImageDraw.Draw(solid)
for y in range(1024):
    span=silhouette.crop((0,y,1024,y+1)).getbbox()
    if span:solid_draw.line((span[0],y,span[2]-1,y),fill=255)
target_box=base_alpha.point(lambda v:255 if v>128 else 0).getbbox()
core=solid.filter(ImageFilter.MinFilter(41)).filter(ImageFilter.GaussianBlur(2))
ImageDraw.Draw(core).rectangle((0,0,1023,294),fill=0)
core_bytes=core.tobytes()
report=[]; phases=[]; spin_frames=[]

def align_spin(path):
    im=Image.open(path).convert('RGBA')
    box=im.getchannel('A').point(lambda v:255 if v>128 else 0).getbbox()
    im=im.crop(box).resize((target_box[2]-target_box[0],target_box[3]-target_box[1]),Image.Resampling.LANCZOS)
    out=Image.new('RGBA',(1024,1024),(0,0,0,0));out.alpha_composite(im,target_box[:2])
    return out

def seam_positions(im,y=630):
    row=list(im.convert('RGB').crop((0,y,1024,y+1)).getdata())
    runs=[]; start=None
    for x in range(310,715):
        dark=sum(row[x])<435
        if dark and start is None:start=x
        if not dark and start is not None:
            if 2<=x-start<=18:runs.append((start+x-1)/2)
            start=None
    return runs

first=align_spin(root/manifest['assets'][0]['source'])
seams=seam_positions(first)
left=max((x for x in seams if x<512),default=452)
right=min((x for x in seams if x>512),default=572)
period=right-left
if not 80<=period<=160:period=120

# Register the generator's tile phases without moving any shell pixels. This
# resamples existing generated art; it does not redraw the grid or the ball.
row_bounds=[]
for y in range(1024):
    row_bounds.append(solid.crop((0,y,1024,y+1)).getbbox())
def phase_register(im,shift):
    def sample(x,y):
        bounds=row_bounds[min(1023,max(0,int(y)))];taper=0
        if y>=295 and bounds and bounds[2]-bounds[0]>180:
            center=(bounds[0]+bounds[2])/2;radius=(bounds[2]-bounds[0])/2
            taper=max(0,1-((x-center)/radius)**2)
        return (x-shift*taper,y)
    mesh=[]
    for y in range(0,1024,16):
        for x in range(0,1024,16):
            box=(x,y,x+16,y+16)
            coords=sample(x,y)+sample(x,y+16)+sample(x+16,y+16)+sample(x+16,y)
            mesh.append((box,coords))
    return im.transform((1024,1024),Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)

for asset in manifest['assets']:
    source=root/asset['source']
    if asset['id'].startswith('disco-spin-'):
        n=int(asset['id'][-1])-1
        aligned=align_spin(source)
        goal=512-period/2+n*period/4
        candidates=seam_positions(aligned)
        current=min(candidates,key=lambda x:abs(x-goal)) if candidates else goal
        shifted=phase_register(aligned,goal-current)
        canvas=Image.composite(shifted.convert('RGB'),base.convert('RGB'),core).convert('RGBA')
        canvas.putalpha(base_alpha)
        assert canvas.crop((0,0,1024,295)).tobytes()==base.crop((0,0,1024,295)).tobytes()
        assert canvas.getchannel('A').tobytes()==base_alpha.tobytes()
        diff=ImageChops.difference(canvas.convert('RGB'),base.convert('RGB'))
        outer=diff.copy();outer.paste((0,0,0),mask=core.point(lambda v:255 if v else 0))
        assert outer.getbbox() is None, 'Outer shell changed'
        registered=seam_positions(canvas)
        assert registered and min(abs(x-goal) for x in registered)<2, 'Tile phase missed target'
        phases.append({'id':asset['id'],'quarterTiles':n/4,'targetSeamX':goal,'sourceSeamX':current,'textureRegistrationPx':goal-current,'registeredSeams':registered})
        spin_frames.append(canvas.copy())
    else:
        im=Image.open(source).convert('RGBA')
        assert im.getchannel('A').getextrema()[0]==0,'Missing alpha: '+asset['id']
        im=im.crop(im.getchannel('A').getbbox());im.thumbnail((960,960),Image.Resampling.LANCZOS)
        canvas=Image.new('RGBA',(1024,1024),(0,0,0,0));canvas.alpha_composite(im,((1024-im.width)//2,(1024-im.height)//2))
    webp=root/asset['file'];png=root/'png'/(asset['id']+'.png')
    webp.parent.mkdir(parents=True,exist_ok=True);png.parent.mkdir(parents=True,exist_ok=True)
    canvas.save(webp,lossless=True,exact=True,method=6);canvas.save(png,optimize=True)
    decoded=Image.open(webp).convert('RGBA')
    assert decoded.getchannel('A').tobytes()==canvas.getchannel('A').tobytes()
    if asset['id'].startswith('disco-spin-'):
        assert decoded.crop((0,0,1024,295)).tobytes()==base.crop((0,0,1024,295)).tobytes(), 'Encoded loop or cap changed'
    report.append({'file':asset['file'],'png':'png/'+asset['id']+'.png','size':[1024,1024],'alphaRange':canvas.getchannel('A').getextrema(),'bounds':canvas.getchannel('A').getbbox(),'bytes':webp.stat().st_size,'sha256':sha256(webp.read_bytes()).hexdigest()})
assert len(report)==10 and len(spin_frames)==4
assert len(set(sha256(im.tobytes()).hexdigest() for im in spin_frames))==4
verification={'version':manifest['version'],'passed':True,'pictures':report,'disco':{'sameAlphaAsOriginal':True,'sameLoopAndCapAsOriginal':True,'sameOuterOutlineAsOriginal':True,'tilePeriodPx':period,'phases':phases}}
(root/'verification.json').write_text(json.dumps(verification,indent=2)+'\n',encoding='utf-8')
sections=[]
for group in dict.fromkeys(a['group'] for a in manifest['assets']):
    tiles=''.join('<figure><div class="art"><img src="'+a['file']+'" alt="'+html.escape(a['id'])+'"></div><figcaption>'+html.escape(a['file'])+'</figcaption></figure>' for a in manifest['assets'] if a['group']==group)
    sections.append('<h2>'+html.escape(group)+'</h2><div class="grid">'+tiles+'</div>')
page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Flair Art Round 2 v1</title><style>body{max-width:1000px;margin:24px auto;padding:0 16px;font:16px system-ui;background:#fff8ef;color:#38251c}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}figure{margin:0;border:1px solid #d7c4b5;border-radius:12px;overflow:hidden;background:white}.art{padding:12px;background:#243044}.art img{display:block;width:100%;aspect-ratio:1;object-fit:contain}figcaption{padding:10px;font-size:12px;overflow-wrap:anywhere}.loop{width:240px;margin:0 auto}.light .art{background:#fff}button{font:inherit;padding:8px 12px;border-radius:9px;border:1px solid #a98765;margin:4px}</style><h1>Flair art · Round 2 · v1</h1><p>10 separate pictures, transparent PNG and lossless WebP, 1024 × 1024. Disco loop, cap, alpha and outer outline are fixed to the original silver ball.</p><button onclick="document.body.className=''">Dark background</button><button onclick="document.body.className='light'">White background</button><button id="play">Pause spin</button><div class="art loop"><img id="spin" src="icons/flair/disco-spin-1.webp" alt="Disco spin preview"></div>'''+''.join(sections)+'''<script>let frame=0,playing=true;document.getElementById('play').onclick=()=>{playing=!playing;document.getElementById('play').textContent=playing?'Pause spin':'Play spin'};setInterval(()=>{if(playing){frame=(frame+1)%4;document.getElementById('spin').src='icons/flair/disco-spin-'+(frame+1)+'.webp'}},180)</script></html>'''
(root/'preview.html').write_text(page,encoding='utf-8')
out=root.parents[1]/'output'/'flair-art-round2-v1.zip';out.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as archive:
    for path in sorted((root/'icons').rglob('*.webp')):archive.write(path,path.relative_to(root))
    for path in sorted((root/'png').glob('*.png')):archive.write(path,path.relative_to(root))
    for name in ['manifest.json','verification.json','preview.html']:archive.write(root/name,name)
with zipfile.ZipFile(out) as archive:
    assert archive.testzip() is None
    assert sum(n.endswith('.webp') for n in archive.namelist())==10
    assert sum(n.endswith('.png') for n in archive.namelist())==10
connected=Path('C:/Projects/MeasuringGame/output')/out.name
connected.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(out,connected)
assert sha256(connected.read_bytes()).digest()==sha256(out.read_bytes()).digest()
with zipfile.ZipFile(connected) as archive:archive.extractall(connected.with_suffix(''))
print(json.dumps({'zip':str(connected),'bytes':connected.stat().st_size,'pictures':10,'disco':verification['disco']},indent=2))
