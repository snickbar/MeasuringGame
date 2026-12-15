import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MONTHLY_REACTIONS,pickMonthlyReaction,monthlyReactionKey,monthlyDrawnArt,MONTHLY_DRAWN_IDLES,MONTHLY_ACORN_PAUSE_MS,MONTHLY_ROUND_FOLLOW_THROUGH} from '../anim/monthly-reactions.mjs';
import {mascotFrame} from '../anim/mascot-poses.mjs';
for(const [mood,count]of [['pleased',2],['cheer',2],['puzzled',3],['deflated',2]]){
 const picks=[];
 for(let i=0;i<60;i++){const key=mood+':'+i,pick=pickMonthlyReaction(mood,key,()=>.37);assert.notEqual(pick,picks.at(-1));picks.push(pick);for(let n=0;n<5;n++)assert.equal(pickMonthlyReaction(mood,key),pick);if(i%count===count-1)assert.equal(new Set(picks.slice(-count)).size,count);}
 assert.equal(new Set(picks).size,count);
 for(const r of MONTHLY_REACTIONS[mood]){
  const [blink]=MONTHLY_DRAWN_IDLES[r.pose], settleBeforePause=r.bridge?r.start+300:2400;
  const settled=settleBeforePause+MONTHLY_ACORN_PAUSE_MS, [lead,reach,peak]=MONTHLY_ROUND_FOLLOW_THROUGH[r.name];
  const sample=t=>mascotFrame('monthlyrefined',mood,t,'round:toss',false,r.name);
  if(r.bridge){
   const start=r.start+MONTHLY_ACORN_PAUSE_MS;
   for(let t=-50;t<start;t+=10)assert.equal(sample(t),mascotFrame('monthlyrefined',mood,t,'round:toss',false,''),'Original acorn sequence stays unchanged before '+r.name);
   assert.deepEqual([start,start+150,start+310].map(sample),[...r.bridge,r.pose]);
  }
  assert.deepEqual([0,480,620,830,1100,1230,1380,2050,2190].map(t=>sample(t+settled)),[r.pose,lead,reach,peak,reach,lead,r.pose,blink,r.pose],'Settled draw eases in and out, with a separate blink');
  for(let t=settled;t<30000;t+=40)assert([r.pose,blink,lead,reach,peak].includes(sample(t)),'Acorn never returns or replays during the idle');
  assert.equal(mascotFrame('monthlyrefined',mood,0,'round:toss',true,r.name),r.pose);
  assert.equal(monthlyDrawnArt(r.pose).src,monthlyDrawnArt(peak).src);

 }
}
const run={key:'2026-12',level:1};assert.equal(monthlyReactionKey(run,0),monthlyReactionKey(run,0));assert.notEqual(monthlyReactionKey(run,0),monthlyReactionKey(run,1));assert.notEqual(monthlyReactionKey(run,0),monthlyReactionKey({...run},0),'Replays get a fresh reaction sequence');
assert.equal(mascotFrame('monthlyrefined','pleased',0,'summary:final',true),1,'Summary still holds its acorn');assert.equal(mascotFrame('monthlyrefined','deflated',0,'summary:final',true),4);
const report=JSON.parse(fs.readFileSync('art-source/monthly-variety-v23/registration.json','utf8'));assert(report.bytes<350*1024);assert.equal(report.frames.length,20);assert(report.frames.every(f=>f.emptyHands&&f.registeredFaceSpan===report.referenceFaceSpan&&f.foot===248&&f.neck===132));
console.log('Monthly v23: 2/2/3/2 stable nonrepeating reactions, synchronized delayed release, empty-handed follow-ups, fixed anatomy/idles, acorn-safe summaries and compact art passed.');

const question=t=>mascotFrame('monthlyrefined','idle',t,'question');
assert.deepEqual([0,690,850,1090,1260,2050,2190].map(question),[0,61,50,61,0,49,0]);
assert.equal(mascotFrame('monthlyrefined','idle',800,'question',true),0);
assert(fs.statSync(new URL(monthlyDrawnArt(0).src)).size<600*1024);
