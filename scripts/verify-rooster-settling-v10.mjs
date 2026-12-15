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
const expected=[
 [3,'win',3,34,43],[4,'win',35,55,44],
 [5,'soso',5,36,45],[6,'soso',6,37,46],[7,'soso',7,38,47],
 [8,'lose',8,39,48],[9,'lose',9,40,50],[10,'lose',10,41,52],
];
for(const [pick,mood,rest,gesture,mid] of expected){
 const draw=age=>roosterFrame(pick,mood,age,'round',false,'');
 const frames=Array.from({length:500},(_,i)=>draw(i*20));
 const end=frames.slice(65);
 assert(end.includes(gesture)&&end.includes(mid),'Result plays its directed gesture and connecting drawing');
 assert(!end.includes(0),'Settled rooster cannot jump to the waiting drawing');
 assert(!end.includes(4)&&!end.includes(20)&&!end.includes(29)&&!end.includes(30),'A jump or falling feather never repeats');
 const route=transitions(end);
 for(let i=1;i<route.length-1;i++)if(route[i]===gesture)assert.deepEqual([route[i-1],route[i+1]],[mid,mid],'Gesture eases in and out');
 assert.equal(roosterFrame(pick,mood,10000,'round',true,''),rest);
 assert.equal(roosterArt(gesture).src,roosterArt(rest).src);
}
const waiting=Array.from({length:110},(_,i)=>roosterFrame(1,'idle',i*40,'question',false,''));
for(const frame of [0,33,42,53])assert(waiting.includes(frame),'Waiting rooster uses a full-body look and blink');
assert.equal(roosterFrame(3,'win',0,'summary',false,'perfect-rest'),35);
assert.equal(roosterFrame(4,'win',0,'summary',false,'finish-rest'),3);
console.log('V10: all rooster/cat/dog loss poses stay settled for 90 seconds, feather falls once, face cover never winks, interruptions finish forwards.');
