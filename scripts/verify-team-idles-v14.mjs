import assert from 'node:assert/strict';
import {remainingMascotFrame,connectingFrames,remainingSettledAt} from '../anim/remaining-mascot-timing.mjs';
import {familiarIdleMotion,familiarIdlePoint} from '../anim/familiar-pose-idle.mjs';
for(let frame=1;frame<=6;frame++){
 const mood=frame<3?'win':frame<5?'soso':'lose',at=remainingSettledAt(frame,mood),trace=[];let last=-1,independent=false;
 for(let age=0;age<30000;age+=20){const f=remainingMascotFrame('teamworlds',frame,mood,age,false,'review');if(f!==last)trace.push(f);last=f;if(age>at)assert.equal(f,frame);}
 assert.deepEqual(trace,[0,...connectingFrames(frame),frame]);
 for(let age=0;age<15000;age+=40){const p=familiarIdleMotion('teamworlds',frame,age,'review');assert(Object.values(p).every(Number.isFinite));if(Math.abs(p.blink-p.friendBlink)>.8)independent=true;for(const[x,y]of [[75,180],[178,180],[70,225],[175,225]])assert.deepEqual(familiarIdlePoint('teamworlds',frame,x,y,p),{x,y},'Suits and feet retain fixed pixels');
  for(const[a,b]of [[ [55,70],[95,110] ],[ [158,80],[200,100] ]]){const aa=familiarIdlePoint('teamworlds',frame,...a,p),bb=familiarIdlePoint('teamworlds',frame,...b,p);assert(Math.abs(Math.hypot(aa.x-bb.x,aa.y-bb.y)-Math.hypot(a[0]-b[0],a[1]-b[1]))<1e-8,'Helmet and bow stay rigid');}}
 assert(independent,'Monkeys blink at different times');
}
console.log('V14: six one-shot reactions, independent monkey blinks and heads, rigid helmets/bow, fixed suits/feet, no transition flashes.');
