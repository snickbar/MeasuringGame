from pathlib import Path
from PIL import Image
import numpy as np
P=Path(__file__).parent;(P/'parts').mkdir(exist_ok=True)
def clean(im):
 a=np.array(im.convert('RGBA'));a[:,:,3]=np.where(a[:,:,3]<48,0,a[:,:,3]);return Image.fromarray(a)
def crop(im):
 im=clean(im);return im.crop(im.getbbox())
for file,names,cols,rows in [('rabbit-core',['body','head','ear-l','ear-r'],2,2),('rabbit-limbs',['upper','fore','palm','fist','watch','joint'],3,2)]:
 im=Image.open(P/f'originals/{file}.png');w,h=im.size
 for i,name in enumerate(names):
  c=crop(im.crop((round(i%cols*w/cols),round(i//cols*h/rows),round((i%cols+1)*w/cols),round((i//cols+1)*h/rows))))
  c.save(P/f'parts/{name}.png')
im=Image.open(P/'originals/rabbit-faces.png');w,h=im.size
for i in range(8):
 c=clean(im.crop((round(i%4*w/4),round(i//4*h/2),round((i%4+1)*w/4),round((i//4+1)*h/2))))
 # The generated eye group and mouth have a clear transparent row between them.
 a=np.array(c.getchannel('A'));active=np.any(a>48,axis=1);gaps=[];start=None
 for y in range(int(c.height*.55),int(c.height*.86)):
  if not active[y] and start is None:start=y
  if active[y] and start is not None:gaps.append((y-start,start,y));start=None
 if start is not None:gaps.append((int(c.height*.86)-start,start,int(c.height*.86)))
 valid=[g for g in gaps if np.any(active[g[2]:])]
 split=(max(valid)[1]+max(valid)[2])//2 if valid else int(c.height*.73)
 eyes=c.copy();eyes.paste((0,0,0,0),(0,split,c.width,c.height));eyes.save(P/f'parts/eyes-{i}.png')
 crop(c.crop((0,split,c.width,c.height))).save(P/f'parts/mouth-{i}.png')
 print(i,split)
