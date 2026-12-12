import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pigRigPose,blendPigPose,PIG_RIG_GEOMETRY} from '../anim/pig-rig.mjs';
const geometry=JSON.stringify(PIG_RIG_GEOMETRY);
for(const selected of [0,3]){
 let previous;const windows=new Map();let lift=0,hop=0;
 for(let ms=0;ms<30000;ms+=16){const p=pigRigPose('win',ms,selected,{finale:true});assert(Object.values(p).every(Number.isFinite));assert.equal(p.face,1);assert.equal(p.held,1);assert.equal(p.flight,-1);lift=Math.max(lift,p.chipLift);hop=Math.min(hop,p.hop);const k=Math.floor(ms/4800);if(!windows.has(k))windows.set(k,{left:[],right:[],hop:[]});const w=windows.get(k);w.left.push(p.l);w.right.push(p.r);w.hop.push(p.hop);if(previous){assert(Math.abs(p.l-previous.l)<12&&Math.abs(p.r-previous.r)<12,'No pose snap, including cycle boundaries');assert(Math.abs(p.hop-previous.hop)<1.4,'Smooth hop/landing');assert(Math.abs(p.chipLift-previous.chipLift)<2.5,'Continuous chip catch');}previous=p;}
 assert(lift>35&&hop<-9.8);for(const [k,w]of windows)if(k<6){assert(Math.max(...w.left)-Math.min(...w.left)>100,'Every cycle keeps pumping both hooves');assert(Math.max(...w.right)-Math.min(...w.right)>125);assert(Math.min(...w.hop)<-9.8,'Hops repeat after settling');}
 const a=pigRigPose('win',0,selected,{finale:true,still:true}),b=pigRigPose('win',12000,selected,{finale:true,still:true});assert.deepEqual(a,b);assert.equal(a.hop,0);
}
for(const mood of ['idle','soso','lose'])assert.deepEqual(pigRigPose(mood,2500,1,{finale:true}),pigRigPose(mood,2500,1),'Finale is a win-only reaction');
for(const mood of ['idle','win','soso','lose'])assert.equal(pigRigPose(mood,1700,0).hop,0,'Question/round reactions stay grounded');
const a=pigRigPose('win',500,0,{finale:true}),b=pigRigPose('win',1100,0,{finale:true});assert.equal(blendPigPose(a,b,0).hop,a.hop);assert(Math.abs(blendPigPose(a,b,1).hop-b.hop)<1e-10);
assert.equal(JSON.stringify(PIG_RIG_GEOMETRY),geometry);
assert(fs.readFileSync('index.html','utf8').includes('variant:iWon?"finale":""'));
console.log('Pig v27: repeating final-win hoof pumps, two hops and chip flip/catch remain smooth through thirty seconds; static Reduced Animation; unchanged native geometry and grounded non-final poses.');
