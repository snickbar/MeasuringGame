// The magician pig: the High Stakes pig's own rig (pig-rig.mjs), plus juggling, conjuring and the hat trick.
import {preloadPigRig, pigRigPose, blendPigPose, drawPigRig} from './pig-rig.mjs';
let artPromise = null;
export const preloadHatPig = () => artPromise ??= Promise.all([preloadPigRig(), ...['bald', 'hat', 'star'].map(async name => { const i = new Image(); i.src = new URL(`../icons/hat-trick/${name}.webp`, import.meta.url).href; await i.decode(); return i; })])
  .then(([rig, bald, hat]) => ({...rig, bald, hat})).catch(e => { artPromise = null; throw e; });
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, mix = (a, b, x) => a + (b - a) * x;
export const HAT_UP_MS = 620, HAT_DOWN_MS = 480;
export const hatPigHtml = '<div class="ht-pig" aria-hidden="true"><canvas width="380" height="480"></canvas><div class="ht-air"></div><div class="ht-floor"></div></div>';

// One pig per screen. paint() keeps going only while live() says the screen is showing.
export function createHatPig({reduced, live}) {
  let art = null, box = null, raf = 0, air = [], shownAir = '', shownW = 0, dead = false;
  const pig = {mood: 'idle', since: 0, from: null, now: null, pick: 0, len: 0}, raw = document.createElement('canvas'); raw.width = raw.height = 256;
  preloadHatPig().then(a => { art = a; wake(); }, () => {});
  function mood(m, len = 0) { if (m === pig.mood && m !== 'tuck') return; Object.assign(pig, {mood: m, len, since: performance.now(), from: pig.now, pick: [0, 2, 3][Math.floor(Math.random() * 3)]}); wake(); }
  function pose(age, now) {
    const t = age / 1000, calm = reduced();
    if (pig.mood === 'conjure' && !calm) { const p = pigRigPose('win', 1500, 0, {still: true}); return {...p, l: 98 + 13 * Math.sin(t * 9), r: -132 + 13 * Math.sin(t * 9 + 1), held: 0, flight: -1, hop: -4 * Math.abs(Math.sin(t * 4.5)), face: 1}; }
    if (pig.mood === 'tuck' && !calm) {      // up and over, wobble as each star drops in, back on with a bounce
      const end = HAT_UP_MS + pig.len, up = age < HAT_UP_MS ? ease(age / HAT_UP_MS) : age < end ? 1 : 1 - ease((age - end) / HAT_DOWN_MS), over = age < HAT_UP_MS ? ease((age - 130) / 490) : age < end ? 1 : 1 - ease((age - end) / 400), p = pigRigPose('win', 1500, 0, {still: true});
      return {...p, l: mix(-32, 118, up), r: mix(-9, -138, up) + (up === 1 ? 7 * Math.sin(t * 11) : 0), held: 0, flight: -1, face: 1, hop: age > end + 440 ? -7 * Math.sin(Math.min(1, (age - end - 440) / 300) * Math.PI) : 0, hat: Math.max(0, up), hatTurn: over, hatShake: age > 1100 && age < end ? 2.2 * Math.sin(t * 34) : 0};
    }
    if (air.length && pig.mood !== 'lose') { const p = pigRigPose('idle', 0, 0, {still: true}), b = calm ? 0 : now / 1000 * 7; return {...p, l: 58 + 16 * Math.sin(b), r: -72 + 16 * Math.sin(b + 1.6), held: 0, flight: -1, face: pig.mood === 'win' ? 1 : 0, hop: calm ? 0 : -2 * Math.abs(Math.sin(b / 2))}; }
    const m = pig.mood === 'party' ? 'win' : ['conjure', 'tuck'].includes(pig.mood) ? 'win' : pig.mood;
    return {...pigRigPose(m, age, pig.pick, {still: calm, finale: pig.mood === 'party'}), held: 0, flight: -1};
  }
  function frame(now) {
    raf = 0; if (dead || !box?.isConnected || !art || !live()) return;
    if (pig.mood === 'tuck' && now - pig.since > HAT_UP_MS + HAT_DOWN_MS + 300 + pig.len) mood('win');
    const cv = box.querySelector('canvas'), target = pose(now - pig.since, now), w = Math.min(1, (now - pig.since) / 380);
    pig.now = pig.from && w < 1 ? blendPigPose(pig.from, target, w * w * (3 - 2 * w)) : target;
    drawPigRig(raw.getContext('2d'), art, pig.now);
    const c = cv.getContext('2d'); c.clearRect(0, 0, 380, 480); c.drawImage(raw, 28, 12, 190, 240, 0, 0, 380, 480);
    juggle(box.querySelector('.ht-air'), cv.clientWidth, now); raf = requestAnimationFrame(frame);
  }
  // Up from one hand, over the hat, down to the other, then passed back across his tummy. Always in front of him.
  function juggle(node, W, now) {
    if (!node) return; const key = air.join(); if (shownAir !== key || node.childElementCount !== air.length) { shownAir = key; node.innerHTML = air.map(n => `<span class="ht-star">${n}</span>`).join(''); node.dataset.heat = air.length; shownW = 0; }
    const n = air.length, size = W * .25; if (shownW !== W) { shownW = W; for (const s of node.children) s.style.cssText = `width:${size}px;height:${size}px;font-size:${size * .42}px`; }
    const t = reduced() ? .2 : now / (900 + 170 * n);
    [...node.children].forEach((s, i) => { let u = (t + i / n) % 1, x, y; if (u < .74) { u /= .74; x = -.5 + u; y = .56 - 2.5 * u * (1 - u); } else { u = (u - .74) / .26; x = .5 - u; y = .56 + .1 * Math.sin(u * Math.PI); }
      s.style.transform = `translate(${W * .5 + x * W * .98 - size / 2}px,${y * W * 1.05 - size / 2 + W * .16}px) rotate(${reduced() ? 0 : Math.sin(now / 260 + i) * 14}deg)`; });
  }
  function wake() { if (!raf && !dead && box) raf = requestAnimationFrame(frame); }
  const rect = () => box?.isConnected ? box.getBoundingClientRect() : null;
  // Loose stars lie around his feet; the badge has the real count, the picture stops at 16.
  const spot = i => [.5 + (i % 2 ? 1 : -1) * (.34 + .1 * ((i >> 1) % 4) + (i > 7 ? .06 : 0)), .93 - (i > 7 ? .1 : 0) + .035 * ((i * 7) % 3 - 1)];
  return {
    attach(node) { box = node; shownAir = ''; wake(); }, wake, mood, get mood_() { return pig.mood; },
    air(list) { air = [...list]; wake(); }, get juggling() { return air; },
    floor(n, words = 'loose') { const f = box?.querySelector('.ht-floor'); if (!f) return; f.dataset.n = n; f.innerHTML = n > 0 ? Array.from({length: Math.min(16, n)}, (_, i) => { const [x, y] = spot(i); return `<i style="left:${x * 100}%;top:${y * 100}%;rotate:${(i * 47) % 70 - 35}deg"></i>`; }).join('') + `<b>${n} ${words}</b>` : ''; },
    // Screen points: the hat's top, the turned-over hat's opening, and a place on the floor. [x, y, size]
    hat() { const r = rect(); return r ? [r.left + r.width * .5, r.top + r.height * .26, 20] : null; },
    opening() { const r = rect(); return r ? [r.left + r.width * .5, r.top + r.width * .05, 20] : null; },
    ground(i = 0) { const r = rect(); if (!r) return null; const [x, y] = spot(i % 16); return [r.left + r.width * x, r.top + r.height * y, r.width * .2]; },
    width: () => box?.clientWidth || 100,
    stop() { cancelAnimationFrame(raf); raf = 0; }, destroy() { dead = true; cancelAnimationFrame(raf); },
  };
}
