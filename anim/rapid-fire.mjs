// Rapid Fire: a solo run of rapid tap questions. A miss (wrong answer or timeout) is allowed, but a 3rd miss inside the
// last 10 questions ends the run. The mode moves on by itself (no Next button). Decisions live in docs/new-game-ideas.md.
//
// This file holds the rules only (no screen), so they can be tested without a browser.
//  - Every question type is in the mix from round 1, drawn at random.
//  - A question is { type, text, objects:[left,right] (display order), answers:[{label}], correct:index, ... }.
//  - A tap is the answer: there is no Lock it in. choice === null means the timer ran out.
import { pickBiggerPair } from './which-bigger.mjs';
import { hsMakeOptions } from './high-stakes.mjs';

export const RF_START_SECONDS = 15;   // the most time any question gets (the first rounds)
export const RF_FLOOR_SECONDS = 6;    // the least time a question ever gets
export const RF_HOLD_RIGHT_MS = 3500; // how long the answer picture stays after a right answer
export const RF_HOLD_WRONG_MS = 5000; // after a wrong answer or a timeout, so the right answer registers
export const RF_LIGHT_MS = 350;       // the tapped answer stays lit this long before the reveal picture replaces the boxes
export const RF_WIPE_MS = 400;        // the reveal picture wipes in from the bottom to the top

// Seconds for a question: the full time for rounds 1 and 2, then one second less every two rounds, down to the floor (round 19 on).
export const rfSeconds = (round) => Math.max(RF_FLOOR_SECONDS, RF_START_SECONDS - Math.floor((Math.max(1, round) - 1) / 2));

// The run ends when more than RF_MAX_MISSES of the last RF_WINDOW questions were missed (2 misses in the last 10 is still alive).
export const RF_WINDOW = 10;
export const RF_MAX_MISSES = 2;

// round = the number of the question being asked (it counts every question, right or wrong, so the timer keeps shrinking);
// passed = questions answered right; history = one true/false per question answered, oldest first.
export const rfNewRun = () => ({ seq: [], round: 1, passed: 0, history: [], used: new Set(), recentTypes: [], q: null, picked: null, ok: null, over: false });

// The results the meter shows: the last RF_WINDOW answers, newest first (so a new answer enters on the left and the rest shift right).
export const rfRecent = (run) => run.history.slice(-RF_WINDOW).reverse();
export const rfMissesIn = (run) => run.history.slice(-RF_WINDOW).filter((r) => !r).length;
// How many more misses the run can take right now before it ends (0 = the next miss ends it).
export const rfMissesLeft = (run) => Math.max(0, RF_MAX_MISSES - rfMissesIn(run));
export const rfAsked = (run) => run.history.length;
export const rfRightIn = (run) => run.history.slice(-RF_WINDOW).filter((r) => r === true).length;

// ---- "how many" helpers (True/False now; Bluff, Ballpark, High Stakes and High/Low reuse them) ----
// A count as the game says it: under 10 keeps one decimal, 10 to 99 is a whole number, 100 and up keeps two significant figures.
export function rfNiceCount(n) {
  if (n < 10) return Math.round(n * 10) / 10;
  if (n < 100) return Math.round(n);
  const mag = Math.pow(10, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / mag) * mag;
}
export const rfFmtCount = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });

// Two different-size objects whose ratio (big / small) is inside [min, max]. Objects not used yet in the run come first.
export function rfPickCountPair({ objects, run, rng = Math.random, min = 2.5, max = 24 }) {
  for (const [lo, hi, avoidUsed] of [[min, max, true], [min, max, false], [1.5, max * 8, false]]) {
    for (let i = 0; i < 400; i++) {
      const a = objects[Math.floor(rng() * objects.length)], b = objects[Math.floor(rng() * objects.length)];
      if (!a || !b || a.id === b.id || a.mm === b.mm) continue;
      const [unit, target] = a.mm < b.mm ? [a, b] : [b, a], ratio = target.mm / unit.mm;
      if (ratio < lo || ratio > hi) continue;
      if (avoidUsed && (run.used.has(unit.id) || run.used.has(target.id))) continue;
      return { unit, target, ratio };
    }
  }
  return null;
}

