// The Team vs Team pairs use whole, registered drawings. Their extra cels
// change only the eyes, so their heads, hugs and planted paws stay intact.
const actions = {
  highfive: [[0,95],[20,72],[21,54],[4,235],[21,54],[20,72],[12,66]],
  pat: [[0,100],[26,76],[27,68],[7,650],[27,74],[26,78],[12,65]],
  comfort: [[0,120],[34,125],[35,85]],
  hug: [[0,130],[16,85],[17,68],[2,800],[17,68],[16,85],[12,70]],
  cheer: [[0,120],[18,78],[19,62,-2],[3,118,-4],[19,56,-1],[18,83],[16,75],[17,70],[2,835],[17,66],[16,78],[12,72]],
};
const restFrame = 36, firstBlink = 37, secondBlink = 38, comfortBlink = 39;
const actionFor = (mood, variant) => {
  if (mood === 'idle') return null;
  if (mood === 'lose') return 'comfort';
  if (mood === 'soso') return 'pat';
  return variant === 'podium' ? 'cheer' : variant === 'summary' ? 'hug' : 'highfive';
};
const stillFrames = { highfive:4, pat:7, comfort:11, hug:2, cheer:2 };
const blinkAt = (age, start, period, length) => age >= start && (age - start) % period < length;

export function teamPairPose(id, mood, age, still = false, variant = '', waitingAge = 0) {
  if(variant==='lock-in' && !still && age>=0){
    if(age<1110){
      const frame=age<220?0:age<315?20:age<395?21:age<755?4:age<845?21:age<925?20:age<1015?12:0;
      return {frame,lift:0};
    }
    age-=1110;
  }
  const action = actionFor(mood, variant);
  if (still) return { frame:stillFrames[action] ?? restFrame, lift:0 };
  const dog = id === 'dogs';
  let elapsed = age;
  if (action && elapsed >= 0) {
    for (const [frame, duration, lift = 0] of actions[action]) {
      if (elapsed < duration) return { frame:frame === 0 ? restFrame : frame, lift };
      elapsed -= duration;
    }
    if (action === 'comfort') {
      const blink = blinkAt(elapsed, dog ? 550 : 430, dog ? 2900 : 3100, 180);
      return { frame:blink ? comfortBlink : 11, lift:0 };
    }
  }
  const wait = age < 0 ? waitingAge : elapsed;
  if (blinkAt(wait, dog ? 650 : 940, dog ? 2970 : 3210, 130)) return { frame:firstBlink, lift:0 };
  if (blinkAt(wait, dog ? 1550 : 1810, dog ? 3410 : 3720, 130)) return { frame:secondBlink, lift:0 };
  return { frame:restFrame, lift:0 };
}
