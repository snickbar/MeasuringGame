// Hurry, the Rapid Fire rabbit, in the clock slot (top-left of the timer row).
// The slot shows one of 7 head-and-shoulders frames: calm and blink (idle), worried and panic (the clock running low),
// surprise (the answer is in), then cheer or wince (the reveal). The pictures are icons/rabbit/rabbit-head-<frame>.webp.
// The full-body sequences (intro, ad offer, end screen) have their own drawn frames.
// The simple drawn stand-ins stay as the fallback: set RF_RABBIT_ART / RF_RABBIT_BODY_ART to false to use them (the tests draw them too).
import {chooseRigReaction} from './rig-reaction-variety.mjs';
import {attachRabbitRig,preloadRabbitRig} from './rapid-rabbit-rig.mjs';
import {attachDrawnRabbit,preloadDrawnRabbit} from './rapid-rabbit-drawn.mjs';
export const RF_RABBIT_ART = true;
export const RF_RABBIT_BODY_ART = true;
export const RF_RABBIT_FRAMES = ['calm', 'blink', 'worried', 'panic', 'surprise', 'cheer', 'wince'];
export const RF_WORRIED_SECONDS = 5, RF_PANIC_SECONDS = 3;   // panic matches the red clock and the fast tick

// Which frame the clock slot shows while a question is open: calm, then worried, then panic as the seconds run out.
export function rfRabbitForSeconds(secondsLeft) {
  if (secondsLeft <= RF_PANIC_SECONDS) return 'panic';
  if (secondsLeft <= RF_WORRIED_SECONDS) return 'worried';
  return 'calm';
}

