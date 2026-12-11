import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MASCOT_POSES,pickMascotReaction,mascotFrame} from '../anim/mascot-poses.mjs';
import {extraMascotFrame,extraMascotTimeline} from '../anim/extra-mascot-reactions.mjs';
import {hasFamiliarIdle,familiarIdleMotion,familiarIdlePoint} from '../anim/familiar-pose-idle.mjs';
for(const id of ['ant','cats','dogs','rooster','teamworlds','hlbird','hlshark','pig','worlds'])for(const mood of ['win','soso','lose']){
 const pool=MASCOT_POSES[id][mood],seen=[];assert(pool.length>=2,id+' has multiple '+mood+' reactions');
 for(let i=0;i<pool.length*12;i++){
  const key='v24:'+id+':'+mood+':'+i,p=pickMascotReaction(id,mood,key,()=>.19);seen.push(p);assert.equal(pickMascotReaction(id,mood,key,()=>.99),p,'A redraw retains its reaction');
  if(i)assert.notEqual(p,seen[i-1],'No consecutive repeat');
  if(i%pool.length===pool.length-1)assert.equal(new Set(seen.slice(-pool.length)).size,pool.length,'Each completed bag exhausts every choice');
 }
 assert.equal(new Set(seen).size,new Set(pool).size,'Every choice gets used');
 for(const p of pool)assert(seen.filter(x=>x===p).length>=10,'Choices remain balanced');
}
for(const [id,pose]of [['pig',28],['worlds',20]]){
 assert(hasFamiliarIdle(id,pose));assert(extraMascotFrame(id,pose));assert.equal(extraMascotTimeline(id,pose,0,true),pose);
 const trace=[];let previous=-1;for(let t=0;t<15000;t+=20){const f=extraMascotTimeline(id,pose,t);if(f!==previous)trace.push(f);previous=f;if(t>1800)assert.equal(f,pose);}
 assert.deepEqual(trace,id==='pig'?[1,26,27,28]:[0,16,17,18,19,20]);
 for(let t=0;t<10000;t+=40){const p=familiarIdleMotion(id,pose,t,'v24');for(const [x,y]of id==='pig'?[[100,240],[150,240],[180,240]]:[[80,80],[120,40],[90,210],[125,230],[170,220]])assert.deepEqual(familiarIdlePoint(id,pose,x,y,p),{x,y});}
}
assert(hasFamiliarIdle('worlds',17),'Original fox reaction also keeps moving');
for(const frame of [0,4,6,7,30,34,38,42,46])for(let t=0;t<12000;t+=43){const p=familiarIdleMotion('monthlyrefined',frame,t,'question');for(let x=0;x<256;x+=8)for(let y=208;y<256;y+=8)assert.deepEqual(familiarIdlePoint('monthlyrefined',frame,x,y,p),{x,y},'Squirrel tail cannot move a planted leg or foot');}
const page=fs.readFileSync('index.html','utf8');assert(!page.includes("mascotMarkup('squirrel','idle'"));assert(page.includes("mascotMarkup('monthlyrefined','idle'"));
const report=JSON.parse(fs.readFileSync('art-source/remaining-variety-v24/registration.json'));assert.equal(report.pig.frames,4);assert.equal(report.worlds.frames,5);assert(report.pig.bytes+report.worlds.bytes<240*1024);
console.log('V24: every active sprite mascot has 2+ choices per reaction, balanced bags, stable redraws, complete new routes, fixed props/feet, and a fixed-body Monthly question idle.');
