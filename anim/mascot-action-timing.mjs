import {mascotNoise} from './mascot-natural-timing.mjs';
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
  if (selected <= 2) return ANT_DRAWN_WIN;
  if (selected <= 4) return ANT_DRAWN_CLOSE;
  return ANT_DRAWN_MISS;
}

export const ANT_MARCH_MS = 760;
const ANT_CLOSE_BRIDGE = 51, ANT_MISS_BRIDGE = 52, ANT_TAKEOFF = 53, ANT_DESCENT = 54;
const ANT_WAIT = 55, ANT_NOTICE = 56, ANT_PEEK = 57, ANT_RETURN = 58, ANT_IDLE_BLINK = 59, ANT_RELAX = 60;
const ANT_FLAG_DIP = 61, ANT_FLAG_LIFT = 62, ANT_FLAG_PEAK = 63, ANT_FLAG_EASE = 64;
const ANT_DRAWN_IDLE = [
  [ANT_WAIT,580],[ANT_NOTICE,130],[ANT_PEEK,435],[ANT_NOTICE,120],[ANT_RETURN,125],
  [ANT_RELAX,500],[ANT_IDLE_BLINK,130],[ANT_RELAX,295],[ANT_WAIT,520],
];
const ANT_DRAWN_WIN = [[11,95],[37,105],[ANT_TAKEOFF,80],[38,135],[ANT_DESCENT,80],[39,130],[40,345]];
const ANT_DRAWN_REST = [
  [40,530],[ANT_FLAG_DIP,125],[ANT_FLAG_LIFT,95],[ANT_FLAG_PEAK,210],[ANT_FLAG_EASE,135],
  [40,1095],[ANT_FLAG_DIP,110],[ANT_FLAG_LIFT,90],[ANT_FLAG_PEAK,170],[ANT_FLAG_EASE,135],[40,580],
];
const ANT_DRAWN_CLOSE = [[44,160],[ANT_CLOSE_BRIDGE,90],[43,350],[ANT_CLOSE_BRIDGE,90],[44,170]];
const ANT_DRAWN_MISS = [[48,180],[ANT_MISS_BRIDGE,95],[47,370],[ANT_MISS_BRIDGE,100],[48,145]];
const ANT_CLOSE_IDLE = [[44,450],[45,135],[44,620],[46,270],[44,1020]];
const ANT_MISS_IDLE = [[48,620],[49,150],[48,660],[50,280],[48,980]];
const span = steps => steps.reduce((time,[,ms])=>time+ms,0);
// Two running steps, a planted salute, then the existing waiting loop.
const lockInAnt = [[32,60],[33,60],[32,60],[33,64],[32,66],[33,63],[32,50],[0,92],
  [61,122],[62,138],[63,190],[64,135],[63,95],[62,105],[60,110],[55,90]];
export function antFrame(selected, mood, age, still = false, key = '', variant = '') {
  if (variant==='lock-in' && mood==='idle' && !still && age>=0) {
    if (age<1500) return timelineFrame(lockInAnt,age);
    age-=1500;
  }
  const close = mood === 'soso' || variant === 'near';
  if (still) return mood==='idle'?ANT_WAIT:close?44:mood==='win'?40:48;
  if (age < 0) return mood==='idle'?ANT_WAIT:0;
  if (variant === 'podium') {
    if (age < ANT_MARCH_MS) return timelineFrame([[32,190],[0,115],[33,210],[0,Infinity]],age);
    age -= ANT_MARCH_MS;
  }
  if (mood === 'idle') return timelineFrame(ANT_DRAWN_IDLE,age%(span(ANT_DRAWN_IDLE)+mascotNoise(key+'ant-idle')*410));
  if (mood === 'win' && !close) {
    const restAt = span(ANT_DRAWN_WIN);
    if(age<restAt) return timelineFrame(ANT_DRAWN_WIN,age);
    return timelineFrame(ANT_DRAWN_REST,(age-restAt)%span(ANT_DRAWN_REST));
  }
  const steps = close ? ANT_DRAWN_CLOSE : ANT_DRAWN_MISS;
  const rest = close ? ANT_CLOSE_IDLE : ANT_MISS_IDLE;
  const elapsed = age-span(steps);
  return elapsed<0?timelineFrame(steps,age):timelineFrame(rest,elapsed%span(rest));
}

// Finish the movement in its own expression before moving into the next one.
export function antReturn(frame) {
  if(frame>=ANT_FLAG_DIP)return frame===ANT_FLAG_EASE?[frame,40]:[frame,ANT_FLAG_EASE,40];
  if(frame===ANT_PEEK)return [frame,ANT_NOTICE,ANT_WAIT];
  if(frame>ANT_WAIT)return [frame,ANT_WAIT];
  if(frame===ANT_TAKEOFF||frame===38)return [frame,ANT_DESCENT,39,40];
  if(frame===ANT_DESCENT)return [frame,39,40];
  if(frame===39)return [frame,40];
  if(frame===43)return [frame,ANT_CLOSE_BRIDGE,44];
  if(frame===47)return [frame,ANT_MISS_BRIDGE,48];
  if(frame>=45&&frame<=46||frame===ANT_CLOSE_BRIDGE)return [frame,44];
  if(frame>=49&&frame<=50||frame===ANT_MISS_BRIDGE)return [frame,48];
  return [];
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
