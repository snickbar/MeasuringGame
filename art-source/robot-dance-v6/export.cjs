const fs=require('fs'),path=require('path');
const {runFixture}=require('../../scripts/browser-fixture.cjs');
runFixture({html:`<!doctype html><script type="module">import {loadParts,render,poses} from '/art-source/robot-dance-v6/rig.mjs';const parts=await loadParts('/art-source/robot-dance-v6/parts/');window.exportRobot=()=>poses.map(p=>{const c=document.createElement('canvas');c.width=240;c.height=255;render(c.getContext('2d'),p,parts);return c.toDataURL('image/png').split(',')[1]});</script>`,widths:[390],out:'output/robot-dance-v6',check:async({evaluate})=>{
 for(let i=0;i<200&&!await evaluate('!!window.exportRobot');i++)await new Promise(r=>setTimeout(r,30));
 const frames=await evaluate('window.exportRobot()');const out=path.join(__dirname,'rendered');fs.mkdirSync(out,{recursive:true});frames.forEach((b,i)=>fs.writeFileSync(path.join(out,i+'.png'),Buffer.from(b,'base64')));console.log('Rendered '+frames.length+' fixed-body frames');
}}).catch(e=>{console.error(e);process.exitCode=1});
