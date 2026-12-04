from pathlib import Path
from PIL import Image,ImageChops,ImageFilter,ImageDraw
import json,math,sys
root=Path(__file__).resolve().parent;base=root.parents[1]
assets=json.loads((root/'manifest.json').read_text())['assets'];report=[]
def bounds(im):return im.getchannel('A').point(lambda v:255 if v>64 else 0).getbbox()
def cells(im,cols,rows,count):
    return [im.crop((round(i%cols*im.width/cols),round(i//cols*im.height/rows),round((i%cols+1)*im.width/cols),round((i//cols+1)*im.height/rows))).resize((256,256),Image.Resampling.LANCZOS) for i in range(count)]
def bodybox(im):
    pts=[(x,y) for y in range(im.height) for x in range(im.width) if (lambda p:p[3]>180 and p[0]>185 and 30<p[1]<160 and p[0]>p[1]*1.45 and p[2]<95)(im.getpixel((x,y)))]
    return min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts)+1,max(y for x,y in pts)+1
def register(im,old):
    a=bodybox(im);b=bodybox(old);edge=bounds(im);s=min((b[3]-b[1])/(a[3]-a[1]),252/(edge[2]-edge[0]),252/(edge[3]-edge[1]));dx=round((b[0]+b[2])/2-(a[0]+a[2])/2*s);dy=round(b[3]-a[3]*s)
    dx=max(math.ceil(2-edge[0]*s),min(dx,math.floor(254-edge[2]*s)));dy=max(math.ceil(2-edge[1]*s),min(dy,math.floor(254-edge[3]*s)))
    out=Image.new('RGBA',old.size);out.alpha_composite(im.resize((round(im.width*s),round(im.height*s)),Image.Resampling.LANCZOS),(dx,dy));return out
atlases={name:Image.open(root/'references'/(name+'-motion.webp')).convert('RGBA') for name in ['ant','cats']}
for a in assets:
    if '--ant-only' in sys.argv and a['type']!='ant':continue
    gen=Image.open(root/'originals'/(a['id']+'.png')).convert('RGBA')
    if a['type']=='robot':
        assert gen.getchannel('A').getextrema()[0]==0,a['id']+' must be transparent'
        frames=cells(gen,4,2,a['count']);old=Image.open(root/'references'/('quick-robot-react-'+a['name']+'.webp')).convert('RGBA');cw=round(old.width/a['originalCount']);oh=old.height
        oldb=bounds(old.crop((0,0,cw,oh)));first=bounds(frames[0]);union=(min(bounds(f)[0] for f in frames),min(bounds(f)[1] for f in frames),max(bounds(f)[2] for f in frames),max(bounds(f)[3] for f in frames))
        scale=min((oldb[3]-oldb[1])/(first[3]-first[1]),(cw-6)/(union[2]-union[0]),(oh-6)/(union[3]-union[1]))
        dx=round(cw/2-(union[0]+union[2])/2*scale);dy=round(oldb[3]-first[3]*scale);dy=max(math.ceil(3-union[1]*scale),min(dy,math.floor(oh-3-union[3]*scale)))
        strip=Image.new('RGBA',(cw*a['count'],oh))
        for i,f in enumerate(frames):
            aligned=Image.new('RGBA',(cw,oh));aligned.alpha_composite(f.resize((round(256*scale),round(256*scale)),Image.Resampling.LANCZOS),(dx,dy));strip.alpha_composite(aligned,(i*cw,0))
            b=bounds(aligned);assert b and b[0]>0 and b[1]>0 and b[2]<cw and b[3]<oh,(a['id'],i,b)
        target=base/'anim/mode-mascots'/('quick-robot-react-'+a['name']+'.webp');strip.save(target,quality=90,alpha_quality=100,method=6)
        report.append({'id':a['id'],'frames':a['count'],'size':strip.size,'bytes':target.stat().st_size})
    elif a['type'] in ['ant','cats']:
        frames=cells(gen,a['cols'],a['rows'],len(a['frames']));atlas=atlases[a['type']]
        for i,f in zip(a['frames'],frames):
            old=atlas.crop((i*256,0,(i+1)*256,256));f=register(f,old)
            f.putalpha(f.getchannel('A').point(lambda v:0 if v<8 else 255 if v>245 else v))
            b=bounds(f);assert b and b[0]>0 and b[1]>0 and b[2]<256 and b[3]<256,(a['id'],i,'clipped sprite')
            atlas.paste(f,(i*256,0))
        report.append({'id':a['id'],'frames':a['frames']})
    elif a['type']=='wb':
        for i,(pose,size) in enumerate(zip(a['poses'],a['sizes'])):
            old=Image.open(base/'icons'/('mascot-'+a['animal']+('-'+pose if pose else '')+'-body.webp')).convert('RGBA')
            cell=gen.crop((round(i%4*gen.width/4),round(i//4*gen.height/2),round((i%4+1)*gen.width/4),round((i//4+1)*gen.height/2))).resize((256,256),Image.Resampling.LANCZOS)
            scale=240/max(size);w=round(size[0]*scale);h=round(size[1]*scale);x=(256-w)//2;y=(256-h)//2
            blink=cell.crop((x,y,x+w,y+h)).resize(size,Image.Resampling.LANCZOS)
            # Only the face region changes; retain original silhouette and separate rig parts.
            mask=old.getchannel('A').filter(ImageFilter.MinFilter(9));mask=ImageChops.multiply(mask,blink.getchannel('A'))
            mask.paste(0,(0,round(size[1]*.62),size[0],size[1]));mask=mask.filter(ImageFilter.GaussianBlur(1.5))
            out=Image.composite(blink.convert('RGB'),old.convert('RGB'),mask).convert('RGBA');out.putalpha(old.getchannel('A'))
            target=base/'icons'/('mascot-'+a['animal']+('-'+pose if pose else '')+'-blink.webp');out.save(target,quality=90,alpha_quality=100,method=6)
        report.append({'id':a['id'],'blinkPoses':len(a['poses']),'originalSilhouettesPreserved':True})
    elif a['type']=='home':
        old=Image.open(base/a['reference']).convert('RGB');gen=gen.resize(old.size,Image.Resampling.LANCZOS).convert('RGB');y=round(old.height*.84)
        mask=Image.new('L',old.size,0);d=ImageDraw.Draw(mask)
        for row in range(y,old.height):d.line((0,row,old.width,row),fill=min(255,round((row-y)/24*255)))
        out=Image.composite(gen,old,mask);assert out.crop((0,0,old.width,y)).tobytes()==old.crop((0,0,old.width,y)).tobytes()
        out.save(base/a['target'],quality=92,method=6)
        report.append({'id':a['id'],'unchangedAboveY':y,'size':old.size})
for name,atlas in atlases.items():
    if '--ant-only' in sys.argv and name!='ant':continue
    target=base/'icons/mascot-poses'/(name+'-motion.webp');atlas.save(target,quality=88,alpha_quality=100,method=6)
    assert target.stat().st_size<700*1024,(name,target.stat().st_size)
    if name=='ant':
        for i in range(36):
            f=atlas.crop((i*256,0,(i+1)*256,256));purple=[p for p in f.getdata() if p[3]>235 and p[2]>95 and p[2]>p[0]*1.15 and p[2]>p[1]*1.5];assert len(purple)>30,(i,'flag missing')
if '--ant-only' in sys.argv:
    previous=json.loads((root/'verification.json').read_text())['assets'];report=[a for a in previous if not a['id'].startswith('ant-')]+report
(root/'verification.json').write_text(json.dumps({'passed':True,'assets':report},indent=2)+'\n')
print(json.dumps(report,indent=2))
