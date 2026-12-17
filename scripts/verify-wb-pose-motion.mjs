import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WB_DRAWN_POSES,WB_DRAWN_COUNT,wbBridgeFrames,wbTransitionFrames,choiceTimeline,createWbPoseMotion} from '../anim/wb-pose-motion.mjs';
import {webpSize} from './verify-home-art-sizes.mjs';
const css=fs.readFileSync('anim/which-bigger-summary.css','utf8');
assert(!css.match(/@keyframes wbDrawnBreathe\{[^\n]*scale\(/),'Idle movement must not enlarge the animal');
assert(!css.includes('--wb-art-scale'),'No per-pose zoom to compensate for inconsistent artwork');
assert(!css.slice(css.indexOf('@keyframes wbElPop'),css.indexOf('.wb-result-mascot.celebrate::after')).includes('scale('),'Result elephant also keeps its body dimensions');
for(const name of ['wbTootBody','wbBubbleBody','wbSteamTremble','wbRainSlump'])assert(!css.match(new RegExp('@keyframes '+name+'\\{[^\\n]*'))[0].includes('scale('),name+' keeps body proportions');
for(const animal of ['elephant','mouse'])assert.deepEqual(webpSize(fs.readFileSync(`icons/mascot-poses/wb-${animal}-choice-v3.webp`)),{width:352*WB_DRAWN_COUNT,height:352});
for(const pose of WB_DRAWN_POSES.slice(1)){
 const [a,b,c,d]=wbBridgeFrames(pose),p=WB_DRAWN_POSES.indexOf(pose);
 assert.deepEqual(wbTransitionFrames(0,pose),[a,b,c,d,p]);
 assert.deepEqual(wbTransitionFrames(p,''),[d,c,b,a,0]);
 assert.deepEqual(wbTransitionFrames(a,pose),[b,c,d,p],'Interrupted entrance continues forward');
 assert.deepEqual(wbTransitionFrames(b,''),[a,0],'Interrupted entrance reverses from current drawing');
 for(const other of WB_DRAWN_POSES.slice(1).filter(x=>x!==pose)){
  assert.deepEqual(wbTransitionFrames(p,other),[d,c,b,a,0,...wbBridgeFrames(other),WB_DRAWN_POSES.indexOf(other)],'Upright body reverses smoothly through neutral');
 }
}
// Exercise full gestures, independent eye timing and interruptions in the actual timeline.
for(const animal of ['mouse','elephant']){
 let drawing;
 const motion=choiceTimeline(animal,state=>drawing=state);
 for(const pose of WB_DRAWN_POSES){
  motion.hold('');
  motion.setPose(pose,0,false);
  const seen=new Set();
  let blink=false,ear=false,tap=false;
  for(let t=0;t<20000;t+=16){
   motion.update(t);
   assert(drawing.frame>=0&&drawing.frame<32);
   seen.add(drawing.frame);
   blink ||= drawing.blink;
   ear ||= !!drawing.ear;
   tap ||= !!drawing.tap;
  }
  assert(seen.size>5&&ear&&blink,animal+' full idle '+pose);
  if(!pose&&animal==='mouse')assert(tap);
 }
 if(animal==='mouse'){
  motion.hold('');
  motion.setPose('',0,false);
  motion.update(2100);
  assert(drawing.think&&drawing.frame===5);
  motion.setPose('waiting',2100,true);
  for(let t=2100;t<3100;t+=16){
   motion.update(t);
   if([5,25,26].includes(drawing.frame))assert(drawing.think,'Keep expression until paws lower');
  }
  assert.equal(motion.frame,1);
 }
}
for(let frame=0;frame<WB_DRAWN_COUNT;frame++)for(const pose of WB_DRAWN_POSES){const route=wbTransitionFrames(frame,pose);assert(route.every(f=>Number.isInteger(f)&&f>=0&&f<WB_DRAWN_COUNT));if(route.length)assert.equal(route.at(-1),WB_DRAWN_POSES.indexOf(pose));}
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
const motion=createWbPoseMotion({el,animal:'mouse',screen:{classList:{contains:()=>on}},reduced:()=>reduce,waiting:()=>wait,image:{decode:async()=>{}},paint:()=>{},clock:()=>now,request:fn=>setTimer(fn,16),cancel:clearTimer});
await Promise.resolve();advance(500);
motion.pose('focused');advance(55);assert.equal(motion.frame,0,'Finish the ear flick before changing drawings');
advance(85);assert.equal(motion.frame,19);
motion.pose('');advance(400);assert.equal(motion.frame,0);
advance(1850);assert.equal(motion.frame,5,'Thoughtful gesture is underway');
motion.pose('proud');advance(100);reduce=true;notify();assert.equal(motion.frame,3);assert.equal(timers.size,0,'Reduced motion cancels timers');
advance(10000);assert.equal(motion.frame,3);
reduce=false;notify();assert(timers.size>0);on=false;notify();assert.equal(timers.size,0,'Inactive screen stops timers');
on=true;notify();doc.hidden=true;listeners.get('visibilitychange')();assert.equal(timers.size,0,'Background tab stops timers');
doc.hidden=false;listeners.get('visibilitychange')();el.isConnected=false;notify();assert.equal(timers.size,0);assert.equal(removed,1);assert.equal(listeners.size,0);
console.log('Choice mascots v3: four connecting drawings per gesture, fixed body scale, drawn idle, reversible/interrupted transitions and lifecycle cleanup passed.');
