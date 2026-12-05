// Export fixed-canvas PNGs and a review page from the generated source pictures.
// Only the two masters establish framing. Other poses retain their camera scale;
// grounded body frames receive a translation to the shared floor, never a fit to bounds.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {Jimp,loadFont}=require('jimp');
const {SANS_14_BLACK}=require('jimp/fonts');
const root=path.resolve(__dirname,'..'),source=path.join(root,'art-source/hurry-rabbit-v1'),out=path.join(root,'output/hurry-rabbit-v1');
const spec=JSON.parse(fs.readFileSync(path.join(source,'prompts.json'),'utf8'));
const names=spec.prompts.map(p=>p.name),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function bounds(im,x0=0,x1=im.bitmap.width){let l=im.bitmap.width,t=im.bitmap.height,r=-1,b=-1;const {width:w,height:h,data}=im.bitmap;for(let y=0;y<h;y++)for(let x=x0;x<x1;x++)if(data[(y*w+x)*4+3]>24){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)}return{l,t,r,b};}
const sequences={
 'Hello':[['rabbit-body-idle.png',650],['rabbit-body-wave-1.png',100],['rabbit-body-wave-2.png',100],['rabbit-body-wave-1.png',100],['rabbit-body-wave-2.png',100],['rabbit-body-idle.png',900]],
 'Ad offer':[['rabbit-body-idle.png',650],['rabbit-body-beg-1.png',100],['rabbit-body-beg-2.png',1600]],
 'Good run':[['rabbit-body-idle.png',650],['rabbit-body-cheer-1.png',100],['rabbit-body-cheer-2.png',100],['rabbit-body-cheer-1.png',220]],
 'Short run':[['rabbit-body-idle.png',650],['rabbit-body-sad-1.png',100],['rabbit-body-sad-2.png',1600]],
 'Clock':[['rabbit-head-calm.png',650],['rabbit-head-blink.png',120],['rabbit-head-calm.png',650],['rabbit-head-worried.png',650],['rabbit-head-panic.png',1000]],
 'Correct':[['rabbit-head-calm.png',650],['rabbit-head-surprise.png',120],['rabbit-head-cheer.png',1400]],
 'Miss':[['rabbit-head-calm.png',650],['rabbit-head-surprise.png',120],['rabbit-head-wince.png',1400]]
};
(async()=>{
 fs.mkdirSync(out,{recursive:true});const manifest={version:1,generator:'built-in image_gen',canvas:[1024,1024],groundBaseline:942,jumpBaselineTarget:840,assets:[],sequences};
 const font=await loadFont(SANS_14_BLACK),sheet=new Jimp({width:1024,height:1168,color:0xfff6dfff});
 for(let index=0;index<names.length;index++){
  const name=names[index],rawPath=path.join(source,'raw',name),im=await Jimp.read(rawPath);let frame=new Jimp({width:1024,height:1024,color:0}),transform;
  if(name==='rabbit-body-idle.png'){
   const b=bounds(im),scale=798/(b.b-b.t+1);im.crop({x:b.l,y:b.t,w:b.r-b.l+1,h:b.b-b.t+1}).resize({w:Math.round((b.r-b.l+1)*scale),h:798});
   const x=Math.round((1024-im.bitmap.width)/2);frame.composite(im,x,144);transform={masterCrop:b,masterScale:scale,x,y:144};
  }else if(name==='rabbit-head-calm.png'){
   im.resize({w:922,h:922});frame.composite(im,51,102);transform={masterCanvas:922,x:51,y:102};
  }else{
   im.resize({w:1024,h:1024});let y=0;
   if(name.startsWith('rabbit-body'))y=(name==='rabbit-body-cheer-2.png'?839:941)-bounds(im,260,690).b;
   if(name==='rabbit-body-cheer-2.png')y=Math.max(y,20-bounds(im).t);
   frame.composite(im,0,y);transform={canvasResample:[1024,1024],x:0,y};
  }
  const finalPath=path.join(source,name);await frame.write(finalPath);fs.copyFileSync(finalPath,path.join(out,name));
  const b=bounds(frame),px=frame.bitmap.data;let transparent=0,opaque=0;for(let k=3;k<px.length;k+=4){if(px[k]===0)transparent++;if(px[k]>=240)opaque++;}
  if(!transparent||!opaque)throw Error('Missing alpha/content: '+name);
  if(b.l<8||b.r>1015||b.t<8)throw Error('Clipped outer artwork: '+name);
  if(name.startsWith('rabbit-body')&&b.b>950)throw Error('Body exceeds ground margin: '+name);
  manifest.assets.push({name,width:1024,height:1024,alpha:true,bounds:b,footBaseline:name.startsWith('rabbit-body')?bounds(frame,260,690).b+1:undefined,transparentPixels:transparent,bytes:fs.statSync(finalPath).size,sha256:hash(fs.readFileSync(finalPath)),raw:'raw/'+name,rawSha256:hash(fs.readFileSync(rawPath)),transform,references:spec.prompts[index].referenceImages});
  const thumb=frame.clone().resize({w:240,h:240}),x=(index%4)*256+8,y=Math.floor(index/4)*292+8;
  sheet.composite(thumb,x,y);sheet.print({font,x,y:y+244,text:name,maxWidth:248,maxHeight:38});
 }
 await sheet.write(path.join(out,'contact-sheet.png'));
 fs.writeFileSync(path.join(source,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');fs.copyFileSync(path.join(source,'manifest.json'),path.join(out,'manifest.json'));fs.copyFileSync(path.join(source,'prompts.json'),path.join(out,'prompts.json'));
 const cards=names.map(name=>'<figure><img src="'+name+'" alt="'+name+'"><figcaption>'+name+'</figcaption></figure>').join('');
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hurry rabbit art v1</title><style>
 *{box-sizing:border-box}body{margin:0;padding:18px;background:#fff6df;color:#181410;font:15px/1.4 system-ui,sans-serif}main{max-width:1100px;margin:auto}h1{font-size:25px;margin:0 0 5px}p{margin:5px 0 16px}.animations,.frames{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}.stage,figure{margin:0;padding:10px;border:2px solid #ceb27c;border-radius:15px;background:#fffdfa}h2{font-size:17px;margin:0}.stage img,figure img{display:block;width:100%;aspect-ratio:1;object-fit:contain;background:repeating-conic-gradient(#e6eef1 0% 25%,#f7fafb 0% 50%) 50%/20px 20px;border-radius:9px}.stage button{display:block;min-height:44px;width:100%;margin-top:8px;border:2px solid #83642d;border-radius:10px;background:#ffe6a0;color:#17130c;font:700 15px system-ui;cursor:pointer}figcaption{font-size:12px;overflow-wrap:anywhere;text-align:center;margin-top:5px}.frames{margin-top:14px}.file-link{display:inline-block;margin:0 0 15px}button:focus-visible{outline:3px solid #1675b5;outline-offset:2px}@media(max-width:520px){.animations,.frames{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}body{padding:10px}.stage,figure{padding:7px}h2{font-size:14px}}
 </style></head><body><main><h1>Hurry rabbit · Art v1</h1><p>16 transparent PNGs · 1024 × 1024 · Fixed canvas</p><a class="file-link" href="../hurry-rabbit-v1.zip" download>Download the 16 PNGs</a><div class="animations" id="animations"></div><h2 style="margin-top:25px">All frames</h2><div class="frames">${cards}</div></main><script>
 const sequences=${JSON.stringify(sequences)};const timers=new Map();const host=document.getElementById('animations');
 for(const[name,frames]of Object.entries(sequences)){const stage=document.createElement('section');stage.className='stage';const title=document.createElement('h2');title.textContent=name;const img=document.createElement('img');img.alt=name;img.src=frames[0][0];const btn=document.createElement('button');btn.textContent='Replay';const play=()=>{clearTimeout(timers.get(stage));let i=0;const step=()=>{img.src=frames[i][0];const ms=frames[i][1];if(++i<frames.length)timers.set(stage,setTimeout(step,ms));};step();};btn.addEventListener('click',play);stage.append(title,img,btn);host.append(stage);const ready=frames.map(([f])=>{const p=new Image();p.src=f;return p.decode().catch(()=>{});});Promise.all(ready).then(play);}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const t of timers.values())clearTimeout(t);});
 </script></body></html>`;
 fs.writeFileSync(path.join(out,'index.html'),html);
 console.log('PASS '+manifest.assets.length+' RGBA PNGs, fixed square canvases and clear margins; '+(manifest.assets.reduce((n,a)=>n+a.bytes,0)/1048576).toFixed(2)+' MB total.');
 console.log('Review: '+path.join(out,'index.html'));
})().catch(error=>{console.error(error);process.exitCode=1});
