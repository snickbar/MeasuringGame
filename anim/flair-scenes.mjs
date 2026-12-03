// Winner-flair scenes: the bigger burst animations that play when the winner's card flips.
// Each scene draws only its own pictures on the flair layer (a fixed overlay). A scene never moves, lifts or shifts a card or anything
// else on the screen; it may add light, glow, water and shadow effects of its own.
// Everything is positioned with translate(-50%,-50%), so (x, y) is the picture's centre whatever its shape.
const TAU = Math.PI * 2;
const DEG = 180 / Math.PI;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (p) => p * p * (3 - 2 * p);
const easeOut = (p) => 1 - (1 - p) * (1 - p);
const fade = (t, end, span) => clamp((end - t) / span);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const tf = (x, y, rot = 0, sx = 1, sy = sx) => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${rot}deg) scale(${sx}, ${sy})`;

// Turns a picture to face the way it moves. The picture is drawn facing right (nat = 1) or left (nat = -1).
// It is mirrored (never turned upside down) when it goes the other way, then tilted to match the climb or dive.
export function faceSide(vx, vy, nat = 1) {
  const dir = vx < 0 ? -1 : 1;
  return { sx: dir * nat, rot: dir * Math.atan2(vy, Math.abs(vx)) * DEG };
}
// For pictures drawn pointing a known direction (head, in degrees, 0 = right, -90 = up).
export function faceFree(vx, vy, head = 0) { return Math.atan2(vy, vx) * DEG - head; }

function kit(c) {
  const { layer, pic } = c, cust = [], t0 = performance.now();
  const img = (name, w) => {
    const e = document.createElement("img");
    e.className = "flair-it"; e.alt = ""; e.src = pic(name); e.style.width = `${w}px`; e.style.opacity = 0;
    layer.appendChild(e); return e;
  };
  const box = (css) => {
    const d = document.createElement("div");
    d.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;will-change:transform;opacity:0;" + css;
    layer.appendChild(d); return d;
  };
  const add = (e, up) => cust.push({ e, up });
  const run = () => {
    function frame(now) {
      if (!layer.isConnected) return;
      const bt = now - t0;
      cust.slice().forEach((x) => { if (x.dead) return; if (!x.up(bt)) { x.dead = true; x.e.remove(); } });
      if (cust.some((x) => !x.dead)) requestAnimationFrame(frame); else layer.remove();
    }
    requestAnimationFrame(frame);
  };
  return { img, box, add, run };
}

// A little puff of coloured dots and sparkles that spreads out and falls. Used by several scenes.
function puff(c, k, x, y, color, bt0, n = 14, spread = 150) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), v = rnd(0.4, 1) * spread, sz = rnd(10, 22), life = rnd(650, 1100);
    const d = k.box(`width:${sz}px;height:${sz}px;border-radius:50%;background:radial-gradient(circle,#fff 0 25%,${color} 60%,transparent 72%);`);
    k.add(d, (bt) => {
      const p = (bt - bt0) / life; if (p >= 1) return false; if (p < 0) return true;
      d.style.opacity = 1 - p;
      d.style.transform = tf(x + Math.cos(a) * v * easeOut(p), y + Math.sin(a) * v * easeOut(p) + 50 * p * p, 0, 1 - p * 0.5);
      return true;
    });
  }
  for (let i = 0; i < 3; i++) {
    const s = k.img("disco-sparkle", rnd(22, 38)), a = rnd(0, TAU), v = rnd(30, 80), life = rnd(600, 900);
    k.add(s, (bt) => {
      const p = (bt - bt0) / life; if (p >= 1) return false; if (p < 0) return true;
      s.style.opacity = Math.sin(p * Math.PI);
      s.style.transform = tf(x + Math.cos(a) * v * p, y + Math.sin(a) * v * p, p * 90, 0.6 + 0.6 * p);
      return true;
    });
  }
}

// The dragon spray's three little pictures (soft glow dots in fire and ice colours, an ember, an ice sparkle), drawn once and reused.
let dragonSpriteCache = null;
function dragonSprites() {
  if (dragonSpriteCache) return dragonSpriteCache;
  const mk = (w, h, draw) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d"), w, h); return cv; };
  const blob = (col) => mk(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 45); r.addColorStop(0, col); r.addColorStop(0.38, col); r.addColorStop(0.58, col + "cc"); r.addColorStop(0.76, col + "00"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  dragonSpriteCache = {
    fire: ["#fff6c2", "#ffc23a", "#ff7a1f", "#e8401a"].map(blob), ice: ["#ffffff", "#c9f1ff", "#7fd3ff", "#4a9bff"].map(blob),
    ember: mk(24, 56, (g) => {
      const r = g.createLinearGradient(0, 12, 0, 44); r.addColorStop(0, "#fffbe0"); r.addColorStop(0.45, "#ffd23a"); r.addColorStop(1, "#ff7a1f");
      g.shadowColor = "#ff8a2a"; g.shadowBlur = 6; g.fillStyle = r; g.strokeStyle = "#c8400f"; g.lineWidth = 1.2;
      g.beginPath(); g.roundRect(8, 12, 8, 32, 4); g.fill(); g.shadowBlur = 0; g.stroke();
    }),
    sparkle: mk(64, 64, (g) => {
      g.shadowColor = "#1f6fd8"; g.shadowBlur = 5; g.fillStyle = "#fff";
      g.beginPath(); g.moveTo(32, 5); g.quadraticCurveTo(32, 32, 59, 32); g.quadraticCurveTo(32, 32, 32, 59); g.quadraticCurveTo(32, 32, 5, 32); g.quadraticCurveTo(32, 32, 32, 5); g.fill();
      g.shadowColor = "#5cc3ff"; g.shadowBlur = 9; g.fill();
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 12); r.addColorStop(0, "#fff"); r.addColorStop(0.5, "#9fe3ff"); r.addColorStop(1, "#9fe3ff00"); g.shadowBlur = 0; g.fillStyle = r; g.fillRect(20, 20, 24, 24);
    }),
  };
  return dragonSpriteCache;
}

