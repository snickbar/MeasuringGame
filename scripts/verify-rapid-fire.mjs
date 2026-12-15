// Rapid Fire rules: every type can appear from round 1, a 3rd miss (wrong answer or timeout) in the last 10 ends the run, a right answer moves on,
// the same type never shows three times in a row, and the reveal heights stay to scale without the small object vanishing.
import assert from 'node:assert/strict';
import { rfRabbitForSeconds, rfRabbitStandIn, RF_RABBIT_FRAMES, createRabbit, RF_BODY_FRAMES, rfRabbitBodyStandIn, RF_BODY_PLAYS, rfEndMood, createBodyRabbit } from '../anim/rapid-fire-rabbit.mjs';
import {drawnRabbitFrame} from '../anim/rapid-rabbit-drawn.mjs';
import { rfNiceCount, rfFmtCount, rfPickCountPair, rfNewRun, rfMakeQuestion, rfJudge, rfPickType, rfRevealHeights, rfHoldMs, rfSecondsLeft, rfTickKind,
  rfRecent, rfMissesIn, rfMissesLeft, rfAsked, rfCanForgive, rfForgive,
  RF_TYPE_NAMES, RF_BUCKETS, ORDER_DONE, RF_HOLD_RIGHT_MS, RF_HOLD_WRONG_MS, rfSeconds, RF_START_SECONDS, RF_FLOOR_SECONDS, rfChoicesFor } from '../anim/rapid-fire.mjs';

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

// 3. one wrong answer no longer ends the run; the question number still goes up (the timer keeps shrinking)
rfMakeQuestion({ objects, run, rng });
r = rfJudge(run, 1 - run.q.correct);
assert.deepEqual(r, { ok: false, timedOut: false });
assert.equal(run.over, false); assert.equal(run.passed, 1); assert.equal(run.round, 3); assert.deepEqual(run.history, [true, false]);

// 4. a timeout is a miss too, and picks nothing
run = rfNewRun(); rfMakeQuestion({ objects, run, rng });
r = rfJudge(run, null);
assert.deepEqual(r, { ok: false, timedOut: true });
assert.equal(run.over, false); assert.equal(run.picked, null); assert.equal(rfMissesLeft(run), 1);

