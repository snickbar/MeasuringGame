import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const orient=fs.readFileSync('anim/orient-data.js','utf8').match(/export const ORIENT = ([^;]+);/)[1];
const guideSource=fs.readFileSync('anim/measurement-guides.mjs','utf8').replace("import {ORIENT} from './orient-data.js';",'const ORIENT = '+orient+';');
const {measurementGuideAxis,measurementGuideAngle,objectEntrancePose}=await import('data:text/javascript;base64,'+Buffer.from(guideSource).toString('base64'));
assert.deepEqual(objectEntrancePose('tow-truck',false),{rotation:0,mirrored:true},'Left truck uses its entrance flip without the stack turn');
assert.deepEqual(objectEntrancePose('songbird',true),{rotation:0,mirrored:true},'Right songbird uses the saved right-side mirror');
assert.deepEqual(objectEntrancePose('nail',true),{rotation:270,mirrored:false},'A right mirror cancels the base flip, preserving rotation');
assert.deepEqual(objectEntrancePose('unknown',true),{rotation:0,mirrored:false},'Missing orientation uses the original artwork');
const object=(id,dimension='length')=>({id,measurement:{dimension}});
assert.equal(objectEntrancePose('riding-lawn-mower',true).mirrored,true);
assert.equal(measurementGuideAngle(object('chicken-nugget'),{width:100,height:100},objectEntrancePose('chicken-nugget',false)),90);
assert.equal(measurementGuideAngle(object('tanning-booth','height'),{width:60,height:100},objectEntrancePose('tanning-booth',false)),0);
assert.equal(measurementGuideAxis(object('volleyball','diameter'),{width:100,height:100}),'vertical');
assert.equal(measurementGuideAxis(object('key'),{width:25,height:80}),'vertical','stored key is tall; its thumbnail rotation then turns this arrow horizontal');
assert.equal(measurementGuideAxis(object('key'),{width:80,height:25}),'horizontal');
// Big Ben and the broom are now saved upright, so their height arrows run up and down.
assert.equal(measurementGuideAxis(object('big-ben','height'),{width:30,height:90}),'vertical');
assert.equal(measurementGuideAxis(object('broom','height'),{width:20,height:90}),'vertical');
assert.equal(measurementGuideAxis(object('bald-eagle','wingspan'),{width:160,height:80}),'horizontal','spread eagle is measured wingtip to wingtip');
for(const id of ['ice-skates','roller-skate'])assert.equal(measurementGuideAxis(object(id),{width:50,height:80}),'horizontal',id+' is measured heel to toe, not boot height');
assert.equal(measurementGuideAxis(object('manta-ray','width'),{width:50,height:80}),'horizontal');
assert.equal(measurementGuideAxis(object('grand-canyon','depth'),{width:80,height:50}),'vertical');
for(const id of ['horseshoe','confetti','pizza-slice','seashell','stingray','textbook'])assert.equal(measurementGuideAxis(object(id),{width:100,height:90}),'vertical',id);
assert.equal(measurementGuideAxis(object('rabbit'),{width:100,height:65}),'horizontal','Rabbit body length excludes the ears');
assert.equal(measurementGuideAxis(object('soup-ladle'),{width:100,height:100}),'vertical','Ladle length follows its upright handle');
// The dragonfly is stored head-up with its wings spread wide (wider than tall), and its length is the body: stored vertical, so the 90 degree turn makes the arrow run along the body. The butterfly is measured top to bottom.
assert.equal(measurementGuideAxis(object('dragonfly'),{width:512,height:371}),'vertical','Dragonfly length is its body, not the wing span');
assert.equal(measurementGuideAxis(object('butterfly'),{width:113,height:100}),'vertical','Butterfly is measured top to bottom');
assert.equal(measurementGuideAxis(object('shark-tooth'),{width:100,height:100}),'vertical','Shark tooth length runs root to tip, even though the picture is as wide as it is tall');
assert.equal(measurementGuideAxis(object('calculator-watch','height'),{width:40,height:90}),'vertical','Calculator watch is measured along the case, top to bottom');
// Pictures that are about as wide as tall, but whose measuring sentence runs top to bottom (found in the December 10 arrow audit).
for(const id of ['baseball-glove','winter-gloves','kids-meal-toy','octopus','mistletoe','sock','cheer-pom-pom','black-widow-spider'])assert.equal(measurementGuideAxis(object(id),{width:100,height:100}),'vertical',id+' is measured top to bottom');
const source=fs.readFileSync('index.html','utf8');
const start=source.indexOf('  function hsFly('),end=source.indexOf('\n  function hsRenderInto',start);
const callbacks=[],animations=[];let targetTop=500;
const pot={id:'hs-pot',isConnected:true,querySelector:()=>({getBoundingClientRect:()=>({left:140,top:targetTop,width:40,height:40})}),getBoundingClientRect:()=>({left:100,top:900,width:200,height:100})};
const card={id:'player',isConnected:true,getBoundingClientRect:()=>({left:20,top:50,width:40,height:40})};
const context=vm.createContext({Math,requestAnimationFrame:f=>callbacks.push(f),prefersReducedMotion:()=>false,hsScreenEl:{classList:{contains:()=>true}},document:{body:{appendChild(){}},createElement:()=>({style:{},animate:(frames,options)=>{animations.push({frames,options});return {};}})},hsClink(){},playSound(){}});
vm.runInContext(source.slice(start,end),context);context.hsFly(card,pot,2);assert.equal(animations.length,0);
callbacks.shift()();targetTop=200;callbacks.shift()();
assert.equal(animations.length,2);
for(const a of animations){const match=a.frames[2].transform.match(/translate\(([-\d.]+)px,([-\d.]+)px\)/);assert(Math.abs(Number(match[1])-120)<=4);assert(Math.abs(Number(match[2])-150)<=4,'Target must follow settled pot artwork');}
assert(!source.includes('hsFmt(shown[id] ?? 0) + " &#128176;"'));
console.log('PASS: guide directions for padded/sideways artwork; chip flights wait for settled layout and land on pot artwork; active table uses chips.');
