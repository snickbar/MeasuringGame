import assert from 'node:assert/strict';
import {installFlamingo,FLAMINGO_ART,FLAMINGO_LEG_POSES,flamingoWingFrame} from '../anim/home-flamingo.mjs';
import {FLAMINGO_POSES} from '../anim/home-flamingo-art.mjs';
import {createRequire} from 'node:module';
import fs from 'node:fs';
assert.deepEqual(FLAMINGO_LEG_POSES,['one','leg-mid','two']);
assert.deepEqual([0,80,160,400,520,600].map(flamingoWingFrame),[0,1,2,2,1,0]);
const {list}=createRequire(import.meta.url)('./production-files.cjs'),pack=new Set(list()),folder='anim/home-art/home-birds-bugs/';
assert.equal(FLAMINGO_ART.length,5);let bytes=0;
for(const file of FLAMINGO_ART){assert(pack.has(folder+file));bytes+=fs.statSync(folder+file).size;}
for(const file of ['flamingo-2.webp','flamingo-up.webp','flamingo-leg-between-v4.webp','flamingo-wing-between-v4.webp','flamingo-body-v3.webp','flamingo-standing-leg-v3.webp',...Array.from({length:14},(_,i)=>`flamingo-wing-v3-${i}.webp`),...Array.from({length:8},(_,i)=>`flamingo-leg-v3-${i}.webp`)])assert(!pack.has(folder+file));
for(const p of Object.values(FLAMINGO_POSES))assert(Math.abs(p.rect[1]+p.sole/p.size[1]*p.rect[3]-1237)<.01);
for(const p of Object.values(FLAMINGO_POSES))assert(Math.abs(p.rect[1]+p.hip/p.size[1]*p.rect[3]-900.209)<.01,'standing leg keeps the same hip and sole');
for(const p of Object.values(FLAMINGO_POSES))assert(Math.abs(p.legWidth/p.size[0]*p.rect[2]-24.0565)<.01,'standing leg keeps the same width');
const head=p=>p.rect[1]+p.head/p.size[1]*p.rect[3];assert(head(FLAMINGO_POSES.up)<head(FLAMINGO_POSES.one)-30);
let now=0,id=0,active=true,splashes=0;const frames=new Map(),timers=new Map(),element={dataset:{}};
const originals={raf:globalThis.requestAnimationFrame,cancel:globalThis.cancelAnimationFrame,set:globalThis.setTimeout,clear:globalThis.clearTimeout,performance:globalThis.performance};
globalThis.requestAnimationFrame=cb=>{frames.set(++id,cb);return id};globalThis.cancelAnimationFrame=id=>frames.delete(id);
globalThis.setTimeout=fn=>{timers.set(++id,fn);return id};globalThis.clearTimeout=id=>timers.delete(id);globalThis.performance={now:()=>now};
const step=time=>{now=time;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time))};
try{
 const bird=installFlamingo(element,{active:()=>active,splash:()=>splashes++});bird.swapLegs();
 const seen=[];for(const t of [0,90,180]){step(t);seen.push(element.dataset.flPose)}assert.deepEqual(seen,['one','leg-mid','two']);
 assert.equal(timers.size,1);assert(bird.wings());assert.equal(timers.size,0);for(const t of [180,270,360])step(t);
 assert.equal(element.dataset.flMode,'wings');assert.equal(splashes,1);assert.equal(bird.wings(),false);
 step(520);assert.equal(element.dataset.flPose,'up');step(980);assert.equal(element.dataset.flPose,'one');
 bird.swapLegs();assert(frames.size>0);bird.stop();assert.equal(frames.size,0);assert.equal(timers.size,0);active=false;assert.equal(bird.wings(),false);bird.cleanup();
 console.log('PASS intact flamingo poses, head lift, planted sole, tap interruption and cleanup; artwork bytes',bytes);
}finally{globalThis.requestAnimationFrame=originals.raf;globalThis.cancelAnimationFrame=originals.cancel;globalThis.setTimeout=originals.set;globalThis.clearTimeout=originals.clear;globalThis.performance=originals.performance}
