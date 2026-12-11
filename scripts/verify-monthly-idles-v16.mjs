import assert from 'node:assert/strict';
import {refinedMascotFrame} from '../anim/refined-mascot-timing.mjs';
import {familiarIdleMotion,familiarIdlePoint,hasFamiliarIdle} from '../anim/familiar-pose-idle.mjs';
for(const [mood,key,end]of [['idle','idle',0],['pleased','final',1],['pleased','round:toss',3],['deflated','final',4],['deflated','round:toss',6],['puzzled','round',7],['cheer','round:toss',3]]){
 assert(hasFamiliarIdle('monthlyrefined',end));
 for(let t=2400;t<30000;t+=40){assert.equal(refinedMascotFrame('monthlyrefined',mood,t,key,false),end,'Acorn never returns after release');const p=familiarIdleMotion('monthlyrefined',end,t,key);
  for(const [x,y]of [[145,175],[160,185],[185,200],[110,240],[185,240]])assert.deepEqual(familiarIdlePoint('monthlyrefined',end,x,y,p),{x,y},'Acorn, hands, body and feet stay fixed');
  const a=familiarIdlePoint('monthlyrefined',end,145,85,p),b=familiarIdlePoint('monthlyrefined',end,190,85,p);assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-45)<1e-8,'Face keeps the same size');
 }
}
console.log('Monthly v16: six living poses, fixed body/acorn/feet, rigid face and one-way toss preserved.');
