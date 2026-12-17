import assert from 'node:assert/strict';
import {monkeyMotion} from '../anim/team-monkeys.mjs';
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

// Sample at the game's 40ms cadence through a second cycle of every reaction.
for(const final of [false,true]){
 const delay=final?1470:870;
 for(const id of final?[1,2,5,6]:[0,1,2,3,4,5,6]){
  const seen=[new Set(),new Set()],blinked=[false,false];
  for(let t=0;t<18000;t+=40){
   const {sides,age,meet}=monkeyMotion(id,t,final);
   for(const [r,{f,x,y,a,blink,expression}] of sides.entries()){
    assert(Number.isInteger(f)&&f>=0&&f<32&&[x,y,a].every(Number.isFinite));
    if(id&&t<delay)assert.equal(f,0,'Wait for the score');
    if(t>8000)seen[r].add(f);
    if(blink&&!sides[1-r].blink)blinked[r]=true;
    if(id>=5&&age>=810)assert([5,6,26,30].includes(f)||expression===5,'Keep the disappointed face');
    if(meet>=460&&meet<1200){
     assert.equal(f,2);
     assert(x===0&&a===0&&y===sides[0].y,'High-five gloves stay together');
    }
   }
  }
  for(const [r,frames] of seen.entries()){
   assert(blinked[r],'Each monkey blinks independently');
   const repeat=id===0||id===3||id===4?[3,4]:id>=5?[5,6]:[1,9];
   assert(repeat.every(f=>frames.has(f)),'Keep moving after reaction '+id);
  }
 }
}
console.log('Team Worlds: all 11 scenes, staggered blinks, repeating gestures, contact and expressions passed.');
