"""Export generated alpha masters as named 1024px PNG/WebP files and a ZIP."""
from pathlib import Path
from PIL import Image
from hashlib import sha256
import json, zipfile, html
root=Path(__file__).resolve().parent
manifest=json.loads((root/'manifest.json').read_text(encoding='utf-8'))
report=[]
for asset in manifest['assets']:
    im=Image.open(root/asset['source']).convert('RGBA')
    assert im.getchannel('A').getextrema()[0]==0, 'Missing alpha: '+asset['id']
    bounds=im.getchannel('A').getbbox()
    assert bounds, 'Empty art: '+asset['id']
    im=im.crop(bounds)
    im.thumbnail((960,960),Image.Resampling.LANCZOS)
    canvas=Image.new('RGBA',(1024,1024),(0,0,0,0))
    canvas.alpha_composite(im,((1024-im.width)//2,(1024-im.height)//2))
    webp=root/asset['file']; png=root/'png'/(asset['id']+'.png')
    webp.parent.mkdir(parents=True,exist_ok=True); png.parent.mkdir(parents=True,exist_ok=True)
    canvas.save(webp,lossless=True,method=6); canvas.save(png,optimize=True)
    decoded=Image.open(webp).convert('RGBA'); alpha=canvas.getchannel('A')
    assert decoded.size==(1024,1024) and decoded.getchannel('A').tobytes()==alpha.tobytes()
    assert all(alpha.getpixel(p)==0 for p in [(0,0),(1023,0),(0,1023),(1023,1023)])
    report.append({'file':asset['file'],'png':'png/'+asset['id']+'.png','size':[1024,1024],'alphaRange':alpha.getextrema(),'bounds':alpha.getbbox(),'bytes':webp.stat().st_size,'sha256':sha256(webp.read_bytes()).hexdigest()})
assert len(report)==manifest['pictureCount']==35
(root/'verification.json').write_text(json.dumps({'version':manifest['version'],'pictures':report,'passed':True},indent=2)+'\n',encoding='utf-8')
sections=[]
for group in dict.fromkeys(a['group'] for a in manifest['assets']):
    rows=[a for a in manifest['assets'] if a['group']==group]
    tiles=''.join('<figure><div class="art"><img src="'+a['file']+'" alt="'+html.escape(a['id'])+'"></div><figcaption>'+html.escape(a['file'])+'</figcaption></figure>' for a in rows)
    sections.append('<section><h2>'+html.escape(group)+' <small>'+rows[0]['rarity']+'</small></h2><div class="grid">'+tiles+'</div></section>')
page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Flair Art Pack v1</title><style>body{margin:24px auto;padding:0 16px;max-width:960px;font:16px system-ui;background:#fff8ef;color:#38251c}p{line-height:1.5}h2{margin-top:32px}small{font-size:14px;font-weight:500;color:#775b48}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px}figure{margin:0;border:1px solid #d7c4b5;border-radius:12px;overflow:hidden;background:#fff}.art{padding:14px;background-color:#eee;background-image:linear-gradient(45deg,#ddd 25%,transparent 25%),linear-gradient(-45deg,#ddd 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#ddd 75%),linear-gradient(-45deg,transparent 75%,#ddd 75%);background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0}.art img{display:block;width:100%;aspect-ratio:1;object-fit:contain}figcaption{padding:10px;font-size:12px;overflow-wrap:anywhere}.dark .art{background:#243044}.light .art{background:#fff}button{font:inherit;padding:8px 12px;margin:4px;border-radius:9px;border:1px solid #a98765;cursor:pointer}</style><h1>Flair art pack v1</h1><p>35 separate pictures from the 10 groups received. Transparent 1024 × 1024 PNG and lossless WebP files. Exact prompts and rarities are in manifest.json. The 11th group was missing from the message.</p><p>Only flair pictures may move; cards and other screen elements stay in place.</p><button onclick="document.body.className=''">Checkerboard</button><button onclick="document.body.className='light'">White</button><button onclick="document.body.className='dark'">Dark</button>'''+''.join(sections)+'</html>'
(root/'preview.html').write_text(page,encoding='utf-8')
out=root.parents[1]/'output'/'flair-art-v1.zip'; out.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as archive:
    for path in sorted((root/'icons').rglob('*.webp')): archive.write(path,path.relative_to(root))
    for path in sorted((root/'png').glob('*.png')): archive.write(path,path.relative_to(root))
    for name in ['manifest.json','verification.json','preview.html']: archive.write(root/name,name)
with zipfile.ZipFile(out) as archive:
    assert archive.testzip() is None
    assert sum(n.endswith('.webp') for n in archive.namelist())==35
    assert sum(n.endswith('.png') for n in archive.namelist())==35
print(json.dumps({'pictures':len(report),'groups':manifest['receivedGroups'],'zip':str(out),'zipBytes':out.stat().st_size,'alpha':'All real transparency; no magenta'},indent=2))
