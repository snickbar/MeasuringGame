// Export larger announcements from the preserved wheel artwork, without new art variants.
const path=require('path'),cp=require('child_process');
const root=path.resolve(__dirname,'..');
const python=process.env.MAYHEM_PREVIEW_PYTHON||'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/python/python.exe';
cp.execFileSync(python,['-c',`from PIL import Image
import sys,os
root=sys.argv[1]
im=Image.open(os.path.join(root,'art-source/mayhem-preview-v2/wheel-icons-sheet.png')).convert('RGBA')
w,h=im.size
for i in range(9):
 c=i%3;r=i//3
 # The generated sheet has generous uneven gutters, rather than equal row heights.
 # Use the actual blank gutters so the taller middle-row stacks stay in their cells.
 ys=[0,430,875,1210]
 xs=[0,420,855,1300] if r==2 else [0,440,870,1300]
 cell=im.crop((xs[c],ys[r],xs[c+1],ys[r+1]))
 box=cell.getbbox()
 if box: cell=cell.crop(box)
 cell.thumbnail((384,384),Image.Resampling.LANCZOS)
 dest=os.path.join(root,'icons/mayhem/rule-large-'+str(i)+'.webp')
 cell.save(dest,'WEBP',quality=94,method=6,alpha_quality=100)
 print(os.path.basename(dest),os.path.getsize(dest))
 cell.thumbnail((100,100),Image.Resampling.LANCZOS)
 cell.save(os.path.join(root,'icons/mayhem/rule-'+str(i)+'.webp'),'WEBP',quality=94,method=6,alpha_quality=100)
`,root],{cwd:root,windowsHide:true,stdio:'inherit'});
