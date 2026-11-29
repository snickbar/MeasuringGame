import assert from 'node:assert/strict';
import {lighthouseBeam,lighthouseChestPose,lighthouseSweepSpeed} from '../anim/home-lighthouse.mjs';
import fs from 'node:fs';
import {createRequire} from 'node:module';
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
assert.deepEqual(Array.from({length:16},(_,i)=>lighthouseChestPose(i*34)),Array.from({length:16},(_,i)=>i),'all sixteen opening steps play in order');
assert.deepEqual(Array.from({length:15},(_,i)=>lighthouseChestPose(1450+i*34)),Array.from({length:15},(_,i)=>14-i),'closing reverses the same poses');
assert.equal(lighthouseChestPose(650),15);assert.equal(lighthouseChestPose(3300),0);
console.log('PASS sixteen lid steps, fully open hold and smooth reverse closing');
assert.equal(lighthouseSweepSpeed(null),1);assert.equal(lighthouseSweepSpeed(0),1);
assert.equal(lighthouseSweepSpeed(500),4);assert.equal(lighthouseSweepSpeed(3500),1);
for(let t=1;t<3501;t++)assert(Math.abs(lighthouseSweepSpeed(t)-lighthouseSweepSpeed(t-1))<.021,'tap speed ramps continuously');
const {list}=createRequire(import.meta.url)('./production-files.cjs'),pack=new Set(list());
let previousBytes=0,newBytes=0;
for(let i=0;i<8;i++){const path=`anim/home-art/stories/lighthouse-chest-v3-${i}.webp`;assert(fs.existsSync(path));assert(!pack.has(path),'unused original poses do not ship');previousBytes+=fs.statSync(path).size;}
for(const path of ['anim/home-art/stories/lighthouse-chest-body-v4.webp',...Array.from({length:16},(_,i)=>`anim/home-art/stories/lighthouse-lid-v4-${i}.webp`)]){assert(pack.has(path),'active lid artwork ships');newBytes+=fs.statSync(path).size;}
console.log('PASS smooth tap acceleration; lid artwork bytes:',{previousBytes,newBytes,netIncrease:newBytes-previousBytes});
