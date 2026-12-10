// Compare decoded shipped pixels, not CSS box dimensions or only one pose bank.
const fs=require('fs'),assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const report=JSON.parse(fs.readFileSync('art-source/robot-dance-v6/registration.json'));
const html=`<!doctype html><script>
window.checkRobot=async()=>{
 const atlas=new Image();atlas.src='/anim/mode-mascots/quick-robot-react-v7.webp';await atlas.decode();
 const canvas=document.createElement('canvas');canvas.width=240;canvas.height=255;const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const regions=${JSON.stringify(report.regions)},baseline=[];
 for(let i=0;i<64;i++){
  ctx.clearRect(0,0,240,255);ctx.drawImage(atlas,i*240,0,240,255,0,0,240,255);
  for(let j=0;j<regions.length;j++){
   const [x,y,r,b]=regions[j],p=ctx.getImageData(x,y,r-x,b-y).data;
   if(i===0)baseline.push([...p]);else if(p.some((v,k)=>v!==baseline[j][k]))throw Error('Helmet/torso/feet resized in shipped frame '+i);
  }
 }
 for(const [name,frame]of [['landing',0],['airborne',7]]){
  ctx.clearRect(0,0,240,255);ctx.drawImage(atlas,frame*240,0,240,255,0,0,240,255);const expected=[...ctx.getImageData(0,0,240,255).data];
  const im=new Image();im.src='/anim/mode-mascots/quick-robot-'+name+'.webp';await im.decode();ctx.clearRect(0,0,240,255);ctx.drawImage(im,0,0);
  if(ctx.getImageData(0,0,240,255).data.some((v,k)=>v!==expected[k]))throw Error('Podium uses differently sized robot '+name);
 }
 return true;
};</script>`;
runFixture({html,widths:[390],out:'output/robot-rig-v6',check:async({evaluate})=>{
 for(let i=0;i<100&&!await evaluate('!!window.checkRobot');i++)await new Promise(r=>setTimeout(r,30));
 assert(await evaluate('checkRobot()'));
 const css=fs.readFileSync('anim/party-finale.css','utf8');
 assert(!/@keyframes pdRobotJump\s*\{[\s\S]*?(?=@keyframes)/.exec(css)[0].includes('scale('),'Rigid podium body cannot squash');
 console.log('Robot v7: decoded helmet/torso/feet identical in all 64 frames; podium assets match atlas; no podium body scaling.');
}}).catch(e=>{console.error(e);process.exitCode=1});
