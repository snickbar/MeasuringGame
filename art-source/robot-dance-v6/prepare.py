from pathlib import Path
from PIL import Image
import numpy as np
P=Path(__file__).parent
(P/'parts').mkdir(exist_ok=True)
def clean(im):
 a=np.array(im.convert('RGBA'));a[:,:,3]=np.where(a[:,:,3]<32,0,a[:,:,3]);return Image.fromarray(a)
def crop(im):
 im=clean(im);return im.crop(im.getbbox())
crop(Image.open(P/'originals/body.png')).save(P/'parts/body.png')
im=Image.open(P/'originals/arm-parts.png')
for i,name in enumerate(['upper','fore','fist','palm','elbow','shoulder']):
 x=i%3*512;y=i//3*512;crop(im.crop((x,y,x+512,y+512))).save(P/f'parts/{name}.png')
im=Image.open(P/'originals/faces.png');w,h=im.size
for i in range(8):
 # Crop to the opaque generated expression; leave faint glow out of registration.
 x=round(i%4*w/4);y=round(i//4*h/2)
 c=clean(im.crop((x,y,round((i%4+1)*w/4),round((i//4+1)*h/2))))
 c=c.crop(c.getchannel('A').point(lambda a:255 if a>128 else 0).getbbox())
 c.save(P/f'parts/face-{i}.png')
print('Prepared canonical body, six arm parts and eight expressions')