// The words for a "how many" claim about a target measured in units. The game passes its own describe() (it knows each
// object's measurement: length, height, ...); this plain one is the fallback.
export const rfDescribeDefault = (unit, target) => ({
  noun: 'length', adjective: 'long', subject: 'a ' + target.name, unitPlural: unit.plural || unit.name + 's',
  unitNote: '', targetNote: '', dimension: 'length',
});

// What the question box shows: a tiny label (what is measured), the one big thing the player needs, and a tiny line under it.
//   kind 'claim': the claimed number.  'ask': a question mark (the player picks the number).  'rule': the rule to follow.  'word': a short word.
const rfLabel = (d) => `${d.noun} of ${d.subject}${d.targetNote}`;
const rfUnitLine = (d) => `${d.unitPlural}${d.unitNote} ${d.adjective}`;

// The question for a claim about how many small objects fit the big one: unit on the left, big on the right.
// How many choices the multiple-choice types (High Stakes, Ballpark, High or low) show: the run starts easy with 2 and works up to 4.
// [first round, choices]; change these numbers to retune. The other types keep their own fixed choices (True or false 2, Bluff 3, Which is bigger 2).
export const RF_CHOICE_STEPS = [[1, 2], [5, 3], [11, 4]];
export function rfChoicesFor(round) { let n = 2; for (const [from, c] of RF_CHOICE_STEPS) if ((round || 1) >= from) n = c; return n; }
// Keep n of `count` positions, always the right one, in their original order (so "smallest to largest" still reads left to right).
export function rfKeepIndexes(count, n, correct, rng) {
  const others = Array.from({ length: count }, (_, i) => i).filter(i => i !== correct);
  for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
  return [correct, ...others.slice(0, Math.max(1, Math.min(n, count)) - 1)].sort((a, b) => a - b);
}
function countQuestion(type, p, describeFn, real, shown, answers, correct) {
  const d = describeFn();
  return {
    type, objects: [p.unit, p.target], answers, correct,
    text: `The ${d.noun} of ${d.subject}${d.targetNote} is about ${rfFmtCount(shown)} ${d.unitPlural}${d.unitNote} ${d.adjective}.`,
    face: { kind: 'claim', label: rfLabel(d), big: rfFmtCount(shown), times: true, small: rfUnitLine(d) },
    ratio: p.ratio, real, shown, used: [p.unit.id, p.target.id],
  };
}

