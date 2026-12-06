import assert from 'node:assert/strict';
import {mayhemAnswerOrder,mayhemPyramidRows,mayhemRevealTimes} from '../anim/mayhem.mjs';
import {mayhemFeedbackPlan,createMayhemFeedback} from '../anim/mayhem-feedback.mjs';
import {mayhemChameleonPose} from '../anim/mayhem-chameleon.mjs';
import fs from 'node:fs';
import {createAudioLifecycle} from '../anim/audio-lifecycle.mjs';
const s={round:1,stage:'reveal',startedAt:1000,order:['a','b','c'],result:{entries:[{id:'a',error:7,closest:false,points:0},{id:'c',error:1,closest:true,points:3},{id:'b',error:1,closest:true,points:3}]}};
assert.deepEqual(mayhemAnswerOrder(s).map(e=>e.id),['b','c','a']);assert.equal(s.result.entries[0].id,'a','Presentation does not mutate scoring history');
const sounds=[],feedback=createMayhemFeedback(sound=>sounds.push(sound));
feedback.update('g',s,1000,true);feedback.update('g',s,1250,true);feedback.update('g',s,1250,true);assert.deepEqual(sounds,['answers','flair-pop'],'Losing cards pop in together with one sound');
feedback.update('g',s,2800,true);assert.deepEqual(sounds,['answers','flair-pop','roundwin'],'Winner drops in after the losers');feedback.update('g',s,4300,true);assert.deepEqual(sounds,['answers','flair-pop','roundwin','star'],'Points stamp lands last');feedback.update('g',s,9999,true);assert.equal(sounds.length,4,'Late cues never play a backlog');
assert.deepEqual(mayhemPyramidRows(0),[]);assert.deepEqual(mayhemPyramidRows(3),[3]);assert.deepEqual(mayhemPyramidRows(5),[2,3]);for(let n=1;n<=9;n++){const r=mayhemPyramidRows(n);assert.equal(r.reduce((a,b)=>a+b,0),n);assert.ok(r.every(x=>x>=1&&x<=4),'rows 1-4 wide: '+n);assert.ok(r.every((x,i)=>!i||x>=r[i-1]),'widest row at the bottom: '+n);}
assert.deepEqual(mayhemRevealTimes({result:{entries:[{closest:true}]}}),{losers:null,winner:300,points:1800},'No losers: winner drops in straight away');
const summary={...s,stage:'summary',startedAt:10000};for(const t of [10000,10250,10550,10850,11200])feedback.update('g',summary,t,true);assert.deepEqual(sounds.slice(4),['swipe','tally','tally','tally','tallyend']);
feedback.update('g',summary,11200,true);assert.equal(sounds.length,9,'Redraws never repeat feedback');
feedback.update('other',s,1000,false);feedback.update('other',s,1300,false);feedback.update('other',s,1500,true);assert.equal(sounds.length,9,'Paused/muted events are discarded');
assert.deepEqual(mayhemFeedbackPlan({...s,result:{entries:[]},stage:'summary'}).map(e=>e.sound),['swipe','turn']);
const lap2={round:4,order:['a','b','c'],startedAt:0,endsAt:30000,rules:['double']};
assert.deepEqual(mayhemFeedbackPlan({...lap2,round:1,stage:'intro'}).map(e=>e.sound),['start']);assert.deepEqual(mayhemFeedbackPlan({...lap2,stage:'intro'}).map(e=>e.sound),['turn']);assert.deepEqual(mayhemFeedbackPlan({...lap2,round:7,stage:'intro'}).map(e=>e.sound),['allin']);
assert.deepEqual(mayhemFeedbackPlan({...lap2,stage:'spin'}),[{at:0,sound:'crank'},{at:2700,sound:'roll'}]);assert.deepEqual(mayhemFeedbackPlan({...lap2,round:7,rules:['double','odd'],stage:'spin'}),[{at:0,sound:'crank'},{at:2700,sound:'roll'},{at:5000,sound:'star'},{at:8000,sound:'crank'},{at:10700,sound:'roll'}],'Two spins crank and roll twice, with a chime and a breather between them');
assert.deepEqual(mayhemFeedbackPlan({...lap2,stage:'preview'}),[{at:0,sound:'swipe'},{at:520,sound:'bluff-thud'}],'The question whooshes in and thuds when it lands');
assert.deepEqual(mayhemFeedbackPlan({...lap2,stage:'question'}).map(e=>e.at),[27000,28000,29000],'Last three seconds tick');assert.deepEqual(mayhemFeedbackPlan({...lap2,stage:'locked'}).map(e=>e.sound),['lockin']);
for(let t=0;t<20;t+=.03)for(const age of [undefined,Infinity,0,.3,.8,1.4,4])assert(Object.values(mayhemChameleonPose(t,age)).every(Number.isFinite),'All idle/reaction poses stay finite');
assert.notDeepEqual(mayhemChameleonPose(3),mayhemChameleonPose(3,.8),'Tap has a distinct reaction');
// Reproduce the old home-screen callback bug through the actual reveal adapter.
// Browser-only pose imports are unused by this ordinary two-object fixture.
const adapter=fs.readFileSync(new URL('../anim/mayhem-reveal.mjs',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'');
const {createMayhemReveal}=await import('data:text/javascript;base64,'+Buffer.from('const ORIENT={};\n'+adapter).toString('base64'));
let route='home',hits=0,factories=0,onCue;
const lifecycle=createAudioLifecycle({visible:()=>true,scope:()=>route,enabled:()=>true,stopMedia:()=>{}});
globalThis.document={getElementById:()=>null};globalThis.innerHeight=740;
const controller={prepare:async()=>({}),start:(_,opts)=>{onCue=opts.onCue;onCue({name:'tap'});},stop(){}};
const reveal=createMayhemReveal({object:id=>({id,mm:id==='u'?1:2,image:'unused',name:id}),load:async()=>({createStackAnimation:()=>controller}),clock:()=>1000,reduced:()=>false,initAudio(){},cueForRun:()=>{factories++;return lifecycle.guard(()=>hits++);}});
assert.equal(factories,0,'No audio ticket is created at app startup');route='mayhem';lifecycle.sync();
const node={isConnected:true,getBoundingClientRect:()=>({top:100}),querySelector:()=>null,dataset:{}};
const stop=reveal.mount(node,{unitId:'u',targetId:'t',ids:['u','t'],unitMM:1,targetMM:[2],targetIds:['t'],answer:2},{startedAt:1000});await new Promise(r=>setTimeout(r,0));
assert.equal(node.dataset.ready,'true');assert.equal(factories,1);assert.equal(hits,1,'Reveal created after navigation is audible');route='home';lifecycle.sync();onCue({name:'tap'});assert.equal(hits,1,'Leaving silences the old run');stop();
console.log('PASS Mayhem winner-first/ties, timed feedback, no duplicate/stale/muted cues, finite mascot motion, fresh reveal audio scope and navigation cancellation');
