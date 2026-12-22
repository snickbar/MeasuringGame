// Generated from the game reveal engine; do not edit.
const PLAYBACK_TIME_SCALE = 1.2;
const BIG_S = 1.1;         // seconds for an object that already stands upright (a door, a tower) to hop in
const BIG_WALK = 1.3;      // seconds the big object spends walking, driving or gliding in
const BIG_LEAN = 0.9;      // seconds it takes to lean back upright
const BIG_HOLD = 0.3;      // pause on the upright big object before the camera moves
const SM_WALK = 0.9;       // the same two steps for the first small object
const SM_LEAN = 0.7;
const HOP_S = 0.95;        // seconds one object spends hopping in
const ZOOM_S = 2.4;        // seconds for the final zoom out
const HOLD_S = 0.35;       // pause on the finished stack before zooming out
const FAST_TICK_MIN = 50;   // fast ticking only for answers over this many copies
const FAST_TICK_AT = 0.25;  // ...and only once this share of the stack-up has gone by
const GROUND_N = 4;        // the first few objects after the first come in along the ground, then jump up onto the stack
const FIRST_ENTRY = 1.6;   // seconds for an upright first object to travel in with its own style
// Extra seconds the second to fourth objects spend travelling along the ground before they jump up.
const approachOf = (i) => (i >= 1 && i < GROUND_N ? 0.65 - 0.12 * (i - 1) : 0);
const K_MAX = 18;          // objects that hop in one by one before the stack starts to stream
const PEAK_RATE = 1500;    // fastest the stream normally goes, in objects per second
const CLOSE_HOLD = 0.3;     // seconds the camera stays close after the first small object lands
const CLOSE_EASE = 0.9;     // seconds it then takes to ease back to the climbing zoom
const STACK_BEND_S = 2.4;   // seconds a finished tall stack bends and settles
const STACK_BEND_W = 2 * Math.PI * 1.25;   // its swing (radians a second)
const STACK_BEND_DAMP = 1.9;   // how fast the swing dies out
const STACK_BEND_LAG = 1.1;    // how far the top trails the middle (radians)

function timelineFor(R, bigLean, smLean, styledFirst = false, cameraLed = false) {
    const starts = [];
    const tLeanStart = bigLean ? BIG_WALK : BIG_S;
    const tLeanEnd = bigLean ? BIG_WALK + BIG_LEAN : BIG_S;
    const tZ0 = tLeanEnd + BIG_HOLD;
    const tZ1 = tZ0 + (cameraLed ? 1.15 : 0.75);
    // A large comparison's overview can make a single small object sub-pixel-sized.
    // Finish the preview camera move before any small objects start entering.
    let tt = cameraLed ? tZ1 + .06 : tZ1 - .1;
    const whole = Math.floor(R + 1e-9);
    const nHop = Math.min(K_MAX, whole);
    const durs = [];
    let gapLast = 0.07;
    for (let i = 0; i < nHop; i++) {
      starts.push(tt);
      if (i === 0 && smLean) {
        // The first object comes in like the big one: walks in, then leans up.
        durs.push(SM_WALK + SM_LEAN);
        tt += SM_WALK + SM_LEAN - 0.3;
        continue;
      }
      const prevLand = i > 0 ? starts[i - 1] + durs[i - 1] : 0;
      let dur = i === 0 && styledFirst ? FIRST_ENTRY : Math.max(0.45, HOP_S * Math.pow(0.93, i)) + approachOf(i);
      dur = Math.max(dur, prevLand + 0.05 - tt);   // objects always land in order
      durs.push(dur);
      gapLast = Math.max(0.07, 0.36 * Math.pow(0.86, i));
      // While the first few come along the ground the next one waits until this one starts to jump.
      tt += i < GROUND_N ? (i === 0 ? dur * 0.8 : approachOf(i) * 0.85 + 0.12) : gapLast;
    }
    const lastLand = starts[nHop - 1] + durs[nHop - 1];

    let kk = 0, streamCap = 1;
    const G_TABLE = [0, 1];
    // The stream starts the moment the last hop lands, at the pace the landings had reached.
    const tB0 = lastLand;
    const M = Math.max(0, R - nHop);
    const rate0 = 1 / gapLast;
    let TB = Math.min(10, 2 + 1.6 * Math.log10(Math.max(1, R / nHop)));
    // The stream's pace: starts at the pace of the hops, speeds up smoothly (capped), then
    // eases off to a stop over the last quarter so the camera never halts or lurches.
    const FADE_AT = 0.75;
    const fadeW = (x) => (x <= FADE_AT ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (x - FADE_AT) / (1 - FADE_AT)));
    const STEPS = 400;
    const integral = (k, cap) => {
      let sum = 0;
      for (let i = 0; i < STEPS; i++) {
        const x = (i + 0.5) / STEPS;
        sum += Math.min(Math.exp(k * x), cap) * fadeW(x);
      }
      return sum / STEPS;
    };
    const I0 = integral(0, 1);
    if (M > 0 && M / (TB * rate0) > I0) {
      const need = M / (TB * rate0);
      const cap = Math.max(PEAK_RATE / rate0, need * 1.6);
      let lo = 0, hi = 40;
      for (let it = 0; it < 60; it++) {
        const mid = (lo + hi) / 2;
        if (integral(mid, cap) < need) lo = mid; else hi = mid;
      }
      kk = (lo + hi) / 2;
      streamCap = cap;
    } else {
      TB = Math.max(0.3, M / (rate0 * I0));
    }
    // Running total of the pace, as a table to read the count from.
    G_TABLE.length = 0;
    let acc = 0;
    G_TABLE.push(0);
    for (let i = 0; i < STEPS; i++) {
      const x = (i + 0.5) / STEPS;
      acc += Math.min(Math.exp(kk * x), streamCap) * fadeW(x);
      G_TABLE.push(acc);
    }
    for (let i = 0; i <= STEPS; i++) G_TABLE[i] /= acc;
    const tB1 = tB0 + TB;
    const tHoldEnd = tB1 + HOLD_S;
    const tEnd = tHoldEnd + ZOOM_S;

  return { starts, durs, nHop, gapLast, tLeanStart, tLeanEnd, tZ0, tZ1, tB0, tB1, tHoldEnd, tEnd, TB, M, G_TABLE };
}

export const animationMs=(a,b)=>Math.ceil(timelineFor(b.mm/a.mm,b.timing.leanR,a.timing.leanL,a.timing.styled).tEnd*PLAYBACK_TIME_SCALE*1000);
