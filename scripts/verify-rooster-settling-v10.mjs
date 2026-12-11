import assert from 'node:assert/strict';
import {familiarActionFrame,familiarReturn} from '../anim/mascot-action-timing.mjs';
import {MASCOT_POSES} from '../anim/mascot-poses.mjs';
const transitions=frames=>frames.filter((f,i)=>!i||frames[i-1]!==f);
for(const id of ['rooster','cats','dogs'])for(const selected of MASCOT_POSES[id].lose){
 const frames=[];
 for(let age=0;age<90000;age+=20)frames.push(familiarActionFrame(id,MASCOT_POSES[id],selected,'lose',age,'video-regression'));
 const path=transitions(frames),settled=frames.slice(100);
 assert.deepEqual([...new Set(settled)],[selected],id+' holds its settled disappointed pose without brief bridge flashes');
 assert.equal(path.at(-1),selected);
 if(id==='rooster'){
  assert(!path.includes(31),'Covering the face cannot flash a happy wink');
  if(selected===9)assert.deepEqual(path,[0,27,28,29,30,9],'Feather falls once through its drawn positions');
  if(selected===10)assert.deepEqual(path,[0,25,26,32,10],'Wing rises towards the face through matching drawings');
 }
}
const featherReturn=familiarReturn('rooster',MASCOT_POSES.rooster,29);
assert(featherReturn.indexOf(30)>featherReturn.indexOf(29));
assert(featherReturn.indexOf(9)>featherReturn.indexOf(30),'An interrupted drop finishes forwards');
assert(!familiarReturn('rooster',MASCOT_POSES.rooster,10).includes(31));
console.log('V10: all rooster/cat/dog loss poses stay settled for 90 seconds, feather falls once, face cover never winks, interruptions finish forwards.');