// ---- the stand-in drawings (one head, a different face per frame) ----
const EAR = { calm: 8, blink: 8, worried: 16, panic: 30, surprise: 2, cheer: 12, wince: 40 };
const FACES = {
  calm: '<circle cx="39" cy="58" r="4" fill="#4a2c12"/><circle cx="61" cy="58" r="4" fill="#4a2c12"/><path d="M44 77Q50 81 56 77" fill="none" stroke="#4a2c12" stroke-width="3" stroke-linecap="round"/>',
  blink: '<path d="M34 59Q39 63 44 59M56 59Q61 63 66 59" fill="none" stroke="#4a2c12" stroke-width="3" stroke-linecap="round"/><path d="M44 77Q50 81 56 77" fill="none" stroke="#4a2c12" stroke-width="3" stroke-linecap="round"/>',
  worried: '<circle cx="39" cy="58" r="5.5" fill="#4a2c12"/><circle cx="61" cy="58" r="5.5" fill="#4a2c12"/><path d="M32 49L45 52M68 49L55 52" stroke="#4a2c12" stroke-width="3" stroke-linecap="round"/><path d="M44 79H56" stroke="#4a2c12" stroke-width="3" stroke-linecap="round"/><path d="M72 42Q76 48 72 51Q68 48 72 42Z" fill="#6ec1ea"/>',
  panic: '<circle cx="39" cy="58" r="8" fill="#fff" stroke="#4a2c12" stroke-width="2.5"/><circle cx="61" cy="58" r="8" fill="#fff" stroke="#4a2c12" stroke-width="2.5"/><circle cx="39" cy="58" r="2.2" fill="#4a2c12"/><circle cx="61" cy="58" r="2.2" fill="#4a2c12"/><ellipse cx="50" cy="79" rx="6" ry="5" fill="#7a2a22"/><path d="M76 40Q80 47 76 50Q72 47 76 40ZM24 44Q28 51 24 54Q20 51 24 44ZM82 62Q85 67 82 70Q79 67 82 62Z" fill="#6ec1ea"/>',
  surprise: '<circle cx="39" cy="57" r="6" fill="#4a2c12"/><circle cx="61" cy="57" r="6" fill="#4a2c12"/><circle cx="41" cy="55" r="1.8" fill="#fff"/><circle cx="63" cy="55" r="1.8" fill="#fff"/><ellipse cx="50" cy="79" rx="4" ry="5" fill="#7a2a22"/>',
  cheer: '<path d="M33 60Q39 52 45 60M55 60Q61 52 67 60" fill="none" stroke="#4a2c12" stroke-width="3.2" stroke-linecap="round"/><path d="M38 72Q50 90 62 72Z" fill="#7a2a22" stroke="#4a2c12" stroke-width="2.5" stroke-linejoin="round"/><circle cx="31" cy="68" r="4.5" fill="#f4a0a8" opacity=".7"/><circle cx="69" cy="68" r="4.5" fill="#f4a0a8" opacity=".7"/><path d="M80 24l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5zM14 30l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill="#f0b429"/>',
  wince: '<path d="M33 54L45 59L33 64M67 54L55 59L67 64" fill="none" stroke="#4a2c12" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 78L43 75L47 79L51 75L55 79L58 75" fill="none" stroke="#4a2c12" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="68" cy="68" r="4.5" fill="#f4a0a8" opacity=".7"/><path d="M74 44Q78 50 74 53Q70 50 74 44Z" fill="#6ec1ea"/>',
};
function headInner(frame) {
  const a = EAR[frame] ?? EAR.calm, f = FACES[frame] ?? FACES.calm;
  return `<g fill="#fff" stroke="#8a6a4a" stroke-width="4" stroke-linejoin="round"><ellipse cx="35" cy="28" rx="9" ry="22" transform="rotate(${-a} 35 50)"/><ellipse cx="65" cy="28" rx="9" ry="22" transform="rotate(${a} 65 50)"/><circle cx="50" cy="62" r="30"/></g><g fill="#f4b6c2"><ellipse cx="35" cy="30" rx="4" ry="14" transform="rotate(${-a} 35 50)"/><ellipse cx="65" cy="30" rx="4" ry="14" transform="rotate(${a} 65 50)"/></g><ellipse cx="50" cy="68" rx="4.5" ry="3" fill="#e88aa0"/>${f}`;
}
export function rfRabbitStandIn(frame) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${headInner(frame)}</svg>`;
}

// The slot's controller. set(frame) swaps the picture at once; idle() starts the blink (a short blink every few seconds while calm).
// reduced(): true when Animation: Reduced is on (no blinking; the frames still change because the face is information).
export function createRabbit(el, { reduced = () => false, art = RF_RABBIT_ART, rng = Math.random } = {}) {
  let frame = '', timers = [], idling = false;
  const rig=art?attachRabbitRig(el,{head:true,reduced,variant:chooseRigReaction('rabbit','intro')}):null;
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const html = (f) => art ? `<img src="icons/rabbit/rabbit-head-${f}.webp" alt="" draggable="false">` : rfRabbitStandIn(f);
  function set(next) {
    if (next === frame) return;
    frame = next; el.dataset.f = next;if(rig)rig.set(next);else el.innerHTML = html(next);
  }
  function scheduleBlink() {
    if (!idling || reduced()) return;
    timers.push(setTimeout(() => {
      if (!idling || frame !== 'calm') return scheduleBlink();
      set('blink');
      timers.push(setTimeout(() => { if (frame === 'blink') set('calm'); scheduleBlink(); }, 140));
    }, 2200 + rng() * 2600));
  }
  return {
    set(next) { clear(); idling = false; set(next); },
    relief() { rig?.relief(); },
    // The question is open: calm, blinking now and then; the clock calls follow() as the seconds change.
    idle() { clear(); idling = true; set('calm'); scheduleBlink(); },
    follow(secondsLeft) {
      const want = rfRabbitForSeconds(secondsLeft);
      if (want === 'calm') { if (frame !== 'calm' && frame !== 'blink') { set('calm'); } return; }
      clear(); idling = false; set(want);
    },
    get frame() { return frame; },
    destroy() { clear(); idling = false;rig?.destroy(); },
  };
}

// ---- full body: intro, ad offer and the end screen ----
export const RF_BODY_FRAMES = ['idle', 'wave-1', 'wave-2', 'beg-1', 'beg-2', 'cheer-1', 'cheer-2', 'sad-1', 'sad-2'];
// head = which head frame, dy/rot = how the whole figure sits, squat = legs squashed, la/ra = left and right hand, watch = where the gold watch is
const BODY = {
  'idle':    { head: 'calm',     dy: 0,   rot: 0, la: [52, 99],  ra: [84, 112], watch: [55, 104] },
  'wave-1':  { head: 'cheer',    dy: 0,   rot: 0, la: [52, 99],  ra: [94, 50],  watch: [55, 104] },
  'wave-2':  { head: 'cheer',    dy: 0,   rot: 0, la: [52, 99],  ra: [106, 58], watch: [55, 104] },
  'beg-1':   { head: 'worried',  dy: 0,   rot: 5, la: [50, 94],  ra: [70, 94],  watch: [61, 116] },
  'beg-2':   { head: 'surprise', dy: 1,   rot: 8, la: [57, 80],  ra: [63, 80],  watch: [61, 116] },
  'cheer-1': { head: 'cheer',    dy: 8,   rot: 0, la: [34, 108], ra: [86, 108], watch: null, squat: true },
  'cheer-2': { head: 'cheer',    dy: -16, rot: 0, la: [34, 48],  ra: [88, 44],  watch: [88, 38] },
  'sad-1':   { head: 'worried',  dy: 2,   rot: -3, la: [40, 112], ra: [80, 112], watch: [80, 124] },
  'sad-2':   { head: 'wince',    dy: 6,   rot: -6, la: [40, 114], ra: [80, 114], watch: [84, 134] },
};
export function rfRabbitBodyStandIn(frame) {
  const b = BODY[frame] ?? BODY.idle, sh = { l: [42, 82 + (b.squat ? 6 : 0)], r: [78, 82 + (b.squat ? 6 : 0)] };
  const arm = (from, to) => `<path d="M${from[0]} ${from[1]}L${to[0]} ${to[1]}" stroke="#8a6a4a" stroke-width="11" stroke-linecap="round"/><path d="M${from[0]} ${from[1]}L${to[0]} ${to[1]}" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/>`;
  const watch = b.watch ? `<path d="M${b.watch[0]} ${b.watch[1] - 6}L${b.watch[0]} ${b.watch[1] - 16}" stroke="#b07a10" stroke-width="2"/><circle cx="${b.watch[0]}" cy="${b.watch[1]}" r="7" fill="#f0b429" stroke="#8a5a10" stroke-width="2.5"/><path d="M${b.watch[0]} ${b.watch[1]}V${b.watch[1] - 4}M${b.watch[0]} ${b.watch[1]}H${b.watch[0] + 3}" stroke="#8a5a10" stroke-width="1.6"/>` : '';
  const squash = b.squat ? 0.62 : 1, ly = b.squat ? 134 : 132;
  const legs = `<ellipse cx="48" cy="${ly}" rx="10" ry="${8 * squash}" fill="#fff" stroke="#8a6a4a" stroke-width="3.5"/><ellipse cx="72" cy="${ly}" rx="10" ry="${8 * squash}" fill="#fff" stroke="#8a6a4a" stroke-width="3.5"/>`;
  const top = 70 + (b.squat ? 6 : 0), bodyH = b.squat ? 50 : 56;
  const torso = `<rect x="40" y="${top}" width="40" height="${bodyH}" rx="16" fill="#1f7a74" stroke="#0f4a46" stroke-width="3.5"/><path d="M52 ${top}L60 ${top + 9}L68 ${top}Z" fill="#fff" stroke="#8a6a4a" stroke-width="2"/><g fill="#f0b429">${[top + 18, top + 30, top + 42].filter((y) => y < top + bodyH - 6).map((y) => `<circle cx="60" cy="${y}" r="2.6"/>`).join('')}</g>`;
  const head = `<svg x="30" y="${6 + (b.squat ? 8 : 0)}" width="60" height="60" viewBox="0 0 100 100" overflow="visible">${headInner(b.head)}</svg>`;
  return `<svg viewBox="0 -18 120 168" aria-hidden="true" overflow="visible"><g transform="translate(0 ${b.dy}) rotate(${b.rot} 60 140)">${legs}${torso}${arm(sh.l, b.la)}${arm(sh.r, b.ra)}${watch}${head}</g></svg>`;
}

// What each place plays: [frame, ms] steps; `loop` restarts after `pause` ms, `hold` is the frame it settles on.
export const RF_BODY_PLAYS = {
  // The 'idle' picture has a worried mouth (he is checking his watch), so no screen rests on it: the intro rests on a smile, the cheer settles on the proud pose.
  intro: { steps: [['wave-1', 2200], ['wave-2', 200], ['wave-1', 200], ['wave-2', 200], ['wave-1', 200], ['wave-2', 200], ['wave-1', 200]], hold: 'wave-1', loop: true, pause: 1800, still: 'wave-1' },
  offer: { steps: [['beg-1', 400]], hold: 'beg-2', loop: false, still: 'beg-2' },
  cheer: { steps: [['cheer-1', 250], ['cheer-2', 260], ['cheer-1', 170], ['cheer-2', 260], ['cheer-1', 200]], hold: 'cheer-1', loop: true, pause: 3500, still: 'cheer-2' },
  sad:   { steps: [['sad-1', 400]], hold: 'sad-2', loop: false, still: 'sad-2' },
};

// How the run went, for the end screen's rabbit: cheer when it beats a modest bar (80% of the player's usual run, at least 3), otherwise sad.
export function rfEndMood(score, averageBefore = 0) {
  return score >= Math.max(3, Math.round(averageBefore * 0.8)) ? 'cheer' : 'sad';
}

export function createBodyRabbit(el, { mode = 'intro', reduced = () => false, art = RF_RABBIT_BODY_ART, key = '', variant = chooseRigReaction('rabbit',mode,key) } = {}) {
  const play = RF_BODY_PLAYS[mode] || RF_BODY_PLAYS.intro;
  let frame = '', timers = [], dead = false;
  if (art && el.ownerDocument?.createElement) {
    const fallback = play.still;
    el.innerHTML = `<img src="icons/rabbit/rabbit-body-${fallback}.webp" alt="" draggable="false">`;
    return attachDrawnRabbit(el, { mode: Object.hasOwn(RF_BODY_PLAYS, mode) ? mode : 'intro', reduced, variant });
  }
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const show = (f) => { if (f === frame || dead) return; frame = f; el.dataset.f = f; el.innerHTML = art ? `<img src="icons/rabbit/rabbit-body-${f}.webp" alt="" draggable="false">` : rfRabbitBodyStandIn(f); };
  function run() {
    let t = 0;
    for (const [f, ms] of play.steps) { later(() => show(f), t); t += ms; }
    later(() => { show(play.hold); if (play.loop) later(run, play.pause); }, t);
  }
  if (reduced()) show(play.still); else { show(play.steps[0][0]); run(); }
  return { get frame() { return frame; }, destroy() { dead = true; timers.forEach(clearTimeout); timers = []; } };
}

// Load every picture ahead of time so a frame swap never flashes empty.
let preloaded = false;
export function rfPreloadRabbit() {
  if (preloaded || typeof Image === 'undefined') return;
  preloaded = true;
  void preloadRabbitRig().catch(()=>{});
  const load = (name) => { const i = new Image(); i.src = `icons/rabbit/${name}.webp`; if (i.decode) i.decode().catch(() => {}); };
  if (RF_RABBIT_ART) RF_RABBIT_FRAMES.forEach((f) => load('rabbit-head-' + f));
  if (RF_RABBIT_BODY_ART) {
    preloadDrawnRabbit();
    new Set(Object.values(RF_BODY_PLAYS).map(play => play.still)).forEach(f => load('rabbit-body-' + f));
  }
}
