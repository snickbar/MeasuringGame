// Rapid Fire rules: every type can appear from round 1, a wrong answer or a timeout ends the run, a right answer moves on,
// the same type never shows three times in a row, and the reveal heights stay to scale without the small object vanishing.
import assert from 'node:assert/strict';
import { rfNewRun, rfMakeQuestion, rfJudge, rfPickType, rfRevealHeights, rfHoldMs, rfSecondsLeft, rfTickKind,
  RF_TYPE_NAMES, RF_HOLD_RIGHT_MS, RF_HOLD_WRONG_MS, rfSeconds, RF_START_SECONDS } from '../anim/rapid-fire.mjs';

const objects = Array.from({ length: 60 }, (_, i) => ({ id: 'o' + i, name: 'Thing ' + i, mm: Math.round(10 * Math.pow(1.18, i)), image: 'x.webp' }));
let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// 1. a question has the shape the screen needs
let run = rfNewRun();
const q = rfMakeQuestion({ objects, run, rng });
assert.equal(q.objects.length, 2); assert.equal(q.answers.length, 2);
assert(q.correct === 0 || q.correct === 1);
assert.equal(q.objects[q.correct].mm > q.objects[1 - q.correct].mm, true, 'the correct answer is the bigger object');
assert.equal(run.q, q);

// 2. right answer: moves on, round and passed go up, run continues
let r = rfJudge(run, q.correct);
assert.deepEqual(r, { ok: true, timedOut: false });
assert.equal(run.passed, 1); assert.equal(run.round, 2); assert.equal(run.over, false);

// 3. wrong answer ends the run (1 life)
rfMakeQuestion({ objects, run, rng });
r = rfJudge(run, 1 - run.q.correct);
assert.deepEqual(r, { ok: false, timedOut: false });
assert.equal(run.over, true); assert.equal(run.passed, 1);

// 4. a timeout ends the run too, and picks nothing
run = rfNewRun(); rfMakeQuestion({ objects, run, rng });
r = rfJudge(run, null);
assert.deepEqual(r, { ok: false, timedOut: true });
assert.equal(run.over, true); assert.equal(run.picked, null);

// 5. every type is available from round 1 (the first question can be any type)
const seen = new Set();
for (let i = 0; i < 400; i++) seen.add(rfPickType(rfNewRun(), rng));
assert.deepEqual([...seen].sort(), [...RF_TYPE_NAMES].sort(), 'every type can be the very first question');

// 6. never the same type three times in a row when another type exists
if (RF_TYPE_NAMES.length > 1) {
  const names = ['a', 'b', 'c'], rn = rfNewRun();
  let prev = [];
  for (let i = 0; i < 500; i++) {
    const t = rfPickType(rn, rng, names); rn.recentTypes.push(t); prev.push(t);
    if (prev.length >= 3) assert(!(prev.at(-1) === prev.at(-2) && prev.at(-2) === prev.at(-3)), 'three in a row: ' + prev.slice(-3));
  }
}

// 7. objects do not repeat inside a run
run = rfNewRun(); const used = [];
for (let i = 0; i < 12; i++) { const qq = rfMakeQuestion({ objects, run, rng }); used.push(...qq.used); }
assert.equal(new Set(used).size, used.length, 'no object repeats in the first 12 questions');

// 8. reveal heights: bigger one is 100, the smaller keeps 14-88 and stays smaller
for (const ratio of [1.25, 2, 10, 40, 500]) {
  const h = rfRevealHeights({ type: 'bigger', ratio, correct: 1, objects: [{}, {}] });
  assert.equal(h[1], 100); assert(h[0] >= 14 && h[0] <= 88 && h[0] < h[1], 'ratio ' + ratio + ' -> ' + h[0]);
}

// 9. timing and timer helpers
assert.equal(rfHoldMs(true), RF_HOLD_RIGHT_MS); assert.equal(rfHoldMs(false), RF_HOLD_WRONG_MS);
assert(RF_HOLD_WRONG_MS > RF_HOLD_RIGHT_MS);
assert.equal(rfSeconds(1), RF_START_SECONDS); assert(RF_START_SECONDS <= 10);
assert.equal(rfSecondsLeft(10000), 10); assert.equal(rfSecondsLeft(9001), 10); assert.equal(rfSecondsLeft(900), 1); assert.equal(rfSecondsLeft(0), 0);
assert.equal(rfTickKind(5), 'normal'); assert.equal(rfTickKind(3), 'fast'); assert.equal(rfTickKind(1), 'fast');

console.log('Rapid Fire rules: ok');
