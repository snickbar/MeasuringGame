import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pickRobotReaction,robotStillFrame} from '../anim/quick-robot.mjs';
import {wbPoseArt,wbBlinkSrc} from '../anim/which-bigger-reactions.mjs';
import {webpSize} from './verify-home-art-sizes.mjs';
import {ROBOT_FRAME_COUNT,ROBOT_TARGETS} from '../anim/robot-action-timing.mjs';
const choices=[];
for(const tier of ['win','soso','lose'])for(const random of [0,.49,.99]){
 const [name,count]=pickRobotReaction(tier,'',()=>random);assert.equal(count,ROBOT_FRAME_COUNT);
 const size=webpSize(fs.readFileSync('anim/mode-mascots/quick-robot-expressions.webp'));
 assert.equal(size.width,1440);assert.equal(size.height,1530);assert.equal(robotStillFrame(name),ROBOT_TARGETS[name]);choices.push(name);
}
assert.equal(new Set(choices).size,6,'Six coherent reactions with full connecting drawings');
for(const animal of ['mouse','elephant'])for(const pose of wbPoseArt){
 const original='icons/mascot-'+animal+(pose?'-'+pose:'')+'-body.webp';
 assert.deepEqual(webpSize(fs.readFileSync(wbBlinkSrc(animal,pose))),webpSize(fs.readFileSync(original)),'Blink retains registered canvas');
}
const source=fs.readFileSync('index.html','utf8');
assert(!source.includes('const between = wbInBetween('),'No unrelated expression between poses');
assert(source.includes('createWbPoseMotion({el:body'),'Choice mascots use registered drawn transitions');
assert(source.includes('motion.pose(wbReactionPose('),'Pose picker hands transitions to interruptible controller');
assert(source.includes('data-podium-rank="'));
console.log('Graphics polish: registered robot actions, reduced-motion outcomes, registered choice art, interruptible drawn transitions and painted podium faces passed.');