// 4b. the rolling window: 3 misses in the last 10 end the run, 2 do not, and old misses fall out of the window
const play = (rn, results) => { for (const ok of results) { rfMakeQuestion({ objects, run: rn, rng, names: ['bigger'] }); rfJudge(rn, ok ? rn.q.correct : 1 - rn.q.correct); } return rn; };
run = play(rfNewRun(), [false, false]); assert.equal(run.over, false); assert.equal(rfMissesLeft(run), 0, 'two misses: the next one ends it');
run = play(rfNewRun(), [false, false, false]); assert.equal(run.over, true, 'three misses in a row end the run on question 3');
run = play(rfNewRun(), [false, true, false, true, true, true, true, true, true, true]); assert.equal(run.over, false);
play(run, [false]); assert.equal(run.over, false, 'the first miss is now 11 questions back, so it left the window');
assert.equal(rfMissesIn(run), 2);
run = play(rfNewRun(), [false, true, false, true, true, true, true, true, true, false]); assert.equal(run.over, true, 'a 3rd miss inside 10 questions ends it');
// the ad to continue: the miss that ended the run is forgiven once; the score stays, the history keeps it as 'saved', and the next miss ends it again
run = play(rfNewRun(), [true, false, true, false, false]); assert.equal(run.over, true); assert.equal(rfCanForgive(run), true);
const passedBefore = run.passed; assert.equal(rfForgive(run), true);
assert.equal(run.over, false); assert.equal(run.passed, passedBefore, 'forgiving does not add a right answer'); assert.equal(rfAsked(run), 5);
assert.deepEqual(rfRecent(run), ['saved', false, true, false, true]); assert.equal(rfMissesIn(run), 2); assert.equal(rfMissesLeft(run), 0);
assert.equal(rfCanForgive(run), false, 'once per run'); assert.equal(rfForgive(run), false);
play(run, [false]); assert.equal(run.over, true, 'the next miss in the window ends it for good'); assert.equal(rfCanForgive(run), false);
run = play(rfNewRun(), [true, true]); assert.equal(rfCanForgive(run), false, 'nothing to forgive while the run is still going');
// the rabbit in the clock slot: calm, then worried at 5 seconds, then panic at 3; every frame has a stand-in picture
assert.deepEqual([15, 6, 5, 4, 3, 1].map(rfRabbitForSeconds), ['calm', 'calm', 'worried', 'worried', 'panic', 'panic']);
for (const f of RF_RABBIT_FRAMES) assert(/^<svg [\s\S]*<\/svg>$/.test(rfRabbitStandIn(f)), f + ' has a stand-in drawing');
assert.equal(new Set(RF_RABBIT_FRAMES.map(rfRabbitStandIn)).size, RF_RABBIT_FRAMES.length, 'every frame looks different');
{
  const el = { dataset: {}, innerHTML: '' }, r = createRabbit(el, { reduced: () => true });
  r.idle(); assert.equal(el.dataset.f, 'calm'); r.follow(15); assert.equal(r.frame, 'calm');
  r.follow(5); assert.equal(r.frame, 'worried'); r.follow(2); assert.equal(r.frame, 'panic');
  r.set('surprise'); assert.equal(el.dataset.f, 'surprise'); r.set('cheer'); assert.equal(r.frame, 'cheer');
  r.idle(); assert.equal(r.frame, 'calm', 'a new question starts calm'); r.destroy();
}
// the full-body rabbit: 9 frames with a stand-in each, the end screen mood, and what each place plays
for (const f of RF_BODY_FRAMES) assert(/^<svg [\s\S]*<\/svg>$/.test(rfRabbitBodyStandIn(f)), f + ' has a full-body stand-in');
assert.equal(new Set(RF_BODY_FRAMES.map(rfRabbitBodyStandIn)).size, RF_BODY_FRAMES.length, 'every full-body frame looks different');
for (const [name, play] of Object.entries(RF_BODY_PLAYS)) for (const f of [...play.steps.map((x) => x[0]), play.hold, play.still]) assert(RF_BODY_FRAMES.includes(f), name + ' plays a frame that exists: ' + f);
for (const [mode, outcome] of Object.entries({intro:0,offer:3,cheer:4,sad:3})) {
  const frames = Array.from({length:480}, (_, i) => drawnRabbitFrame(mode,i*10));
  assert(frames.every(frame => frame >= 0 && frame < 6), mode + ' uses the mounted atlas');
  assert.equal(new Set(frames).size, 6, mode + ' plays every drawing');
  for (const age of [0,250,600,8000]) assert.equal(drawnRabbitFrame(mode,age,true),outcome);
  if (mode !== 'intro') {
    const settled = Array.from({length:900}, (_, i) => drawnRabbitFrame(mode,2500+i*10));
    assert(settled.every(frame => frame >= outcome), mode + ' settles into the outcome');
    assert(new Set(settled).size > 1, mode + ' remains expressive');
  }
}
assert.equal(rfEndMood(0, 0), 'sad'); assert.equal(rfEndMood(2, 0), 'sad'); assert.equal(rfEndMood(3, 0), 'cheer');
assert.equal(rfEndMood(10, 20), 'sad', 'well under your usual run'); assert.equal(rfEndMood(16, 20), 'cheer', '80% of your usual run is fine');
{
  const el = { dataset: {}, innerHTML: '' }, b = createBodyRabbit(el, { mode: 'cheer', reduced: () => true });
  assert.equal(b.frame, 'cheer-2', 'reduced motion shows one still pose'); b.destroy();
  const el2 = { dataset: {}, innerHTML: '' }, b2 = createBodyRabbit(el2, { mode: 'sad' }); assert.equal(b2.frame, 'sad-1', 'a play starts on its own pose'); b2.destroy();
  // no screen rests on the worried 'idle' picture (he is checking his watch): the intro and cheer settle on smiles
  for (const [name, play] of Object.entries(RF_BODY_PLAYS)) for (const f of [play.hold, play.still, play.steps[0][0]]) assert.notEqual(f, 'idle', name + ' must not rest on the worried frame');
}
// the meter list: newest first, at most 10
run = play(rfNewRun(), [true, true, false, true]);
assert.deepEqual(rfRecent(run), [true, false, true, true]);
run = play(rfNewRun(), Array(12).fill(true)); assert.equal(rfRecent(run).length, 10); assert.equal(rfAsked(run), 12);
run = play(rfNewRun(), [false, true, false, ...Array(9).fill(true)]);   // 12 answers: the first miss is out of the last 10
assert.equal(run.over, false); assert.equal(rfMissesIn(run), 1); assert.equal(rfMissesLeft(run), 1, 'the oldest miss left the window, one miss to spare');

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
assert.equal(rfSeconds(1), RF_START_SECONDS); assert.equal(rfSeconds(2), RF_START_SECONDS); assert(RF_START_SECONDS > 10, 'more time to start');
for (let r = 1; r < 60; r++) assert(rfSeconds(r + 1) <= rfSeconds(r) && rfSeconds(r) >= RF_FLOOR_SECONDS, 'the time never grows and never goes under the floor');
assert(rfSeconds(3) < rfSeconds(2) && rfSeconds(40) === RF_FLOOR_SECONDS, 'it shrinks as the run goes on, down to the floor');
assert.equal(rfSecondsLeft(10000), 10); assert.equal(rfSecondsLeft(9001), 10); assert.equal(rfSecondsLeft(900), 1); assert.equal(rfSecondsLeft(0), 0);
assert.equal(rfTickKind(5), 'normal'); assert.equal(rfTickKind(3), 'fast'); assert.equal(rfTickKind(1), 'fast');

