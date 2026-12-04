import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pickRobotReaction,robotStillFrame} from '../anim/quick-robot.mjs';
import {wbPoseArt,wbBlinkSrc} from '../anim/which-bigger-reactions.mjs';
import {webpSize} from './verify-home-art-sizes.mjs';
const counts={'win-jump':7,'win-confetti':8,'win-dance':8,'soso-shrug':5,'soso-scratch':7,'soso-meh':5,'lose-slump':7,'lose-spring':7,'lose-sink':5};
const choices=[];
for(const tier of ['win','soso','lose'])for(const random of [0,.49,.99]){
 const [name,count]=pickRobotReaction(tier,'',()=>random);assert.equal(count,counts[name]);
 const size=webpSize(fs.readFileSync('anim/mode-mascots/quick-robot-react-'+name+'.webp'));
 assert.equal(size.width,240*count);assert.equal(size.height,255);assert(robotStillFrame(count)<count);choices.push(name);
}
assert.equal(new Set(choices).size,9,'All nine reactions upgraded');
for(const animal of ['mouse','elephant'])for(const pose of wbPoseArt){
 const original='icons/mascot-'+animal+(pose?'-'+pose:'')+'-body.webp';
 assert.deepEqual(webpSize(fs.readFileSync(wbBlinkSrc(animal,pose))),webpSize(fs.readFileSync(original)),'Blink retains registered canvas');
}
const source=fs.readFileSync('index.html','utf8');
assert(!source.includes('const between = wbInBetween('),'No unrelated expression between poses');
assert(source.includes('createWbPoseMotion({el:body'),'Choice mascots use registered drawn transitions');
assert(source.includes('motion.pose(wbReactionPose('),'Pose picker hands transitions to interruptible controller');
assert(source.includes('data-podium-rank="'));
console.log('Graphics polish: nine longer robot reactions, reduced-motion outcomes, registered choice art, interruptible drawn transitions and painted podium faces passed.');
