// Verify the production atlas in the browser, including the visible feet.
const assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><script type="module">
import {ROBOT_ART,animatePodiumRobot,installRobotArt,robotFrame} from '/anim/quick-robot-art.mjs';
import {ROBOT_COLUMNS,ROBOT_ROWS,ROBOT_FRAME_COUNT} from '/anim/robot-action-timing.mjs';
window.checkRobot=async()=>{
 const atlas=new Image();atlas.src=ROBOT_ART;await atlas.decode();
 const canvas=document.createElement('canvas');canvas.width=144;canvas.height=153;
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),sprite=document.createElement('span');
 installRobotArt(sprite);
 const frames=[];
 for(let i=0;i<ROBOT_FRAME_COUNT;i++){
  ctx.clearRect(0,0,144,153);ctx.drawImage(atlas,(i%ROBOT_COLUMNS)*144,Math.floor(i/ROBOT_COLUMNS)*153,144,153,0,0,144,153);
  robotFrame(sprite,i);
  const sole=ctx.getImageData(36,140,72,5).data;
  const head=ctx.getImageData(30,18,84,63).data;
  let silhouette=0;for(let k=3;k<sole.length;k+=4)if(sole[k]>=128)silhouette++;
  frames.push({sole:[...sole],head:[...head],silhouette,pos:sprite.style.backgroundPosition});
 }
 const changed=(a,b,threshold)=>a.reduce((n,v,i)=>n+(Math.abs(v-b[i])>threshold),0);
 return {
  cells:new Set(frames.map(f=>f.pos)).size,
  feetDrift:Math.max(...frames.map(f=>Math.abs(f.silhouette-frames[0].silhouette))),
  headTurn:changed(frames[0].head,frames[2].head,30),
  blink:changed(frames[59].head,frames[60].head,30),
  miss:changed(frames[22].head,frames[65].head,30),
 };
};
window.checkEncore=async()=>{
 const host=document.createElement('div');host.innerHTML='<div><i class="pd-robot-sprite"></i></div>';document.body.append(host);
 const body=host.firstElementChild,sprite=body.firstElementChild;
 const stop=animatePodiumRobot(host,0,()=>false,true,()=>true);
 const hops=new Set(),poses=new Set();
 for(let i=0;i<95;i++){
  await new Promise(r=>setTimeout(r,55));
  body.getAnimations().filter(a=>a.id==='robot-podium-hop').forEach(a=>hops.add(a));
  poses.add(Number(sprite.dataset.pose));
 }
 stop();
 return {hops:hops.size,blink:poses.has(104),bothArms:poses.has(103),landed:sprite.dataset.pose==='103',stopped:!body.getAnimations().length};
};</script>`;
runFixture({html,widths:[390],out:'output/robot-acting',check:async({evaluate})=>{
 for(let i=0;i<150&&!await evaluate('!!window.checkRobot');i++)await new Promise(r=>setTimeout(r,30));
 const r=await evaluate('checkRobot()');
 assert.equal(r.cells,100,'All artwork is individually addressable');
 assert(r.feetDrift<4,'Feet keep their original ground contact '+JSON.stringify(r));
 assert(r.headTurn>600&&r.blink>140&&r.miss>300,'Glance, blink and malfunction read at sprite size '+JSON.stringify(r));
 assert.deepEqual(await evaluate('checkEncore()'),{hops:2,blink:true,bothArms:true,landed:true,stopped:true},'Podium keeps moving after the first hop and skips cleanly');
 console.log('Robot art: '+JSON.stringify(r));
}}).catch(e=>{console.error(e);process.exitCode=1});