// 10. counts read like the game's: one decimal under 10, whole numbers to 99, two significant figures from 100
assert.equal(rfNiceCount(3.24), 3.2); assert.equal(rfNiceCount(12.4), 12); assert.equal(rfNiceCount(1234), 1200); assert.equal(rfFmtCount(1200), '1,200');

// 11. True/False: the claim matches the truth, a false claim is clearly off, and the answer index is right
{
  let t = 0, f = 0;
  for (let i = 0; i < 300; i++) {
    const rn = rfNewRun(), tq = rfMakeQuestion({ objects, run: rn, rng, names: ['truefalse'] });
    assert.equal(tq.type, 'truefalse'); assert.deepEqual(tq.answers.map(a => a.label), ['True', 'False']);
    assert(tq.objects[0].mm < tq.objects[1].mm, 'the small object (the unit) is on the left, the big one on the right');
    assert(tq.text.includes(rfFmtCount(tq.shown)), 'the claim shows the number');
    if (tq.correct === 0) { t++; assert.equal(tq.shown, tq.real); } else { f++; assert(Math.abs(tq.shown / tq.real - 1) >= 0.2, 'a false claim is clearly off: ' + tq.shown + ' vs ' + tq.real); }
    assert.equal(rfJudge(rn, tq.correct).ok, true);
  }
  assert(t > 90 && f > 90, 'about half the claims are true (' + t + ' true, ' + f + ' false)');
  assert.equal(rfPickCountPair({ objects: [{ id: 'a', mm: 5 }], run: rfNewRun() }), null, 'no pair when there is only one object');
}

// 12. Bluff: three options in a fixed order, the right one matches how the claim compares with the real count
{
  const seenKinds = new Set();
  for (let i = 0; i < 300; i++) {
    const rn = rfNewRun(), bq = rfMakeQuestion({ objects, run: rn, rng, names: ['bluff'] });
    assert.deepEqual(bq.answers.map(a => a.label), ['Too Low', 'Correct', 'Too High']);
    seenKinds.add(bq.correct);
    if (bq.correct === 1) assert.equal(bq.shown, bq.real);
    if (bq.correct === 0) assert(bq.shown < bq.real * 0.89 && bq.shown >= 1, 'low claim ' + bq.shown + ' vs ' + bq.real);
    if (bq.correct === 2) assert(bq.shown > bq.real * 1.11, 'high claim ' + bq.shown + ' vs ' + bq.real);
    assert(bq.objects[0].mm < bq.objects[1].mm);
  }
  assert.equal(seenKinds.size, 3, 'all three answers come up');
}

