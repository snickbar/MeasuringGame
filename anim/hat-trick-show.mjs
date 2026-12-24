// The theatre around Hat Trick: curtains, moving lights, smoke, confetti and flying stars. Decoration only: nothing here blocks a tap,
// and all of it is skipped with reduced motion.
const INK = ['#ffd23a', '#ff6b8b', '#6fd3ff', '#8be36a', '#c79bff', '#ffffff'], R = (a, b) => a + Math.random() * (b - a);
export function createHatTrickShow(screen, {reduced}) {
  const D = document;
  screen.insertAdjacentHTML('afterbegin', '<div class="ht-set" aria-hidden="true"><i class="wall"></i><i class="beam l"></i><i class="beam r"></i><i class="planks"></i><i class="drape l"></i><i class="drape r"></i><i class="swag gold"></i><i class="swag"></i></div>');
  screen.insertAdjacentHTML('beforeend', '<canvas class="ht-fx" aria-hidden="true"></canvas><div class="ht-cur" aria-hidden="true"><i></i><i></i><b></b></div>');
  const set = screen.querySelector('.ht-set'), cur = screen.querySelector('.ht-cur'), cv = screen.querySelector('.ht-fx'), c = cv.getContext('2d');
  let shut = 0, bits = [], going = false, last = 0; const flying = new Set();
  const push = list => { if (reduced() || D.hidden) return; bits = bits.concat(list).slice(-420); if (going) return; going = true; const k = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * k), H = Math.round(innerHeight * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } c.setTransform(k, 0, 0, k, 0, 0); last = performance.now(); requestAnimationFrame(tick); };
  function tick(now) {
    const dt = Math.min(.04, (now - last) / 1000); last = now; c.clearRect(0, 0, innerWidth, innerHeight); bits = bits.filter(b => (b.t += dt) < b.life && b.y < innerHeight + 30);
    for (const b of bits) {
      if (b.t < 0) continue; const u = b.t / b.life; b.vy += b.g * dt; b.vx *= 1 - b.drag * dt; b.vy *= 1 - b.drag * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.save(); c.translate(b.x, b.y);
      if (b.smoke) { const r = b.r * (.45 + .75 * Math.sqrt(u)); c.globalAlpha = 1 - u * u; c.fillStyle = '#6e4aa8'; c.beginPath(); c.arc(0, 0, r + 2, 0, 7); c.fill(); c.fillStyle = b.ink; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); }
      else { c.globalAlpha = Math.min(1, (1 - u) * 4); c.rotate(b.a += b.spin * dt); c.scale(1, Math.cos(b.t * b.flip)); c.fillStyle = b.ink; c.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); }
      c.restore();
    }
    if (bits.length) requestAnimationFrame(tick); else { going = false; c.clearRect(0, 0, innerWidth, innerHeight); }
  }
  const add = (node, ms) => { screen.append(node); flying.add(node); const done = () => { flying.delete(node); node.remove(); }; if (ms) setTimeout(done, ms); return done; };
  const show = {
    light(mode) { set.dataset.light = mode || ''; for (const b of set.querySelectorAll('.beam')) for (const a of b.getAnimations?.() || []) a.updatePlaybackRate(mode ? 3 : 1); },   // speeds up from where the beams are: a new CSS duration made them jump
                          // '' normal, 'dim' for the reveal, 'encore' for the last question
    curtain(words = '', hold = 620) {                                      // starts closed over the new screen, then parts
      if (reduced()) return; clearTimeout(shut); cur.dataset.on = 'shut'; cur.lastChild.textContent = words; void cur.offsetWidth;
      shut = setTimeout(() => { cur.dataset.on = 'open'; shut = setTimeout(() => { cur.dataset.on = ''; }, 900); }, hold);
    },
    banner(text, kind = '') { screen.querySelector('.ht-banner')?.remove(); const b = D.createElement('div'); b.className = 'ht-banner ' + kind; b.textContent = text; b.setAttribute('aria-hidden', 'true'); add(b, 2300); },
    shake(el) { if (!reduced()) el?.animate([0, -7, 6, -4, 3, 0].map(x => ({transform: `translateX(${x}px)`})), {duration: 320}); },
    smoke(x, y, w = 90) { push(Array.from({length: 15}, (_, i) => ({smoke: true, x: x + R(-.5, .5) * w, y: y + R(-8, 8), vx: R(-70, 70), vy: R(-85, 15), g: -40, drag: 2.4, r: R(9, 19), t: -R(0, .07), life: R(.4, .7), ink: i % 3 ? '#ffffff' : '#e3d4fb'}))); },
    confetti(x, y, n = 40, force = 420, wide = 1) { push(Array.from({length: n}, (_, i) => { const a = -Math.PI / 2 + R(-1, 1) * wide, v = force * R(.35, 1); return {x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, drag: 1.1, r: R(3, 5.5), a: R(0, 6), spin: R(-7, 7), flip: R(5, 12), t: -R(0, .06), life: R(1.3, 2.4), ink: INK[i % INK.length]}; })); },
    cannons() { show.confetti(0, innerHeight * .72, 55, 900, .5); show.confetti(innerWidth, innerHeight * .72, 55, 900, .5); },
    sparks(x, y, n = 9, reach = 46) {
      if (reduced()) return;
      for (let i = 0; i < n; i++) { const s = D.createElement('i'), a = Math.random() * 6.28, d = reach * (.4 + Math.random() * .6); s.className = 'ht-spark'; const done = add(s);
        s.animate([{transform: `translate(${x - 6}px,${y - 6}px) scale(1.2)`, opacity: 1}, {transform: `translate(${x - 6 + Math.cos(a) * d}px,${y - 6 + Math.sin(a) * d}px) scale(0) rotate(160deg)`, opacity: .8}], {duration: 480 + Math.random() * 320, easing: 'cubic-bezier(.2,.8,.4,1)'}).onfinish = done; }
    },
    fly(n, from, to, {ms = 520, lift = 70, spin = 360} = {}) {
      if (reduced() || !from || !to) return Promise.resolve();
      const s = D.createElement('div'), size = 44; s.className = 'ht-star ht-fly'; s.style.cssText = `width:${size}px;height:${size}px;font-size:16px`; s.textContent = n; const done = add(s);
      const at = (x, y, k, r) => `translate(${x - size / 2}px,${y - size / 2}px) scale(${k}) rotate(${r}deg)`, [x0, y0, w0] = from, [x1, y1, w1] = to, frames = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12; frames.push({transform: at(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * lift, (w0 + (w1 - w0) * t) / size, spin * t)}); }
      return s.animate(frames, {duration: ms, easing: 'ease-in-out', fill: 'forwards'}).finished.catch(() => {}).then(done);
    },
    clear() { flying.forEach(n => n.remove()); flying.clear(); bits = []; clearTimeout(shut); cur.dataset.on = ''; },
  };
  return show;
}
