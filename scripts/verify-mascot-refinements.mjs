import assert from 'node:assert/strict';
import fs from 'node:fs';
import {mascotFrame,mascotMarkup} from '../anim/mascot-poses.mjs';
import {IDLE_STORY} from '../anim/quick-robot.mjs';
import {bluffRaccoonResultArt} from '../anim/bluff-ui.mjs';
import {webpSize} from './verify-home-art-sizes.mjs';
for(const [mood,bridge,end]of [['win',[4,5],1],['soso',[8,9],2],['lose',[6,7],3]]){
 assert.deepEqual([0,140,260,500,5000].map(t=>mascotFrame('bluffrefined',mood,t)),[0,...bridge,end,end]);
 assert.equal(mascotFrame('bluffrefined',mood,0,'',true),end);
 assert(bluffRaccoonResultArt(mood).includes('data-mascot-id="bluffrefined"'));
}
for(const [mood,end,route]of [['pleased',3,[0,9,10,1,11,12,2,13,14,3]],['deflated',6,[0,15,16,4,17,18,5,19,20,6]]]){
 const key='review:toss',times=[0,720,840,1000,1320,1440,1560,1720,1840,2020];
 assert.deepEqual(times.map(t=>mascotFrame('monthlyrefined',mood,t,key)),route);
 for(const t of [2100,4000,10000])assert.equal(mascotFrame('monthlyrefined',mood,t,key),end,'Released acorn never reappears on another loop');
 assert.equal(mascotFrame('monthlyrefined',mood,0,key,true),end);
}
assert.equal(mascotFrame('monthlyrefined','cheer',1079,'round:toss'),0,'Keep acorn until flight begins');
assert.equal(mascotFrame('monthlyrefined','cheer',1080,'round:toss'),24);
assert.equal(mascotFrame('monthlyrefined','pleased',5000,'final'),1,'Final score holds acorn without a phantom toss');
for(const frame of [12,13,14,15,16,17,18,19])assert(IDLE_STORY.some(([f])=>f===frame),'Robot connects gesture with '+frame);
assert(!IDLE_STORY.some(([f])=>[8,9,10].includes(f)),'No unconnected hop or wave in quiet idle');
for(const [p,width,height]of [['icons/mascot-poses/bluffrefined.webp',2816,256],['icons/mascot-poses/monthlyrefined.webp',6400,256],['anim/mode-mascots/quick-robot-idle-v2.webp',4800,255]])assert.deepEqual(webpSize(fs.readFileSync(p)),{width,height});
const report=JSON.parse(fs.readFileSync('art-source/mascot-refinement-v2-2026-12-04/registration.json'));
for(const r of report){const sizes=r.registration.map(f=>f.drawnHead);assert(Math.max(...sizes)-Math.min(...sizes)<.01,r.animal+' head size consistent through all drawings');assert(r.bytes<600*1024);}
const css=fs.readFileSync('anim/mascot-poses.css','utf8');assert(!css.match(/@keyframes mpBreathe\{[^\n]*scale/));assert(css.includes('html[data-motion=reduce] .mp-sprite'));
assert(mascotMarkup('monthlyrefined','pleased').includes('monthlyrefined.webp'));
console.log('Mascot refinements: registered anatomy, notebook continuity, one-shot synchronized tosses, robot connecting frames and idle without stretching passed.');
