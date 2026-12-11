import assert from 'node:assert/strict';
import {hasFamiliarIdle,familiarIdleMotion,familiarIdlePoint} from '../anim/familiar-pose-idle.mjs';
for(const [id,frames]of [['rooster',[8,9,10]],['cats',[9,10,11]],['dogs',[9,10,11]]])for(const frame of frames){
 assert(hasFamiliarIdle(id,frame));const seen=new Set();let previous;
 for(let age=0;age<30000;age+=40){
  const p=familiarIdleMotion(id,frame,age,'review');seen.add(p.head.toFixed(3));
  assert(Object.values(p).every(Number.isFinite));assert(p.blink>=0&&p.blink<=1);
  if(previous)assert(Math.abs(p.head-previous.head)<.004,'No sudden head jerk');previous=p;
  for(let y=208;y<=256;y+=16)for(let x=0;x<=256;x+=16)assert.deepEqual(familiarIdlePoint(id,frame,x,y,p),{x,y},'Feet and lower body never move or resize');
  if(id==='rooster'&&frame===9)assert.deepEqual(familiarIdlePoint(id,frame,222,201,p),{x:222,y:201},'Dropped feather stays put');
 }
 assert(seen.size>20,'A settled pose keeps moving gently');
 const blinks=Array.from({length:250},(_,i)=>familiarIdleMotion(id,frame,i*40,'review').blink);assert(Math.max(...blinks)>.95,'Eyes occasionally close');
 assert.notDeepEqual(familiarIdleMotion(id,frame,4700,'one'),familiarIdleMotion(id,frame,4700,'two'),'Independent timings');
}
const pose=familiarIdleMotion('rooster',8,4300,'rigid'),a=familiarIdlePoint('rooster',8,160,80,pose),b=familiarIdlePoint('rooster',8,200,95,pose);
assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(40,15))<1e-8,'Head rotates at its original size');
console.log('V11: nine settled poses stay alive, with continuous independent idles, natural blinks, rigid head dimensions, and fixed feet/feather.');
