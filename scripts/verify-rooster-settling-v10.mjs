import assert from 'node:assert/strict';
import {familiarActionFrame,familiarReturn} from '../anim/mascot-action-timing.mjs';
import {roosterFrame,roosterArt} from '../anim/rooster-reactions.mjs';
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
const outcomes=[
 [3,'win',64,66,[64,83]],[4,'win',64,4,[64,83]],
 [5,'soso',5,71,[5,70,72]],[6,'soso',5,6,[5,70,72]],[7,'soso',5,7,[5,70,72]],
 [8,'lose',8,78,[8,49,79]],[9,'lose',9,29,[9,50,51]],[10,'lose',82,10,[82,84]],
];
for(const [pick,mood,rest,action,idle] of outcomes){
 const draw=age=>roosterFrame(pick,mood,age,'round',false,'');
 const frames=Array.from({length:500},(_,i)=>draw(i*20));
 assert(frames.slice(0,95).includes(action),'The main acting beat plays');
 assert.equal(transitions(frames).filter(frame=>frame===action).length,1,'The main action does not replay');
 assert.deepEqual(new Set(frames.slice(95)),new Set(idle),'The held expression has its own motion');
 assert.equal(roosterFrame(pick,mood,10000,'round',true,''),rest);
 assert.equal(roosterArt(action).src,roosterArt(rest).src);
}
const waiting=transitions(Array.from({length:112},(_,i)=>roosterFrame(1,'idle',i*40,'question',false,'')));
const peck=waiting.lastIndexOf(61);
assert.deepEqual(waiting.slice(0,peck+1),[0,56,57,58,85,59,61,60,61,60,61]);
assert.deepEqual(waiting.slice(peck+1),[85,62,63,56,0,53,0],'The head rises continuously after the second peck');
assert.equal(roosterFrame(3,'win',0,'summary',false,'perfect-rest'),64);
assert.equal(roosterFrame(4,'win',0,'summary',false,'finish-rest'),64);
console.log('Daily rooster: readable peck sequence, one-shot results, character-specific holds, planted finale and reduced motion.');
