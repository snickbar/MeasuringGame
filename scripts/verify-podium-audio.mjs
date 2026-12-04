import assert from 'node:assert/strict';
import fs from 'node:fs';
import {attachPodiumAudio,podiumSoundPlan} from '../anim/podium-audio.mjs';
function fixture(winner=false){
  const calls=[],events={},queue=new Map();let serial=0,active=true;
  const animation={currentTime:0,playState:'running',effect:{getTiming:()=>({delay:400,duration:winner?1150:1500})},addEventListener:(name,fn)=>events[name]=fn};
  const raf=fn=>{queue.set(++serial,fn);return serial;},caf=id=>queue.delete(id);
  const stop=attachPodiumAudio(animation,{winner,play:(...args)=>calls.push(args),active:()=>active,raf,caf});
  const step=age=>{animation.currentTime=age+400;const callbacks=[...queue.values()];queue.clear();callbacks.forEach(fn=>fn());};
  return {animation,calls,events,step,stop,deactivate:()=>active=false};
}
for(const winner of [false,true]){
 const f=fixture(winner),duration=winner?1150:1500;
 f.step(-10);assert.equal(f.calls.length,0,'Delay remains silent');
 for(const cue of podiumSoundPlan(winner)){f.step(cue.at*duration);f.step(cue.at*duration+10);}
 assert.deepEqual(f.calls.map(c=>c[0]),podiumSoundPlan(winner).map(c=>c.kind),'Each contact plays exactly once');
 f.step(duration+500);assert.equal(f.calls.length,podiumSoundPlan(winner).length);
}
for(const reason of ['skip','cancel','leave','pause','background-stall']){
 const f=fixture();
 if(reason==='skip')f.stop();
 if(reason==='cancel')f.events.cancel();
 if(reason==='leave')f.deactivate();
 if(reason==='pause')f.animation.playState='paused';
 if(reason==='background-stall'){f.step(2500);assert.equal(f.calls.length,0,'No backlog after throttling');continue;}
 f.step(1250);assert.equal(f.calls.length,0,reason+' stays silent');
}
const source=fs.readFileSync('index.html','utf8');
assert(source.includes('soundStops.forEach(stop=>stop())'));
assert(source.includes('play:audioLifecycle.guard((kind,gain)=>sfx(kind'));
assert(!source.includes("li.classList.add('pd-landed');playSound('podium-thud')"),'No duplicate winner impact');
for(const name of ['podium-enter','podium-land']){
 const bytes=fs.readFileSync('sfx/ui/'+name+'.wav');
 assert.equal(bytes.toString('ascii',0,4),'RIFF');assert(bytes.length<15000);
}
console.log('Podium sounds: animation contact timing, once-only cues, skip/cancel/navigation/pause/background silence and small WAV files passed.');
