import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MASCOT_POSES,mascotFrame,pickMascotReaction,mascotMarkup} from '../anim/mascot-poses.mjs';
import {ANT_MARCH_MS,antAction,antFrame,antReturn,familiarActionFrame,timelineFrame} from '../anim/mascot-action-timing.mjs';
import {ROBOT_FRAME_COUNT,ROBOT_REACTIONS,ROBOT_WAIT,ROBOT_DANCE_HOLD,ROBOT_MISS_HOLD,ROBOT_THOUGHTFUL_HOLD,robotAction,robotOutcome} from '../anim/robot-action-timing.mjs';
import {pickRobotReaction,robotLocalOutcome,robotStillFrame} from '../anim/quick-robot.mjs';
import {teamPairPose} from '../anim/team-pair-reactions.mjs';
import {webpSize} from './verify-home-art-sizes.mjs';

for(const mood of ['soso','lose'])for(const random of [0,.99]){
 const key=`v4:${mood}:${random}`,selected=pickMascotReaction('ant',mood,key,()=>random);
 const steps=antAction(selected),duration=steps.reduce((n,[,ms])=>n+ms,0);
 const [action,hold,blink,nod,bridge]=mood==='soso'?[43,44,45,46,51]:[47,48,49,50,52];
 assert.equal(steps.at(-1)[0],hold);
 assert.deepEqual(steps.map(([f])=>f),[hold,bridge,action,bridge,hold],'React directly with the right expression, then use a drawn in-between');
 assert.equal(mascotFrame('ant',mood,-1,key),0);
 assert.equal(mascotFrame('ant',mood,0,key,true),hold);
 assert.equal(mascotFrame('ant',mood,duration+50,key),hold,'The expression survives the transition to idle');
 for(let t=0;t<duration;t+=20)assert.equal(mascotFrame('ant',mood,t,key),timelineFrame(steps,t));
 const held=Array.from({length:100},(_,i)=>mascotFrame('ant',mood,duration+i*40,key));
 assert.deepEqual(new Set(held),new Set([hold,blink,nod]),'Only subtle idle poses repeat');
 assert.deepEqual(antReturn(blink),[blink,hold],'Interrupts leave from the matching expression');
}
assert.deepEqual(antReturn(38),[38,54,39,40],'Interrupted jump finishes landing');
assert.deepEqual(antReturn(48),[],'A settled miss is ready for the next reaction');
for(const selected of [1,2]){
 const trace=Array.from({length:200},(_,i)=>antFrame(selected,'win',i*35));
 const hop=trace.indexOf(38);
 assert(hop>trace.indexOf(37)&&trace.indexOf(37)>0,'Ant crouches before takeoff');
 assert(trace.indexOf(53)>trace.indexOf(37)&&trace.indexOf(53)<hop,'The launch has a drawn in-between');
 assert(trace.indexOf(54)>hop&&trace.indexOf(54)<trace.indexOf(39),'The descent has a drawn in-between');
 assert(trace.indexOf(39)>hop&&trace.indexOf(40)>trace.indexOf(39),'Dedicated grounded landing precedes the salute');
 const follow=trace.slice(trace.indexOf(40)).filter((f,i,frames)=>i===0||f!==frames[i-1]);
 assert(follow.join(',').includes('40,61,62,63,64,40'),'Drawn flag flourish follows the jump');
 assert(follow.every(f=>[40,61,62,63,64].includes(f)),'The ant stays in the celebration after landing');
 assert.equal(antFrame(selected,'win',400,true),40,'Reduced motion keeps the flag raised and feet planted');
}
assert.equal(antFrame(2,'win',100,false,'','podium'),32);
assert.equal(antFrame(2,'win',410,false,'','podium'),33);
assert.equal(antFrame(2,'win',ANT_MARCH_MS+350,false,'','podium'),38);
assert.equal(antFrame(2,'win',ANT_MARCH_MS+850,false,'','podium'),40);
assert.deepEqual(antReturn(63),[63,64,40],'An interrupted flag flourish eases back through its own expression');
assert.equal(antFrame(2,'win',340,false,'','near'),43,'Runner-up gets the near-miss gesture');
const idle=Array.from({length:110},(_,i)=>mascotFrame('ant','idle',i*35));
assert.deepEqual(new Set(idle),new Set([55,56,57,58,60,59]),'Idle uses six full-body drawings');
assert.deepEqual(antReturn(57),[57,56,55],'An interrupted peek eases back through the idle drawings');
assert.equal(mascotFrame('ant','idle',2450,'',true),55);
for(const [id,selected]of [['cats',3],['dogs',3],['rooster',4]]){
 let apex=0;for(let t=0;t<3000;t+=10)if(familiarActionFrame(id,MASCOT_POSES[id],selected,'win',t)===selected)apex+=10;
 assert(apex<=120,id+' lands without hanging in midair');
}
const pig=[0,300,450,600,800,1000,3000,9000].map(t=>familiarActionFrame('pig',MASCOT_POSES.pig,3,'win',t));
assert(pig.every((f,i)=>i===0||f>=pig[i-1]),'Chip toss only progresses forwards');
assert.equal(pig.at(-1),25,'Released chips stay gone');
for(const [tier,choices]of Object.entries(ROBOT_REACTIONS))for(const [id,n]of choices){
 const steps=robotAction(id);assert.equal(n,ROBOT_FRAME_COUNT);assert.equal(steps[0][0],id==='win-cheer'?0:ROBOT_WAIT);
 assert(steps.reduce((n,[,ms])=>n+ms,0)>1000,'Reaction has time to read and settle');
 assert(steps.some(([f])=>f===robotStillFrame(id)));
 assert.notEqual(pickRobotReaction(tier,id,()=>0)[0],id,'Do not repeat previous reaction');
 assert(!/spring|sink/.test(id),'No body stretching or shrinking reactions');
}
for(const [path,w,h]of [['icons/mascot-poses/ant-motion-v4.webp',8192,256],['anim/mode-mascots/quick-robot-expressions.webp',1440,1530],['icons/mascot-poses/pig-motion-v4.webp',6656,256]])assert.deepEqual(webpSize(fs.readFileSync(path)),{width:w,height:h});
assert(fs.statSync('anim/mode-mascots/quick-robot-expressions.webp').size<600*1024,'Registered robot art stays below 600 KB');
assert.equal(robotAction('win-dance').at(-1)[0],ROBOT_DANCE_HOLD[0][0],'Dance lands in the live celebration');
assert(ROBOT_DANCE_HOLD.some(([f])=>f===104),'Proud robot blinks');
assert.deepEqual(ROBOT_DANCE_HOLD.slice(3,8).map(([f])=>f),[123,124,125,126,103],'Proud robot animates a complete fist pump and settles');
assert.deepEqual(robotOutcome(119).map(([f])=>f),[119,118,ROBOT_WAIT],'Drawn weight shift eases back before reacting');
assert(robotAction('lose-slump').some(([f])=>f===109),'A miss gets the drawn chin dip');
for(const id of ['soso-shrug','soso-scratch'])assert.equal(robotAction(id).at(-1)[0],ROBOT_THOUGHTFUL_HOLD[0][0]);
assert.deepEqual(new Set(ROBOT_THOUGHTFUL_HOLD.map(([f])=>f)),new Set([106,107,108]),'Thoughtful idle keeps the settled expression');
assert.deepEqual(new Set(ROBOT_MISS_HOLD.map(([f])=>f)),new Set([110,111,112]),'Disappointed idle keeps its own expression');
for(const [id,gesture,bridge] of [['soso-scratch',105,113],['lose-slump',109,114]]){
 const frames=robotAction(id).map(([frame])=>frame);
 const peak=frames.indexOf(gesture);
 assert.deepEqual(frames.slice(peak-1,peak+2),[bridge,gesture,bridge],'Drawn arm movement on both sides of the held gesture');
}
const robotOrder=[{playerId:'miss',accuracyPercent:4},{playerId:'near',accuracyPercent:58},{playerId:'winner',accuracyPercent:89,isClosest:true}];
assert.deepEqual(robotLocalOutcome(robotOrder,'miss'),{tier:'lose',forced:'lose-slump'});
assert.deepEqual(robotLocalOutcome(robotOrder,'near'),{tier:'soso',forced:null});
assert.deepEqual(robotLocalOutcome(robotOrder,'winner'),{tier:'win',forced:'win-dance'});
assert.equal(robotLocalOutcome(robotOrder,'absent'),null);
for(const id of ['cats','dogs']){
 const steps=(mood,variant,duration=1200)=>Array.from({length:duration},(_,age)=>teamPairPose(id,mood,age,false,variant));
 assert.equal(steps('win','').filter(p=>p.frame===4).length,235,'High-five contact has time to read');
 const comfort=steps('lose','summary');
 const blink=comfort.findIndex(p=>p.frame===39);
 assert(blink>330&&blink<1000,'The mascot receiving the hug closes its eyes while still held');
 assert.equal(comfort[blink-1].frame,11);
 assert.equal(comfort[blink+180].frame,11,'The same hug reopens its eyes');
 assert.equal(teamPairPose(id,'lose',blink,true,'summary').frame,11,'Reduced motion holds the open-eyed hug');
 assert(steps('win','summary').some(p=>p.frame===2));
 assert(steps('win','podium').some(p=>p.frame===3&&p.lift<0));
 assert.equal(teamPairPose(id,'win',-2000,false,'podium',id==='cats'?940:650).frame,37,'The pair blinks before its podium cue');
 assert(steps('soso','').some(p=>p.frame===7));
 assert.deepEqual(webpSize(fs.readFileSync('icons/mascot-poses/'+id+'-settled.webp')),{width:1024,height:256});
}
for(const f of [2,5,22,59,60,62,67,68])assert.equal(robotOutcome(f).at(-1)[0],0,'Interrupts recover from the current acting pose');
for(const r of JSON.parse(fs.readFileSync('art-source/mascot-reactions-v4/registration.json'))){
 assert.equal(new Set(r.registration.map(f=>f.scale)).size,1,'One fixed scale for all '+r.animal+' poses');
 const planted=r.registration.filter(f=>r.animal!=='ant'||![2,13,14].includes(f.frame));
 assert.equal(new Set(planted.map(f=>f.baseline)).size,1,r.animal+' planted feet remain at one height');
 assert(r.bytes<600*1024,r.animal+' atlas stays compact');
}
assert(mascotMarkup('ant','win').includes('classic-ant-animation.webp'));
assert(mascotMarkup('pig','win').includes('pig-motion-v4.webp'));
console.log('Mascot actions v4: coherent paths, short jumps, stable scale/feet, interruptions, blinking, one-way chips, compact atlases and reduced motion passed.');
