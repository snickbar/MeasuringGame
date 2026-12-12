import assert from 'node:assert/strict';
import fs from 'node:fs';
import {RIG_REACTIONS,createRigReactionPicker} from '../anim/rig-reaction-variety.mjs';
import {pigRigPose,blendPigPose,PIG_RIG_GEOMETRY} from '../anim/pig-rig.mjs';
import {rabbitRigPose,rabbitHeadPose,RABBIT_GEOMETRY} from '../anim/rapid-rabbit-rig.mjs';
import {mayhemChameleonPose} from '../anim/mayhem-chameleon.mjs';
import {createWbReactionPicker} from '../anim/which-bigger-reactions.mjs';
import {SURVIVAL_IMPACT_MS,survivalBattleHtml} from '../anim/survival-rigs.mjs';
const pick=createRigReactionPicker(()=>.2);
for(const [id,moods]of Object.entries(RIG_REACTIONS))for(const [kind,pool]of Object.entries(moods)){
 const rows=[];for(let n=0;n<pool.length*12;n++){const key=id+kind+n,p=pick(id,kind,key);if(n)assert.notEqual(p,rows.at(-1));rows.push(p);assert.equal(pick(id,kind,key),p);if(n%pool.length===pool.length-1)assert.equal(new Set(rows.slice(-pool.length)).size,pool.length);}
}
const pigGeometry=JSON.stringify(PIG_RIG_GEOMETRY),rabbitGeometry=JSON.stringify(RABBIT_GEOMETRY);
for(const [mood,selected]of [['idle',1],['win',0],['win',3],['soso',1],['soso',2],['lose',5],['lose',28]])for(const walk of [false,true]){
 let last;for(let t=0;t<15000;t+=16){const p=pigRigPose(mood,t,selected,{walk});assert(Object.values(p).every(Number.isFinite));if(last){assert(Math.abs(p.l-last.l)<8&&Math.abs(p.r-last.r)<8,'Pig arms move continuously through every gesture');}last=p;if(mood==='win'&&selected===3&&!walk&&t>1480)assert.equal(p.held,0,'Released chips never return');}
 const a=pigRigPose(mood,3000,selected,{still:true}),b=pigRigPose(mood,9000,selected,{still:true});assert.deepEqual(a,b,'Reduced motion is fully static');
}
assert.deepEqual(blendPigPose({l:70,r:-80,face:1,held:1},{l:10,r:-20,face:3,held:1},0).l,70);
for(const [mode,variants]of Object.entries(RIG_REACTIONS.rabbit))for(let v=0;v<variants.length;v++){
 let last;const frames=new Set();for(let t=0;t<15;t+=1/60){const p=rabbitRigPose(mode,t,false,v);assert([p.y,...p.l,...p.r,...p.ears].every(Number.isFinite));if(last)assert(Math.abs(p.y-last.y)<4);last=p;if(t>3)frames.add(JSON.stringify(p));}assert(frames.size>50,'Every settled rabbit pose remains alive');assert.deepEqual(rabbitRigPose(mode,3,true,v),rabbitRigPose(mode,9,true,v));
}
for(const target of ['calm','worried','panic','surprise','cheer','wince']){assert.notDeepEqual(rabbitHeadPose(target,2),rabbitHeadPose(target,3),'Timer rabbit keeps moving in '+target);assert.deepEqual(rabbitHeadPose(target,2,true),rabbitHeadPose(target,3,true));}
for(const [kind,variants]of Object.entries(RIG_REACTIONS.chameleon))for(let v=0;v<variants.length;v++){
 for(const age of [-.00001,0,1.59999,1.6,1.60001]){const p=mayhemChameleonPose(3,age,kind,'idle',v),rest=mayhemChameleonPose(3,Infinity,kind,'idle',v);for(const name of ['head','arm','tail','hop'])assert(Math.abs(p[name]-rest[name])<.001,'Chameleon returns continuously to idle');}
 if(v)assert.notDeepEqual(mayhemChameleonPose(3,.8,kind,'idle',v),mayhemChameleonPose(3,.8,kind,'idle',0));
}
const wbPick=createWbReactionPicker(()=>0),choices=['waiting','proud','focused'];for(let n=0;n<12;n++){const bag=Array.from({length:3},()=>wbPick('elephant',choices));assert.equal(new Set(bag).size,3);}
assert.equal(JSON.stringify(PIG_RIG_GEOMETRY),pigGeometry);assert.equal(JSON.stringify(RABBIT_GEOMETRY),rabbitGeometry);assert.deepEqual(SURVIVAL_IMPACT_MS,{miss:2240,saved:1450});
for(const mood of Object.keys(RIG_REACTIONS.survival)){const all=[];for(let i=0;i<8;i++){const key='v25:'+mood+i,a=survivalBattleHtml(mood,false,key);assert.equal(a,survivalBattleHtml(mood,false,key));all.push(a.match(/data-rig-variant="(\d)"/)[1]);}assert.equal(new Set(all).size,2);}
const source=fs.readFileSync('index.html','utf8');assert(!source.includes('mascotStill = "true"; sprite.dataset.mascotMood'));assert(source.includes('hs-dealer-rig'));assert(source.includes("variant:on||pending?'walk':''"));
console.log('V25: all rig choices cycle without repeats; pig fixed geometry, continuous joints/chip release and reduced motion; living rabbit heads/bodies; seamless chameleon reactions; balanced elephant/mouse choices; stable Survival variants/impact times.');
