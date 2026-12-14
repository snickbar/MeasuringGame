import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MASCOT_POSES,mascotFrame,pickMascotReaction,mascotMarkup} from '../anim/mascot-poses.mjs';
import {ANT_MARCH_MS,antAction,antFrame,antReturn,familiarActionFrame,timelineFrame} from '../anim/mascot-action-timing.mjs';
import {antCheerBeat,antIdleBeat,ANT_CHEER,ANT_FLUTTER,ANT_VICTORY_BLINK} from '../anim/ant-flag-idle.mjs';
import {ROBOT_FRAME_COUNT,ROBOT_REACTIONS,ROBOT_DANCE_HOLD,ROBOT_MISS_HOLD,ROBOT_THOUGHTFUL_HOLD,robotAction,robotOutcome} from '../anim/robot-action-timing.mjs';
import {pickRobotReaction,robotLocalOutcome,robotStillFrame} from '../anim/quick-robot.mjs';
import {webpSize} from './verify-home-art-sizes.mjs';

for(const mood of ['soso','lose'])for(const random of [0,.99]){
 const key=`v4:${mood}:${random}`,selected=pickMascotReaction('ant',mood,key,()=>random);
 const steps=antAction(selected),duration=steps.reduce((n,[,ms])=>n+ms,0);
 assert.equal(steps[0][0],0);assert.equal(steps.at(-1)[0],0);
 assert.equal(new Set(steps.map(([f])=>f)).size,6,'Neutral, four drawn bridges, target');
 assert.equal(mascotFrame('ant',mood,-1,key),0);
 assert.equal(mascotFrame('ant',mood,0,key,true),selected);
 assert.equal(mascotFrame('ant',mood,duration+50,key),0,'Quiet rest between gestures');
 for(let t=0;t<duration;t+=20)assert.equal(mascotFrame('ant',mood,t,key),timelineFrame(steps,t));
 assert.deepEqual(antReturn(selected).at(-1),0,'Every interrupt can settle back to neutral');
}
for(let frame=7;frame<=30;frame++){
 const route=antReturn(frame);assert.equal(route[0],frame);assert.equal(route.at(-1),0);
 assert(route.every((f,i)=>i===0||f===0||f<route[i-1]),'Interrupt heads back to neutral');
}
for(const selected of [1,2]){
 const trace=Array.from({length:200},(_,i)=>antFrame(selected,'win',i*35));
 const hop=trace.indexOf(2);
 assert(hop>trace.indexOf(12)&&trace.indexOf(12)>0,'Ant crouches before takeoff');
 assert(trace.indexOf(10)>hop&&trace.indexOf(ANT_CHEER)>trace.indexOf(10),'Dedicated grounded landing precedes the flag wave');
 assert(trace.filter(f=>f===2).length<=4,'Ant leaves the peak after one short beat');
 const afterLanding=trace.slice(trace.indexOf(ANT_CHEER));
 assert(afterLanding.every(f=>f===1||f===ANT_CHEER||f===ANT_VICTORY_BLINK),'Flag stays raised through the results');
 assert(afterLanding.includes(ANT_VICTORY_BLINK),'Victory blink happens with the flag still raised');
 assert(afterLanding.includes(1)&&afterLanding.lastIndexOf(ANT_CHEER)-afterLanding.indexOf(1)>30,'The raised flag flutters again after the cheer');
 assert.equal(antFrame(selected,'win',400,true),1,'Reduced motion keeps the flag raised and feet planted');
}
assert.equal(antFrame(2,'win',100,false,'','podium'),32);
assert.equal(antFrame(2,'win',410,false,'','podium'),33);
assert.equal(antFrame(2,'win',ANT_MARCH_MS+500,false,'','podium'),2);
assert.equal(antFrame(2,'win',ANT_MARCH_MS+850,false,'','podium'),ANT_CHEER);
assert.deepEqual(antReturn(ANT_CHEER),antReturn(1),'An interrupted cheer exits from the raised flag pose');
const swings=[135,405,675,945].map(t=>Math.sign(antCheerBeat(t).flutter));
assert.deepEqual(swings,[1,-1,1,-1],'The grounded pennant waves twice during the cheer');
assert(!Array.from({length:50},(_,i)=>antFrame(2,'win',i*40,false,'','near')).includes(2),'Runner-up gets a grounded nod and flag raise');
assert.equal(mascotFrame('ant','idle',1400),31,'Local eyelid blink');
assert.equal(mascotFrame('ant','idle',2450),ANT_FLUTTER,'Idle flutter only moves the flag cloth');
assert.notEqual(antIdleBeat(2500).flutter,antIdleBeat(2800).flutter,'Flutter eases and changes direction');
assert.equal(mascotFrame('ant','idle',2450,'',true),0);
for(const [id,selected]of [['cats',3],['dogs',3],['rooster',4]]){
 let apex=0;for(let t=0;t<3000;t+=10)if(familiarActionFrame(id,MASCOT_POSES[id],selected,'win',t)===selected)apex+=10;
 assert(apex<=120,id+' lands without hanging in midair');
}
const pig=[0,300,450,600,800,1000,3000,9000].map(t=>familiarActionFrame('pig',MASCOT_POSES.pig,3,'win',t));
assert(pig.every((f,i)=>i===0||f>=pig[i-1]),'Chip toss only progresses forwards');
assert.equal(pig.at(-1),25,'Released chips stay gone');
for(const [tier,choices]of Object.entries(ROBOT_REACTIONS))for(const [id,n]of choices){
 const steps=robotAction(id);assert.equal(n,ROBOT_FRAME_COUNT);assert.equal(steps[0][0],0);
 assert(steps.reduce((n,[,ms])=>n+ms,0)>1000,'Reaction has time to read and settle');
 assert(steps.some(([f])=>f===robotStillFrame(id)));
 assert.notEqual(pickRobotReaction(tier,id,()=>0)[0],id,'Do not repeat previous reaction');
 assert(!/spring|sink/.test(id),'No body stretching or shrinking reactions');
}
for(const [path,w,h]of [['icons/mascot-poses/ant-motion-v4.webp',8192,256],['anim/mode-mascots/quick-robot-expressions.webp',1440,1530],['icons/mascot-poses/pig-motion-v4.webp',6656,256]])assert.deepEqual(webpSize(fs.readFileSync(path)),{width:w,height:h});
assert(fs.statSync('anim/mode-mascots/quick-robot-expressions.webp').size<600*1024,'Registered robot art stays below 600 KB');
assert.equal(robotAction('win-dance').at(-1)[0],ROBOT_DANCE_HOLD[0][0],'Dance lands in the live celebration');
assert(ROBOT_DANCE_HOLD.some(([f])=>f===60),'Proud robot blinks');
assert(robotAction('lose-slump').some(([f])=>f===65),'Big miss plays a visor malfunction');
for(const id of ['soso-shrug','soso-scratch'])assert.equal(robotAction(id).at(-1)[0],ROBOT_THOUGHTFUL_HOLD[0][0]);
assert(ROBOT_THOUGHTFUL_HOLD.every(([f])=>[84,93,96].includes(f)),'Held reaction is a blink and glance, without repeating the gesture');
assert(ROBOT_MISS_HOLD.every(([f])=>[22,27,67,94,97].includes(f)),'Miss stays within its own acting poses');
const robotOrder=[{playerId:'miss',accuracyPercent:4},{playerId:'near',accuracyPercent:58},{playerId:'winner',accuracyPercent:89,isClosest:true}];
assert.deepEqual(robotLocalOutcome(robotOrder,'miss'),{tier:'lose',forced:'lose-slump'});
assert.deepEqual(robotLocalOutcome(robotOrder,'near'),{tier:'soso',forced:null});
assert.deepEqual(robotLocalOutcome(robotOrder,'winner'),{tier:'win',forced:'win-dance'});
assert.equal(robotLocalOutcome(robotOrder,'absent'),null);
for(const f of [2,5,22,59,60,62,67,68])assert.equal(robotOutcome(f).at(-1)[0],0,'Interrupts recover from the current acting pose');
for(const r of JSON.parse(fs.readFileSync('art-source/mascot-reactions-v4/registration.json'))){
 assert.equal(new Set(r.registration.map(f=>f.scale)).size,1,'One fixed scale for all '+r.animal+' poses');
 const planted=r.registration.filter(f=>r.animal!=='ant'||![2,13,14].includes(f.frame));
 assert.equal(new Set(planted.map(f=>f.baseline)).size,1,r.animal+' planted feet remain at one height');
 assert(r.bytes<600*1024,r.animal+' atlas stays compact');
}
assert(mascotMarkup('ant','win').includes('ant-motion-v4.webp'));
assert(mascotMarkup('pig','win').includes('pig-motion-v4.webp'));
console.log('Mascot actions v4: coherent paths, short jumps, stable scale/feet, interruptions, blinking, one-way chips, compact atlases and reduced motion passed.');
