import assert from 'node:assert/strict';
import {refinedMascotFrame} from '../anim/refined-mascot-timing.mjs';
import {familiarIdleMotion,familiarIdlePoint} from '../anim/familiar-pose-idle.mjs';
for(const [frame,mood]of [[0,'idle'],[1,'win'],[2,'soso'],[3,'lose']]){
 for(let t=1800;t<30000;t+=40){assert.equal(refinedMascotFrame('bluffrefined',mood,t,'review',false),frame);const p=familiarIdleMotion('bluffrefined',frame,t,'review');
  for(const [x,y]of [[75,140],[120,160],[152,180],[110,240]])assert.deepEqual(familiarIdlePoint('bluffrefined',frame,x,y,p),{x,y},'Notebook, pencil, hands and feet stay planted');
  const a=familiarIdlePoint('bluffrefined',frame,96,96,p),b=familiarIdlePoint('bluffrefined',frame,138,104,p);assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(42,8))<1e-8,'Rigid face');
 }
}
console.log('Bluff v15: stable expression, rigid face and fixed notebook/pencil/hands/feet.');
