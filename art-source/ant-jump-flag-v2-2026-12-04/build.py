from pathlib import Path
from PIL import Image
import json,shutil
root=Path(__file__).resolve().parent
m=json.loads((root/'manifest.json').read_text())
shutil.copy2(m['source'],root/'drawn-jump.png')
before=Image.open(root/'before.webp').convert('RGBA');out=before.copy()
grid=Image.open(root/'drawn-jump.png').convert('RGBA').resize((768,256),Image.Resampling.LANCZOS)
# Reuse the previous repair's character/ground registration without rebuilding its art.
namespace={};code=(root.parent/'ant-flag-fix-v1-2026-12-04/build.py').read_text();part=code[code.index('def body_bounds'):code.index('for sheet in range(3):')];exec(part,{'Image':Image},namespace)
# register() resolves body_bounds through its global dictionary.
namespace['register'].__globals__['body_bounds']=namespace['body_bounds']
frames=[]
for j,i in enumerate(m['frames']):
    source=grid.crop((j*256,0,(j+1)*256,256))
    old=before.crop((i*256,0,(i+1)*256,256))
    frame=namespace['register'](source,old)
    purple=[(x,y) for y in range(256) for x in range(256) if (lambda p:p[3]>240 and p[2]>100 and p[2]>p[0]*1.2 and p[2]>p[1]*1.5)(frame.getpixel((x,y)))]
    assert len(purple)>80 and sum(x for x,y in purple)/len(purple)>130
    out.paste(frame,(i*256,0));frames.append(frame)
target=root.parents[1]/'icons/mascot-poses/ant-motion.webp';out.save(target,quality=90,alpha_quality=100,method=6)
assert target.stat().st_size<600*1024
assert Image.open(target).getchannel('A').tobytes()==out.getchannel('A').tobytes()
preview=Image.new('RGB',(768,256),'#fff8ee')
for j,frame in enumerate(frames):preview.paste(frame,(j*256,0),frame)
folder=root.parents[1]/'output/ant-jump-flag-v2';folder.mkdir(parents=True,exist_ok=True);preview.save(folder/'jump.png')
print('Flag present in takeoff, airborne and jump poses; all other 33 frames retained; bytes:',target.stat().st_size)