// ---- question types ----
// Each builder returns a question, or null if it cannot build one (the caller then tries another type).
const TYPES = {
  bigger({ objects, run, rng }) {
    const p = pickBiggerPair({ objects, round: run.round, used: run.used, rng });
    return {
      type: 'bigger', text: 'Which is bigger?', face: { kind: 'word', label: 'Which one is', big: 'BIGGER?', small: 'tap it' }, objects: [p.left, p.right],
      answers: [{ label: p.left.name }, { label: p.right.name }], correct: p.left === p.bigger ? 0 : 1,
      ratio: p.ratio, kind: p.kind, used: [p.left.id, p.right.id],
    };
  },
  // True/False: "The height of a giraffe is about 6 basketballs tall." Half the claims are true. A false claim is off by a
  // clear factor (never close enough to argue about), so the true value only needs rounding to the game's nice count.
  truefalse({ objects, run, rng, describe = rfDescribeDefault }) {
    const p = rfPickCountPair({ objects, run, rng });
    if (!p) return null;
    const real = rfNiceCount(p.ratio), truth = rng() < 0.5;
    let shown = real;
    if (!truth) {
      const f = 1.5 + rng() * 1.0;
      shown = rfNiceCount(p.ratio / f >= 1.2 && rng() < 0.5 ? p.ratio / f : p.ratio * f);
      if (Math.abs(shown / real - 1) < 0.2) shown = rfNiceCount(real * 2);
    }
    return countQuestion('truefalse', p, d => describe(p.unit, p.target), real, shown, [{ label: 'True' }, { label: 'False' }], truth ? 0 : 1, used => used);
  },
  // Bluff: the same kind of claim, but the player says whether it is Too Low, Correct or Too High (the same three options as the party mode).
  bluff({ objects, run, rng, describe = rfDescribeDefault }) {
    const p = rfPickCountPair({ objects, run, rng });
    if (!p) return null;
    const real = rfNiceCount(p.ratio), kind = ['low', 'correct', 'high'][Math.floor(rng() * 3)];
    let shown = real;
    if (kind === 'low') { shown = Math.max(1, rfNiceCount(p.ratio * (0.55 + rng() * 0.3))); if (shown > real * 0.88) shown = Math.max(1, rfNiceCount(real * 0.7)); }
    if (kind === 'high') { shown = rfNiceCount(p.ratio * (1.2 + rng() * 0.6)); if (shown < real * 1.12) shown = rfNiceCount(real * 1.5); }
    return countQuestion('bluff', p, d => describe(p.unit, p.target), real, shown, [{ label: 'Too Low' }, { label: 'Correct' }, { label: 'Too High' }], ['low', 'correct', 'high'].indexOf(kind));
  },
  // High Stakes: "How many pinecones tall is the height of a flamingo?" with 4 choices (1 real + 3 fakes, the game's own spacing rules).
  highstakes({ objects, run, rng, describe = rfDescribeDefault }) {
    for (let pairs = 0; pairs < 12; pairs++) {
      const p = rfPickCountPair({ objects, run, rng });
      if (!p) return null;
      const real = rfNiceCount(p.ratio);
      for (let tries = 0; tries < 20; tries++) {
        const { options, realIdx } = hsMakeOptions(p.ratio, rng);
        const all = options.map(rfNiceCount);
        if (new Set(all).size !== all.length || all[realIdx] !== real) continue;
        const keep = rfKeepIndexes(all.length, rfChoicesFor(run.round), realIdx, rng), values = keep.map(i => all[i]), correct = keep.indexOf(realIdx);
        const d = describe(p.unit, p.target);
        return {
          type: 'highstakes', objects: [p.unit, p.target], answers: values.map(v => ({ label: rfFmtCount(v) })), correct, values,
          text: `How many ${d.unitPlural}${d.unitNote} ${d.adjective} is the ${d.noun} of ${d.subject}${d.targetNote}?`,
          face: { kind: 'ask', label: rfLabel(d), big: '?', times: true, small: rfUnitLine(d) },
          ratio: p.ratio, real, used: [p.unit.id, p.target.id],
        };
      }
    }
    return null;
  },
  // Ballpark: tap the size bucket the real count falls in (1-9, 10-99, 100-999, 1,000+). Counts too close to a bucket edge are
  // never asked, so the right bucket is never a coin flip.
  ballpark({ objects, run, rng, describe = rfDescribeDefault }) {
    for (let tries = 0; tries < 40; tries++) {
      const p = rfPickCountPair({ objects, run, rng, min: 3, max: 9000 });
      if (!p) return null;
      if ([10, 100, 1000].some(b => p.ratio > b * 0.87 && p.ratio < b * 1.15)) continue;
      const real = rfNiceCount(p.ratio), d = describe(p.unit, p.target);
      const right = real < 10 ? 0 : real < 100 ? 1 : real < 1000 ? 2 : 3, keep = rfKeepIndexes(RF_BUCKETS.length, rfChoicesFor(run.round), right, rng);
      return {
        type: 'ballpark', objects: [p.unit, p.target], answers: keep.map(i => ({ label: RF_BUCKETS[i] })), correct: keep.indexOf(right),
        text: `About how many ${d.unitPlural}${d.unitNote} ${d.adjective} is the ${d.noun} of ${d.subject}${d.targetNote}?`,
        face: { kind: 'ask', label: rfLabel(d), big: '\u2248 ?', times: true, small: rfUnitLine(d) },
        ratio: p.ratio, real, used: [p.unit.id, p.target.id],
      };
    }
    return null;
  },
  // High/Low as a tap: "Go HIGH: the closest choice that is not under the answer" (or LOW: closest that is not over). Two to four choices (see rfChoicesFor),
  // some of them on the wrong side of the answer as bait, none equal to it, all at least 15% apart.
  highlow({ objects, run, rng, describe = rfDescribeDefault }) {
    const p = rfPickCountPair({ objects, run, rng });
    if (!p) return null;
    const real = rfNiceCount(p.ratio), high = rng() < 0.5, d = describe(p.unit, p.target);
    for (let tries = 0; tries < 60; tries++) {
      const n = rfChoicesFor(run.round), bad = 1 + Math.floor(rng() * (n - 1)), good = n - bad;   // bad: on the wrong side of the answer
      const offsets = (n) => {
        const out = [];
        for (let g = 0; out.length < n && g < 200; g++) {
          const o = 0.15 + rng() * 0.95;
          if (out.every(x => Math.abs(x - o) >= 0.15)) out.push(o);
        }
        return out.length === n ? out : null;
      };
      const wrongSide = offsets(bad), rightSide = offsets(good);
      if (!wrongSide || !rightSide) continue;
      const sign = high ? 1 : -1;   // the right side is above the answer for HIGH, below for LOW
      const values = [...rightSide.map(o => real * Math.exp(sign * o)), ...wrongSide.map(o => real * Math.exp(-sign * o))].map(rfNiceCount).sort((a, b) => a - b);
      if (values.some(v => v < 1) || new Set(values).size !== n || values.includes(real)) continue;
      const ok = values.filter(v => (high ? v > real : v < real));
      const best = high ? Math.min(...ok) : Math.max(...ok);
      return {
        type: 'highlow', label: high ? 'Go high' : 'Go low', direction: high ? 'high' : 'low', objects: [p.unit, p.target],
        answers: values.map(v => ({ label: rfFmtCount(v) })), correct: values.indexOf(best), values,
        text: `How many ${d.unitPlural}${d.unitNote} ${d.adjective} is the ${d.noun} of ${d.subject}${d.targetNote}? Tap the closest ${high ? 'that is not under' : 'that is not over'}.`,
        face: { kind: 'rule', label: rfLabel(d), big: high ? '\u25B2 HIGH' : '\u25BC LOW', small: `${rfUnitLine(d)} \u00B7 closest ${high ? 'not under' : 'not over'}` },
        note: `Closest ${high ? 'not under' : 'not over'}: ${rfFmtCount(best)}`, ratio: p.ratio, real, used: [p.unit.id, p.target.id],
      };
    }
    return null;
  },
  // Order Up: three objects in a random order; tap them from smallest to largest. One wrong tap ends the run.
  // q.sequence holds the indexes (into q.objects) in the order they must be tapped; q.correct is the marker rfJudge gets once all three are in.
  orderup({ objects, run, rng }) {
    for (let tries = 0; tries < 600; tries++) {
      const pick = () => objects[Math.floor(rng() * objects.length)];
      const three = [pick(), pick(), pick()];
      if (new Set(three.map(o => o.id)).size !== 3) continue;
      if (tries < 300 && three.some(o => run.used.has(o.id))) continue;
      const sorted = [...three].sort((a, b) => a.mm - b.mm);
      if (sorted[1].mm / sorted[0].mm < 2 || sorted[2].mm / sorted[1].mm < 2 || sorted[2].mm / sorted[0].mm > 5000) continue;
      let shown = three;
      for (let k = 0; k < 8 && shown.every((o, i) => o === sorted[i]); k++) shown = [...three].sort(() => rng() - 0.5);
      if (shown.every((o, i) => o === sorted[i])) continue;
      return {
        type: 'orderup', text: 'Tap them from smallest to largest.', face: { kind: 'word', label: 'Tap all three', big: 'SMALL \u2192 BIG', small: 'smallest first' }, objects: shown, answers: shown.map(o => ({ label: o.name })),
        sequence: sorted.map(o => shown.indexOf(o)), correct: ORDER_DONE, used: shown.map(o => o.id),
      };
    }
    return null;
  },
};
export const ORDER_DONE = 'order-done';
export const RF_TYPE_NAMES = Object.keys(TYPES);
export const RF_BUCKETS = ['1 \u2013 9', '10 \u2013 99', '100 \u2013 999', '1,000 +'];
// The banner on the question box, so the kind of question is clear at a glance.
export const RF_TYPE_LABELS = { bigger: 'Which is bigger', truefalse: 'True or false', bluff: 'Bluff', highstakes: 'High stakes', ballpark: 'Ballpark', highlow: 'High or low', orderup: 'Order up' };

