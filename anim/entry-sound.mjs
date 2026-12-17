// The sound of an object arriving, timed to what the object is actually doing.
//
// entrySoundPlan(kind, {thick, dist}) reads the same entryPose() the picture is drawn from, so a footstep lands when a foot touches the
// ground, a bounce thuds when the ball comes down, a scoot squishes when the object squashes, and a slide hisses while it is moving and
// goes quiet when it stops. u runs 0..1 over the object's trip (the walk in, not the lean-up afterwards).
//
//   plan.hits  one-off sounds: {u, a (0..1 loudness), v (which sample), r (pitch ratio)}
//   plan.bed   a continuous sound that follows how fast the object is going: {type, env:[[u, speed 0..1]...]} or null
//
// playEntrySound() turns a plan into Web Audio for a trip that lasts `seconds`.

import { entryPose } from './entry-styles.mjs';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const STEPS = 480;

export const ENTRY_HIT_SAMPLES = ['step', 'thud', 'tap', 'squish', 'whoosh', 'creak', 'bubble', 'waddle', 'clack'];

function sample(kind, thick, dist) {
  const out = [];
  for (let i = 0; i <= STEPS; i++) out.push(entryPose(kind, i / STEPS, { thick, dist, dir: 1 }));
  return out;
}

// Moments the object comes down: a local low point of its lift after it was in the air. Returns {u, peak} for each.
function landings(poses, minPeak) {
  const out = [];
  let peak = 0;
  for (let i = 1; i <= STEPS; i++) {
    const l = poses[i].lift;
    peak = Math.max(peak, poses[i - 1].lift);
    const low = l <= poses[i - 1].lift + 1e-9 && (i === STEPS || l <= poses[i + 1].lift + 1e-9);
    if (low && peak >= minPeak && l < peak * 0.35 + 0.05) { out.push({ u: i / STEPS, peak }); peak = 0; }
  }
  return out;
}

// Moments the lift reaches the top of its swing (a wing beat, a bob on the water).
function crests(poses, minRise) {
  const out = [];
  for (let i = 1; i < STEPS; i++) {
    const l = poses[i].lift;
    if (l > poses[i - 1].lift && l >= poses[i + 1].lift && l >= minRise) out.push({ u: i / STEPS, lift: l });
  }
  return out;
}

// Local lows of vertical squash (the object crouching before it pushes off).
function squashes(poses) {
  const out = [];
  for (let i = 1; i < STEPS; i++) {
    const s = poses[i].sy;
    if (s < 0.82 && s < poses[i - 1].sy && s <= poses[i + 1].sy) out.push({ u: i / STEPS, depth: 1 - s });
  }
  return out;
}

// How fast it is going along the ground, 0..1 over the trip (steepest part of its travel = 1).
function speedCurve(poses, points = 32) {
  const slope = [];
  for (let i = 0; i < STEPS; i++) slope.push(Math.max(0, poses[i + 1].p - poses[i].p) * STEPS);
  const top = Math.max(1e-6, ...slope);
  const out = [];
  for (let k = 0; k <= points; k++) {
    const a = Math.floor((k / points) * (STEPS - 1)), b = Math.min(STEPS - 1, a + 8);
    let m = 0; for (let i = Math.max(0, a - 4); i <= b; i++) m += slope[i];
    out.push([k / points, clamp(m / (b - Math.max(0, a - 4) + 1) / top, 0, 1)]);
  }
  return out;
}

// How big the object really is (its length in mm, from a few mm to about a kilometre) decides how its arrival sounds: a big one lands deeper and
// heavier, a small one higher and lighter. Phone speakers drop everything below ~300 Hz, so the deepest it goes is about a third lower, not an octave.
// Without a size the sound is unchanged.
export function sizeVoice(mm) {
  if (!(mm > 0)) return { pitch: 1, loud: 1, size: 0.45 };
  const size = clamp((Math.log10(mm) - 1) / 5, 0, 1);   // 0 = about a centimetre, 1 = about a kilometre
  return { pitch: Math.pow(2, (0.45 - size) * 14 / 12), loud: 1 + (size - 0.45) * 0.7, size };
}

