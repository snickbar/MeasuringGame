// Hurry, the Rapid Fire rabbit, in the clock slot (top-left of the timer row).
// The slot shows one of 7 head-and-shoulders frames: calm and blink (idle), worried and panic (the clock running low),
// surprise (the answer is in), then cheer or wince (the reveal). Until the real pictures exist a simple drawn stand-in fills each frame.
//
// When the art arrives, put the 7 pictures in icons/rabbit/ as rabbit-head-<frame>.webp (calm, blink, worried, panic, surprise, cheer, wince)
// and set RF_RABBIT_ART to true; nothing else changes.
export const RF_RABBIT_ART = false;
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
export function rfRabbitStandIn(frame) {
  const a = EAR[frame] ?? EAR.calm, f = FACES[frame] ?? FACES.calm;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#fff" stroke="#8a6a4a" stroke-width="4" stroke-linejoin="round"><ellipse cx="35" cy="28" rx="9" ry="22" transform="rotate(${-a} 35 50)"/><ellipse cx="65" cy="28" rx="9" ry="22" transform="rotate(${a} 65 50)"/><circle cx="50" cy="62" r="30"/></g><g fill="#f4b6c2"><ellipse cx="35" cy="30" rx="4" ry="14" transform="rotate(${-a} 35 50)"/><ellipse cx="65" cy="30" rx="4" ry="14" transform="rotate(${a} 65 50)"/></g><ellipse cx="50" cy="68" rx="4.5" ry="3" fill="#e88aa0"/>${f}</svg>`;
}

// The slot's controller. set(frame) swaps the picture at once; idle() starts the blink (a short blink every few seconds while calm).
// reduced(): true when Animation: Reduced is on (no blinking; the frames still change because the face is information).
export function createRabbit(el, { reduced = () => false, art = RF_RABBIT_ART, rng = Math.random } = {}) {
  let frame = '', timers = [], idling = false;
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const html = (f) => art ? `<img src="icons/rabbit/rabbit-head-${f}.webp" alt="" draggable="false">` : rfRabbitStandIn(f);
  function set(next) {
    if (next === frame) return;
    frame = next; el.dataset.f = next; el.innerHTML = html(next);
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
    // The question is open: calm, blinking now and then; the clock calls follow() as the seconds change.
    idle() { clear(); idling = true; set('calm'); scheduleBlink(); },
    follow(secondsLeft) {
      const want = rfRabbitForSeconds(secondsLeft);
      if (want === 'calm') { if (frame !== 'calm' && frame !== 'blink') { set('calm'); } return; }
      clear(); idling = false; set(want);
    },
    get frame() { return frame; },
    destroy() { clear(); idling = false; },
  };
}
