import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BLUFF_REACTIONS,pickBluffReaction,bluffDrawnArt} from '../anim/bluff-reactions.mjs';
import {mascotFrame,mascotMarkup} from '../anim/mascot-poses.mjs';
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
  assert.equal(mascotFrame('bluffrefined',mood,-20,'q',false,r.name),0);
  assert.equal(mascotFrame('bluffrefined',mood,-1380,'q',false,r.name),30,'A neutral blink gives no hint of the result');
  assert.deepEqual([0,140,260,500].map(t=>mascotFrame('bluffrefined',mood,t,'q',false,r.name)),[0,...r.bridge,r.pose]);
  assert.deepEqual([960,1040,1160,1330,1490,2150,2400].map(t=>mascotFrame('bluffrefined',mood,t,'q',false,r.name)),[
   r.pose,r.between,r.idle,r.between,r.pose,r.blink,r.pose,
  ],'The follow-through uses a drawn midpoint on the way in and on the way back');
  const active=new Set([r.pose,r.blink,r.idle,r.between]),seen=new Set();
  for(let t=1800;t<30000;t+=40){
   const frame=mascotFrame('bluffrefined',mood,t,'q',false,r.name);
   assert(active.has(frame),'The settled loop keeps the same emotion');
   assert.equal(bluffDrawnArt(frame).src,bluffDrawnArt(0).src,'Every cel paints from one decoded image');
   seen.add(frame);
  }
  assert.equal(seen.size,active.size,'Every reaction gets a drawn follow-through and a blink');
  assert.equal(mascotFrame('bluffrefined',mood,0,'q',true,r.name),r.pose);
  assert(mascotMarkup('bluffrefined',mood,{variant:r.name,still:true}).includes('data-mascot-variant="'+r.name+'"'));
  assert(bluffRaccoonResultArt(mood,{variant:r.name,key:'q'}).includes('data-mascot-variant="'+r.name+'"'));
 }
}
const report=JSON.parse(fs.readFileSync('art-source/bluff-variety-v22/registration.json','utf8'));
assert.deepEqual([0,140,260,500].map(t=>mascotFrame('bluffrefined','win',t,'pump',false,'fist')),[0,22,25,23],'Fist rises chest to shoulder to raised pose');
assert(report.bytes<300*1024,'Extra art stays below 300 KB');assert.equal(report.frames.length,16);
assert.equal(new Set(report.frames.map(f=>f.registeredFaceSpan)).size,1);
assert(report.frames.every(f=>f.headTop===29&&f.neck===137&&f.foot===247));
assert(fs.statSync(new URL(bluffDrawnArt(0).src)).size<600*1024);
console.log('Bluff v22: 2/3/2 complete gestures, shuffle coverage/no repeats, stable round choices, full connecting routes, living fixed-size endpoints, reduced motion and small art budget.');
