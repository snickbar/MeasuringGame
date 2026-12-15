import assert from 'node:assert/strict';
import {rabbitRigPose,RABBIT_GEOMETRY} from '../anim/rapid-rabbit-rig.mjs';
import {familiarActionFrame,familiarReturn} from '../anim/mascot-action-timing.mjs';
import {mascotFrame,MASCOT_POSES} from '../anim/mascot-poses.mjs';
import {mayhemChameleonPose} from '../anim/mayhem-chameleon.mjs';
import {MONTHLY_DRAWN_IDLES,MONTHLY_ROUND_FOLLOW_THROUGH} from '../anim/monthly-reactions.mjs';
import {BLUFF_REACTIONS} from '../anim/bluff-reactions.mjs';
const geometry=JSON.stringify(RABBIT_GEOMETRY);
for(const mode of ['intro','cheer','offer','sad']){
 let previous;
 for(let t=0;t<12;t+=1/30){const p=rabbitRigPose(mode,t);assert([p.y,p.face,...p.ears,...p.l,...p.r].every(Number.isFinite));assert(p.y>=-26&&p.y<=3);if(previous)assert(Math.abs(p.y-previous.y)<7,'No instant jump/landing');previous=p;}
 assert.equal(JSON.stringify(RABBIT_GEOMETRY),geometry,'A pose cannot refit the head/body');
}
assert.equal(rabbitRigPose('cheer',.42).y,-26);assert.equal(rabbitRigPose('cheer',1.2).y,0);assert.equal(rabbitRigPose('cheer',.42,true).y,0,'Reduced motion stays grounded');
for(const id of ['cats','dogs','rooster']){
 const spec=MASCOT_POSES[id],pose=spec.lose[0];
 for(let t=1800;t<25000;t+=29)assert([pose,spec.count+pose*2+1].includes(familiarActionFrame(id,spec,pose,'lose',t,'round')),id+' never resets sadness to a grin');
 assert.deepEqual(familiarReturn(id,spec,pose).at(-1),0);
 const a=[],b=[];for(let t=0;t<15000;t+=40){a.push(familiarActionFrame(id,spec,spec.win[0],'win',t,'one'));b.push(familiarActionFrame(id,spec,spec.win[0],'win',t,'two'));}
 assert.notDeepEqual(a,b,'A new round varies '+id+' timing');
}
for(const [mood,end,variant]of [['pleased',3,'thumb'],['deflated',6,'droop'],['cheer',3,'hop']])for(let t=2900;t<22000;t+=29)assert([end,MONTHLY_DRAWN_IDLES[end][0],...MONTHLY_ROUND_FOLLOW_THROUGH[variant]].includes(mascotFrame('monthlyrefined',mood,t,'round:toss')),'A released acorn stays released during '+mood+' idles');
for(const [mood,[{pose,blink,idle,between}]]of Object.entries(BLUFF_REACTIONS)){
 const seen=new Set();for(let t=2000;t<14000;t+=23)seen.add(mascotFrame('bluffrefined',mood,t,'result'));
 assert.deepEqual(seen,new Set([pose,blink,idle,between].filter(Number.isInteger)),'Raccoon keeps its emotion while the drawn idle and blink play');
}
for(const scene of ['idle','watch','think'])for(const kind of ['tap','land','win','lose'])for(let t=0;t<2;t+=.03)assert(Object.values(mayhemChameleonPose(3,t,kind,scene)).every(Number.isFinite));
assert.notDeepEqual(mayhemChameleonPose(3,.8,'win'),mayhemChameleonPose(3,.8,'lose'));
assert.notDeepEqual(mayhemChameleonPose(3,.8,'tap','watch'),mayhemChameleonPose(3,Infinity,'tap','watch'),'Taps still react while watching a wheel');
console.log('V9 mascot behavior: immutable rabbit geometry, continuous hops, varied legacy timing, recoverable gestures, emotion/prop-safe facial idles, distinct chameleon cues and reduced motion passed.');