// 13. High Stakes (from round 11, four choices): 4 distinct choices, exactly one is the real count, the right slot varies
{
  const slots = new Set();
  for (let i = 0; i < 300; i++) {
    const rn = Object.assign(rfNewRun(), { round: 11 }), hq = rfMakeQuestion({ objects, run: rn, rng, names: ['highstakes'] });
    assert.equal(hq.type, 'highstakes'); assert.equal(hq.answers.length, 4);
    assert.equal(new Set(hq.answers.map(a => a.label)).size, 4, 'four different choices');
    assert.equal(hq.values[hq.correct], hq.real); slots.add(hq.correct);
    assert(hq.text.startsWith('How many'), hq.text);
  }
  assert.equal(slots.size, 4, 'the real answer lands in every slot');
}

// 14. Ballpark: four buckets in order, the right one holds the real count, no count sits on a bucket edge
{
  const hit = new Set();
  const big = Array.from({ length: 80 }, (_, i) => ({ id: 'b' + i, name: 'B ' + i, mm: Math.round(5 * Math.pow(1.22, i)), image: 'x.webp' }));
  for (let i = 0; i < 400; i++) {
    const rn = Object.assign(rfNewRun(), { round: 11 }), bq = rfMakeQuestion({ objects: big, run: rn, rng, names: ['ballpark'] });
    assert.equal(bq.answers.length, 4); assert.equal(bq.answers[0].label, RF_BUCKETS[0]);
    const r = bq.real, want = r < 10 ? 0 : r < 100 ? 1 : r < 1000 ? 2 : 3;
    assert.equal(bq.correct, want, 'bucket for ' + r); hit.add(bq.correct);
    for (const b of [10, 100, 1000]) assert(!(bq.ratio > b * 0.87 && bq.ratio < b * 1.15), 'too close to the edge at ' + b + ': ' + bq.ratio);
  }
  assert.equal(hit.size, 4, 'every bucket comes up: ' + [...hit]);
}

// 15. High/Low: 4 choices, the right one is the closest on the right side of the answer, never equal to it
{
  const dirs = new Set(), slots = new Set();
  for (let i = 0; i < 400; i++) {
    const rn = Object.assign(rfNewRun(), { round: 11 }), hq = rfMakeQuestion({ objects, run: rn, rng, names: ['highlow'] });
    assert.equal(hq.answers.length, 4); assert.equal(new Set(hq.values).size, 4);
    assert(!hq.values.includes(hq.real), 'no choice equals the answer');
    const high = hq.direction === 'high'; dirs.add(hq.direction); slots.add(hq.correct);
    const ok = hq.values.filter(v => (high ? v > hq.real : v < hq.real));
    assert(ok.length >= 1 && ok.length <= 3, 'one to three choices on the right side');
    assert.equal(hq.values[hq.correct], high ? Math.min(...ok) : Math.max(...ok));
    assert(hq.values.every(v => v >= 1));
    assert(hq.label === (high ? 'Go high' : 'Go low'));
  }
  assert.equal(dirs.size, 2); assert(slots.size >= 3, 'the right answer is not always in one slot');
}

// 16. Order Up: three objects well apart in size, shown out of order; the sequence is smallest to largest; a wrong tap ends the run
{
  for (let i = 0; i < 300; i++) {
    const rn = rfNewRun(), oq = rfMakeQuestion({ objects, run: rn, rng, names: ['orderup'] });
    assert.equal(oq.objects.length, 3); assert.equal(oq.answers.length, 3); assert.equal(new Set(oq.objects.map(o => o.id)).size, 3);
    const seq = oq.sequence.map(k => oq.objects[k].mm);
    assert(seq[0] < seq[1] && seq[1] < seq[2], 'sequence is smallest to largest');
    assert(seq[1] / seq[0] >= 2 && seq[2] / seq[1] >= 2, 'the objects are clearly different in size');
    assert.notEqual(oq.sequence.join(), '0,1,2', 'never shown already in order');
    const h = rfRevealHeights(oq); assert(h[0] <= h[1] && h[1] <= h[2] && h[2] === 100 && h[0] >= 14);
    assert.equal(rn.seq.length, 0);
  }
  let rn = rfNewRun(), oq = rfMakeQuestion({ objects, run: rn, rng, names: ['orderup'] });
  assert.equal(rfJudge(rn, ORDER_DONE).ok, true); assert.equal(rn.over, false);
  rn = rfNewRun(); oq = rfMakeQuestion({ objects, run: rn, rng, names: ['orderup'] });
  assert.equal(rfJudge(rn, oq.sequence[2]).ok, false); assert.equal(rn.over, false); assert.equal(rn.history.length, 1);
}