// The type for the next question: random, but never the same type three times in a row when another exists.
export function rfPickType(run, rng = Math.random, names = RF_TYPE_NAMES) {
  const last = run.recentTypes.slice(-2);
  const blocked = last.length === 2 && last[0] === last[1] ? last[0] : null;
  const pool = names.filter(n => n !== blocked);
  const list = pool.length ? pool : names;
  return list[Math.floor(rng() * list.length)];
}

export function rfMakeQuestion({ objects, run, rng = Math.random, names = RF_TYPE_NAMES, describe }) {
  const tried = new Set();
  while (tried.size < names.length) {
    const type = rfPickType(run, rng, names.filter(n => !tried.has(n)));
    tried.add(type);
    const q = TYPES[type]({ objects, run, rng, describe });
    if (q) {
      run.recentTypes.push(type);
      (q.used || []).forEach(id => run.used.add(id));
      run.q = q; run.picked = null; run.ok = null; run.seq = [];
      return q;
    }
  }
  throw Error('Rapid Fire could not build a question');
}

// choice: the index tapped, or null when the timer ran out. Returns { ok, timedOut } and moves the run on.
// A miss no longer ends the run by itself: only a 3rd miss inside the last 10 answers does (run.over).
export function rfJudge(run, choice) {
  const timedOut = choice === null || choice === undefined;
  const ok = !timedOut && choice === run.q.correct;
  run.picked = timedOut ? null : choice; run.ok = ok;
  run.history.push(ok); run.round++;
  if (ok) run.passed++;
  if (rfMissesIn(run) > RF_MAX_MISSES) run.over = true;
  return { ok, timedOut };
}

