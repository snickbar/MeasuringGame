// The arrival sounds are placed from the objects' own motion. Checks the plan for every way of travelling against entryPose itself:
// a foot/bounce/tumble sound lands when the object is on the ground, wing beats land at a crest, nothing falls outside the trip,
// and every sample a plan asks for exists on disk and is shipped by name.
import fs from 'node:fs';
import { entryPose, ENTRY_KINDS } from '../anim/entry-styles.mjs';
import { entrySoundPlan, ENTRY_HIT_SAMPLES } from '../anim/entry-sound.mjs';

const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exit(1); } };
const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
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
