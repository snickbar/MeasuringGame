import assert from 'node:assert/strict';
import fs from 'node:fs';
import {mascotFrame,mascotMarkup} from '../anim/mascot-poses.mjs';
import {IDLE_STORY,ROBOT_WAIT} from '../anim/robot-action-timing.mjs';
import {bluffRaccoonResultArt} from '../anim/bluff-ui.mjs';
import {MONTHLY_DRAWN_IDLES,MONTHLY_ROUND_FOLLOW_THROUGH} from '../anim/monthly-reactions.mjs';
import {webpSize} from './verify-home-art-sizes.mjs';
for(const [mood,bridge,end]of [['win',[4,5],1],['soso',[8,9],2],['lose',[6,7],3]]){
 assert.deepEqual([0,140,260,500].map(t=>mascotFrame('bluffrefined',mood,t)),[0,...bridge,end]);
 assert.equal(mascotFrame('bluffrefined',mood,2150),end+10,'Result blink keeps the same expression');
 assert.equal(mascotFrame('bluffrefined',mood,0,'',true),end);
 assert(bluffRaccoonResultArt(mood).includes('data-mascot-id="bluffrefined"'));
}
for(const [mood,end,route]of [['pleased',3,[0,9,10,1,11,12,2,13,14,3]],['deflated',6,[0,15,16,4,17,18,5,19,20,6]]]){
 const key='review:toss',times=[0,720,840,1000,1820,1940,2060,2220,2340,2520];
 assert.deepEqual(times.map(t=>mascotFrame('monthlyrefined',mood,t,key)),route);
 for(const t of [2600,4000,10000])assert([end,MONTHLY_DRAWN_IDLES[end][0],...MONTHLY_ROUND_FOLLOW_THROUGH[mood==='pleased'?'thumb':'droop']].includes(mascotFrame('monthlyrefined',mood,t,key)),'Released acorn never reappears on another loop');
 assert.equal(mascotFrame('monthlyrefined',mood,0,key,true),end);
}
assert.equal(mascotFrame('monthlyrefined','cheer',1579,'round:toss'),0,'Keep acorn until flight begins');
assert.equal(mascotFrame('monthlyrefined','cheer',1580,'round:toss'),24);
assert.deepEqual([1000,1100,1290,1470,1579,1580].map(t=>mascotFrame('monthlyrefined','cheer',t,'round:toss')),[0,61,50,61,0,24],'The extra beat reads as anticipation');
for(const variant of ['scratch','shrug','think']){
 const release=[1240,1320,1490,1540,1690].map(t=>mascotFrame('monthlyrefined','puzzled',t,'round',false,variant));
 assert.deepEqual(release,[23,95,96,97,98],'All three reactions draw the same reaching paw, then open it at launch');
}
assert([1,...MONTHLY_DRAWN_IDLES[1]].includes(mascotFrame('monthlyrefined','pleased',5000,'final')),'Final score holds acorn without a phantom toss');
assert.deepEqual(new Set(IDLE_STORY.map(([f])=>f)),new Set(Array.from({length:6},(_,i)=>ROBOT_WAIT+i)),'Only the six drawn weight-shift cels play while waiting');
assert.equal(IDLE_STORY[0][0],IDLE_STORY.at(-1)[0],'The drawn idle closes into the same pose it opens in');
for(const [p,width,height]of [['icons/mascot-poses/bluffrefined.webp',2816,256],['icons/mascot-poses/monthlyrefined.webp',6400,256],['anim/mode-mascots/quick-robot-expressions.webp',1440,1530]])assert.deepEqual(webpSize(fs.readFileSync(p)),{width,height});
const report=JSON.parse(fs.readFileSync('art-source/mascot-refinement-v2-2026-12-04/registration.json'));
for(const r of report){const sizes=r.registration.map(f=>f.drawnHead);assert(Math.max(...sizes)-Math.min(...sizes)<.01,r.animal+' head size consistent through all drawings');assert(r.bytes<600*1024);}
const css=fs.readFileSync('anim/mascot-poses.css','utf8');assert(!css.match(/@keyframes mpBreathe\{[^\n]*scale/));assert(css.includes('html[data-motion=reduce] .mp-sprite'));
assert(mascotMarkup('monthlyrefined','pleased').includes('monthly-drawn-reactions.webp'));
console.log('Mascot refinements: registered anatomy, notebook continuity, one-shot synchronized tosses, robot connecting frames and idle without stretching passed.');
