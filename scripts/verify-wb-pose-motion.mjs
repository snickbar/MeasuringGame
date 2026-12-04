import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WB_DRAWN_POSES,WB_DRAWN_COUNT,wbBridgeFrames,wbTransitionFrames,wbIdleFrames,createWbPoseMotion} from '../anim/wb-pose-motion.mjs';
import {webpSize} from './verify-home-art-sizes.mjs';
import {wbChoiceScale,wbChoiceHeadWidths} from '../anim/wb-choice-registration.mjs';
for(const animal of ['elephant','mouse']){
 const widths=wbChoiceHeadWidths(animal);
 for(let f=0;f<19;f++){
  assert(Math.abs(widths[f]*wbChoiceScale(animal,f)-widths[0])<.001,'Head size stays constant in held poses and connecting frames');
 }
 for(let f=19;f<26;f++)assert.equal(wbChoiceScale(animal,f),wbChoiceScale(animal,f-19),'Blink cannot resize its held pose');
}
const css=fs.readFileSync('anim/which-bigger-summary.css','utf8');
assert(!css.match(/@keyframes wbDrawnBreathe\{[^\n]*scale\(/),'Idle movement must not enlarge the animal');
for(const animal of ['elephant','mouse'])assert.deepEqual(webpSize(fs.readFileSync(`icons/mascot-poses/wb-${animal}-choice-v2.webp`)),{width:352*30,height:352});
for(const pose of WB_DRAWN_POSES.slice(1)){
 const [a,b]=wbBridgeFrames(pose),p=WB_DRAWN_POSES.indexOf(pose);
 assert.deepEqual(wbTransitionFrames(0,pose),[a,b,p]);
 assert.deepEqual(wbTransitionFrames(p,''),[b,a,0]);
 assert.deepEqual(wbTransitionFrames(a,pose),[b,p],'Interrupted entrance continues forward');
 assert.deepEqual(wbTransitionFrames(b,''),[a,0],'Interrupted entrance reverses from current drawing');
 for(const other of WB_DRAWN_POSES.slice(1).filter(x=>x!==pose)){
  const route=wbTransitionFrames(p,other);assert.equal(route.length,3);assert(!route.includes(0),'No full sit-down between upright gestures');
  assert(!route.includes(a),'No low entrance crouch when leaving a held gesture');
 }
 assert.deepEqual(wbIdleFrames(pose,1),[19+p,p],'Held poses blink without shrinking into a crouch');
}
assert.deepEqual(wbIdleFrames('',1),[19,0],'Idle reuses the exact registered body');
assert.deepEqual(wbIdleFrames('',1,false),[19,0],'After choice, keep chosen stance');
// Deterministic timer/visibility fixture: no stale callbacks after navigation,
// reduced motion, interrupted choices or replacement question markup.
let now=0,id=0;const timers=new Map();
const setTimer=(f,ms)=>{timers.set(++id,{f,at:now+ms});return id;};
const clearTimer=id=>timers.delete(id);
function advance(ms){const end=now+ms;for(;;){const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;now=next[1].at;timers.delete(next[0]);next[1].f();}now=end;}
let notify,removed=0,on=true,reduce=false,wait=true;
globalThis.MutationObserver=class{constructor(fn){notify=fn;}observe(){}disconnect(){removed++;}};
const listeners=new Map(),doc={hidden:false,documentElement:{},addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)};
const el={ownerDocument:doc,parentElement:{dataset:{}},dataset:{},style:{setProperty(){}},isConnected:true};
const motion=createWbPoseMotion({el,animal:'mouse',screen:{classList:{contains:()=>on}},reduced:()=>reduce,waiting:()=>wait,image:{decode:async()=>{}},random:()=>0,setTimer,clearTimer});
await Promise.resolve();advance(500);
motion.pose('focused');advance(75);assert.equal(motion.frame,13);
motion.pose('');advance(400);assert.equal(motion.frame,0);
advance(Math.min(...[...timers.values()].map(t=>t.at))-now+1);assert.equal(motion.frame,19,'Waiting blink is drawn');advance(400);
advance(Math.min(...[...timers.values()].map(t=>t.at))-now+1);assert.equal(motion.frame,19,'Next idle keeps the registered body');advance(1200);
motion.pose('proud');advance(100);reduce=true;notify();assert.equal(motion.frame,3);assert.equal(timers.size,0,'Reduced motion cancels timers');
advance(10000);assert.equal(motion.frame,3);
reduce=false;notify();assert(timers.size>0);on=false;notify();assert.equal(timers.size,0,'Inactive screen stops timers');
on=true;notify();doc.hidden=true;listeners.get('visibilitychange')();assert.equal(timers.size,0,'Background tab stops timers');
doc.hidden=false;listeners.get('visibilitychange')();el.isConnected=false;notify();assert.equal(timers.size,0);assert.equal(removed,1);assert.equal(listeners.size,0);
console.log(`Choice mascots: head-size registration, no idle scaling, nearest-pose bridges, reversible/interruptible transitions and lifecycle cleanup passed.`);
