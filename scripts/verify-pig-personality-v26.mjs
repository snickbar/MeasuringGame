import assert from 'node:assert/strict';
import {pigRigPose,blendPigPose,PIG_RIG_GEOMETRY} from '../anim/pig-rig.mjs';
import {mascotMarkup,configureMascot} from '../anim/mascot-poses.mjs';
import {pigRoundArt,pigRoundFrame} from '../anim/pig-round-reactions.mjs';
const fallback={classList:{add(){}},dataset:{},style:{setProperty(){}}};configureMascot(fallback,'pig','lose');configureMascot(fallback,'pig','win');assert.equal(fallback.dataset.pose,'0','Reused/podium fallback is smiling before the animated art loads');
const geometry=JSON.stringify(PIG_RIG_GEOMETRY);
assert(PIG_RIG_GEOMETRY.arm[1]/PIG_RIG_GEOMETRY.arm[0]<1.4,'Hooves retain short original proportions');
const flip=[];for(let t=0;t<13600;t+=20){const p=pigRigPose('idle',t);assert.equal(p.held,1);assert.equal(p.flight,-1);flip.push(p);}
assert(Math.max(...flip.map(p=>p.chipLift))>39,'Idle includes a visible chip flip');
assert(Math.max(...flip.map(p=>p.chipSpin))>6,'Chip completes a full turn');
assert(flip.some(p=>p.chipLift===0&&p.chipSpin===0),'Chip has quiet held pauses');
for(let i=1;i<flip.length;i++)assert(Math.abs(flip[i].chipLift-flip[i-1].chipLift)<4,'Lift/catch has no jump');
for(const variant of [0,3])for(const walk of [false,true])for(const age of [-500,0,50,450,3000])assert.equal(pigRigPose('win',age,variant,{walk}).face,1,'Win starts happy, even during delay or walkthrough');
for(const age of [0,10,300,1500]){
 const sad=pigRigPose('lose',3000,28),win=pigRigPose('win',age,0),mixed=blendPigPose(sad,win,0);
 assert.deepEqual(mixed.faceWeights,[0,1,0,0],'Previous sad expression never leaks into a win');
 assert.equal(mixed.l,sad.l,'Hooves still ease from their current position');
}
for(const mood of ['idle','win','soso','lose'])assert.deepEqual(pigRigPose(mood,1000,3,{still:true}),pigRigPose(mood,9000,3,{still:true}));
assert.equal(JSON.stringify(PIG_RIG_GEOMETRY),geometry);
assert(mascotMarkup('pig','win',{key:'positive-fallback'}).includes('data-mascot-mood="win"'));
for(const [mood,still,frames] of [['win',0,[0,1,2,3]],['lose',4,[4,5,8]],['soso',7,[6,7,9]]]){
 const live=Array.from({length:180},(_,i)=>pigRoundFrame(mood,i*35,false));
 assert.deepEqual([...new Set(live)].sort(),frames,'The drawn pose stays in the matching outcome');
 assert.equal(pigRoundFrame(mood,500,true),still);
 assert.equal(pigRoundFrame(mood,5000,true),still);
 assert.equal(pigRoundArt(still).src,pigRoundArt(live.at(-1)).src,'No change of artwork source during the reaction');
}
for(const [mood,midpoint,entry] of [['lose',8,[4,8,5,8,4]],['soso',9,[7,9,6,9,7]]]){
 const trace=Array.from({length:44},(_,i)=>pigRoundFrame(mood,i*25,false));
 assert.deepEqual(trace.filter((frame,i)=>frame!==trace[i-1]),entry,mood+' uses its in-between on the way in and out');
 assert.equal(pigRoundArt(midpoint).rows,3);
}
console.log('Pig v26: compact hooves, one continuous flipping/caught idle chip, immediate positive win face, fixed geometry, static reduced motion.');
