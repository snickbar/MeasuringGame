import {mascotNoise} from './mascot-natural-timing.mjs';
import {ANT_VICTORY_FLUTTER, antFlagWave, antIdleBeat} from './ant-flag-idle.mjs';
// Timelines describe drawn actions, never scale or distort the character.
export function timelineFrame(steps, age) {
  let elapsed = 0;
  for (const [frame, duration] of steps) {
    elapsed += duration;
    if (age < elapsed) return frame;
  }
  return steps.at(-1)[0];
}

export function antAction(selected) {
  if (selected <= 2) {
    return ANT_DRAWN_WIN;
  }
  const bridges = Array.from({length: 4}, (_, i) => 7 + (selected - 1) * 4 + i);
  return [[0, 240], ...bridges.map(f => [f, 65]), [selected, 650],
    ...bridges.slice().reverse().map(f => [f, 65]), [0, 1500]];
}

export const ANT_MARCH_MS = 760;
export const ANT_DRAWN_FIRST = 37;
export const ANT_DRAWN_COUNT = 5;
const ANT_DRAWN_WIN = [[0,105],[11,75],[37,150],[38,162],[39,145],[40,460],[41,155]];
const ANT_DRAWN_REST = [[40,520],[ANT_VICTORY_FLUTTER,930],[40,480],[41,155],[40,1050]];
const span = steps => steps.reduce((time,[,ms])=>time+ms,0);
export function antBeat(selected, mood, age, still = false, key = '', variant = '') {
  const pose = frame => ({frame, flutter: 0});
  if (still) return pose(mood === 'idle' ? 0 : mood === 'win' ? variant==='near'?1:40 : selected);
  if (age < 0) return pose(0);
  if (variant === 'podium') {
    if (age < ANT_MARCH_MS) return pose(timelineFrame([[32,190],[0,115],[33,210],[0,Infinity]],age));
    age -= ANT_MARCH_MS;
  }
  if (mood === 'idle') return antIdleBeat(age,key);
  if (mood === 'win' && variant === 'near') return pose(timelineFrame([[0,150],[7,85],[8,85],[9,95],[10,95],[1,230],[9,100],[8,100],[7,100],[0,Infinity]],age));
  if (mood === 'win') {
    const restAt = span(ANT_DRAWN_WIN);
    if(age<restAt) return pose(timelineFrame(antAction(selected),age));
    const restAge=(age-restAt)%span(ANT_DRAWN_REST);
    const frame=timelineFrame(ANT_DRAWN_REST,restAge);
    return frame===ANT_VICTORY_FLUTTER?{frame,flutter:antFlagWave((restAge-520)/930)}:pose(frame);
  }
  const steps = antAction(selected);
  return pose(timelineFrame(steps, age % steps.reduce((n, [, ms]) => n + ms, 0)));
}
export function antFrame(...args) { return antBeat(...args).frame; }

// Recover along the current gesture before starting a new emotional response.
export function antReturn(frame) {
  if ((frame>=ANT_DRAWN_FIRST&&frame<ANT_DRAWN_FIRST+ANT_DRAWN_COUNT)||frame===ANT_VICTORY_FLUTTER) return [frame,10,8,0];
  if (frame <= 0 || frame >= 31) return [];
  if (frame === 2 || frame === 14) return [frame,10,9,8,7,0];
  if (frame === 13) return [13,9,8,7,0];
  if (frame < 7) return Array.from({length: 4}, (_, i) => 10 + (frame - 1) * 4 - i).concat(0);
  const first = 7 + Math.floor((frame - 7) / 4) * 4;
  return Array.from({length: frame - first + 1}, (_, i) => frame - i).concat(0);
}

// Existing cats, dogs and rooster art already includes takeoff and landing
// drawings. Airborne drawings get a brief apex, rather than a 1.3-second freeze.
export function familiarActionFrame(id, spec, selected, mood, age,key='') {
  if (!['cats', 'dogs', 'rooster', 'pig'].includes(id)) return null;
  if (age < 0) return spec.idle[0];
  const rest = spec.idle[0], a = spec.count + selected * 2, b = a + 1;
  if (id === 'pig' && selected === 3) {
    // A single forward toss ends empty-handed. Chips never rewind into his hand.
    return timelineFrame([[rest, 240], ...Array.from({length: 8}, (_, i) => [18 + i, i === 7 ? Infinity : 95])], age);
  }
  if(id==='pig')return mood==='idle'?timelineFrame([[rest,350],[a,90],[b,90],[selected,650],[b,90],[a,90],[rest,1700]],age%3060):timelineFrame([[rest,350],[a,90],[b,90],[selected,Infinity]],age);
  // These are complete disappointed gestures, not idle loops. Replaying a
  // connecting drawing after settling makes the feather rise again or the
  // covered face twitch. Keep that pose; the local idle renderer adds sighs,
  // head/ear/tail motion and blinking without replaying transition drawings.
  if(mood==='lose'){
    const start=240+mascotNoise(id+key+'sad-start')*350;
    if(id==='rooster'){
      const route=selected===9?[27,28,29,30,9]:selected===10?[25,26,32,10]:[27,28,8];
      return timelineFrame([[rest,start],...route.map((f,i)=>[f,i===route.length-1?Infinity:140])],age);
    }
    return timelineFrame([[rest,start],[a,110],[b,110],[selected,Infinity]],age);
  }
  const period=4400+mascotNoise(id+key+'period')*1700,cycle=Math.floor(age/period),t=age%period;
  const random=part=>mascotNoise(`${id}:${key}:${mood}:${cycle}:${part}`),pace=65+random('pace')*25;
  const airborne = (['cats', 'dogs'].includes(id) && selected === 3) || (id === 'rooster' && selected === 4);
  const hold=airborne?110:mood==='idle'?250+random('hold')*220:450+random('hold')*400;
  const steps=[[rest,(mood==='idle'?1000:240)+random('start')*500],[a,pace],[b,pace],[selected,mood==='lose'?Infinity:hold],
    [b,pace],[a,pace],[rest,Infinity]];
  return timelineFrame(steps,t);
}

export function familiarReturn(id,spec,frame){
 if(!['cats','dogs','rooster'].includes(id)||frame===spec.idle[0]||frame<0)return [];
 if(id==='rooster'){
  const lossReturn={8:[28,27,0],9:[9,8,28,27,0],10:[32,26,25,0],27:[27,0],28:[28,27,0],29:[29,30,9,8,28,27,0],30:[30,9,8,28,27,0],31:[32,26,25,0],32:[32,26,25,0]};
  if(lossReturn[frame])return lossReturn[frame];
 }
 if(frame<spec.count)return [spec.count+frame*2+1,spec.count+frame*2,spec.idle[0]];
 const first=spec.count+Math.floor((frame-spec.count)/2)*2;
 return frame===first?[first,spec.idle[0]]:[frame,first,spec.idle[0]];
}
