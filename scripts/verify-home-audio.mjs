import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { HOME_MOTION } from '../anim/home-motion.mjs';
const source=fs.readFileSync(new URL('../anim/home-scene.mjs',import.meta.url),'utf8');
const sound=source.slice(source.indexOf('const PLUCK ='),source.indexOf('export const homeSceneHasArt'));   // the scene voices and the tap function
const stop=source.slice(source.indexOf('function stopHomeSound()'),source.indexOf('\ndocument.addEventListener("visibilitychange"'));
const events=[],settings=new Map(),contexts=[];
const param=()=>({setValueAtTime:v=>events.push(['value',v]),exponentialRampToValueAtTime:v=>events.push(['ramp',v])});
class AudioContext {
 constructor(){this.state='running';this.currentTime=0;this.destination={};contexts.push(this);}
 resume(){events.push(['resume']);this.state='running';return Promise.resolve();}
 createGain(){return {gain:param(),connect(){}};}
 createOscillator(){const node={frequency:param(),connect(){},start(){events.push(['start',node.type]);},stop(){events.push(['stop']);}};return node;}
}
class Audio{constructor(src){this.src=src;}cloneNode(){return new Audio(this.src);}addEventListener(){}play(){events.push(['start','file',this.src]);return Promise.resolve();}pause(){events.push(['stop']);}}
const ctx=vm.createContext({Audio,homeSfxUrl:path=>path,window:{AudioContext},localStorage:{getItem:key=>settings.get(key)??null},navigator:{vibrate(){}}});
vm.runInContext('let actx=null;const tapSounds=new Set();'+sound+stop+';globalThis.play=boing;globalThis.stop=stopHomeSound;',ctx);
const own=(source.match(/\n  (?:"[\w-]+"|\w+): \["(?:sine|triangle|square|sawtooth)"/g)||[]).map(m=>m.match(/(?:"([\w-]+)"|(\w+)):/)).map(m=>m[1]||m[2]);
const indexHtml=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),shipped=[...indexHtml.matchAll(/\{ id: "([\w-]+)", file: "home-/g)].map(m=>m[1]);
assert(shipped.length>=25,'found the Home screen list');
const ownKeyed=[...source.matchAll(/"([\w-]+):\d": /g)].map(m=>m[1]);   // a scene whose main character or prop has its own (file or oscillator) voice
for(const scene of new Set([...Object.keys(HOME_MOTION),...shipped]))assert(own.includes(scene)||ownKeyed.includes(scene),'Every Home scene has its own tap voice: '+scene);
for(const scene of Object.keys(HOME_MOTION))for(const role of [0,1]){
 events.length=0;ctx.play(scene,role);
 assert.equal(events.filter(e=>e[0]==='start').length,1,scene+' '+role+' schedules one sound');
 assert(events.filter(e=>['value','ramp'].includes(e[0])&&e[1]>1).every(e=>e[1]>=300),'Phone-range pitches: '+scene);
 ctx.stop();
}
// The hand-built rooms: every tappable character has its own voice (or is the room's main character, which uses the room's voice), and each makes one sound.
const MAIN={'cat-room':'luna',jungle:'monkey',wild:'elephant','birds-bugs':'frog'};
const keyed=[...source.matchAll(/"([\w-]+):([\w-]+)": /g)].map(m=>m[1]+':'+m[2]);
for(const [room,pattern] of [['cat-room',/tap\('(\w+)'/g],['jungle',/hit\('(\w+)'/g],['gadgets',/hit\('([\w-]+)'/g],['retro',/hit\('([\w-]+)'/g],['wild',/hit\('([\w-]+)'/g],['birds-bugs',/hit\('([\w-]+)'/g],['bedroom',/hit\('([\w-]+)'/g]]){
 const file=fs.readFileSync(new URL('../anim/home-'+room+'.mjs',import.meta.url),'utf8'),characters=new Set([...file.matchAll(pattern)].map(m=>m[1]));
 assert(characters.size>=2,'found the tappable characters in '+room);
 for(const c of characters){
  assert(c===MAIN[room]||keyed.includes(room+':'+c),'Every tappable character has its own tap voice: '+room+' '+c);
  events.length=0;ctx.play(room,c);assert.equal(events.filter(e=>e[0]==='start').length,1,room+' '+c+' makes one sound');ctx.stop();
 }
}
// Voices made as small sound files: the file exists, one tap plays it once, and leaving the screen stops it.
const fileRefs=[...source.matchAll(/\["(sfx\/home\/[\w-]+\.flac)", \.\d+\]/g)].map(m=>m[1]);
assert(fileRefs.length>=15,'found the Home sound files');
for(const file of fileRefs)assert(fs.existsSync(new URL('../'+file,import.meta.url)),'Home sound file exists: '+file);
for(const [scene,role] of [['cat-room','luna'],['corgi',0],['corgi','park-dog'],['house',0],['gadgets','saw'],['dragon',1],['bedroom','fire'],['space',0],['jungle','monkey'],['wild','elephant'],['birds-bugs','frog'],['cat-room','parrot'],['cat-room','hamster'],['penguin',0],['dragon',0],['holiday-mix',0]]){
 events.length=0;ctx.play(scene,role);assert.deepEqual(events.filter(e=>e[0]==='start').map(e=>e[1]),['file'],scene+' '+role+' plays its sound file once');
 ctx.stop();assert(events.some(e=>e[0]==='stop'),scene+' '+role+' stops when leaving');
}
events.length=0;ctx.play('space','space-ufo');assert.equal(events.filter(e=>e[0]==='start'&&e[1]==='file').length,0,'Other Space taps do not use the creature call');
events.length=0;ctx.play('corgi','park-frisbee');assert.equal(events.filter(e=>e[0]==='start'&&e[1]==='file').length,0,'Other Dog Park taps do not bark');ctx.stop();
for(const state of ['suspended','interrupted']){contexts.at(-1).state=state;events.length=0;ctx.play('wheels',1);assert(events.some(e=>e[0]==='resume'));ctx.stop();}
contexts.at(-1).state='closed';const before=contexts.length;ctx.play('wheels',0);assert.equal(contexts.length,before+1,'Closed audio context is replaced');ctx.stop();
for(const [key,value]of [['mg_soundEnabled','false']]){settings.set(key,value);events.length=0;ctx.play('dragon',1);assert(!events.some(e=>e[0]==='start'),'Mute remains silent');settings.delete(key);}
events.length=0;ctx.play('wheels',0);ctx.play('dragon',1);const scheduled=events.filter(e=>e[0]==='stop').length;ctx.stop();assert.equal(events.filter(e=>e[0]==='stop').length,scheduled+2,'Navigation cancels all active taps');
console.log('PASS: 36 Home tap cues, phone-range pitches, mute/volume, suspended/interrupted/closed context recovery and active-source cancellation.');
