import assert from 'node:assert/strict';
import {familiarActionFrame} from '../anim/mascot-action-timing.mjs';
import {MASCOT_POSES,mascotFrame,pickMascotReaction} from '../anim/mascot-poses.mjs';
import {familiarIdleMotion,familiarIdlePoint,hasFamiliarIdle} from '../anim/familiar-pose-idle.mjs';
for(const [pose,mood]of [[0,'win'],[1,'soso'],[2,'soso'],[5,'lose'],[3,'win']]){
 const final=pose===3?25:pose;assert(hasFamiliarIdle('pig',final));
 let last=-1;
 for(let age=0;age<60000;age+=20){const f=familiarActionFrame('pig',MASCOT_POSES.pig,pose,mood,age,'review');if(pose===3&&age>=240)assert(f>=last,'Chip flight never rewinds');last=f;if(age>=1400)assert.equal(f,final,'Settled reaction never replays earlier drawings');}
 const seen=new Set();let before;
 for(let age=0;age<20000;age+=40){const p=familiarIdleMotion('pig',final,age,'review');assert(Object.values(p).every(Number.isFinite));const ear=familiarIdlePoint('pig',final,88,103,p);if(before)assert(Math.hypot(ear.x-before.x,ear.y-before.y)<1,'Ear motion is continuous');before=ear;seen.add(p.head.toFixed(4));for(let x=0;x<=256;x+=16)assert.deepEqual(familiarIdlePoint('pig',final,x,224,p),{x,y:224},'Planted feet never move');}
 assert(seen.size>30,'All settled pig poses remain alive');
 const p=familiarIdleMotion('pig',final,4300,'review'),a=familiarIdlePoint('pig',final,119,110,p),b=familiarIdlePoint('pig',final,151,130,p);assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(32,20))<1e-8,'Face and monocle retain their dimensions');
 const cy=final===5?151:140,top=familiarIdlePoint('pig',final,141,cy-14,p),bottom=familiarIdlePoint('pig',final,141,cy+14,p);assert(Math.abs(Math.hypot(top.x-bottom.x,top.y-bottom.y)-28)<1e-8,'Monocle stays rigid during head motion');
}
const key='v13-reduced-toss';pickMascotReaction('pig','win',key,()=>.99);assert.equal(mascotFrame('pig','win',9000,key,true),25,'Reduced motion cannot restore thrown chips');
console.log('V13: five living settled poses, one-way chip toss, fixed feet and face dimensions, smooth ears, empty-handed reduced motion.');
