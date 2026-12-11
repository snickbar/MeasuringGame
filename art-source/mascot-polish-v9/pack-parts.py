from pathlib import Path
from PIL import Image
import sys,json
P=Path(__file__).parent;root=Path(sys.argv[1]);out=root/'icons/rabbit/v9';out.mkdir(parents=True,exist_ok=True)
sizes={'body':(208,260),'head':(224,220),'ear-l':(48,174),'ear-r':(48,174),'upper':(36,52),'fore':(32,44),'palm':(48,58),'fist':(48,58),'watch':(68,94),'joint':(32,32)}
report=[]
for f in (P/'parts').glob('*.png'):
 im=Image.open(f).convert('RGBA');box=sizes.get(f.stem,(196,196) if f.stem.startswith('eyes') else (74,36))
 if f.stem.startswith('mouth'):im=im.resize((max(1,round(im.width*.4)),max(1,round(im.height*.4))),Image.Resampling.LANCZOS)
 else:im.thumbnail(box,Image.Resampling.LANCZOS)
 dest=out/(f.stem+'.webp');im.save(dest,lossless=True,method=6)
 report.append({'file':dest.name,'size':im.size,'bytes':dest.stat().st_size})
(P/'rabbit-parts.json').write_text(json.dumps(report,indent=2))
print('Rabbit rig parts:',sum(r['bytes'] for r in report),'bytes')
