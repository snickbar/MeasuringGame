import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BLUFF_REACTIONS,pickBluffReaction,bluffExtraFrame} from '../anim/bluff-reactions.mjs';
import {mascotFrame,mascotMarkup} from '../anim/mascot-poses.mjs';
import {hasFamiliarIdle,familiarIdleMotion,familiarIdlePoint} from '../anim/familiar-pose-idle.mjs';
import {bluffRaccoonResultArt} from '../anim/bluff-ui.mjs';
for(const [mood,count]of [['win',2],['soso',3],['lose',2]]){
 const seen=[];
 for(let i=0;i<90;i++){
  const key='v22:'+mood+':'+i,pick=pickBluffReaction(mood,key,()=>.42);
  assert.notEqual(pick,seen.at(-1),'No repeat across shuffle-bag boundaries');seen.push(pick);
  for(let n=0;n<10;n++)assert.equal(pickBluffReaction(mood,key),pick,'Repaint/reconnect keeps the same gesture');
  if(i%count===count-1)assert.equal(new Set(seen.slice(-count)).size,count,'Every gesture plays before reshuffle');
 }
 assert.equal(new Set(seen).size,count);
 for(const r of BLUFF_REACTIONS[mood]){
  assert(hasFamiliarIdle('bluffrefined',r.pose));
  assert.equal(mascotFrame('bluffrefined',mood,-20,'q',false,r.name),0);
  assert.deepEqual([0,140,260,500].map(t=>mascotFrame('bluffrefined',mood,t,'q',false,r.name)),[0,...r.bridge,r.pose]);
  for(let t=1800;t<30000;t+=40){
   assert.equal(mascotFrame('bluffrefined',mood,t,'q',false,r.name),r.pose,'Never replay a connecting pose during idle');
   const p=familiarIdleMotion('bluffrefined',r.pose,t,'q');
   for(const [x,y]of [[75,140],[120,160],[152,180],[110,240]])assert.deepEqual(familiarIdlePoint('bluffrefined',r.pose,x,y,p),{x,y});
  }
  assert.equal(mascotFrame('bluffrefined',mood,0,'q',true,r.name),r.pose);
  assert(mascotMarkup('bluffrefined',mood,{variant:r.name,still:true}).includes('data-mascot-variant="'+r.name+'"'));
  assert(bluffRaccoonResultArt(mood,{variant:r.name,key:'q'}).includes('data-mascot-variant="'+r.name+'"'));
  if(r.blink!==undefined){assert.equal(bluffExtraFrame(r.pose).count,16);assert.equal(bluffExtraFrame(r.blink).src,bluffExtraFrame(r.pose).src);}
 }
}
const report=JSON.parse(fs.readFileSync('art-source/bluff-variety-v22/registration.json','utf8'));
assert.deepEqual([0,140,260,500].map(t=>mascotFrame('bluffrefined','win',t,'pump',false,'fist')),[0,22,25,23],'Fist rises chest to shoulder to raised pose');
assert(report.bytes<300*1024,'Extra art stays below 300 KB');assert.equal(report.frames.length,16);
assert.equal(new Set(report.frames.map(f=>f.registeredFaceSpan)).size,1);
assert(report.frames.every(f=>f.headTop===29&&f.neck===137&&f.foot===247));
console.log('Bluff v22: 2/3/2 complete gestures, shuffle coverage/no repeats, stable round choices, full connecting routes, living fixed-size endpoints, reduced motion and small art budget.');
