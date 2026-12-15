import assert from 'node:assert/strict';
import { MASCOT_POSES, mascotFrame, pickMascotReaction, mascotMarkup } from '../anim/mascot-poses.mjs';
import {worldsFoxArt, worldsFoxFrame} from '../anim/worlds-fox-reactions.mjs';

// The action-specific v4 timelines have separate behavioral tests.
const ids=['squirrel','raccoon','worlds'];
for(const id of ids)for(const mood of ['idle','win','soso','lose']) {
  const spec=MASCOT_POSES[id],key=`verify:${id}:${mood}`;
  const selected=pickMascotReaction(id,mood,key,()=>.4),rest=spec.idle[0];
  const first=spec.count+selected*2,second=first+1;
  if(id==='worlds'&&selected===5){ // his balloon never deflates: a lost round shows the worried face (frame 16) and returns to rest
    assert.deepEqual([0,680,800,950,2240,2360,2800].map(t=>mascotFrame(id,mood,t,key)),[rest,16,17,17,17,17,17],'worlds/lose sags halfway and stays there');
    assert.equal(mascotFrame(id,mood,850,key,true),17);
    continue;
  }
  for(let cycle=0;cycle<3;cycle++) {
    assert.deepEqual([0,680,800,950,2240,2360,2800].map(t=>mascotFrame(id,mood,t+cycle*3600,key)),[rest,first,second,selected,second,first,rest],`${id}/${mood} follows its selected gesture forward and back`);
  }
  assert.equal(mascotFrame(id,mood,-800,key),rest,'Delay holds resting pose');
  assert.equal(mascotFrame(id,mood,850,key,true),mood==='idle'?rest:selected,'Reduced motion remains still');
  const markup=mascotMarkup(id,mood,{key});
  assert(markup.includes(`${id}-motion.webp`));
  assert(markup.includes(`background-size:${spec.count*300}%`));
  assert.equal(pickMascotReaction(id,mood,key,()=>.99),selected,'Re-rendering cannot choose a new gesture');
}
assert(!mascotMarkup('survival','win').includes('survival-motion'));
assert(!mascotMarkup('bigger','win').includes('bigger-motion'));
const flight = 'fox-flight', finale = 'fox-finale';
const sample = (mood, variant, start, end) => new Set(Array.from(
  {length:(end-start)/20}, (_,i) => worldsFoxFrame(mood,start+i*20,'sample',false,variant)
));
for (const [mood, settlingFrames, staticFrame] of [['win',[5,14],5],['soso',[0,1],9],['lose',[12,13],12]]) {
  assert.deepEqual([...sample(mood,flight,3000,12000)].sort((a,b)=>a-b),settlingFrames);
  assert.equal(mascotFrame('worlds',mood,0,'sample',true,flight),staticFrame);
  assert(mascotMarkup('worlds',mood,{delay:2300,variant:flight}).includes('worlds-fox-flight.webp'));
}
for (const [mood, settlingFrames] of [['win',[1,2]],['lose',[3,4,5]]]) {
  assert.deepEqual([...sample(mood,finale,2500,12000)].sort(),settlingFrames);
  assert(worldsFoxArt(0,finale).src.endsWith('worlds-fox-finale.webp'));
}
console.log('Mascot timing, stable choices, and the new Worlds flight and finale reactions verified.');