// The ad to continue: the miss that just ended the run is forgiven (once per run). It stays in the history as 'saved' - not a miss,
// not a right answer - so the meter can show it and the score is unchanged; the run goes on with the same questions asked.
export function rfCanForgive(run) { return !!run && run.over && !run.revived && run.history[run.history.length - 1] === false; }
export function rfForgive(run) {
  if (!rfCanForgive(run)) return false;
  run.history[run.history.length - 1] = 'saved'; run.over = false; run.revived = true;
  return true;
}

export const rfHoldMs = (ok) => (ok ? RF_HOLD_RIGHT_MS : RF_HOLD_WRONG_MS);

// How tall each object's picture is in the reveal, in % of the picture area, to scale but never vanishing:
// the smaller object keeps at least 14% so it can still be seen next to a much bigger one.
export function rfRevealHeights(q) {
  if (q.type === 'orderup') {   // smallest first: each keeps its share of the biggest one's height, never under 14%
    const sorted = q.sequence.map(i => q.objects[i]), top = sorted[2].mm;
    return sorted.map(o => Math.round(Math.max(14, Math.min(100, 100 / Math.pow(top / o.mm, 0.45)))));
  }
  if (q.type !== 'bigger') return q.objects.map(() => 100);  // the measure types draw their own picture
  const small = Math.max(14, Math.min(88, 100 / Math.pow(q.ratio, 0.45)));
  return q.objects.map((_, i) => (i === q.correct ? 100 : Math.round(small)));
}

// Timer helpers: whole seconds left (rounded up, so the circle shows 10 until a full second has passed).
export const rfSecondsLeft = (msLeft) => Math.max(0, Math.ceil(msLeft / 1000));
// The tick gets faster in the last 3 seconds.
export const rfTickKind = (secondsLeft) => (secondsLeft <= 3 ? 'fast' : 'normal');
