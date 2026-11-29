import assert from 'node:assert/strict';
import {installFlamingo,flamingoWingFrame,FLAMINGO_ART} from '../anim/home-flamingo.mjs';
import {createRequire} from 'node:module';
import fs from 'node:fs';
assert.deepEqual(Array.from({length:14},(_,i)=>flamingoWingFrame(i*40)),Array.from({length:14},(_,i)=>i));
assert.deepEqual(Array.from({length:14},(_,i)=>flamingoWingFrame(1700+i*40)),Array.from({length:14},(_,i)=>13-i));
const {list}=createRequire(import.meta.url)('./production-files.cjs'),pack=new Set(list()),folder='anim/home-art/home-birds-bugs/';
assert.equal(FLAMINGO_ART.length,24);let newBytes=0,oldBytes=0;
for(const file of FLAMINGO_ART){assert(pack.has(folder+file));newBytes+=fs.statSync(folder+file).size;}
for(const file of ['flamingo-1.webp','flamingo-2.webp','flamingo-up.webp']){assert(!pack.has(folder+file),'superseded poses do not ship');oldBytes+=fs.statSync(folder+file).size;}
console.log('Flamingo artwork bytes:',{newBytes,oldBytes,netIncrease:newBytes-oldBytes});
let now=0,id=0,active=true,splashes=0;const frames=new Map(),timers=new Map(),element={dataset:{}};
const originals={raf:globalThis.requestAnimationFrame,cancel:globalThis.cancelAnimationFrame,set:globalThis.setTimeout,clear:globalThis.clearTimeout,performance:globalThis.performance};
globalThis.requestAnimationFrame=cb=>{frames.set(++id,cb);return id;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
globalThis.setTimeout=fn=>{timers.set(++id,fn);return id;};globalThis.clearTimeout=id=>timers.delete(id);
globalThis.performance={now:()=>now};
const step=time=>{now=time;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));};
try{
 const bird=installFlamingo(element,{active:()=>active,splash:()=>splashes++});
 bird.swapLegs();const seen=[];for(let i=0;i<8;i++){step(i*65);seen.push(Number(element.dataset.flFrame));}assert.deepEqual(seen,[0,1,2,3,4,5,6,7]);
 assert.equal(timers.size,1);assert(bird.wings(),'tap can smoothly interrupt a two-legged rest');assert.equal(timers.size,0,'old stance hold is cancelled');
 for(let i=1;i<=8;i++)step(455+i*65);assert.equal(element.dataset.flMode,'wings');assert.equal(splashes,1);
 assert.equal(bird.wings(),false,'repeated tap neither queues nor restarts');
 step(now+2350);assert.equal(element.dataset.flMode,'legs');assert.equal(element.dataset.flFrame,'0');
 bird.swapLegs();assert(frames.size>0,'idle leg swaps work again after tap');
 bird.stop();assert.equal(frames.size,0);assert.equal(timers.size,0);assert.equal(element.dataset.flFrame,'0');
 active=false;assert.equal(bird.wings(),false);bird.cleanup();assert.equal(frames.size,0);
 console.log('PASS flamingo in-between order, leg-to-wing continuity, no queued taps, repeatability and cleanup');
}finally{globalThis.requestAnimationFrame=originals.raf;globalThis.cancelAnimationFrame=originals.cancel;globalThis.setTimeout=originals.set;globalThis.clearTimeout=originals.clear;globalThis.performance=originals.performance;}
