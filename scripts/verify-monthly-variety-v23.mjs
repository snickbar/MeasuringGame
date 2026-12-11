import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MONTHLY_REACTIONS,pickMonthlyReaction,monthlyReactionKey,monthlyExtraFrame,monthlySettledAt} from '../anim/monthly-reactions.mjs';
import {mascotFrame} from '../anim/mascot-poses.mjs';
import {hasFamiliarIdle,familiarIdleMotion,familiarIdlePoint} from '../anim/familiar-pose-idle.mjs';
for(const [mood,count]of [['pleased',2],['cheer',2],['puzzled',3],['deflated',2]]){
 const picks=[];
 for(let i=0;i<60;i++){const key=mood+':'+i,pick=pickMonthlyReaction(mood,key,()=>.37);assert.notEqual(pick,picks.at(-1));picks.push(pick);for(let n=0;n<5;n++)assert.equal(pickMonthlyReaction(mood,key),pick);if(i%count===count-1)assert.equal(new Set(picks.slice(-count)).size,count);}
 assert.equal(new Set(picks).size,count);
 for(const r of MONTHLY_REACTIONS[mood]){
  assert(hasFamiliarIdle('monthlyrefined',r.pose));
  if(r.blink===undefined)continue;
  for(let t=-50;t<r.start;t+=10)assert.equal(mascotFrame('monthlyrefined',mood,t,'round:toss',false,r.name),mascotFrame('monthlyrefined',mood,t,'round:toss',false,''),'Original acorn sequence stays unchanged before '+r.name);
  assert.deepEqual([r.start,r.start+150,r.start+310].map(t=>mascotFrame('monthlyrefined',mood,t,'round:toss',false,r.name)),[...r.bridge,r.pose]);
  assert.equal(monthlySettledAt(r.name),r.start+300);
  for(let t=r.start+300;t<30000;t+=40){assert.equal(mascotFrame('monthlyrefined',mood,t,'round:toss',false,r.name),r.pose,'Released acorn never returns during the idle');const p=familiarIdleMotion('monthlyrefined',r.pose,t,'round');for(const [x,y]of [[145,175],[160,185],[185,200],[110,240],[185,240]])assert.deepEqual(familiarIdlePoint('monthlyrefined',r.pose,x,y,p),{x,y},'Hands, torso and feet stay fixed');}
  assert.equal(mascotFrame('monthlyrefined',mood,0,'round:toss',true,r.name),r.pose);assert.equal(monthlyExtraFrame(r.pose).count,20);
 }
}
const run={key:'2026-12',level:1};assert.equal(monthlyReactionKey(run,0),monthlyReactionKey(run,0));assert.notEqual(monthlyReactionKey(run,0),monthlyReactionKey(run,1));assert.notEqual(monthlyReactionKey(run,0),monthlyReactionKey({...run},0),'Replays get a fresh reaction sequence');
assert.equal(mascotFrame('monthlyrefined','pleased',0,'summary:final',true),1,'Summary still holds its acorn');assert.equal(mascotFrame('monthlyrefined','deflated',0,'summary:final',true),4);
const report=JSON.parse(fs.readFileSync('art-source/monthly-variety-v23/registration.json','utf8'));assert(report.bytes<350*1024);assert.equal(report.frames.length,20);assert(report.frames.every(f=>f.emptyHands&&f.registeredFaceSpan===report.referenceFaceSpan&&f.foot===248&&f.neck===132));
console.log('Monthly v23: 2/2/3/2 stable nonrepeating reactions, original release timing, empty-handed follow-ups, fixed anatomy/idles, acorn-safe summaries and compact art passed.');
