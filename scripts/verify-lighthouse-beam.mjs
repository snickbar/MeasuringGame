import assert from 'node:assert/strict';
import {lighthouseBeam} from '../anim/home-lighthouse.mjs';
const turn=Math.PI*2,a=lighthouseBeam(0),b=lighthouseBeam(turn);
assert.equal(a.path,b.path,'end of full turn matches start with no reset seam');
assert(lighthouseBeam(0).end[0]>600&&lighthouseBeam(Math.PI).end[0]<0,'beam reaches both sides');
assert(lighthouseBeam(Math.PI/2).end[1]>548&&lighthouseBeam(Math.PI*1.5).end[1]<548,'beam also sweeps toward and away from camera');
let previous=lighthouseBeam(0).end;
for(let i=1;i<=720;i++){
 const next=lighthouseBeam(i*turn/720);
 assert(!/NaN|Infinity/.test(next.path));
 assert(Math.hypot(next.end[0]-previous[0],next.end[1]-previous[1])<7,'continuous small steps around entire sweep');
 previous=next.end;
}
console.log('PASS continuous 360 degree lighthouse cone, camera depth and seamless wrap');
