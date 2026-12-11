import assert from 'node:assert/strict';
import {remainingMascotFrame,connectingFrames,highLowSettledAt} from '../anim/remaining-mascot-timing.mjs';
import {familiarIdleMotion,familiarIdlePoint,hasFamiliarIdle} from '../anim/familiar-pose-idle.mjs';
for(const id of ['hlbird','hlshark'])for(let pose=1;pose<=6;pose++){
 const mood=pose<3?'win':pose<5?'soso':'lose',key='review:'+pose,at=highLowSettledAt(id,pose,mood,key),trace=[];let last=-1;
 for(let age=0;age<60000;age+=20){const f=remainingMascotFrame(id,pose,mood,age,false,key);if(f!==last)trace.push(f);last=f;if(age>at)assert.equal(f,pose,'No transition flashes or neutral reset after settling');}
 assert.deepEqual(trace,[0,...connectingFrames(pose),pose]);assert(hasFamiliarIdle(id,pose));
 const seen=new Set();let previous;
 for(let age=0;age<15000;age+=40){
  const p=familiarIdleMotion(id,pose,age,key);assert(Object.values(p).every(Number.isFinite));seen.add(JSON.stringify(p));
  const tip=familiarIdlePoint(id,pose,40,160,p);if(previous)assert(Math.hypot(tip.x-previous.x,tip.y-previous.y)<1,'No tail/wing jerk');previous=tip;
  if(id==='hlbird')for(let x=0;x<=256;x+=16)assert.deepEqual(familiarIdlePoint(id,pose,x,216,p),{x,y:216},'Bird feet stay fixed');
 }
 assert(seen.size>100,'Continuous movement after settling');
 const p=familiarIdleMotion(id,pose,4700,key),points=id==='hlbird'?[[145,90],[175,105]]:[[150,130],[210,140]];
 const [a,b]=points.map(([x,y])=>familiarIdlePoint(id,pose,x,y,p));assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(points[0][0]-points[1][0],points[0][1]-points[1][1]))<1e-8,'Head/body reference distance never changes size');
}
assert.notDeepEqual(familiarIdleMotion('hlbird',5,4700,'same'),familiarIdleMotion('hlshark',5,4700,'same'),'Independent species timing');
console.log('V12: all twelve reactions enter once, stay expressive, never replay transition drawings, preserve scale and bird feet, and use independent timing.');
