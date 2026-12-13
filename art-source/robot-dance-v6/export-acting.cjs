const fs=require('node:fs');
const path=require('node:path');
const {runFixture}=require('../../scripts/browser-fixture.cjs');

// A multi-row atlas avoids mobile texture width limits. Only the packed
// sprite ships with the game. The source parts and rendering stay editable.
const out=path.resolve(__dirname,'../../output/robot-acting');
runFixture({
 html:`<!doctype html><script type="module">
 import {SIZE,loadParts,render,poses} from '/art-source/robot-dance-v6/acting.mjs';
 const parts=await loadParts('/art-source/robot-dance-v6/parts/');
 window.pack=()=>{
  const [w,h]=SIZE,columns=10,c=document.createElement('canvas');
  c.width=w*columns;c.height=h*Math.ceil(poses.length/columns);
  const ctx=c.getContext('2d');
  for(const [index,p] of poses.entries()){
   ctx.save();ctx.translate(w*(index%columns),h*Math.floor(index/columns));render(ctx,p,parts);ctx.restore();
  }
  return c.toDataURL('image/png').split(',')[1];
 };
 </script>`,
 widths:[390],out:'output/robot-acting',check:async({evaluate})=>{
  for(let i=0;i<150&&!await evaluate('!!window.pack');i++)await new Promise(r=>setTimeout(r,30));
  fs.writeFileSync(path.join(out,'bank.png'),Buffer.from(await evaluate('window.pack()'),'base64'));
 },
}).catch(e=>{console.error(e);process.exitCode=1});