export function entrySoundPlan(kind, { thick = 40, dist = 200, mm } = {}) {
  const poses = sample(kind, thick, dist);
  const hits = [];
  let bed = null;
  const speed = () => speedCurve(poses);
  switch (kind) {
    case 'walk': {
      const l = landings(poses, 0.8);
      l.forEach((x, i) => hits.push({ u: x.u, a: 0.55 + 0.35 * (i % 2 ? 0.7 : 1), v: 'step', r: i % 2 ? 0.93 : 1.05 }));
      break;
    }
    case 'bounce': {
      const top = Math.max(...poses.map((p) => p.lift));
      landings(poses, 2).forEach((x) => hits.push({ u: x.u, a: clamp(0.3 + 0.7 * x.peak / top, 0.3, 1), v: 'thud', r: 0.9 + 0.25 * (x.peak / top) }));
      break;
    }
    case 'waddle': {
      landings(poses, 1).forEach((x, i) => hits.push({ u: x.u, a: 0.6, v: 'waddle', r: i % 2 ? 0.9 : 1.08 }));
      break;
    }
    case 'skitter': {
      landings(poses, 0.6).forEach((x, i) => hits.push({ u: x.u, a: 0.35 + 0.2 * ((i * 7) % 3) / 2, v: 'tap', r: 0.9 + 0.2 * (((i * 5) % 4) / 3) }));
      break;
    }
    case 'tumble': {
      landings(poses, 2).forEach((x, i, all) => hits.push({ u: x.u, a: i === all.length - 1 ? 0.55 : 0.8, v: 'clack', r: 0.95 + 0.1 * (i % 2) }));
      break;
    }
    case 'scoot': {
      squashes(poses).forEach((x) => hits.push({ u: x.u, a: clamp(x.depth * 3, 0.4, 0.9), v: 'squish', r: 1 }));
      bed = { type: 'slide', env: speed() };
      break;
    }
    case 'flap': {
      crests(poses, 1).forEach((x, i) => hits.push({ u: x.u - 0.02, a: 0.7 - 0.12 * i, v: 'whoosh', r: 1.15 - 0.05 * i }));
      bed = { type: 'flutter', env: poses.length ? Array.from({ length: 33 }, (_, k) => [k / 32, 1 - Math.pow(k / 32, 2)]) : [] };
      break;
    }
    case 'fly': {
      for (let k = 0; k < 4; k++) hits.push({ u: (k + 0.25) / 4, a: 0.6, v: 'whoosh', r: 0.8 });
      bed = { type: 'air', env: speed() };
      break;
    }
    case 'sail': {
      crests(poses, 0.3).forEach((x) => hits.push({ u: x.u, a: 0.45, v: 'creak', r: 0.9 + 0.2 * Math.abs(Math.sin(x.u * 40)) }));
      bed = { type: 'water', env: speed() };
      break;
    }
    case 'swim': {
      crests(poses, 4).forEach((x, i) => hits.push({ u: x.u, a: 0.6, v: 'bubble', r: 0.9 + 0.12 * i }));
      bed = { type: 'swim', env: speed() };
      break;
    }
    case 'roll': bed = { type: 'rumble', env: speed() }; break;
    case 'drive': bed = { type: 'engine', env: speed() }; break;
    case 'skid': {
      bed = { type: 'scrape', env: speed() };
      hits.push({ u: 0.97, a: 0.35, v: 'thud', r: 1.1 });
      break;
    }
    default: break;
  }
  return { kind, hits: hits.filter((h) => h.u > 0 && h.u <= 1).sort((a, b) => a.u - b.u), bed, voice: sizeVoice(mm) };
}

// ---- playing a plan ----

// Give the short contacts room to sit above the quieter textured bed.
const HIT_LEVEL = { step: .9, thud: .88, tap: .72, squish: .78, whoosh: .84, creak: .77, bubble: .7, waddle: .88, clack: .78 };

const noiseCache = new WeakMap();
function noiseBuffer(ctx) {
  let b = noiseCache.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    let seed = 12345;
    for (let i = 0; i < d.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; d[i] = seed / 2147483648 - 1; }
    noiseCache.set(ctx, b);
  }
  return b;
}

const at = (env, u) => {
  if (!env.length) return 0;
  for (let i = 1; i < env.length; i++) if (env[i][0] >= u) { const [u0, v0] = env[i - 1], [u1, v1] = env[i]; return v0 + (v1 - v0) * (u1 > u0 ? (u - u0) / (u1 - u0) : 0); }
  return env[env.length - 1][1];
};
const curveOf = (env, fn, n = 48) => Float32Array.from({ length: n }, (_, k) => fn(at(env, k / (n - 1))));

