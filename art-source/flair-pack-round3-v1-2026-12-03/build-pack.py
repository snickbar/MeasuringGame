from pathlib import Path
from PIL import Image, ImageDraw
import json, shutil, zipfile, hashlib, html

root=Path(__file__).resolve().parent
manifest=json.loads((root/'manifest.json').read_text(encoding='utf-8'))
report=[]
contact=Image.new('RGB',(960,680),'#243044')
for n,asset in enumerate(manifest['assets']):
    source=root/asset['source'];source.parent.mkdir(parents=True,exist_ok=True)
    if not source.exists():shutil.copy2(asset['generatedPath'],source)
    im=Image.open(source).convert('RGBA')
    assert im.getchannel('A').getextrema()==(0,255)
    # Export all six with matching circular proportions, scale and even margins.
    im=im.crop(im.getchannel('A').point(lambda v:255 if v>16 else 0).getbbox()).resize((900,900),Image.Resampling.LANCZOS)
    canvas=Image.new('RGBA',(1024,1024));canvas.alpha_composite(im,(62,62))
    webp=root/asset['file'];png=root/'png'/(asset['id']+'.png')
    webp.parent.mkdir(parents=True,exist_ok=True);png.parent.mkdir(parents=True,exist_ok=True)
    canvas.save(webp,lossless=True,exact=True,method=6);canvas.save(png,optimize=True)
    decoded=Image.open(webp).convert('RGBA')
    assert decoded.tobytes()==canvas.tobytes(), 'Lossless export differs'
    bounds=canvas.getchannel('A').getbbox()
    assert all(abs(v-t)<=2 for v,t in zip(bounds,(62,62,962,962)))
    thumb=canvas.resize((280,280),Image.Resampling.LANCZOS)
    x=n%3*320+20;y=n//3*340+10;contact.paste(thumb,(x,y),thumb)
    ImageDraw.Draw(contact).text((x,y+292),asset['id'],fill='white')
    report.append({'file':asset['file'],'size':[1024,1024],'bounds':bounds,'alphaRange':[0,255],'lossless':True,'sha256':hashlib.sha256(webp.read_bytes()).hexdigest()})
assert len(report)==6
(root/'verification.json').write_text(json.dumps({'version':manifest['version'],'passed':True,'pictures':report},indent=2)+'\n')
cards=''.join('<figure><img src="'+a['file']+'" alt="'+a['id']+'"><figcaption>'+a['file']+'</figcaption></figure>' for a in manifest['assets'])
page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Flair Round 3 v1</title><style>body{max-width:960px;margin:24px auto;padding:0 16px;font:16px system-ui;background:#fff8ef;color:#38251c}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px}figure{margin:0;background:white;border:1px solid #ccbba9;border-radius:12px;overflow:hidden}img{display:block;width:100%;aspect-ratio:1;background:#243044}.light img{background:white}figcaption{padding:12px;font-size:12px;overflow-wrap:anywhere}button{padding:10px;font:inherit;margin:4px}</style><h1>Bouncy Balls · Round 3 v1</h1><p>Six separate transparent pictures. 1024 × 1024 PNG and lossless WebP. Matching size, centered with even margins.</p><button onclick="document.body.className=''">Dark background</button><button onclick="document.body.className='light'">White background</button><div class="grid">'''+cards+'</div></html>'
(root/'preview.html').write_text(page,encoding='utf-8')
out=root.parents[1]/'output'/'flair-art-round3-v1.zip';out.parent.mkdir(parents=True,exist_ok=True)
contact.save(out.parent/'flair-art-round3-v1-preview.png')
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for a in manifest['assets']:
        z.write(root/a['file'],a['file']);z.write(root/'png'/(a['id']+'.png'),'png/'+a['id']+'.png')
    for name in ['manifest.json','verification.json','preview.html']:z.write(root/name,name)
with zipfile.ZipFile(out) as z:assert z.testzip() is None and len(z.namelist())==15
connected=Path('C:/Projects/MeasuringGame/output')/out.name
shutil.copy2(out,connected)
assert hashlib.sha256(connected.read_bytes()).digest()==hashlib.sha256(out.read_bytes()).digest()
with zipfile.ZipFile(connected) as z:z.extractall(connected.with_suffix(''))
shutil.copy2(out.parent/'flair-art-round3-v1-preview.png',connected.parent/'flair-art-round3-v1-preview.png')
print(json.dumps({'zip':str(connected),'bytes':connected.stat().st_size,'pictures':len(report),'verified':True}))
