// Rapid Fire: a solo run of rapid tap questions. One life, a wrong answer or a timeout ends the run, and the mode
// moves on by itself (no Next button). Decisions live in docs/new-game-ideas.md.
//
// This file holds the rules only (no screen), so they can be tested without a browser.
//  - Every question type is in the mix from round 1, drawn at random.
//  - A question is { type, text, objects:[left,right] (display order), answers:[{label}], correct:index, ... }.
//  - A tap is the answer: there is no Lock it in. choice === null means the timer ran out.
import { pickBiggerPair } from './which-bigger.mjs';

export const RF_START_SECONDS = 10;   // the most time any question gets
export const RF_HOLD_RIGHT_MS = 1500; // how long the answer picture stays after a right answer
export const RF_HOLD_WRONG_MS = 2500; // after a wrong answer or a timeout, so the right answer registers
export const RF_LIGHT_MS = 350;       // the tapped answer stays lit this long before the reveal picture replaces the boxes
export const RF_WIPE_MS = 400;        // the reveal picture wipes in from the bottom to the top

// Seconds for a question. The ramp comes later; for now every question gets the full time.
export const rfSeconds = (round) => RF_START_SECONDS;

export const rfNewRun = () => ({ round: 1, passed: 0, used: new Set(), recentTypes: [], q: null, picked: null, ok: null, over: false });

// ---- question types ----
// Each builder returns a question, or null if it cannot build one (the caller then tries another type).
const TYPES = {
  bigger({ objects, run, rng }) {
    const p = pickBiggerPair({ objects, round: run.round, used: run.used, rng });
    return {
      type: 'bigger', text: 'Which is bigger?', objects: [p.left, p.right],
      answers: [{ label: p.left.name }, { label: p.right.name }], correct: p.left === p.bigger ? 0 : 1,
      ratio: p.ratio, kind: p.kind, used: [p.left.id, p.right.id],
    };
  },
};
export const RF_TYPE_NAMES = Object.keys(TYPES);

// The type for the next question: random, but never the same type three times in a row when another exists.
export function rfPickType(run, rng = Math.random, names = RF_TYPE_NAMES) {
  const last = run.recentTypes.slice(-2);
  const blocked = last.length === 2 && last[0] === last[1] ? last[0] : null;
  const pool = names.filter(n => n !== blocked);
  const list = pool.length ? pool : names;
  return list[Math.floor(rng() * list.length)];
}

export function rfMakeQuestion({ objects, run, rng = Math.random, names = RF_TYPE_NAMES }) {
  const tried = new Set();
  while (tried.size < names.length) {
    const type = rfPickType(run, rng, names.filter(n => !tried.has(n)));
    tried.add(type);
    const q = TYPES[type]({ objects, run, rng });
    if (q) {
      run.recentTypes.push(type);
      (q.used || []).forEach(id => run.used.add(id));
      run.q = q; run.picked = null; run.ok = null;
      return q;
    }
  }
  throw Error('Rapid Fire could not build a question');
}

// choice: the index tapped, or null when the timer ran out. Returns { ok, timedOut } and moves the run on.
export function rfJudge(run, choice) {
  const timedOut = choice === null || choice === undefined;
  const ok = !timedOut && choice === run.q.correct;
  run.picked = timedOut ? null : choice; run.ok = ok;
  if (ok) { run.passed++; run.round++; } else run.over = true;
  return { ok, timedOut };
}

export const rfHoldMs = (ok) => (ok ? RF_HOLD_RIGHT_MS : RF_HOLD_WRONG_MS);

// How tall each object's picture is in the reveal, in % of the picture area, to scale but never vanishing:
// the smaller object keeps at least 14% so it can still be seen next to a much bigger one.
export function rfRevealHeights(q) {
  if (q.type !== 'bigger') return q.objects.map(() => 100);
  const small = Math.max(14, Math.min(88, 100 / Math.pow(q.ratio, 0.45)));
  return q.objects.map((_, i) => (i === q.correct ? 100 : Math.round(small)));
}

// Timer helpers: whole seconds left (rounded up, so the circle shows 10 until a full second has passed).
export const rfSecondsLeft = (msLeft) => Math.max(0, Math.ceil(msLeft / 1000));
// The tick gets faster in the last 3 seconds.
export const rfTickKind = (secondsLeft) => (secondsLeft <= 3 ? 'fast' : 'normal');
