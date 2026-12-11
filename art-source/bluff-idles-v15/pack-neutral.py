from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import json
root=Path(__file__).resolve().parents[2]
atlas=Image.open(root/'icons/mascot-poses/bluffrefined.webp').convert('RGBA')
base=atlas.crop((0,0,256,256));eyes=atlas.crop((2560,0,2816,256))
mask=Image.new('L',(256,256));d=ImageDraw.Draw(mask)
for x,y in [(96,96),(137,96)]:d.ellipse((x-22,y-16,x+22,y+16),fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(.8))
out=Image.composite(eyes,base,mask);out.putalpha(base.getchannel('A'))
out.save(root/'icons/mascot-poses/bluffrefined-idle-eyes-v15.webp',lossless=True,method=6)
assert base.crop((0,128,256,256)).tobytes()==out.crop((0,128,256,256)).tobytes()
Path(__file__).with_name('registration.json').write_text(json.dumps({'sourceFrame':10,'base':0,'eyesOnly':True,'bodyAndNotebookUnchanged':True},indent=2))
review=Image.new('RGBA',(512,256),'#fff3de');review.alpha_composite(base);review.alpha_composite(out,(256,0));review.convert('RGB').save(Path(__file__).with_name('review.jpg'),quality=95)