// 7. the question box face (E style): every type gives a label, one big thing and a small line
for (const type of RF_TYPE_NAMES) {
  for (let i = 0; i < 30; i++) {
    const rn = rfNewRun(), fq = rfMakeQuestion({ objects, run: rn, rng, names: [type] });
    assert(fq.face && fq.face.label && fq.face.big && fq.face.small && ['claim', 'ask', 'rule', 'word'].includes(fq.face.kind), type + ' has a complete face');
  }
}
{ const rn = rfNewRun(), tq = rfMakeQuestion({ objects, run: rn, rng, names: ['truefalse'] });
  assert.equal(tq.face.kind, 'claim'); assert.equal(tq.face.big, rfFmtCount(tq.shown)); assert(tq.face.times);
  const hq = rfMakeQuestion({ objects, run: rfNewRun(), rng, names: ['highstakes'] }); assert.equal(hq.face.big, '?');
  const lq = rfMakeQuestion({ objects, run: rfNewRun(), rng, names: ['highlow'] }); assert(lq.face.big.endsWith(lq.direction === 'high' ? 'HIGH' : 'LOW')); assert(/closest not (under|over)/.test(lq.face.small)); }

console.log('Rapid Fire rules: ok');

// the tutorial: five slides, every scene it names draws something, and the rules it states match the game's
{
  const { MORE_MODE_TUTORIALS, extraTutorialScene } = await import('../anim/more-tutorials.mjs');
  const t = MORE_MODE_TUTORIALS.rapidfire;
  assert(t && t.slides.length === 5, 'Rapid Fire has a five-slide tutorial');
  for (const sl of t.slides) { assert.equal(sl.scene, 'extraExample'); assert(extraTutorialScene(sl.lesson, {}).includes('xt-stage'), sl.lesson + ' draws a scene'); }
  const text = t.slides.map((x) => x.text + ' ' + x.head).join(' ');
  assert(new RegExp('start with ' + rfSeconds(1) + ' seconds').test(text) && new RegExp('down to ' + RF_FLOOR_SECONDS).test(text), 'the tutorial states the real timer');
  assert(/Miss 3 in 10/.test(text) && /miss 2 in any 10/.test(text), 'the tutorial states the real miss rule');
}

// The number of choices ramps up: 2, then 3 (round 5), then 4 (round 11), for High Stakes, Ballpark and High or low
{
  assert.deepEqual([1, 4, 5, 10, 11, 30].map(rfChoicesFor), [2, 2, 3, 3, 4, 4]);
  const big = Array.from({ length: 80 }, (_, i) => ({ id: 'b' + i, name: 'B ' + i, mm: Math.round(5 * Math.pow(1.22, i)), image: 'x.webp' }));
  for (const [round, n] of [[1, 2], [4, 2], [5, 3], [10, 3], [11, 4]]) for (const type of ['highstakes', 'ballpark', 'highlow']) for (let i = 0; i < 120; i++) {
    const q = rfMakeQuestion({ objects: type === 'ballpark' ? big : objects, run: Object.assign(rfNewRun(), { round }), rng, names: [type] });
    assert.equal(q.answers.length, n, `${type} at round ${round} shows ${n} choices`);
    assert.equal(new Set(q.answers.map(a => a.label)).size, n, 'all different');
    assert(q.correct >= 0 && q.correct < n, 'the right answer is among them');
    if (type === 'highstakes') assert.equal(q.values[q.correct], q.real);
    if (type === 'ballpark') { const r = q.real, want = r < 10 ? 0 : r < 100 ? 1 : r < 1000 ? 2 : 3; assert.equal(q.answers[q.correct].label, RF_BUCKETS[want]); assert.deepEqual(q.answers.map(a => RF_BUCKETS.indexOf(a.label)), [...q.answers.map(a => RF_BUCKETS.indexOf(a.label))].sort((a, b) => a - b), 'buckets stay in order'); }
    if (type === 'highlow') { const high = q.direction === 'high', ok = q.values.filter(v => (high ? v > q.real : v < q.real)); assert(ok.length >= 1 && ok.length < n + 0.5); assert.equal(q.values[q.correct], high ? Math.min(...ok) : Math.max(...ok)); }
  }
}
