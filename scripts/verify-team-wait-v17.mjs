import assert from 'node:assert/strict';
import {remainingMascotFrame} from '../anim/remaining-mascot-timing.mjs';
import {hasFamiliarIdle,familiarIdleMotion,familiarIdlePoint} from '../anim/familiar-pose-idle.mjs';
assert(hasFamiliarIdle('teamworlds',0));
for(const key of ['round1','round2','round3']){
 let left=false,right=false,previous;
 for(let t=0;t<30000;t+=20){assert.equal(remainingMascotFrame('teamworlds',0,'idle',t,false,key),0,'Never cut a gesture in half');const p=familiarIdleMotion('teamworlds',0,t,key);assert(Object.values(p).every(Number.isFinite));left ||=p.blink>.9&&p.friendBlink<.1;right ||=p.friendBlink>.9&&p.blink<.1;
  for(const [a,b]of [[ [58,80],[96,110] ],[ [155,80],[193,110] ]]){const aa=familiarIdlePoint('teamworlds',0,...a,p),bb=familiarIdlePoint('teamworlds',0,...b,p);assert(Math.abs(Math.hypot(aa.x-bb.x,aa.y-bb.y)-Math.hypot(a[0]-b[0],a[1]-b[1]))<1e-8,'No changing helmet/head size');}
  const point=familiarIdlePoint('teamworlds',0,75,180,p);if(previous)assert(Math.hypot(point.x-previous.x,point.y-previous.y)<.1,'No jumps in the float');previous=point;
 }
 assert(left&&right,'Both monkeys blink on separate clocks');
}
assert.equal(remainingMascotFrame('teamworlds',0,'idle',5000,true,'still'),0);
console.log('V17 waiting monkeys: continuous neutral motion, independent blinks/floats, rigid helmets and unchanged reduced-motion pose.');
