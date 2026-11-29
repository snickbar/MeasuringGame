// Pond home: a flamingo that smoothly changes legs and unfolds its wings when tapped, a stack of nine caterpillars
// whose top one blinks, nibbles a leaf and perks up when tapped (a tap lower down makes the stack wobble), plus a frog that croaks and
// hops between lily pads, a leaping fish, ripples, a dragonfly, swaying reeds and drifting clouds.
import { place, img, hit, every, watchActive } from './home-worlds-util.mjs';
import { FLAMINGO_ART, FLAMINGO_LEG_POSES, installFlamingo } from './home-flamingo.mjs';
import { FLAMINGO_BOUNDS } from './home-flamingo-art.mjs';
const D = 'anim/home-art/home-birds-bugs/';
export const SIZE = { width: 1029, height: 2222 };
const NAMES = ['plate', 'caterpillars-base', 'cat-top', 'leaf', 'frog-sit', 'frog-croak', 'frog-jump', 'fish',  'dragonfly-down',
  'reeds-l', 'reeds-r', 'cloud-1', 'cloud-2', 'cloud-3', 'ripple-2'];
// Position of an image inside a box, in percent of the box.
const at = (b, x, y, w) => `left:${((x - b.x) / b.w * 100).toFixed(3)}%;top:${((y - b.y) / b.h * 100).toFixed(3)}%;width:${(w / b.w * 100).toFixed(3)}%;`;
const FOOT = { x: 309, y: 1677 };
const FL = { x: 0, y: 440, w: 640, h: 1260 };
const CAT = { x: 592, y: 847, w: 267, h: 858 }, TOPC = { x: 641, y: 847, w: 193, h: 197 };
const FROG = { x: 340, y: 1340, w: 180, h: 140 };

