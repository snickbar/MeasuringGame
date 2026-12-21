import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {worldMilestones,worldHonorsHtml,streakHtml} from '../anim/solo-moments.mjs';

// Check every reachable previous best and four-level subtotal, including retries.
for(let previous=0;previous<=3;previous++){
 for(let other=0;other<=12;other++){
  for(let score=0;score<=3;score++){
   for(const last of [false,true])for(const unowned of [false,true]){
    const earned=worldMilestones(previous,other+previous,score,last,unowned);
    assert.equal(earned.home,last && unowned && !previous && score>0);
    assert.equal(earned.perfect,other===12 && previous<3 && score===3);
   }
  }
 }
}
assert.equal(worldHonorsHtml(null),'');
assert.equal(worldHonorsHtml(worldMilestones(3,15,3,true,true)),'');
const both=worldHonorsHtml(worldMilestones(0,12,3,true,true));
assert.doesNotMatch(both,/solo-postcard/);
assert.equal(worldHonorsHtml(worldMilestones(0,12,2,true,true)),'');
assert.equal(both.match(/flair\/star.webp/g).length,15);
for(const [day,amount] of [[3,20],[7,50],[30,200]]){
 const html=streakHtml(day,amount);
 assert(html.includes(day+'-day streak!') && html.includes('+'+amount+' coins'));
}
const files=new Set(createRequire(import.meta.url)('./production-files.cjs').list());
for(const mode of ['intro','cheer','offer','sad']){
 const file='icons/rabbit/drawn-'+mode+'.webp';
 assert(files.has(file),'Missing animated rabbit in release: '+file);
}
console.log('Solo milestones, combined rewards, retries, streak labels and rabbit art passed.');
