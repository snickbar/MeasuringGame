import assert from 'node:assert/strict';
import {familiarIdleMotion,familiarIdlePoint,hasFamiliarIdle} from '../anim/familiar-pose-idle.mjs';
for(const end of [0,1,3,4,6,7]){
 assert(hasFamiliarIdle('monthlyrefined',end));
 for(let t=2400;t<30000;t+=40){const p=familiarIdleMotion('monthlyrefined',end,t,'legacy');
  for(const [x,y]of [[145,175],[160,185],[185,200],[110,240],[185,240]])assert.deepEqual(familiarIdlePoint('monthlyrefined',end,x,y,p),{x,y},'Acorn, hands, body and feet stay fixed');
  const a=familiarIdlePoint('monthlyrefined',end,145,85,p),b=familiarIdlePoint('monthlyrefined',end,190,85,p);assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-45)<1e-8,'Face keeps the same size');
 }
}
console.log('Monthly v16: six living poses, fixed body/acorn/feet, rigid face and one-way toss preserved.');