const SCENES = {
  // Water rises from the bottom, rubber ducks drop in from the top, land on the surface and bob.
  ducks(c, k) {
    const { W, H, f } = c, L = f.life, wh = H * 0.3, restTop = H - wh, N = 12;
    const NS = "http://www.w3.org/2000/svg", per = 90, wave = k.box(`width:${W + per * 2}px;height:${wh + 60}px;`);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", W + per * 2); svg.setAttribute("height", wh + 60); svg.style.cssText = "display:block;overflow:visible";
    let d = `M0 14`; for (let x = 0; x <= W + per * 2; x += 15) d += ` L${x} ${14 + Math.sin(x / per * TAU) * 6}`;
    d += ` L${W + per * 2} ${wh + 60} L0 ${wh + 60} Z`;
    svg.innerHTML = `<defs><linearGradient id="fw-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd4ff" stop-opacity=".92"/><stop offset="1" stop-color="#1d7fd6" stop-opacity=".88"/></linearGradient></defs><path d="${d}" fill="url(#fw-water)" stroke="#d6f2ff" stroke-width="3"/>`;
    wave.appendChild(svg);
    c.layer.insertBefore(wave, c.layer.firstChild);
    const riseMs = 900, drainAt = L - 1000;
    k.add(wave, (bt) => {
      if (bt >= L) return false;
      const rise = ease(clamp(bt / riseMs)), drain = ease(clamp((bt - drainAt) / 900)), top = H - wh * rise + wh * drain;
      wave.style.opacity = Math.min(1, bt / 200) * (1 - drain * 0.4);
      wave.style.transform = `translate(${-per + ((bt / 18) % per)}px, ${top - 14}px)`;
      return true;
    });
    for (let i = 0; i < N; i++) {
      const sz = c.size * rnd(1.25, 1.7), x0 = W * (i + 0.5) / N + rnd(-W * 0.03, W * 0.03), dl = 250 + i * rnd(150, 210), fall = rnd(750, 1000);
      const dir = Math.random() < 0.5 ? -1 : 1, ph = rnd(0, TAU), sway = rnd(8, 18), name = c.f.pics[i % c.f.pics.length];
      const e = k.img(name, sz), surf = restTop - sz * 0.2 + rnd(-6, 10);
      let landed = false;
      k.add(e, (bt) => {
        if (bt >= L) return false;
        const t = bt - dl, out = fade(bt, L, 700);
        if (t < 0) { e.style.opacity = 0; return true; }
        const p = clamp(t / fall), drift = dir * 0.012 * t;
        let y, rot = 0, sq = 1;
        if (p < 1) { y = -sz + (surf + sz) * p * p; rot = dir * Math.sin(p * 6 + ph) * 10; }
        else { if (!landed) { landed = true; if (i % 2 === 0) c.sfx("splash", rnd(0.9, 1.15), 0.7); if (i % 3 === 1) c.sfx("quack", rnd(0.9, 1.2), 0.8); } const s = t - fall; y = surf + Math.sin(s / 330 + ph) * 5 + 7 * Math.exp(-s / 260); rot = Math.sin(s / 520 + ph) * 6; sq = 1 + 0.12 * Math.exp(-s / 160) * Math.sin(s / 60); }
        e.style.opacity = Math.min(1, t / 120) * out;
        e.style.transform = tf(x0 + drift + Math.sin(t / 700 + ph) * sway * (p < 1 ? 0.4 : 1), y, rot, dir * sq, 1 / sq);
        return true;
      });
    }
  },

  // Bees buzz back and forth across the screen in fast, almost straight lines.
  bees(c, k) {
    const { W, H, f } = c, N = 9;
    for (let i = 0; i < N; i++) {
      const sz = c.size * rnd(1.05, 1.35), name = f.pics[i % f.pics.length], e = k.img(name, sz);
      const legs = [], speed = W * rnd(0.85, 1.25), startDl = rnd(0, 1100);
      let dir = Math.random() < 0.5 ? 1 : -1, x = dir > 0 ? -sz : W + sz, y = rnd(H * 0.08, H * 0.88), t = startDl;
      for (let g = 0; g < 4; g++) {
        const x2 = dir > 0 ? W + sz : -sz, y2 = clamp(y + rnd(-H * 0.16, H * 0.16), H * 0.06, H * 0.92), dur = Math.abs(x2 - x) / speed * 1000;
        legs.push({ t0: t, t1: t + dur, x, y, x2, y2, dir }); t += dur + rnd(60, 220); x = x2; y = y2; dir = -dir;
      }
      const end = t, ph = rnd(0, TAU);
      k.add(e, (bt) => {
        if (bt >= end) return false;
        const lg = legs.find((l) => bt >= l.t0 && bt <= l.t1);
        if (!lg) { e.style.opacity = 0; return true; }
        const p = (bt - lg.t0) / (lg.t1 - lg.t0), px = lg.x + (lg.x2 - lg.x) * p, py = lg.y + (lg.y2 - lg.y) * p;
        // a quick buzz: tiny shakes, never a squash
        const bx = Math.sin(bt / 23 + ph) * 1.6, by = Math.sin(bt / 17 + ph * 2) * 2.4;
        const o = faceSide(lg.x2 - lg.x, lg.y2 - lg.y, 1);
        e.style.opacity = 1;
        e.style.transform = tf(px + bx, py + by, o.rot * 0.6 + Math.sin(bt / 29 + ph) * 3, o.sx, 1);
        return true;
      });
    }
  },

  // Ladybugs skitter up from the bottom of the screen; one climbs out of the card and looks around.
  ladybugs(c, k) {
    const { W, H, f, r, cx, cy } = c, N = 15;
    for (let i = 0; i < N; i++) {
      const sz = c.size * rnd(0.95, 1.3), e = k.img(f.pics[i % f.pics.length], sz), x0 = rnd(sz, W - sz), dl = rnd(0, 1500), wob = rnd(10, 26), ph = rnd(0, TAU), base = rnd(0.28, 0.4);
      let prog = 0, last = null, px = x0, py = H + sz, hx = 0, hy = -1, done = false;
      k.add(e, (bt) => {
        const t = bt - dl; if (done) return false;
        if (t < 0) { e.style.opacity = 0; last = bt; return true; }
        const dt = Math.min(50, bt - last); last = bt;
        // skitter: short fast dashes with tiny pauses
        const burst = Math.pow(Math.max(0, Math.sin(t / 150 + ph * 3)), 0.6);
        prog += (H + sz * 2) * base * (0.1 + 1.9 * burst) * dt / 1000;
        const nx = x0 + Math.sin(prog / 38 + ph) * wob + Math.sin(prog / 11) * 3, ny = H + sz - prog;
        const dx = nx - px, dy = ny - py; if (Math.hypot(dx, dy) > 0.2) { hx += (dx / Math.hypot(dx, dy) - hx) * 0.35; hy += (dy / Math.hypot(dx, dy) - hy) * 0.35; }
        px = nx; py = ny;
        if (py < -sz) { done = true; return false; }
        e.style.opacity = 1;
        e.style.transform = tf(px, py, faceFree(hx, hy, -90) + Math.sin(t / 55 + ph) * 5, 1);
        return true;
      });
    }
    // the one that comes out of the card
    const sz = c.size * 1.7, e = k.img("ladybug-red", sz), dl = 350, outMs = 750, topY = r.top - sz * 0.45;
    const look = [[0, 0], [0.18, -50], [0.4, -50], [0.52, 42], [0.76, 42], [0.88, -18], [1, 0]]; // time fraction, turn in degrees
    const lookMs = 2200;
    k.add(e, (bt) => {
      const t = bt - dl; if (t < 0) { e.style.opacity = 0; return true; }
      const total = outMs + lookMs + 900; if (t > total) return false;
      e.style.opacity = 1;
      if (t < outMs) { const p = easeOut(t / outMs); e.style.transform = tf(cx, cy + (topY - cy) * p, Math.sin(t / 45) * 4, 0.35 + 0.65 * p); return true; }
      if (t < outMs + lookMs) {
        const q = (t - outMs) / lookMs; let a = 0;
        for (let j = 1; j < look.length; j++) if (q <= look[j][0]) { const [q0, a0] = look[j - 1], [q1, a1] = look[j]; a = a0 + (a1 - a0) * ease((q - q0) / (q1 - q0)); break; }
        e.style.transform = tf(cx + Math.sin(t / 380) * 2, topY - Math.abs(Math.sin(t / 700)) * 3, a + Math.sin(t / 60) * 2, 1);
        return true;
      }
      const q = (t - outMs - lookMs) / 900; e.style.transform = tf(cx, topY - q * q * (topY + sz * 2), Math.sin(t / 55) * 5, 1); e.style.opacity = 1;
      return true;
    });
  },

  // Origami cranes glide across the screen, always facing the way they fly.
  cranes(c, k) {
    const { W, H, f } = c, N = 9;
    for (let i = 0; i < N; i++) {
      const sz = c.size * rnd(1.1, 1.6), e = k.img(f.pics[i % f.pics.length], sz), dir = i % 2 ? -1 : 1, dl = i * rnd(230, 330), dur = rnd(2600, 3600);
      const y0 = rnd(H * 0.1, H * 0.8), y1 = clamp(y0 + rnd(-H * 0.25, H * 0.25), H * 0.06, H * 0.9), x0 = dir > 0 ? -sz : W + sz, x1 = dir > 0 ? W + sz : -sz, amp = rnd(14, 34), ph = rnd(0, TAU);
      k.add(e, (bt) => {
        const t = bt - dl; if (t < 0) { e.style.opacity = 0; return true; } if (t > dur) return false;
        const p = t / dur, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p + Math.sin(p * 9 + ph) * amp;
        const vy = (y1 - y0) / dur + Math.cos(p * 9 + ph) * amp * 9 / dur, o = faceSide(x1 - x0, vy * dur * 0.6, -1); // the crane is drawn facing left
        e.style.opacity = Math.min(1, p * 8) * fade(p, 1, 0.08);
        e.style.transform = tf(x, y, clamp(o.rot, -28, 28), o.sx, 1);
        return true;
      });
    }
  },

  // Fish swim across the screen at random heights and speeds, each in its own direction, each one facing the way it swims.
  fish(c, k) {
    const { W, H, f } = c, N = 17;
    for (let i = 0; i < N; i++) {
      const sz = c.size * rnd(1.1, 1.6), e = k.img(f.pics[Math.floor(Math.random() * f.pics.length)], sz), dir = Math.random() < 0.5 ? 1 : -1;
      const dl = rnd(0, 2400), dur = rnd(2300, 4300), y0 = rnd(H * 0.06, H * 0.92), drift = rnd(-H * 0.12, H * 0.12), ph = rnd(0, TAU), wob = rnd(5, 14), f1 = rnd(260, 520);
      const sx0 = dir > 0 ? -sz : W + sz, sx1 = dir > 0 ? W + sz : -sz, surge = rnd(0.15, 0.45), sph = rnd(0, TAU);
      k.add(e, (bt) => {
        const t = bt - dl; if (t < 0) { e.style.opacity = 0; return true; } if (t > dur) return false;
        const p = t / dur, pp = clamp(p + Math.sin(p * 9 + sph) * 0.03 * surge * 6), x = sx0 + (sx1 - sx0) * pp, y = clamp(y0 + drift * p + Math.sin(t / f1 + ph) * wob, -sz, H + sz);
        e.style.opacity = Math.min(1, p * 12) * fade(p, 1, 0.06);
        e.style.transform = tf(x, y, Math.sin(t / (f1 * 0.6) + ph) * 6 + Math.atan2(drift / dur, 0.3) * dir * 20, dir, 1);
        return true;
      });
    }
  },

  // Cards are dealt out from the winner's card; dice are thrown and bounce along the bottom of the screen.
  dice(c, k) {
    const { W, H, cx, cy } = c, L = c.f.life, floor = H - c.size * 1.2;
    const cards = ["card-spade", "card-heart"], nCards = 9;
    for (let i = 0; i < nCards; i++) {
      const sz = c.size * rnd(1.6, 2.1), e = k.img(cards[i % 2], sz), dl = 250 + i * 140, fly = rnd(520, 700);
      const a = (i / nCards) * TAU + rnd(-0.3, 0.3), reach = rnd(0.28, 0.46), tx = clamp(cx + Math.cos(a) * W * reach * 1.2, sz, W - sz), ty = clamp(cy + Math.sin(a) * H * reach, sz, H - sz);
      const spin = rnd(500, 760) * (i % 2 ? 1 : -1), rest = rnd(-28, 28);
      k.add(e, (bt) => {
        const t = bt - dl; if (t < 0) { e.style.opacity = 0; return true; } if (bt > L) return false;
        const p = clamp(t / fly), q = easeOut(p), arc = Math.sin(p * Math.PI) * -60;
        e.style.opacity = Math.min(1, t / 80) * fade(bt, L, 700);
        e.style.transform = tf(cx + (tx - cx) * q, cy + (ty - cy) * q + arc, spin * (1 - q) + rest, 0.3 + 0.7 * q);
        return true;
      });
    }
    const nDice = 7;
    for (let i = 0; i < nDice; i++) {
      const sz = c.size * rnd(1.3, 1.7), e = k.img(i % 2 ? "die-red" : "die-white", sz), dl = 150 + i * 190, side = i % 2 ? 1 : -1;
      let x = cx, y = cy, vx = side * rnd(120, 320) + rnd(-60, 60), vy = -rnd(620, 880), rot = rnd(0, 360), vr = rnd(-540, 540), last = null, bounces = 0;
      k.add(e, (bt) => {
        const t = bt - dl; if (t < 0) { e.style.opacity = 0; last = bt; return true; } if (bt > L) return false;
        const dt = Math.min(0.04, (bt - last) / 1000); last = bt;
        vy += 1500 * dt; x += vx * dt; y += vy * dt; rot += vr * dt;
        if (x < sz / 2) { x = sz / 2; vx = Math.abs(vx) * 0.8; } if (x > W - sz / 2) { x = W - sz / 2; vx = -Math.abs(vx) * 0.8; }
        if (y > floor) { y = floor; if (Math.abs(vy) > 90) { vy = -Math.abs(vy) * 0.52; vx *= 0.72; vr *= 0.65; bounces++; } else { vy = 0; vx *= 0.9; vr *= 0.85; } }
        e.style.opacity = Math.min(1, t / 80) * fade(bt, L, 700);
        e.style.transform = tf(x, y, rot, 1);
        return true;
      });
    }
  },

  // Shooting stars cross the whole screen in straight lines (each in its own direction), each with a glowing trail.
  shootingstars(c, k) {
    const { W, H, f } = c, N = 18, colors = { "shootingstar-gold": "#ffd54a", "shootingstar-ice": "#8fdcff", "shootingstar-pink": "#ff8ccb" };
    const edge = () => { // a point just outside the screen, on a random side
      const m = 90, s = Math.floor(Math.random() * 4);
      return s === 0 ? [rnd(0, W), -m] : s === 1 ? [W + m, rnd(0, H)] : s === 2 ? [rnd(0, W), H + m] : [-m, rnd(0, H)];
    };
    for (let i = 0; i < N; i++) {
      const name = f.pics[i % f.pics.length], col = colors[name] || "#ffd54a", sz = c.size * rnd(1.1, 1.5);
      let a = edge(), b = edge(); for (let tries = 0; tries < 8 && Math.hypot(a[0] - b[0], a[1] - b[1]) < Math.min(W, H) * 0.9; tries++) b = edge();
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * DEG, dl = i * rnd(120, 190), dur = len / rnd(480, 700) * 1000, trail = rnd(170, 280);
      const e = k.img(name, sz), tr = k.box(`width:${trail}px;height:${Math.round(sz * 0.2)}px;border-radius:99px;transform-origin:0 50%;background:linear-gradient(to right,transparent,${col} 70%,#fff);filter:drop-shadow(0 0 6px ${col});`);
      c.layer.insertBefore(tr, e); // the trail sits behind the star, so the star itself is in front
      const ph = rnd(0, TAU); let said = false; // the star stays upright (the trail shows where it is going)
      k.add(e, (bt) => {
        const t = bt - dl; if (t < 0) { e.style.opacity = 0; return true; } if (t > dur) { tr.style.display = "none"; return false; }
        if (!said) { said = true; if (i % 2 === 0) c.sfx("swish", rnd(0.85, 1.2), 0.8); }
        const p = t / dur, x = a[0] + dx * p, y = a[1] + dy * p, o = Math.min(1, p * 10) * fade(p, 1, 0.06);
        e.style.opacity = o; e.style.transform = tf(x, y, Math.sin(t / 160 + ph) * 12, 1);
        tr.style.opacity = o; tr.style.transform = `translate(${x}px, ${y}px) rotate(${ang}deg) translate(${-trail}px, ${-sz * 0.1}px)`;
        return true;
      });
    }
  },

  // Baby dragons swoop across the whole screen on gentle waves, each facing the way it flies, and spray a jet of fire (or ice for the blue one) out of the mouth, ahead of them.
  // The spray is hundreds of tiny particles, so it is drawn on one canvas (not one element each), which keeps it smooth.
  dragons(c, k) {
    const { W, H, f } = c, N = 8, spr = dragonSprites(), jets = { fire: spr.fire, ice: spr.ice };
    const dpr = Math.min(2, window.devicePixelRatio || 1), cv = document.createElement("canvas"), ctx = cv.getContext("2d"), parts = [];
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;`;
    let endAt = 0;
    for (let i = 0; i < N; i++) {
      const name = f.pics[i % f.pics.length], sz = c.size * rnd(3.5, 4.6), e = k.img(name, sz), dir = i % 2 === 0 ? 1 : -1, fire = name !== "dragon-blue", blobs = fire ? jets.fire : jets.ice;
      const speed = rnd(300, 400), dur = (W + sz * 2) / speed * 1000, dl = i * rnd(330, 520), y0 = rnd(H * 0.14, H * 0.76), amp = rnd(30, 60), cyc = rnd(0.7, 1.3), ph = rnd(0, TAU);
      const sx0 = dir > 0 ? -sz : W + sz, sx1 = dir > 0 ? W + sz : -sz; let nextSpray = 0, breathed = false; endAt = Math.max(endAt, dl + dur);
      k.add(e, (bt) => {
        const t = bt - dl; if (t < 0) { e.style.opacity = 0; return true; } if (t > dur) return false;
        const p = t / dur, x = sx0 + (sx1 - sx0) * p, y = y0 + Math.sin(p * TAU * cyc + ph) * amp + Math.sin(t / 130) * 4;
        const vy = Math.cos(p * TAU * cyc + ph) * amp * TAU * cyc / (dur / 1000), o = faceSide(dir * speed, vy, 1), rot = o.rot * 0.6; // drawn facing right
        e.style.opacity = Math.min(1, p * 10) * fade(p, 1, 0.05);
        e.style.transform = tf(x, y, rot, o.sx, 1);
        if (!breathed && p > 0.05) { breathed = true; c.sfx(fire ? "fire" : "ice", rnd(0.92, 1.08), 0.9); }
        if (bt >= nextSpray && p > 0.02 && p < 0.97) { // the jet: soft puffs every instant, thrown forward from the mouth in a widening cone, plus sharp bits
          nextSpray = bt + 20;
          const r = rot / DEG, fx = dir * Math.cos(r), fy = dir * Math.sin(r); // the way the dragon faces
          const mx = x + fx * sz * 0.47 - fy * sz * 0.07 * dir, my = y + fy * sz * 0.47 + fx * sz * 0.07 * dir;
          const aim = (spread, jet) => { const cs = Math.cos(spread), sn = Math.sin(spread); return [(fx * cs - fy * sn) * jet + dir * speed * 0.5, (fy * cs + fx * sn) * jet + vy * 0.5]; };
          for (let n = 0; n < 2; n++) {
            const [vx, vy2] = aim(rnd(-0.3, 0.3), rnd(520, 900)), s0 = rnd(16, 28);
            parts.push({ k: 0, img: blobs[Math.floor(Math.pow(Math.random(), 1.4) * blobs.length)], x: mx, y: my, vx, vy: vy2, b0: bt, life: rnd(520, 900), s0, s1: s0 * rnd(2, 2.8), rise: fire ? -rnd(30, 90) : rnd(10, 40) });
          }
          for (let m = 0; m < (fire ? 2 : 1); m++) {
            const [vx, vy2] = aim(rnd(-0.5, 0.5), rnd(560, 1000)), life = rnd(650, 1100);
            if (fire) parts.push({ k: 1, img: spr.ember, x: mx, y: my, vx, vy: vy2, b0: bt, life, s0: rnd(4, 6), last: bt });
            else parts.push({ k: 2, img: spr.sparkle, x: mx, y: my, vx, vy: vy2, b0: bt, life, s0: rnd(28, 48), rot0: rnd(0, 90), spin: rnd(-240, 240), tw: rnd(0, TAU), last: bt });
          }
        }
        return true;
      });
    }
    c.layer.appendChild(cv); // on top of the dragons
    k.add(cv, (bt) => {
      if (bt > endAt + 1300 && !parts.length) return false;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      let w = 0;
      for (let i = 0; i < parts.length; i++) {
        const q = parts[i], age = bt - q.b0, u = age / q.life; if (u >= 1) continue; parts[w++] = q;
        const dt = Math.min(0.05, (bt - (q.last ?? bt)) / 1000); q.last = bt; const tt = age / 1000, grow = Math.min(1, u * 10); // eases in, so nothing pops into view
        let X, Y, rot = 0, size, alpha, aspect = 1;
        if (q.k === 0) { // soft puff: slows as it goes, rises (fire) or drifts (ice), swells and fades
          const drag = 1 - 0.45 * u; X = q.x + q.vx * tt * drag; Y = q.y + q.vy * tt * drag + q.rise * tt * tt * 6;
          size = (q.s0 + (q.s1 - q.s0) * u) * (0.6 + 0.4 * grow); alpha = Math.min(0.85, (1 - u) * 1.4) * grow;
        } else if (q.k === 1) { // ember: streaks along its path and falls as it slows
          q.vy += 420 * dt; q.vx *= 1 - 0.9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; X = q.x; Y = q.y;
          rot = Math.atan2(q.vy, q.vx) - Math.PI / 2; size = q.s0 * 3 * (1 - u * 0.4); aspect = 56 / 24; alpha = Math.min(1, (1 - u) * 1.8) * grow;
        } else { // ice sparkle: drifts ahead, turns, twinkles gently
          q.vx *= 1 - 0.7 * dt; q.vy *= 1 - 0.7 * dt; q.x += q.vx * dt; q.y += q.vy * dt; X = q.x; Y = q.y;
          rot = (q.rot0 + q.spin * tt) / DEG; size = q.s0 * (1 - u * 0.5); alpha = Math.min(1, (1 - u) * 1.8) * (0.8 + 0.2 * Math.sin(age / 180 + q.tw)) * grow;
        }
        ctx.globalAlpha = clamp(alpha); const cs = Math.cos(rot) * dpr, sn = Math.sin(rot) * dpr;
        ctx.setTransform(cs, sn, -sn, cs, X * dpr, Y * dpr); ctx.drawImage(q.img, -size / 2, -size * aspect / 2, size, size * aspect);
      }
      parts.length = w; return true;
    });
  },

  // Rubber bouncy balls pop out from behind the winner's card and bounce all over the screen: off the sides, the floor and sometimes the ceiling.
  // They have weight (gravity, losing a little speed each bounce), spring (they squash flat when they hit and stretch when they fly) and they knock into each other.
  bouncyballs(c, k) {
    const { W, H, cx, cy, r, f } = c, L = f.life, N = 9, G = 2100, balls = [], R = (b) => b.d / 2;
    // the card stays in front of the balls the whole time (so they really come out from behind it)
    c.layer.style.clipPath = `path(evenodd, 'M0 0H${W}V${H}H0Z M${r.left + 1} ${r.top + 1}h${r.width - 2}v${r.height - 2}h${-(r.width - 2)}Z')`;
    for (let i = 0; i < N; i++) {
      const d = c.size * rnd(1.4, 2.0), e = k.img(f.pics[i % f.pics.length], d), dl = 120 + i * 170;
      const b = { e, d, dl, x: cx, y: cy, vx: rnd(-760, 760), vy: -rnd(700, 1900), rot: rnd(0, 360), w: rnd(-300, 300), bounce: rnd(0.8, 0.9), hit: -1e9, nx: 0, ny: 1, amt: 0, last: null, born: false };
      balls.push(b);
    }
    const squash = (b, bt, nx, ny, speed) => {
      b.hit = bt; b.nx = nx; b.ny = ny; b.amt = clamp(speed / 1600, 0.06, 0.3);
      if (speed > 200) c.sfx("boing", clamp(70 / b.d, 0.8, 1.3) * rnd(0.95, 1.06), clamp(speed / 1500, 0.2, 1)); // a heavier hit is louder; a bigger ball is lower
    };
    balls.forEach((b) => k.add(b.e, (bt) => {
      if (bt >= L) return false;
      const t = bt - b.dl; if (t < 0) { b.e.style.opacity = 0; b.last = bt; return true; }
      if (!b.born) { b.born = true; b.e.style.opacity = 1; }
      const dt = Math.min(0.033, (bt - b.last) / 1000); b.last = bt;
      for (let s = 0; s < 2; s++) {
        const h = dt / 2, rad = R(b);
        b.vy += G * h; b.x += b.vx * h; b.y += b.vy * h;
        if (b.x < rad) { b.x = rad; if (b.vx < 0) { squash(b, bt, 1, 0, -b.vx); b.vx = -b.vx * b.bounce; b.w = b.vy / rad * 0.5; } }
        else if (b.x > W - rad) { b.x = W - rad; if (b.vx > 0) { squash(b, bt, 1, 0, b.vx); b.vx = -b.vx * b.bounce; b.w = -b.vy / rad * 0.5; } }
        if (b.y > H - rad) { b.y = H - rad; if (b.vy > 0) { squash(b, bt, 0, 1, b.vy); b.vy = -b.vy * b.bounce; if (b.vy > -60) b.vy = 0; b.vx *= 0.95; b.w = b.w * 0.5 + b.vx / rad * 0.5; } }
        else if (b.y < rad) { b.y = rad; if (b.vy < 0) { squash(b, bt, 0, 1, -b.vy); b.vy = -b.vy * b.bounce; } }
        if (b.y >= H - rad - 0.5 && Math.abs(b.vy) < 1) b.vx *= 1 - 0.8 * h; // rolling to a stop on the floor
        // ball against ball: equal rubber balls swap their speed along the line between them
        for (const o of balls) {
          if (o === b || o.dl > t + b.dl || !o.born) continue;
          const dx = o.x - b.x, dy = o.y - b.y, dist = Math.hypot(dx, dy) || 1, min = rad + R(o);
          if (dist < min) {
            const nx = dx / dist, ny = dy / dist, push = (min - dist) / 2; b.x -= nx * push; b.y -= ny * push; o.x += nx * push; o.y += ny * push;
            const rv = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny;
            if (rv > 0) { const j = rv * 0.92; b.vx -= j * nx; b.vy -= j * ny; o.vx += j * nx; o.vy += j * ny; squash(b, bt, nx, ny, rv * 0.6); squash(o, bt, nx, ny, rv * 0.6); }
          }
        }
      }
      b.rot += b.w * dt * DEG * 0.6 + b.vx * dt * 0.25;
      // springy: flat on the hit, then a small overshoot, settling back; stretched along the way it is flying
      const since = bt - b.hit, d = since < 400 ? Math.exp(-since / 85) * Math.cos(since / 38) : 0, a = b.amt * d;
      const fly = clamp(Math.hypot(b.vx, b.vy) / 7000, 0, 0.14);
      let sx = 1, sy = 1; // along the screen axes (the picture turns inside this)
      if (since < 400) { sx = 1 - a * b.nx + a * 0.75 * b.ny; sy = 1 - a * b.ny + a * 0.75 * b.nx; }
      const ang = Math.atan2(b.vy, b.vx), sp = fly * (0.4 + 0.6 * Math.abs(Math.sin(ang)));
      sy *= 1 + sp * Math.abs(Math.sin(ang)) * 1.4; sx *= 1 + sp * Math.abs(Math.cos(ang)) * 1.4;
      const out = fade(bt, L, 900), appear = clamp(t / 140);
      b.e.style.opacity = out;
      b.e.style.transform = `translate(${b.x}px, ${b.y}px) translate(-50%, -50%) scale(${sx * (0.5 + 0.5 * appear)}, ${sy * (0.5 + 0.5 * appear)}) rotate(${b.rot}deg)`;
      return true;
    }));
  },

  // One big disco ball is lowered from the top on a pole, spins, and throws glittering light all around in the same spinning pattern.
  disco(c, k) {
    const { W, H, f } = c, L = f.life, bs = Math.min(W * 0.5, 250), cxB = W / 2, restY = H * 0.3, downMs = 1000, upAt = L - 1000;
    let beat = false; k.add(k.box(""), (bt) => { if (!beat && bt > 250) { beat = true; c.sfx("disco", 1, 1); } return bt < 400; });
    const pole = k.box(`width:6px;height:${H}px;transform-origin:50% 100%;background:linear-gradient(90deg,#8c929c,#f4f6fa 45%,#8c929c);border-radius:3px;box-shadow:0 0 6px #0005;`);
    const frames = [1, 2, 3, 4].map((n) => k.img(`disco-spin-${n}`, bs * 0.85)), ball = frames[0], glow = k.box(`width:${bs * 2.1}px;height:${bs * 2.1}px;border-radius:50%;background:radial-gradient(circle,#ffffffaa,#ffffff33 35%,transparent 65%);`);
    c.layer.insertBefore(glow, ball);
    const ballY = (bt) => {
      if (bt < downMs) return -bs + (restY + bs) * easeOut(bt / downMs) + 0;
      if (bt > upAt) return restY - (restY + bs * 1.2) * ease(clamp((bt - upAt) / 900));
      return restY + Math.sin((bt - downMs) / 520) * 5;
    };
    k.add(pole, (bt) => {
      if (bt >= L) return false; const y = ballY(bt) - bs * 0.42; pole.style.opacity = 1;
      pole.style.transform = `translate(${cxB - 3}px, ${y - H}px)`; return true;
    });
    k.add(glow, (bt) => {
      if (bt >= L) return false; glow.style.opacity = clamp((bt - 700) / 500) * fade(bt, L, 900) * (0.75 + 0.25 * Math.sin(bt / 140));
      glow.style.transform = tf(cxB, ballY(bt), 0, 1); return true;
    });
    // The ball turns: four pictures of the same ball with the mirror tiles shifted a quarter tile each, swapped quickly in a loop.
    frames.forEach((fr, i) => k.add(fr, (bt) => {
      if (bt >= L) return false; fr.style.opacity = (4 - Math.floor(bt / 110) % 4) % 4 === i ? 1 : 0; // frames run backwards so the tiles turn the same way the light swirls
      fr.style.filter = `brightness(${1 + 0.18 * Math.sin(bt / 120)})`;
      fr.style.transform = tf(cxB, ballY(bt), Math.sin(bt / 650) * 5, 1); return true;
    }));
    // glints sweep across the ball's face as it turns
    for (let g = 0; g < 3; g++) {
      const gl = k.img("disco-sparkle", bs * 0.3), ph = g / 3;
      k.add(gl, (bt) => {
        if (bt >= L) return false; if (bt < downMs * 0.6 || bt > upAt) { gl.style.opacity = 0; return true; }
        const q = ((bt / 1300 + ph) % 1), a = q * TAU, face = bs * 0.34;
        gl.style.opacity = Math.max(0, Math.cos(a)) * (0.7 + 0.3 * Math.sin(bt / 80 + g));
        gl.style.transform = tf(cxB + Math.sin(a) * face, ballY(bt) + bs * 0.08 + Math.sin(a * 2 + g) * face * 0.5, bt / 4, 0.6 + 0.5 * Math.cos(a)); return true;
      });
    }
    const colors = ["#ff4fa3", "#4fd1ff", "#ffd54a", "#7dff7a", "#b07cff", "#ffffff"], arms = 9, per = 8, R = Math.hypot(W, H) * 0.75, T = 1800;
    for (let a = 0; a < arms; a++) for (let j = 0; j < per; j++) {
      const sparkle = (a + j) % 3 === 0, sz = sparkle ? rnd(30, 52) : rnd(22, 46), col = colors[(a + j * 2) % colors.length], ph = j / per;
      const e = sparkle ? k.img("disco-sparkle", sz) : k.box(`width:${sz}px;height:${sz}px;border-radius:50%;background:radial-gradient(circle,#fff 0 22%,${col} 55%,transparent 72%);`);
      k.add(e, (bt) => {
        if (bt >= L) return false; const t = bt - 900; if (t < 0 || bt > upAt + 300) { e.style.opacity = 0; return true; }
        const u = ((t / T + ph) % 1), rr = bs * 0.4 + u * R, ang = a * TAU / arms + 1.4 * u + t * 0.0016, y0 = ballY(bt);
        e.style.opacity = Math.min(1, u * 6) * (1 - u * u * u) * (0.55 + 0.45 * Math.sin(t / 90 + a * 2 + j));
        e.style.transform = tf(cxB + Math.cos(ang) * rr, y0 + Math.sin(ang) * rr, sparkle ? t * 0.2 : 0, 0.6 + 0.8 * (1 - u * 0.6));
        return true;
      });
    }
  },

  // Potions are tossed up from the card and burst into coloured sparkles at the top of their arc; a wand sweeps across, leaving a sparkle trail.
  potions(c, k) {
    const { W, H, cx, cy } = c, N = 7, heights = { "potion-red": 1, "potion-blue": 1, "potion-green": 1 }, ratio = { "potion-red": 0.69, "potion-blue": 0.355, "potion-green": 0.656 };
    const cols = { "potion-red": "#ff5a6a", "potion-blue": "#4aa8ff", "potion-green": "#5ae07a" }, names = Object.keys(heights);
    for (let i = 0; i < N; i++) {
      const name = names[i % 3], h = c.size * 2.1, w = h * ratio[name], e = k.img(name, w), dl = 120 + i * 260;
      let x = cx, y = cy, vx = rnd(-230, 230), vy = -rnd(640, 900), rot = 0, vr = rnd(-300, 300), last = null, popped = false;
      k.add(e, (bt) => {
        const t = bt - dl; if (t < 0) { e.style.opacity = 0; last = bt; return true; }
        if (popped) return false;
        const dt = Math.min(0.04, (bt - last) / 1000); last = bt; vy += 1250 * dt; x += vx * dt; y += vy * dt; rot += vr * dt;
        if (vy >= 0) { popped = true; puff(c, k, x, y, cols[name], bt, 22, 230); c.sfx("pop", name === "potion-blue" ? 1.2 : name === "potion-green" ? 1 : 0.88, 0.9); return false; }
        e.style.opacity = Math.min(1, t / 80); e.style.transform = tf(x, y, rot, 1); return true;
      });
    }
    // The wand rises from the bottom of the screen and waves left and right, pivoting at the end of its handle, throwing sparkles from the star.
    const ww = Math.min(W * 0.42, 170), wh = ww * 256 / 184, wand = k.img("wand", ww), wDl = 350, wDur = 3400, px0 = W * (0.5 + rnd(-0.12, 0.12));
    wand.style.transformOrigin = "0 0"; let nextSpark = 0, shimmered = false;
    k.add(wand, (bt) => {
      const t = bt - wDl; if (t < 0) { wand.style.opacity = 0; return true; } if (t > wDur) return false;
      if (!shimmered) { shimmered = true; c.sfx("sparkle", 1, 0.9); }
      const rise = easeOut(clamp(t / 650)) * (1 - ease(clamp((t - (wDur - 550)) / 550)));
      const py = H + wh * 0.35 - (wh * 0.35 + 6) * rise, a = -35 + Math.sin(Math.max(0, t - 500) / 330) * 42 * clamp((t - 300) / 500); // degrees: the wand is drawn leaning right, so -35 is upright
      wand.style.opacity = 1;
      wand.style.transform = `translate(${px0}px, ${py}px) rotate(${a}deg) translate(${-0.18 * ww}px, ${-0.97 * wh}px)`;
      if (bt >= nextSpark && rise > 0.5) {
        nextSpark = bt + 45;
        const r0 = a / DEG, vx = 0.6 * ww, vy = -1.25 * ww, tx = px0 + vx * Math.cos(r0) - vy * Math.sin(r0), ty = py + vx * Math.sin(r0) + vy * Math.cos(r0);
        const s = k.img("disco-sparkle", rnd(16, 30)), born = bt, life = rnd(600, 950), sv = rnd(-40, 40);
        k.add(s, (b2) => { const q = (b2 - born) / life; if (q >= 1) return false; s.style.opacity = Math.sin(q * Math.PI); s.style.transform = tf(tx + sv * q, ty + 70 * q * q, q * 120, 0.7 + 0.5 * (1 - q)); return true; });
      }
      return true;
    });
  },

  // A big UFO is lowered from the top, a beam of light shines down, three aliens walk in from the side and are pulled up into it.
  ufo(c, k) {
    const { W, H, f } = c, L = f.life, us = Math.min(W * 0.62, 300), ux = W / 2, restY = H * 0.2, ground = H * 0.8, downMs = 1000, leaveAt = L - 1100;
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;overflow:visible;opacity:0";
    svg.innerHTML = `<defs><linearGradient id="fw-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaffd9" stop-opacity=".9"/><stop offset="1" stop-color="#a8ff9c" stop-opacity=".25"/></linearGradient></defs><polygon id="fw-beam-poly" fill="url(#fw-beam)"/>`;
    c.layer.appendChild(svg);
    const poly = svg.querySelector("#fw-beam-poly"), ufo = k.img("ufo-green", us);
    const uy = (bt) => bt < downMs ? -us + (restY + us) * easeOut(bt / downMs) : bt > leaveAt ? restY - (restY + us) * ease(clamp((bt - leaveAt) / 1000)) * 1.1 : restY + Math.sin((bt - downMs) / 400) * 6;
    const beamOn = (bt) => clamp((bt - 1200) / 400) * fade(bt, L - 1600, 500);
    let hummed = false;
    k.add(ufo, (bt) => { if (bt >= L) return false; if (!hummed) { hummed = true; c.sfx("ufo", 1, 1); } ufo.style.opacity = 1; ufo.style.transform = tf(ux, uy(bt), Math.sin(bt / 500) * 3, 1); return true; });
    k.add(svg, (bt) => {
      if (bt >= L) return false; const o = beamOn(bt), y = uy(bt) + us * 0.28, tw = us * 0.16, bw = us * 0.62;
      svg.style.opacity = o * (0.8 + 0.2 * Math.sin(bt / 90));
      poly.setAttribute("points", `${ux - tw},${y} ${ux + tw},${y} ${ux + bw},${ground + 24} ${ux - bw},${ground + 24}`); return true;
    });
    // Three little aliens (full body, facing us) walk in from the sides to the beam and are lifted into the ship.
    const aliens = [["alien-body-green", 0.602], ["alien-body-purple", 0.648], ["alien-body-blue", 0.375]], ah = c.size * 2.3;
    aliens.forEach(([name, ratio], i) => {
      let lifted = false;
      const aw = ah * ratio, e = k.img(name, aw), side = i === 1 ? 1 : -1, x0 = side < 0 ? -aw : W + aw, dl = 1000 + i * 700, speed = 150, targetX = ux + (i - 1) * 24, walkMs = Math.abs(x0 - targetX) / speed * 1000, liftMs = 1300;
      k.add(e, (bt) => {
        const t = bt - dl; if (t < 0) { e.style.opacity = 0; return true; } if (bt >= L) return false;
        e.style.opacity = 1;
        const feet = ground - ah / 2; // the centre of the picture while the feet are on the ground
        if (t < walkMs) { const p = t / walkMs, x = x0 + (targetX - x0) * p; e.style.transform = tf(x, feet - Math.abs(Math.sin(t / 130)) * 9, Math.sin(t / 130) * 5, 1); return true; }
        const q = (t - walkMs) / liftMs; if (q >= 1) return false; // gone into the ship
        if (!lifted) { lifted = true; c.sfx("lift", 0.9 + i * 0.12, 0.9); }
        const y1 = uy(bt) + us * 0.3, y = feet + (y1 - feet) * ease(q), s = 1 - 0.8 * q;
        e.style.opacity = 1 - clamp((q - 0.8) / 0.2);
        e.style.transform = tf(targetX + Math.sin(q * 12) * 8 * (1 - q), y, Math.sin(q * 9) * 14 * (1 - q * 0.5), s); return true;
      });
    });
  },
};

export function runFlairScene(name, c) {
  const scene = SCENES[name]; if (!scene) return false;
  if (!c.sfx) c.sfx = () => {};
  const k = kit(c); scene(c, k); k.run(); return true;
}
export const FLAIR_SCENE_NAMES = Object.keys(SCENES);
