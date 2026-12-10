import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MASCOT_POSES,mascotFrame,mascotMarkup,pickMascotReaction} from '../anim/mascot-poses.mjs';
import {REMAINING_MASCOTS,remainingReturn,remainingIdle,remainingAction} from '../anim/remaining-mascot-timing.mjs';
import {webpSize} from './verify-home-art-sizes.mjs';

for(const id of REMAINING_MASCOTS){
 assert.equal(mascotFrame(id,'idle',-100),0,'Delay holds neutral');
 const idle=remainingIdle(id);assert(idle.some(([f])=>f===31),id+' blinks while waiting');assert(idle.some(([f])=>f>=7&&f<=30),id+' has drawn idle movement');
 for(const mood of ['win','soso','lose'])for(const random of [0,.99]){
  const key=`v5:${id}:${mood}:${random}`,target=pickMascotReaction(id,mood,key,()=>random),steps=remainingAction(target,mood);
  assert.equal(steps[0][0],0);assert.equal(new Set(steps.slice(1,5).map(([f])=>f)).size,4,'Four distinct connecting drawings');
  assert.equal(mascotFrame(id,mood,0,key,true),target,'Reduced motion holds matching outcome');
  assert.equal(mascotFrame(id,mood,-100,key),0);
  assert.equal(pickMascotReaction(id,mood,key,()=>.3),target,'Room redraw does not change selected reaction');
  if(mood==='lose'){
   for(const time of [2400,4000,9000])assert.equal(mascotFrame(id,mood,time,key),target,'Sad characters do not suddenly grin');
   const post=[];for(let time=2500;time<12000;time+=37)post.push(mascotFrame(id,mood,time,key));
   assert(post.every(f=>f===target||f===7+(target-1)*4+3),'Sad settle never returns through a happy body');
   assert(new Set(post).size===2,'Sad character has a gentle drawn settle instead of freezing forever');
  }else assert.equal(steps.at(-1)[0],0,'Happy/curious gestures settle');
 }
 for(let frame=1;frame<31;frame++){
  const route=remainingReturn(frame);assert.equal(route.at(-1),0);assert(route.length<=5);
  assert(route.every((f,i)=>i===0||f===0||f===route[i-1]-1),'Interrupt recovers through neighboring drawings');
 }
 for(const mood of ['idle','win','soso','lose']){
  assert(MASCOT_POSES[id][mood].length);
  const html=mascotMarkup(id,mood);assert(html.includes(id+'-motion-v5.webp'));assert(html.includes('background-size:3200%'));
  for(let age=0;age<9000;age+=37){const f=mascotFrame(id,mood,age,'sample:'+id);assert(f>=0&&f<32);}
 }
 assert.deepEqual(webpSize(fs.readFileSync('icons/mascot-poses/'+id+'-motion-v5.webp')),{width:8192,height:256});
}
for(const r of JSON.parse(fs.readFileSync('art-source/remaining-mascots-v5/registration.json'))){
 assert.equal(r.frames,32);assert.equal(new Set(r.registration.map(f=>f.scale)).size,1,'Never fit individual poses to cell');
 for(const axis of ['core_x','core_y']){const points=r.registration.map(f=>f[axis]);assert(Math.max(...points)-Math.min(...points)<1.6,r.name+' body landmark stays registered');}
 assert(r.registration.every(f=>f.bounds[0]>=2&&f.bounds[1]>=2&&f.bounds[2]<=254&&f.bounds[3]<=254),'No clipped wing/fin/tail');
 assert(r.bytes<(r.name==='teamworlds'?1100:600)*1024,'Runtime art stays compact at game resolution');
}
console.log('Remaining mascots v5: 96 registered drawings, complete gestures, four connecting frames, blink/idle, recoverable interruptions, persistent sadness, stable choices, reduced motion and margins passed.');