export async function build(home, load, current) {
  await Promise.all([...NAMES.map(n => load(D + n + '.webp')),...FLAMINGO_ART.map(file=>load(D+file))]);
  if (!current()) return null;
  const root = document.createElement('div');
  root.id = 'home-art'; root.dataset.scene = 'birds-bugs';
  const flamingoArt=(file,cls,box)=>img(D+file,cls,at(FL,FL.x+box[0],FL.y+box[1],box[2]));
  const eye = (cx, cy) => `<i class="p-lid" style="left:${((cx - 11 - 49) / TOPC.w * 100).toFixed(2)}%;top:${((cy - 11) / TOPC.h * 100).toFixed(2)}%;width:${(22 / TOPC.w * 100).toFixed(2)}%;height:${(22 / TOPC.h * 100).toFixed(2)}%"></i>`;
  root.innerHTML = `<div class="hs-stage">
    ${img(D + 'plate.webp', 'hs-plate')}
    ${img(D + 'cloud-1.webp', 'p-cloud p-cloud-1', place(0, 522, 304))}${img(D + 'cloud-2.webp', 'p-cloud p-cloud-2', place(789, 474, 240))}${img(D + 'cloud-3.webp', 'p-cloud p-cloud-3', place(811, 642, 218))}
    ${[0, 1, 2].map(i => `<div class="p-dragon" style="${place(0, 0, 100, 100)}" data-i="${i}"><div class="p-dgr">${[['l', 'p-dg p-dg-l'], ['r', 'p-dg p-dg-r'], ['b', 'p-dg p-dg-b']].map(([k, c]) => img(D + 'dragonfly-down.webp', c, `left:0;top:24%;width:100%;animation-delay:${-i * .031}s`)).join('')}</div></div>`).join('')}
    ${img(D + 'reeds-l.webp', 'p-reeds p-reeds-l', place(-60, 1105, 210))}
    <div class="p-ripples" style="${place(FOOT.x - 80, FOOT.y - 22, 160, 44)}"><i></i><i></i><i></i></div>
    <div class="p-frog" style="${place(FROG.x, FROG.y, FROG.w, FROG.h)}" data-pose="sit">${img(D + 'frog-sit.webp', 'p-fr p-fr-sit', at(FROG, 388, 1393, 75))}${img(D + 'frog-croak.webp', 'p-fr p-fr-croak', at(FROG, 388, 1389, 75))}${img(D + 'frog-jump.webp', 'p-fr p-fr-jump', at(FROG, 375, 1380, 101))}</div>
    <div class="p-fish" style="${place(380, 1570, 75, 36)}">${img(D + 'fish.webp')}</div>
    <div class="p-flamingo" data-fl-mode="legs" data-fl-frame="0" style="${place(FL.x, FL.y, FL.w, FL.h)}">
      <div class="p-flamingo-wing" style="${at(FL,57,628,485)}height:${996/FL.h*100}%;">
        <svg viewBox="0 0 592 1216" aria-hidden="true"><defs><clipPath id="pond-wing-feathers"><path d="M332 665 Q299 691 242 705 L91 711 Q88 689 119 659 Q75 679 62 649 Q54 632 82 611 Q42 620 50 593 Q58 569 109 556 Q42 566 12 540 Q-9 522 2 504 Q8 491 51 497 L143 516 Q82 480 25 438 Q-6 415 14 385 Q44 389 155 451 Q104 392 86 344 Q72 306 86 299 Q98 300 125 332 L225 424 Q300 486 324 566Z"/></clipPath></defs><image href="${D}flamingo-up.webp" width="592" height="1216" clip-path="url(#pond-wing-feathers)"/></svg>
      </div>
      ${flamingoArt('flamingo-body-v3.webp','p-fixed-body',FLAMINGO_BOUNDS.body)}
      ${flamingoArt('flamingo-standing-leg-v3.webp','p-standing-leg',FLAMINGO_BOUNDS.standing)}
      ${FLAMINGO_LEG_POSES.map((pose,i)=>flamingoArt(`flamingo-leg-v3-${pose}.webp`,`p-leg-frame p-fl-frame-${i}`,FLAMINGO_BOUNDS.legs)).join('')}
    </div>
    <div class="p-stack" style="${place(CAT.x, CAT.y, CAT.w, CAT.h)}">
      ${img(D + 'caterpillars-base.webp', 'p-base')}
      <div class="p-top" style="${at(CAT, TOPC.x, TOPC.y, TOPC.w)}height:${(TOPC.h / CAT.h * 100).toFixed(3)}%">${img(D + 'cat-top.webp', 'p-top-img')}${eye(80, 76)}${eye(127, 83)}${img(D + 'leaf.webp', 'p-leaf', 'left:-12%;top:38%;width:28%')}</div>
    </div>
    ${img(D + 'reeds-r.webp', 'p-reeds p-reeds-r', place(800, 1295, 250))}
    ${hit('flamingo', 40, 680, 540, 1010, 'Make the flamingo spread its wings')}
    ${hit('top', 641, 847, 193, 200, 'Make the top caterpillar perk up')}
    ${hit('stack', 600, 1040, 270, 670, 'Wobble the caterpillar stack')}
    ${hit('frog', 380, 1385, 90, 80, 'Make the frog hop')}
    ${hit('reeds', 800, 1295, 229, 380, 'Rustle the reeds')}
  </div>`;

  function start(play, stopSound) {
    const q = s => root.querySelector(s), fl = q('.p-flamingo'), top = q('.p-top'), stack = q('.p-stack'), frog = q('.p-frog'), fish = q('.p-fish'), ripples = q('.p-ripples'), dragons = [...root.querySelectorAll('.p-dragon')];
    const timers = new Set(), stops = [];
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
    const flag = (el, key, ms) => { el.dataset[key] = ''; clearTimeout(el['_' + key]); el['_' + key] = later(() => { delete el.dataset[key]; }, ms); };
    let busy = false, hopping = false;
    const flamingo=installFlamingo(fl,{active:()=>gate.isActive(),splash});
    function splash() { ripples.dataset.burst = ''; flag(ripples, 'burst', 1500); }
    // Top caterpillar: blinks, now and then nibbles a leaf, and perks up when tapped.
    const WOBBLE = [{ transform: 'rotate(0)' }, { transform: 'rotate(-2.4deg)', offset: .14 }, { transform: 'rotate(2.2deg)', offset: .32 }, { transform: 'rotate(-1.5deg)', offset: .5 }, { transform: 'rotate(1deg)', offset: .68 }, { transform: 'rotate(-.4deg)', offset: .84 }, { transform: 'rotate(0)' }];
    function wobble() { stack.animate(WOBBLE, { duration: 1300, easing: 'ease-out' }); }
    function perk() {
      if (busy) return; busy = true;
      top.animate([{ transform: 'translateY(0) rotate(0) scale(1)' }, { transform: 'translateY(-3%) rotate(-3deg) scale(1.05)', offset: .2 }, { transform: 'translateY(-1.5%) rotate(3deg) scale(1.04)', offset: .4 }, { transform: 'translateY(-3%) rotate(-3deg) scale(1.05)', offset: .6 }, { transform: 'translateY(-1%) rotate(2deg) scale(1.02)', offset: .8 }, { transform: 'translateY(0) rotate(0) scale(1)' }], { duration: 1500, easing: 'ease-in-out' });
      flag(top, 'blink', 260); later(() => { busy = false; }, 1600);
    }
    function nibble() {
      if (busy) return; busy = true; top.dataset.eat = '';
      top.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-2.5deg) translateY(.8%)', offset: .15 }, { transform: 'rotate(1.2deg)', offset: .3 }, { transform: 'rotate(-2.5deg) translateY(.8%)', offset: .45 }, { transform: 'rotate(1.2deg)', offset: .6 }, { transform: 'rotate(-2deg) translateY(.6%)', offset: .78 }, { transform: 'rotate(0)' }], { duration: 3000, easing: 'ease-in-out' });
      later(() => { delete top.dataset.eat; busy = false; }, 3100);
    }
    // Frog: croaks, and hops to the other lily pad and back.
    function croak() { if (hopping) return; frog.dataset.pose = 'croak'; later(() => { if (!hopping) frog.dataset.pose = 'sit'; }, 1300); }
    const fp = (x, y) => `translate(${(x / FROG.w * 100).toFixed(2)}%,${(y / FROG.h * 100).toFixed(2)}%)`;
    function hop() {
      if (hopping) return; hopping = true; frog.dataset.pose = 'jump';
      const far = frog.dataset.at === 'far'; frog.dataset.dir = far ? 'back' : 'fwd'; const from = far ? [75, 52] : [0, 0], to = far ? [0, 0] : [75, 52];
      const a = frog.animate([{ transform: fp(...from) }, { transform: fp((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - 70), offset: .5 }, { transform: fp(...to) }], { duration: 800, easing: 'ease-in-out' });
      a.onfinish = () => { frog.dataset.dir = 'fwd'; frog.dataset.at = far ? 'near' : 'far'; frog.style.transform = far ? '' : fp(...to); frog.dataset.pose = 'sit'; hopping = false; splash(); };
    }
    // Fish: leaps out of the water and back in.
    function leap() {
      fish.style.visibility = 'visible';
      const a = fish.animate([{ transform: 'translate(0,0) rotate(-55deg)' }, { transform: 'translate(70%,-210%) rotate(-10deg)', offset: .5 }, { transform: 'translate(150%,0) rotate(55deg)' }], { duration: 1000, easing: 'ease-in-out' });
      a.onfinish = a.oncancel = () => { fish.style.visibility = 'hidden'; };
    }
    // Dragonflies: wings flap fast (see css); each dashes about erratically, pausing to hover, behind the other things.
    const flyers = dragons.map((el, i) => ({ el, x: 150 + i * 280, y: 900 + i * 90, ang: 0, live: false, t: null }));
    flyers.forEach(f => { f.el.style.transform = `translate(${f.x - 50}%,${f.y - 50}%)`; });
    function dash(f, quick) {
      if (!f.live) return;
      const nx = 40 + Math.random() * 860, ny = 760 + Math.random() * 620, dx = nx - f.x, dy = ny - f.y, d = Math.hypot(dx, dy) || 1;
      let ang = Math.atan2(dx, -dy) * 180 / Math.PI; while (ang - f.ang > 180) ang -= 360; while (ang - f.ang < -180) ang += 360;
      const dur = Math.max(260, Math.min(1100, d * (quick ? 1.1 : 2.1) + 150 * Math.random()));
      const sc = 0.95 + (f.el.dataset.i % 3) * 0.12;
      const a = f.el.animate([{ transform: `translate(${f.x - 50}%,${f.y - 50}%)` }, { transform: `translate(${nx - 50}%,${ny - 50}%)` }], { duration: dur, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'forwards' });
      f.el.firstElementChild.animate([{ transform: `rotate(${f.ang}deg) scale(${sc})` }, { transform: `rotate(${ang}deg) scale(${sc})` }], { duration: Math.min(dur, 420), easing: 'ease-out', fill: 'forwards' });
      f.x = nx; f.y = ny; f.ang = ang;
      f.t = later(() => dash(f), dur + 150 + Math.random() * (Math.random() < .35 ? 1400 : 350));
    }
    function scatter() { flyers.forEach(f => { clearTimeout(f.t); dash(f, true); }); }
    root.addEventListener('click', e => {
      const kind = e.target.closest('[data-w]')?.dataset.w; if (!kind || document.hidden || !home.classList.contains('active')) return;
      play(kind === 'frog' || kind === 'reeds' ? 1 : 0);
      if(!gate.isActive())return;
      if (kind === 'flamingo') flamingo.wings();
      else if (kind === 'top') perk();
      else if (kind === 'stack') { wobble(); if (!busy) flag(top, 'blink', 260); }
      else if (kind === 'frog') (Math.random() < .5 ? hop : croak)();
      else if (kind === 'reeds') { flag(root, 'rustle', 1600); scatter(); }
    });
    const gate = watchActive(home, root, on => {
      if (on) {
        stops.push(every(2800, 5200, () => flag(top, 'blink', 190)));
        stops.push(every(14000, 22000, nibble));
        stops.push(every(7000, 12000, flamingo.swapLegs));
        stops.push(every(8000, 14000, croak));
        stops.push(every(16000, 26000, hop));
        stops.push(every(12000, 20000, leap));
        flyers.forEach((f, i) => { f.live = true; later(() => dash(f), 300 + i * 450); });
        stops.push(every(5000, 9000, splash));
      } else { flamingo.stop();flyers.forEach(f => { f.live = false; clearTimeout(f.t); }); stops.splice(0).forEach(s => s()); stopSound(); }
    });
    return () => { gate.stop();flamingo.cleanup(); stops.forEach(s => s()); timers.forEach(clearTimeout); };
  }
  return { root, stage: root.firstElementChild, start, size: SIZE };
}
