// Lists pictures in the shipped game (www/) whose file name (without the extension) is not mentioned anywhere in the
// game's source text. Run `npm run sync-www` first. It only REPORTS: names built in code at run time (for example
// "badge-" + number, or "-motion" added to a name) look unused here, so check each folder before deleting anything, then run the browser tests.
// Usage: node scripts/find-unused-pictures.mjs [--write docs/unused-pictures-candidates.txt]
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1')),'..');
const SKIP=new Set(['www','node_modules','art-source','android','.git','output','android-twa','store-listing','hosting']);
const TEXT=/\.(html|mjs|js|cjs|css|json|xml|md|txt|cmd)$/i,PICTURE=/\.(webp|png|jpe?g|svg|gif)$/i;
const walk=(dir,visit)=>{for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name);if(entry.isDirectory()){if(dir===root&&SKIP.has(entry.name))continue;if(entry.name==='node_modules'||entry.name==='.git')continue;walk(full,visit);}else visit(full);}};
const chunks=[];walk(root,file=>{if(TEXT.test(file)&&!file.endsWith('unused-pictures-candidates.txt')&&fs.statSync(file).size<20e6)chunks.push(fs.readFileSync(file,'utf8'));});
const text=chunks.join('\n'),wwwDir=path.join(root,'www');
if(!fs.existsSync(wwwDir)){console.error('No www/ folder: run npm run sync-www first.');process.exit(1);}
const found=[];
const scan=dir=>{for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name);if(entry.isDirectory())scan(full);else if(PICTURE.test(entry.name)){const stem=entry.name.replace(/\.[^.]+$/,'');if(![stem,stem.replace(/-motion$/,''),stem.replace(/-v\d+$/,'')].some(name=>text.includes(name)))found.push([path.relative(wwwDir,full).replace(/\\/g,'/'),fs.statSync(full).size]);}}};
scan(wwwDir);
found.sort((a,b)=>b[1]-a[1]);
const total=found.reduce((n,[,s])=>n+s,0),folders=new Map();
for(const [file,size] of found){const key=file.split('/').slice(0,2).join('/');const f=folders.get(key)||{n:0,size:0};f.n++;f.size+=size;folders.set(key,f);}
const lines=[`${found.length} candidate pictures, ${(total/1e6).toFixed(1)} MB (names not found in any source file)`,'','By folder:',...[...folders].sort((a,b)=>b[1].size-a[1].size).map(([k,f])=>`  ${k}: ${f.n} files, ${(f.size/1e6).toFixed(2)} MB`),'','Files, largest first:',...found.map(([file,size])=>`  ${(size/1024).toFixed(0).padStart(6)} KB  ${file}`)];
const out=process.argv.indexOf('--write');
if(out>0){fs.writeFileSync(path.resolve(root,process.argv[out+1]),lines.join('\n')+'\n');console.log(lines.slice(0,1+2+folders.size).join('\n'));}else console.log(lines.join('\n'));
