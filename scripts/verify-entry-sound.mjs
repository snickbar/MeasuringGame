// The arrival sounds are placed from the objects' own motion. Checks the plan for every way of travelling against entryPose itself:
// a foot/bounce/tumble sound lands when the object is on the ground, wing beats land at a crest, nothing falls outside the trip,
// and every sample a plan asks for exists on disk and is shipped by name.
import fs from 'node:fs';
import { entryPose, ENTRY_KINDS } from '../anim/entry-styles.mjs';
import { entrySoundPlan, ENTRY_HIT_SAMPLES, sizeVoice, playEntrySound } from '../anim/entry-sound.mjs';
import { revealCueIsFresh } from '../anim/reveal-audio.mjs';

const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exit(1); } };
const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert(!revealCueIsFresh({name:'tap'},.1)&&revealCueIsFresh({name:'tap'},.04),'Drop stale contacts after a hitch while keeping current contacts');
assert(revealCueIsFresh({name:'entry',kind:'fly'},.12),'An entrance can still catch up to real motion');
for (const n of ENTRY_HIT_SAMPLES) {
  assert(fs.existsSync(new URL(`../sfx/ui/entry-hit-${n}.flac`, import.meta.url)), `sample ${n} exists`);
  assert(page.includes(`"entry-hit-${n}": "sfx/ui/entry-hit-${n}.flac"`), `sample ${n} is listed by name so the build ships it`);
}
const ON_GROUND = new Set(['walk', 'bounce', 'waddle', 'skitter', 'tumble', 'scoot']);
const sizes = [[20, 120], [60, 400], [140, 700], [8, 300]];
let checked = 0;
for (const kind of ENTRY_KINDS) {
  for (const [thick, dist] of sizes) {
    const plan = entrySoundPlan(kind, { thick, dist });
    let prev = 0;
    for (const h of plan.hits) {
      assert(h.u > 0 && h.u <= 1 && h.u >= prev, `${kind} ${thick}x${dist}: hit at ${h.u} is inside the trip and in order`);
      assert(ENTRY_HIT_SAMPLES.includes(h.v), `${kind}: unknown sample ${h.v}`);
      assert(h.a > 0 && h.a <= 1, `${kind}: loudness ${h.a} is 0..1`);
      prev = h.u; checked++;
      if (ON_GROUND.has(kind)) {
        const pose = entryPose(kind, Math.min(1, h.u), { thick, dist, dir: 1 });
        const top = Math.max(...Array.from({ length: 200 }, (_, i) => entryPose(kind, i / 199, { thick, dist, dir: 1 }).lift), 1);
        if (kind !== 'scoot') assert(pose.lift <= Math.max(0.6, top * 0.2), `${kind} ${thick}x${dist}: sound at u=${h.u} while the object is ${pose.lift.toFixed(1)}px in the air`);
        else assert(pose.sy < 0.9, `scoot ${thick}x${dist}: squish at u=${h.u} while the object is not squashed (sy ${pose.sy.toFixed(2)})`);
      }
    }
    if (plan.bed) {
      assert(plan.bed.env.length >= 8 && plan.bed.env.every(([u, v]) => u >= 0 && u <= 1 && v >= 0 && v <= 1), `${kind}: bed envelope is 0..1`);
      assert(plan.bed.env.at(-1)[1] < 0.2, `${kind}: a moving sound is nearly quiet by the time the object stops`);
    }
  }
}
// Counts follow the picture, not a fixed pattern.
const count = (k, t, d) => entrySoundPlan(k, { thick: t, dist: d }).hits.length;
assert(count('walk', 60, 700) > count('walk', 60, 150), 'a longer walk has more footsteps');
assert(count('bounce', 140, 700) === 4 && count('bounce', 8, 300) === 3, 'a bounce lands as many times as the picture shows (a small one skips its last, sub-pixel hop)');
assert(entrySoundPlan('tumble').hits.length === 4, 'a tumble lands four times');
assert(entrySoundPlan('scoot').hits.length === 5, 'a scoot squishes five times');
assert(entrySoundPlan('skitter').hits.length === 24, 'a skitter taps six times in each of four bursts');
assert(entrySoundPlan('slide').hits.length === 0 && !entrySoundPlan('slide').bed, 'a plain slide makes no entry sound (the swipe covers it)');
console.log(`Entry sounds follow the motion: ${ENTRY_KINDS.length} ways of travelling, ${checked} sounds checked.`);

