from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import json
P=Path(__file__).parent;root=P.parents[1]
im=Image.open(root/'icons/mascot-poses/teamworlds-motion-v5.webp').convert('RGBA');base=im.crop((0,0,256,256));blink=im.crop((31*256,0,32*256,256))
mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask)
for x,y,rx,ry in [(70,104,12,13),(96,96,11,14),(157,100,12,13),(183,108,13,13)]:d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(.65));out=Image.composite(blink,base,mask);out.putalpha(base.getchannel('A'))
assert base.crop((0,140,256,256)).tobytes()==out.crop((0,140,256,256)).tobytes()
out.save(root/'icons/mascot-poses/teamworlds-idle-eyes-v17.webp',lossless=True,method=6)
review=Image.new('RGBA',(512,256),'#fff3de');review.alpha_composite(base);review.alpha_composite(out,(256,0));review.convert('RGB').save(P/'review.jpg',quality=96)
(P/'registration.json').write_text(json.dumps({'base':0,'blinkSource':31,'eyesOnly':True,'originalBodyAndAlpha':True},indent=2))
