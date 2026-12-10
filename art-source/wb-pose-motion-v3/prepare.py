from pathlib import Path
from PIL import Image
import json,shutil
p=Path(__file__).resolve().parent
(p/'originals').mkdir(exist_ok=True)
(p/'references').mkdir(exist_ok=True)
poses=['base','waiting','relaxed','proud','focused','nervous','breath','blink']
for animal in ['elephant','mouse']:
    meta=json.loads((p/'generated'/(animal+'-main.json')).read_text())
    src=p/'originals'/(animal+'-main.png');shutil.copy2(meta['path'],src)
    with Image.open(src) as image:
        im=image.convert('RGBA'); w,h=im.size
        for n,name in enumerate(poses):
            x,y=n%4,n//4
            im.crop((round(x*w/4),round(y*h/2),round((x+1)*w/4),round((y+1)*h/2))).save(p/'references'/(animal+'-'+name+'.png'))
print('Prepared eight key references per animal.')