// Continuous sounds follow how fast the object is moving. Each: how the noise is coloured, and how loud, as a function of speed s (0..1).
const BEDS = {
  slide:   { filter: 'bandpass', Q: 0.9, freq: (s) => 610 + 790 * s, gain: (s) => 0.17 * s },
  air:     { filter: 'bandpass', Q: 0.9, freq: (s) => 400 + 520 * s, gain: (s) => 0.10 * s },
  water:   { filter: 'lowpass', Q: 0.5, freq: (s) => 450 + 450 * s, gain: (s) => 0.28 * s },
  swim:    { filter: 'lowpass', Q: 0.4, freq: (s) => 400 + 400 * s, gain: (s) => 0.24 * s },   // a quiet, dull swish: nothing bright (but not so low a phone speaker drops it)
  rumble:  { filter: 'lowpass', Q: 0.7, freq: (s) => 380 + 520 * s, gain: (s) => 0.7 * s },
  scrape:  { filter: 'bandpass', Q: 1.05, freq: (s) => 650 + 1350 * s, gain: (s) => 0.15 * Math.pow(s, 0.7) },
  flutter: { filter: 'bandpass', Q: 1.2, freq: () => 1100, gain: (s) => 0.045 * s, lfo: 17 },
  engine:  { osc: 'sawtooth', filter: 'lowpass', Q: 0.8, freq: (s) => 350 + 800 * s, pitch: (s) => 62 + 90 * s, gain: (s) => 0.36 * (0.08 + 0.92 * s) },
};

// ctx: an AudioContext. bufs: decoded samples by name ('entry-hit-step' ...). track: wraps each source node so the page can stop it.
// seconds: how long the object's trip lasts, in real time. level: overall loudness.
// elapsed: how long the trip has already been going when this is called (the cue fires a little after the walk starts).
// dest: where the sound goes (the page's limiter); the speaker if left out.
export function playEntrySound(ctx, bufs, plan, seconds, level = 0.5, track = (n) => n, elapsed = 0, dest = ctx.destination) {
  const t0 = ctx.currentTime + 0.01, from = clamp(elapsed / seconds, 0, 0.9), left = seconds * (1 - from);
  const voice = plan.voice || sizeVoice();
  const out = ctx.createGain();
  out.gain.value = level;
  out.connect(dest);
  let audible=0;
  const holdOutput = node => {
    audible++;
    node.addEventListener('ended',()=>{if(--audible===0)out.disconnect();},{once:true});
  };
  const damp=ctx.createBiquadFilter();damp.type='lowpass';damp.frequency.value=3100;damp.Q.value=.55;damp.connect(out);
  let lastContact=-Infinity;
  for (const h of plan.hits) {
    const when=(h.u-from)*seconds;
    if(when<=0)continue;
    if(h.v==='tap'&&when-lastContact<.035)continue;
    const replacement=h.v==='tap'?bufs.tap:h.v==='whoosh'?bufs['entry-air']:null;
    const buf=replacement||bufs['entry-hit-'+h.v];
    if (!buf) continue;
    const src = track(ctx.createBufferSource());
    src.buffer = buf;
    src.playbackRate.value = clamp((h.r || 1) * voice.pitch, 0.5, 1.8);
    const g = ctx.createGain();
    g.gain.value = h.a * (HIT_LEVEL[h.v] || 1) * voice.loud;
    src.connect(g); g.connect(damp);
    holdOutput(src);
    src.start(t0+when);
    if(h.v==='tap')lastContact=when;
  }
  const bed = plan.bed && BEDS[plan.bed.type];
  if (!bed || left < 0.1) { if(!audible)out.disconnect(); return; }
  const end = t0 + left + 0.04;
  const env = plan.bed.env.filter(([u]) => u >= from).map(([u, v]) => [(u - from) / (1 - from), v]);
  if (!env.length) { if(!audible)out.disconnect(); return; }
  let source;
  if (bed.osc) { source = track(ctx.createOscillator()); source.type = bed.osc; source.frequency.setValueCurveAtTime(curveOf(env, (s) => bed.pitch(s) * Math.sqrt(voice.pitch)), t0, left); }
  else { source = track(ctx.createBufferSource()); source.buffer = noiseBuffer(ctx); source.loop = true; }
  const f = ctx.createBiquadFilter();
  f.type = bed.filter; f.Q.value = bed.Q;
  f.frequency.setValueCurveAtTime(curveOf(env, (s) => bed.freq(s) * voice.pitch), t0, left);
  const g = ctx.createGain();
  g.gain.setValueCurveAtTime(curveOf(env, (s) => bed.gain(s) * voice.loud), t0, left);
  const fade = ctx.createGain();            // no click when it starts or stops
  fade.gain.setValueAtTime(0, t0); fade.gain.linearRampToValueAtTime(1, t0 + 0.05);
  fade.gain.setValueAtTime(1, Math.max(t0 + 0.05, end - 0.08)); fade.gain.linearRampToValueAtTime(0, end);
  source.connect(f); f.connect(g); g.connect(fade); fade.connect(out);
  if (bed.lfo) {                              // a fluttering wing: the sound beats a few times a second
    const lfo = track(ctx.createOscillator()), depth = ctx.createGain();
    lfo.frequency.value = bed.lfo; depth.gain.value = bed.gain(1) * 0.7 * voice.loud;
    lfo.connect(depth); depth.connect(g.gain);
    lfo.start(t0); lfo.stop(end);
  }
  holdOutput(source);source.start(t0); source.stop(end);
}