// Size: a big object's arrival is deeper and heavier than a small one's, for every way of travelling; its timing does not change.
{
  const sizesMm = [3, 30, 300, 1800, 20000, 400000];   // an ant ... a person ... a skyscraper
  const v = sizesMm.map(sizeVoice);
  for (let i = 1; i < v.length; i++) assert(v[i].pitch < v[i - 1].pitch && v[i].loud > v[i - 1].loud, `bigger objects sound deeper and louder (${sizesMm[i - 1]} -> ${sizesMm[i]} mm)`);
  assert(v.every((x) => x.pitch >= 0.6 && x.pitch <= 1.5 && x.loud >= 0.6 && x.loud <= 1.5), 'the size change stays in a range a phone speaker plays');
  assert(sizeVoice().pitch === 1 && sizeVoice().loud === 1, 'no size given: the sound is as it was');
  const fake = (rec) => {
    const param = (v = 0) => ({ value: v, setValueAtTime() {}, linearRampToValueAtTime() {}, setValueCurveAtTime(c) { this.curve = c; } });
    const node = () => ({ connect() {}, start() {}, stop() {}, frequency: param(), Q: { value: 0 }, gain: param(1), playbackRate: param(1), addEventListener() {} });
    return { currentTime: 0, sampleRate: 8000, destination: {}, createBuffer: () => ({ getChannelData: () => new Float32Array(16000) }),
      createGain() { const n = node(); rec.gains.push(n); return n; }, createBufferSource() { const n = node(); rec.srcs.push(n); return n; },
      createBiquadFilter: node, createOscillator: node };
  };
  const bufs = Object.fromEntries(ENTRY_HIT_SAMPLES.map((n) => ['entry-hit-' + n, {}]));
  for (const kind of ENTRY_KINDS) {
    const small = entrySoundPlan(kind, { thick: 40, dist: 300, mm: 5 }), big = entrySoundPlan(kind, { thick: 40, dist: 300, mm: 100000 });
    assert(JSON.stringify(small.hits.map((h) => [h.u, h.v])) === JSON.stringify(big.hits.map((h) => [h.u, h.v])), `${kind}: size changes the sound, not when it happens`);
    if (!small.hits.length) continue;
    const run = (plan) => { const rec = { gains: [], srcs: [] }; playEntrySound(fake(rec), bufs, plan, 1, 0.5); return rec; };
    const a = run(small), b = run(big);
    const hitSrcs = (r) => r.srcs.filter((s) => Object.values(bufs).includes(s.buffer));
    let lastTap=-Infinity;
    const mixedHits=small.hits.filter(hit=>{
      if(hit.v!=='tap')return true;
      if(hit.u-lastTap<.035)return false;
      lastTap=hit.u;return true;
    });
    assert(hitSrcs(a).length === mixedHits.length && hitSrcs(b).length === mixedHits.length, `${kind}: play each hit that can be heard distinctly`);
    if(kind==='skitter')assert(mixedHits.length<small.hits.length,'Skitter cannot stack contacts within 35 ms');
    assert(hitSrcs(a)[0].playbackRate.value > hitSrcs(b)[0].playbackRate.value, `${kind}: a small object's hits are higher than a big one's`);
    const level = (r) => r.gains.slice(1, 1 + mixedHits.length).reduce((t, g) => t + g.gain.value, 0);
    assert(level(a) < level(b), `${kind}: a small object's hits are quieter than a big one's`);
  }
  console.log('Entry sounds follow the size of the object: pitch and weight scale for every way of travelling.');
}
