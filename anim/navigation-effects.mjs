// Navigation feedback is cosmetic. All effects live on the control or screen that owns them.
import { formatAccuracy } from './accuracy.mjs';
const reduced = () => document.documentElement.dataset.motion === 'reduce';
const visible = (e) => e?.isConnected && e.getClientRects().length && !document.hidden;
const q = (s, e = document) => e.querySelector(s),
  all = (s, e = document) => [...e.querySelectorAll(s)];
const add = (target, styles = '', content = '', tag = 'span') => {
  const e = document.createElement(tag);
  e.className = 'nav-fx';
  e.setAttribute('aria-hidden', 'true');
  e.style.cssText = 'pointer-events:none;position:absolute;display:block;z-index:6;' + styles;
  e.innerHTML = content;
  target.append(e);
  return e;
};
const fly = (e, f, d, delay = 0, easing = 'ease-out') =>
  e.animate(f, { duration: d, delay, easing, fill: 'both' });
// Return interactive controls to normal CSS as soon as their feedback ends.
function pulse(e, frames, duration, delay = 0) {
  e.animate(frames, { duration, delay, easing: 'ease-out', fill: 'backwards' });
}
const mid = (e) => {
  let r = e.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
// Relative anchors keep effects attached while the page scrolls.
function overlay(e, css = '', html = '') {
  const parent = e.matches('canvas,img,svg') ? e.parentElement : e;
  if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
  const pos =
    parent === e
      ? 'left:50%;top:50%;'
      : 'left:' +
        (e.getBoundingClientRect().left -
          parent.getBoundingClientRect().left +
          e.getBoundingClientRect().width / 2) +
        'px;top:' +
        (e.getBoundingClientRect().top -
          parent.getBoundingClientRect().top +
          e.getBoundingClientRect().height / 2) +
        'px;';
  const o = add(parent, pos + 'translate:-50% -50%;' + css, html, 'i');
  setTimeout(() => o.remove(), 6200);
  return o;
}
const path = 'clip-path:polygon(50% 0,61% 36%,100% 50%,61% 64%,50% 100%,39% 64%,0 50%,39% 36%);';
const paint = ['#ffb119', '#f75c58', '#25b6b9', '#ffe652', '#ec629f', '#fff9cf'];
function burst(e, r = 44, n = 12, at = 0, colors = paint) {
  const o = overlay(e);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      x = Math.cos(a) * r * (0.78 + (i % 4) * 0.13),
      y = Math.sin(a) * r * 0.81;
    const k = add(
      o,
      'width:' +
        (i % 3 ? 5 : 15) +
        'px;height:' +
        (i % 3 ? 10 : 15) +
        'px;left:-3px;top:-4px;border-radius:2px;background:' +
        colors[i % colors.length] +
        ';' +
        (i % 3 ? '' : path),
    );
    fly(
      k,
      Array.from({ length: 13 }, (_, j) => {
        let t = j / 12,
          l = 1 - (1 - t) ** 2;
        return {
          transform:
            'translate(' +
            x * l +
            'px,' +
            (y * l + 28 * t * t) +
            'px) rotate(' +
            (-80 + i * 20 + t * 230) +
            'deg) scale(' +
            (1.35 - 0.72 * t) +
            ')',
          opacity: Math.min(1, t * 7, 3 * (1 - t)),
        };
      }),
      580 + (i % 5) * 62,
      at,
      'linear',
    );
  }
  setTimeout(() => o.remove(), at + 1020);
}
function shine(e, x, y, delay = 0, n = 21) {
  let k = overlay(
    e,
    'margin-left:' +
      x +
      'px;margin-top:' +
      y +
      'px;width:' +
      n +
      'px;height:' +
      n +
      'px;filter:drop-shadow(0 0 2px #dc8500);',
    '<i style="display:block;background:#ffcf36;width:100%;height:100%;' +
      path +
      '"></i><i style="position:absolute;inset:15%;background:white;' +
      path +
      '"></i>',
  );
  fly(
    k,
    [
      { transform: 'rotate(-45deg) scale(0)' },
      { transform: 'rotate(0deg) scale(1.24)', offset: 0.4 },
      { transform: 'rotate(60deg) scale(0)' },
    ],
    560,
    delay,
  );
  setTimeout(() => k.remove(), delay + 580);
}
const spring = [
  { scale: '.35', opacity: 0, rotate: '-12deg' },
  { scale: '1.13', opacity: 1, rotate: '4deg', offset: 0.55 },
  { scale: '.97', rotate: '-1deg', offset: 0.8 },
  { scale: '1', rotate: '0deg', opacity: 1 },
];

function notes(e, at, x, y, txt) {
  let n = overlay(
    e,
    'font:700 22px Fredoka,sans-serif;color:#fff9a5;-webkit-text-stroke:1px #713621;text-shadow:0 2px 1px #994925;margin-left:' +
      x +
      'px;margin-top:' +
      y +
      'px',
    txt,
  );
  fly(
    n,
    [
      { opacity: 0, transform: 'translate(-6px,7px) rotate(-18deg) scale(.4)' },
      { opacity: 1, transform: 'translate(2px,-5px) rotate(0deg) scale(1.13)', offset: 0.4 },
      { opacity: 0, transform: 'translate(10px,-18px) rotate(12deg) scale(1)' },
    ],
    750,
    at,
  );
}

// One clock per open menu. No per-frame timers or hidden loops after navigating away.
const actors = {
  'sh-quick': ['anim/mode-mascots/quick-robot-drawn-idles.webp', 10, 1, -3, -11, 103],
  'sh-daily': ['icons/mascot-poses/rooster-drawn-reactions.webp', 8, 11, 1, 1, 81],
  'pm-classic': ['anim/mode-mascots/classic-ant-animation.webp', 8, 4, -3, -13, 110],
  'pm-hlsurvival': ['icons/mascot-poses/hlshark-motion-v5.webp', 32, 1, 3, -23, 129],
  'pm-bluff': ['icons/mascot-poses/bluff-drawn-reactions.webp', 8, 6, 0, -5, 94],
};
function menuContext(c) {
  // Keep drawing the sprite independent of the document style and layout.
  if (c.transferControlToOffscreen) {
    try { return c.transferControlToOffscreen().getContext('2d'); } catch {}
  }
  return c.getContext('2d');
}
function startMenu(root) {
  let closed = false;
  const jobs = new Set(),
    restore = [];
  function later(fn, ms) {
    const job = setTimeout(() => {
      jobs.delete(job);
      if (!closed) fn();
    }, ms);
    jobs.add(job);
  }
  // Each burst shares a small drawing surface so the browser needn't
  // recalculate page styles as each separate particle starts and finishes.
  function sparkle(actor, kind, delay, x, y, stars) {
    later(() => {
      if (!visible(actor)) return;
      const c = add(
        actor.parentElement,
        'width:128px;height:128px;left:' +
          (actor.offsetLeft + actor.offsetWidth / 2 + x - 64) +
          'px;top:' +
          (actor.offsetTop + actor.offsetHeight / 2 + y - 64) +
          'px;',
        '',
        'canvas',
      );
      c.classList.add('menu-spark');
      c.width = c.height = 256;
      const ctx = menuContext(c);
      ctx.scale(2, 2);
      ctx.translate(64, 64);
      const start = performance.now();
      function tick() {
        const t = performance.now() - start;
        if (t >= 1150 || !c.isConnected) {
          c.remove();
          return;
        }
        ctx.clearRect(-64, -64, 128, 128);
        if (kind === 'bubbles') {
          for (let i = 0; i < 6; i++) {
            const f = (t - i * 90) / 690;
            if (f < 0 || f >= 1) continue;
            const l = 1 - (1 - f) ** 2;
            const x = (-6 + (i % 3) * 7) * l,
              y = -38 * l,
              r = (3 + (i % 3) * 1.5) * Math.min(1, f / 0.28);
            ctx.globalAlpha = Math.min(1, (1 - f) / 0.72);
            ctx.fillStyle = '#52ccffbf';
            ctx.strokeStyle = '#ebffff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.25, 0, 2 * Math.PI);
            ctx.fill();
          }
        } else if (kind === 'burst') {
          for (let i = 0; i < 9; i++) {
            const f = t / (580 + (i % 5) * 62);
            if (f >= 1) continue;
            const a = i * 2.4,
              r = 29 * (1 - (1 - f) ** 2);
            ctx.save();
            ctx.translate(Math.cos(a) * r, Math.sin(a) * r * 0.81 + 28 * f * f);
            ctx.rotate(a + 4 * f);
            ctx.globalAlpha = Math.min(1, f * 7, 3 * (1 - f));
            ctx.fillStyle = paint[i % paint.length];
            ctx.fillRect(-2, -4, 4, 8);
            ctx.restore();
          }
        } else
          for (const [offset, dx, dy, size] of stars) {
            const f = (t - offset) / 560;
            if (f < 0 || f >= 1) continue;
            ctx.save();
            ctx.translate(dx, dy);
            ctx.rotate((f - 0.4) * 1.6);
            const d = size * 0.6 * Math.sin(Math.PI * Math.pow(f, 0.78));
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
              const r = i % 2 ? d * 0.32 : d;
              ctx.lineTo(Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r);
            }
            ctx.closePath();
            ctx.fillStyle = 'white';
            ctx.strokeStyle = '#ffbc1c';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fill();
            ctx.restore();
          }
        later(tick, 33);
      }
      tick();
    }, delay);
  }
  async function drawn(id) {
    const img = q('#' + id + ' .sh-bmasc', root);
    if (!img) return;
    const [src, n, rows, dx, dy, sz] = actors[id],
      s = new Image();
    s.src = src;
    try {
      await s.decode();
    } catch {
      return;
    }
    if (closed || !img.isConnected) return;
    const w = s.naturalWidth / n,
      h = s.naturalHeight / rows;
    const pct = (x) => (100 * x) / 366 + '%',
      bottom = (y) => (100 * y) / 81 + '%';
    const c = add(
      img.parentElement,
      'left:' +
        pct(dx) +
        ';bottom:' +
        bottom(dy) +
        ';width:' +
        pct(sz) +
        ';height:auto;filter:drop-shadow(0 2px 1px #542a2d44);',
      '',
      'canvas',
    );
    c.width = w;
    c.height = h;
    const ctx = menuContext(c);
    function draw(i) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(s, (i % n) * w, Math.floor(i / n) * h, w, h, 0, 0, w, h);
    }
    draw(0);
    // A hidden original cannot be composited. Stop its CSS tilt while drawing the sprite.
    const previousAnimation = img.style.animation;
    img.style.animation = 'none';
    img.style.visibility = 'hidden';
    const calendar =
      id === 'sh-daily'
        ? add(
            img.parentElement,
            'background:url(anim/mode-mascots/daily-banner.webp) right bottom/230% auto no-repeat;width:14.75%;height:89%;left:21.85%;bottom:5%;transform:rotate(4deg)',
          )
        : null;
    restore.push(() => {
      c.remove();
      calendar?.remove();
      img.style.visibility = '';
      img.style.animation = previousAnimation;
    });
    return {
      el: c,
      act: (delay, frames) => {
        for (const frame of frames) {
          let [i, d] = Array.isArray(frame) ? frame : [frame, 112];
          later(() => draw(i), delay);
          delay += d;
        }
      },
    };
  }
  async function solo() {
    const [bot, cock] = await Promise.all([drawn('sh-quick'), drawn('sh-daily')]);
    if (closed) return;
    let foxMove;
    const fox = q('#sh-worlds .sh-bmasc', root);
    if (fox) {
      fox.style.animation = 'none';
      restore.push(() => {
        foxMove?.cancel();
        fox.style.animation = '';
      });
    }
    function loop() {
      if (bot) {
        bot.act(590, [1, [2, 130], 3, 5, 6, 7, [8, 192], 9, 8, 7, 6, 5, 0]);
        sparkle(bot.el, 'stars', 1300, 30, -24, [[0, 0, 0, 24]]);
      }
      if (cock) {
        cock.act(2290, [56, 57, 58, 59, 61, 60, 61, 60, 61, 62, 63, 56, 0]);
        sparkle(cock.el, 'stars', 2810, 29, 31, [
          [0, 0, 0, 16],
          [210, 3, -2, 12],
        ]);
      }
      if (fox) {
        foxMove = fox.animate(
          [
            { transform: 'none' },
            { transform: 'translate(-2px,-3px) rotate(-3deg)', offset: 0.22 },
            { transform: 'translate(5px,-4px) rotate(4deg)', offset: 0.55 },
            { transform: 'none' },
          ],
          { duration: 1420, delay: 3870, easing: 'ease-in-out' },
        );
        sparkle(fox, 'stars', 4520, 45, -14, [
          [0, 0, 0, 24],
          [110, 9, 10, 14],
        ]);
      }
      bot?.act(5560, [1, 2, 1, 0]);
      later(loop, 9700 + Math.random() * 3400);
    }
    loop();
  }

  async function party() {
    const [ant, fish, rac] = await Promise.all([drawn('pm-classic'), drawn('pm-hlsurvival'), drawn('pm-bluff')]);
    if (closed) return;
    function loop() {
      if (ant) {
        ant.act(480, [2, 3, [4, 140], 17, 5, 18, 6, 7, 8, [9, 205], 10, 11, 10, 7, 6, 3, 2, 0]);
        sparkle(ant.el, 'burst', 1000, 36, -24);
      }
      if (fish) {
        fish.act(2470, [7, 8, 9, 8, 7, 0, 31, 0]);
        fly(
          fish.el,
          [
            { transform: 'none' },
            { transform: 'translate(-7px,2px) rotate(-6deg)', offset: 0.21 },
            { transform: 'translate(11px,-4px) rotate(3deg)', offset: 0.54 },
            { transform: 'none' },
          ],
          1270,
          2220,
          'ease-in-out',
        );
        sparkle(fish.el, 'bubbles', 2570, -45, 8);
      }
      if (rac) {
        rac.act(3960, [4, 5, 4, 22, 23, [24, 290], 25, 24, 23, 22, 4, 0]);
        notes(rac.el, 4350, 36, -11, '!');
      }
      ant?.act(5600, [2, 3, 2, 0]);
      later(loop, 10200 + Math.random() * 3600);
    }
    loop();
  }

  if (root.id === 'solo-content') solo();
  else party();
  return () => {
    closed = true;
    jobs.forEach(clearTimeout);
    all('.nav-fx:not(.saved-ribbon)', root).forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    restore.forEach((fn) => fn());
    all('.nav-fx:not(.saved-ribbon)', root).forEach((n) => n.remove());
  };
}

function saved(b, i) {
  const flap = add(
    b,
    'right:18px;top:-5px;width:43px;height:49px;transform-origin:50% 0;filter:drop-shadow(0 2px 1px #4f2d2166)',
  );
  const poly = 'polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)';
  flap.innerHTML =
    '<i style="position:absolute;inset:0;clip-path:' +
    poly +
    ';background:#633018"></i><b style="position:absolute;inset:2px;clip-path:' +
    poly +
    ';background:linear-gradient(#ac4217,#f68a1e 10%,#ffdf5e 13%,#ffe175 38%,#ffb628 80%);color:#54220f;text-align:center;font:700 11px Fredoka,sans-serif;line-height:13px"><span style="display:block;font-size:16px;padding:6px 0 2px">▶</span>Saved</b>';
  flap.classList.add('saved-ribbon');
  if (reduced()) return;
  const t = 600 + i * 640;
  fly(
    flap,
    [
      { transform: 'perspective(170px) rotateX(-94deg)', opacity: 0 },
      { opacity: 1, offset: 0.18 },
      { transform: 'perspective(170px) rotateX(29deg)', offset: 0.55 },
      { transform: 'perspective(170px) rotateX(-14deg)', offset: 0.74 },
      { transform: 'perspective(170px) rotateX(6deg)', offset: 0.9 },
      { transform: 'perspective(170px) rotateX(0deg)', opacity: 1 },
    ],
    750,
    t,
  );
  shine(b, b.offsetWidth / 2 - 22, 0, t + 380, 21);
}

// Re-opened screens can retain their DOM. Dispose old actors when a hub is redrawn or covered.
export function watchNavigation() {
  for (const id of ['solo', 'party', 'worlds']) {
    const root = q('#' + id + '-content'),
      screen = q('#' + id + '-screen');
    let stop, first;
    function sync() {
      const active = screen.classList.contains('active') && !document.hidden;
      if (!active || first !== root.firstElementChild || reduced()) {
        stop?.();
        stop = null;
      }
      if (!active) return;
      first = root.firstElementChild;
      if (!stop && !reduced() && id !== 'worlds' && first) stop = startMenu(root);
      all('.sh-saved', root).forEach((card, i) => {
        if (!q('.saved-ribbon', card)) saved(card, i);
      });
    }
    const observer = new MutationObserver(sync);
    observer.observe(screen, { attributes: true, attributeFilter: ['class'] });
    observer.observe(root, { childList: true });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    document.addEventListener('visibilitychange', sync);
    sync();
  }
  // Wait for the actual row to scroll into view before stamping or rotating it.
  for (const [id, selector, show] of [
    ['achievements-content', '.ach-row.done', award],
    ['career-content', '.bd-item.earned:has(.bd-new)', badge],
  ]) {
    const root = q('#' + id);
    const seen = new Set();
    const io = new IntersectionObserver(
      (entries) => {
        let i = 0;
        for (const entry of entries) {
          const card = entry.target;
          if (entry.intersectionRatio < 0.35 || !card.isConnected) continue;
          io.unobserve(card);
          const key = card.dataset.badge || card.dataset.award;
          show(card, Math.min(i++, 2), !reduced() && !seen.has(key));
          seen.add(key);
        }
      },
      { threshold: 0.35 },
    );
    const refresh = () => {
      io.disconnect();
      all(selector, root).forEach((card) => io.observe(card));
    };
    new MutationObserver(refresh).observe(root, { childList: true });
    refresh();
  }
}
export function letter(slot) {
  if (!reduced() && slot.textContent && visible(slot)) slot.animate(spring, { duration: 270, easing: 'ease-out' });
}
// Only the successful room lookup plays this. Keep the input and its accessible value intact.
let joining;
export function cancelCodeSnap() {
  joining?.();
}
export async function codeSnap(group) {
  if (reduced() || !visible(group) || !group.offsetWidth) return;
  joining?.();
  const clean = [],
    width = group.clientWidth,
    scale = Math.max(0.46, Math.min(0.68, 1 - 92 / width));
  const letters = all(':scope > span:not(.nav-fx)', group);
  if (letters.length !== 4 || letters.some((s) => !s.textContent)) return;
  letters.forEach((e, i) => {
    const dx = (1.5 - i) * (e.offsetWidth + 4) * (1 - scale);
    const b = document.createElement('b');
    b.textContent = e.textContent;
    e.replaceChildren(b);
    fly(b, [{ scale: 1 }, { scale: 1 / scale + ' 1' }], 200, 200);
    const motion = fly(
      e,
      [
        { translate: '0 0' },
        { translate: '0 -6px', rotate: (i - 1.5) * 6 + 'deg', offset: 0.28 },
        {
          translate: dx + 'px 0',
          scale: scale + ' 1',
          rotate: '0deg',
          background: '#cdff80',
          borderColor: '#508b24',
          offset: 0.66,
        },
        { translate: dx + 'px -3px', offset: 0.8 },
        {
          scale: scale + ' 1',
          translate: dx + 'px 0',
          background: '#ebffbf',
          borderColor: '#4d891e',
          color: '#255111',
        },
      ],
      490,
      i * 32,
      'ease-in-out',
    );
    clean.push(() => {
      motion.cancel();
      if (b.isConnected) b.replaceWith(b.textContent);
    });
  });
  const badge = overlay(
    group,
    'left:auto;right:0;translate:0 -50%;width:29px;height:29px;border-radius:50%;border:2px solid #366211;background:linear-gradient(#abe852,#62a320);color:white;box-shadow:0 2px #366211;font:700 20px/25px Arial;text-align:center',
    '✓',
  );
  fly(badge, spring, 320, 385);
  burst(badge, 30, 8, 410);
  const pill = overlay(group, 'left:0;translate:0 -50%;font:700 12px Fredoka,sans-serif;color:#366211', 'Found!');
  fly(pill, spring, 300, 385);
  await new Promise((done) => {
    const finish = () => {
      clearTimeout(timer);
      clean.forEach((f) => f());
      badge.remove();
      pill.remove();
      joining = null;
      done();
    };
    const timer = setTimeout(finish, 840);
    joining = finish;
  });
}
export function feedback(btn, on) {
  if (reduced()) return;
  const speaker = q('svg', btn.closest('label'));
  pulse(btn, [{ scale: 1 }, { scale: 0.91, offset: 0.2 }, { scale: 1.055, offset: 0.62 }, { scale: 1 }], 300);
  pulse(
    speaker,
    [{ rotate: '0deg' }, { scale: 1.25, rotate: on ? '13deg' : '-13deg' }, { scale: 1, rotate: '0deg' }],
    420,
  );
  if (on && btn.id === 'settings-vibe-toggle') {
    shine(btn, 24, -12, 150, 17);
  } else if (on) {
    notes(speaker, 20, 14, 0, '♪');
    notes(speaker, 165, 20, -6, '♫');
    shine(btn, 24, -12, 150, 17);
  } else {
    const ring = overlay(
      btn,
      'margin-left:-18px;width:35px;height:35px;border:2px solid #ac7640;border-radius:50%',
    );
    fly(
      ring,
      [
        { opacity: 1, scale: 0.6 },
        { opacity: 0, scale: 1.55 },
      ],
      390,
      100,
    );
  }
}
export function switchChoice(choice, old) {
  if (!old || old === choice || reduced()) return;
  const spot = overlay(
    old,
    'width:100%;height:100%;background:#b5de4b66;border:2px solid #8fc137;border-radius:10px;',
  );
  fly(
    spot,
    [
      { opacity: 0.1 },
      { opacity: 0.92, offset: 0.6 },
      { translate: 'calc(-50% + ' + (mid(choice)[0] - mid(old)[0]) + 'px) -50%', opacity: 0 },
    ],
    295,
  );
  pulse(choice, [{ scale: 0.9 }, { scale: 1.055, offset: 0.53 }, { scale: 1 }], 330, 130);
  shine(choice, 28, -13, 220, 19);
}
const pts = Array.from({ length: 48 }, (_, i) => {
  let a = (i * Math.PI) / 24,
    r = i % 2 ? 17 : 19.6;
  return 20 + Math.cos(a) * r + ',' + (20 + Math.sin(a) * r);
}).join(' ');
const medal =
  '<svg viewBox="0 0 40 46"><path fill="#ed5e35" stroke="#7f370c" stroke-linejoin="round" d="M10 25L5 44 13 41 17 45 21 29 26 45 30 40 37 43 29 23Z"/><polygon points="' +
  pts +
  '" stroke="#9f5512" fill="#ffcf35"/><circle cx="20" cy="20" r="14" stroke="#fff6b0" stroke-width="2" fill="#f79919"/><circle cx="20" cy="20" r="12.4" stroke="#ba5703" fill="#ffcf32"/><path d="M12 20l5 5 11-12" stroke="#894113" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none"/><path d="M12 19l5 5 11-12" stroke="#fffde3" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>';

function award(row, i, animate) {
  const med = q('.ach-medal', row);
  if (q('.award-seal', med)) return;
  const seal = add(
    med,
    'right:-5px;bottom:-6px;width:48%;rotate:8deg;filter:drop-shadow(0 1px 1px #6e350966);',
    medal,
  );
  seal.classList.add('award-seal');
  if (!animate) return;
  const at = 360 + 430 * i;
  fly(
    seal,
    [
      { opacity: 0, rotate: '-37deg', scale: 3, translate: '16px -21px' },
      { opacity: 1, offset: 0.36 },
      { scale: 0.87, rotate: '11deg', translate: '0 0', offset: 0.62 },
      { scale: 1.09, rotate: '3deg', offset: 0.8 },
      { scale: 1, rotate: '8deg', opacity: 1, translate: '0 0' },
    ],
    600,
    at,
  );
  const p = seal;
  burst(p, 37, 12, at + 365, ['#fffadb', '#ffad11', '#ffef74']);
  shine(p, 9, -12, at + 630, 22);
  fly(
    row,
    [
      { boxShadow: '0 0 0 0 #ffba0c00' },
      { boxShadow: '0 0 0 4px #ffcb3a,0 0 18px #ffae31', offset: 0.15 },
      { boxShadow: '0 0 0 6px #ffba0c00' },
    ],
    700,
    at + 330,
  );
}
function badge(e, i, animate) {
  if (!animate) return;
  e.style.position = 'relative';
  const medal = q('.bd-medal', e),
    at = 350 + i * 420;
  const slot = add(
    e,
    'width:min(70px,85%);z-index:0;aspect-ratio:1;top:12px;left:50%;translate:-50% 0;background:#a87c4740;clip-path:polygon(50% 0,97% 25%,97% 75%,50% 100%,3% 75%,3% 25%)',
  );
  fly(slot, [{ opacity: 1 }, { opacity: 0 }], 160, at + 540).onfinish = () => slot.remove();
  fly(
    medal,
    [
      {
        transform: 'perspective(210px) translateY(-28px) rotateY(-266deg) rotateZ(-10deg) scale(.48)',
        opacity: 0,
      },
      { opacity: 1, offset: 0.19 },
      {
        transform: 'perspective(210px) translateY(-12px) rotateY(-85deg) rotateZ(8deg) scale(1.18)',
        offset: 0.49,
      },
      { transform: 'perspective(210px) translateY(0) rotateY(12deg) rotateZ(-4deg) scale(1.08)', offset: 0.72 },
      { transform: 'perspective(210px) rotateY(0deg) rotateZ(0deg) scale(1)', opacity: 1 },
    ],
    820,
    at,
    'ease-in-out',
  );
  fly(q('.bd-new', e), spring, 360, at + 740);
  fly(q('.bd-state', e), spring, 380, at + 620);
  setTimeout(() => burst(medal, 59, 14, 0), at + 590);
  shine(medal, -21, -20, at + 815);
  shine(medal, 18, 16, at + 1050, 15);
}

// Complete sets stay marked. Only play the reveal on the first visit to the finished set.
export function stampFacts(card, firstView) {
  const head = q('.od-head', card);
  const stamp = add(
    head,
    'position:relative;flex:none;margin-right:4px;border:2px solid #137958;border-radius:9px;padding:3px 6px;background:#deffe6;color:#136047;text-align:center;font:700 12px/1.04 Fredoka,sans-serif;box-shadow:inset 0 0 0 2px white;rotate:-9deg',
    '✓ 3/3<br>FACTS',
  );
  stamp.classList.add('fact-stamp');
  if (reduced() || !firstView) return;
  const f = q('.od-facts li:last-child', card),
    txt = q('span', f);
  const back = add(
    f,
    'inset:0;background:#f8eedc;border:2px dashed #d3b389;border-radius:12px;display:flex;align-items:center;justify-content:center;gap:8px;color:#64432b;font:500 16px Fredoka,sans-serif',
    '🔒 Fact 3 is still hidden',
  );
  f.style.position = 'relative';
  fly(back, [{ opacity: 1 }, { opacity: 0, translate: '0 -5%' }], 290, 640).onfinish = () => back.remove();
  fly(
    txt,
    [
      { opacity: 0, translate: '0 8px' },
      { opacity: 1, translate: '0 0' },
    ],
    420,
    780,
  );
  fly(
    f,
    [
      { background: '#fff4bc', boxShadow: '0 0 12px #ffca64' },
      { background: '#fffdf7', boxShadow: '0 0 0 transparent' },
    ],
    990,
    860,
  );

  fly(
    stamp,
    [
      { opacity: 0, scale: 2.3, rotate: '12deg' },
      { opacity: 1, offset: 0.32 },
      { scale: 0.84, rotate: '-11deg', offset: 0.63 },
      { scale: 1, rotate: '-9deg', opacity: 1 },
    ],
    440,
    1450,
  );
  burst(stamp, 46, 12, 1710, ['#14a173', '#ffd544', '#7eddc5']);
  shine(stamp, 20, -9, 1960);
  for (let i = 0; i < 3; i++) {
    const num = all('.od-facts b', card)[i];
    fly(
      num,
      [{ scale: 1 }, { scale: 1.3, backgroundColor: '#96ed9f' }, { scale: 1, backgroundColor: '#bdedab' }],
      370,
      1080 + i * 175,
    );
  }
}

// Only local, per-player display history. No new fields in the player's game data.
export function rememberBests(owner, p) {
  // Establish a baseline on profile load, even before the player first opens Stats.
  const values = {
    rapidFire: p.rapidFire?.best,
    whichBigger: p.whichBigger?.best,
    survival: p.survival?.best,
    hlSurvival: p.hlSurvival?.best,
    sync: p.hlSurvival?.bestStreak,
    daily: p.dailyStreak?.best,
    rounds: p.stats?.bestStreak,
    stack: p.hsStats?.peakStack,
    pot: p.hsStats?.biggestWin,
  };
  for (const [mode, stats] of Object.entries(p.modeStats || {})) {
    if (stats?.bestAccuracy > 0) values['accuracy-' + mode] = formatAccuracy(stats.bestAccuracy) + '%';
  }
  try {
    for (const [id, value] of Object.entries(values)) {
      const key = 'mg_bestSeen_' + owner + '_' + id;
      if (parseFloat(value) > 0 && !(parseFloat(localStorage.getItem(key)) > 0)) localStorage.setItem(key, value);
    }
  } catch {}
}
export function recordReveal(tile, owner) {
  const id = tile.dataset.record;
  if (!id || !owner) return;
  const number = q('strong,.cs-num', tile),
    final = number.textContent;
  const key = 'mg_bestSeen_' + owner + '_' + id;
  const numeric = (s) => parseFloat(s?.replaceAll(',', ''));
  const score = numeric(final);
  if (!Number.isFinite(score)) return;
  let previous;
  try {
    previous = localStorage.getItem(key);
  } catch {
    return;
  }
  const oldScore = numeric(previous);
  const play = oldScore > 0 && score > oldScore && !reduced();
  return {
    play,
    show() {
      if (!tile.isConnected) return;
      try {
        localStorage.setItem(key, final);
      } catch {}
      if (!play || reduced()) return;
      shatter(number, tile, previous);
    },
  };
}

function shatter(number, tile, previous) {
  number.style.position = 'relative';
  // The real value stays in the accessibility tree while the previous digits split.
  const shell = overlay(
    number,
    'display:grid;place-items:center;color:#51225c;font:inherit;width:100%;height:100%;',
  );
  shell.classList.add('record-break');
  const color = getComputedStyle(number).color;
  number.style.color = 'transparent';

  const cuts = [
    '0 0,51% 0,39% 23%,48% 38%,32% 50%,0 35%',
    '51% 0,100% 0,100% 48%,65% 37%,50% 58%,48% 38%,39% 23%',
    '0 35%,32% 50%,48% 38%,50% 58%,36% 82%,51% 100%,0 100%',
    '50% 58%,65% 37%,100% 48%,100% 100%,51% 100%,36% 82%',
  ];
  const old = add(shell, 'inset:0;');
  for (let i = 0; i < 4; i++) {
    const part = add(
      old,
      'inset:0;display:grid;place-items:center;color:#3e2519;clip-path:polygon(' + cuts[i] + ')',
    );
    part.textContent = previous;
    let side = i % 2 ? 1 : -1,
      up = i < 2 ? -1 : 1;
    fly(
      part,
      [
        { translate: '0 0' },
        { translate: side * 2 + 'px ' + up * 1.6 + 'px', offset: 0.3 },
        { translate: side * 2 + 'px ' + up * 1.6 + 'px', opacity: 1, offset: 0.48 },
        { translate: side * 67 + 'px ' + up * 28 + 'px', rotate: side * 86 + 'deg', opacity: 0, scale: 0.42 },
      ],
      820,
      780,
      'ease-in',
    );
  }
  fly(
    old,
    [0, -2, 2, -2, 1, 0].map((x) => ({ translate: x + 'px 0' })),
    370,
    650,
  );

  const fresh = add(shell, 'inset:0;display:grid;place-items:center;color:' + color);
  fresh.textContent = number.firstChild.nodeValue;
  fly(fresh, spring, 530, 1420);
  setTimeout(() => {
    number.style.color = '';
    shell.remove();
  }, 2800);
  const flag = add(
    tile,
    'top:-12px;left:50%;translate:-50% 0;border:2px solid #803e0c;color:#522416;background:linear-gradient(#ffed91,#ffbd28);padding:1px 6px;border-radius:18px;box-shadow:0 2px #954613;font:700 clamp(10px,3vw,14px) Fredoka,sans-serif;white-space:nowrap',
    '★ New best!',
  );
  tile.style.position = 'relative';
  fly(flag, spring, 450, 1770);
  burst(shell, 78, 20, 1380);
  fly(
    tile,
    [
      { background: '#fff8bd', borderColor: '#ffb718', boxShadow: '0 0 16px #ffb02e' },
      { background: '#fff2c1', borderColor: '#db8e2c', boxShadow: '0 0 0 transparent' },
    ],
    1060,
    1480,
  );
  shine(shell, -28, -4, 2000);
  shine(shell, 29, 6, 2180, 16);
}

let closeHome;
export async function equippedHome(screen, id, name, src, from) {
  if (reduced() || !screen.classList.contains('active')) return;
  closeHome?.();
  const shade = add(document.body, 'position:fixed;inset:0;background:#31193366;z-index:100001;opacity:0;');
  const host = add(
    document.body,
    'position:fixed;top:50%;left:50%;translate:-50% -50%;width:min(220px,65vw,33dvh);aspect-ratio:220/469;border:4px solid #562d17;outline:3px solid #ffde76;border-radius:25px;box-shadow:0 12px 34px #532a1377;background:#fff4cf;z-index:100002;opacity:0;',
  );
  const view = add(host, 'inset:0;overflow:hidden;border-radius:20px;z-index:0;');
  const label = add(
    host,
    'border:2px solid #653319;border-radius:22px;text-align:center;left:50%;translate:-50% 0;bottom:-16px;width:max-content;max-width:110%;padding:7px 12px;background:linear-gradient(#fff8cf,#ffca47);box-shadow:0 3px #572706;color:#482613;font:700 17px Fredoka,sans-serif',
  );
  label.textContent = '✓ ' + name + ' equipped';
  let cleanup, timer;
  function close() {
    clearTimeout(timer);
    observer.disconnect();
    cleanup?.();
    host.remove();
    shade.remove();
    document.removeEventListener('pointerdown', close, true);
    document.removeEventListener('keydown', close, true);
    if (closeHome === close) closeHome = null;
  }
  closeHome = close;
  const observer = new MutationObserver(() => {
    if (!screen.classList.contains('active') || reduced()) close();
  });
  observer.observe(screen, { attributes: true, attributeFilter: ['class'] });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  document.addEventListener('pointerdown', close, true);
  document.addEventListener('keydown', close, true);
  timer = setTimeout(close, 6500);
  try {
    const { buildHomePreview } = await import('./home-scene.mjs');
    if (!host.isConnected) return;
    cleanup = await buildHomePreview(view, id);
  } catch {
    view.style.background = 'center/cover url("' + src + '")';
  }
  if (!host.isConnected) {
    cleanup?.();
    return;
  }
  const slot = q('#cosm-random-slot [data-lock-id="' + CSS.escape(id) + '"]');
  const [cx, cy] = mid(host);
  const target = visible(slot) ? mid(slot) : [cx, 100];
  const track = (a, b, s) => 'translate(' + (a - cx) + 'px,' + (b - cy) + 'px) scale(' + s + ')';
  const end = 3500;
  fly(shade, [{ opacity: 0 }, { opacity: 1, offset: 0.13 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], end);
  fly(
    host,
    [
      { opacity: 0, transform: track(...from, 0.12) },
      { opacity: 1, offset: 0.045 },
      { transform: track(cx, cy - 10, 1.03), offset: 0.153 },
      { transform: track(cx, cy, 1), offset: 0.208 },
      { transform: track(cx, cy, 1), offset: 0.816 },
      { opacity: 1, offset: 0.93 },
      { transform: track(...target, 0.08), opacity: 0 },
    ],
    end,
    0,
    'ease-in-out',
  );
  fly(label, spring, 380, 650);
  const frame = view.shadowRoot?.querySelector('.hs-oyster-frame');
  if (frame) {
    const { oysterOpening } = await import('./home-beach-oysters.mjs'),
      story = oysterOpening('tap'),
      files = JSON.parse(frame.dataset.frames);
    fly(
      frame,
      story.poses.map((p) => ({
        offset: p.offset,
        backgroundImage: 'url(' + files[p.frame] + ')',
        easing: 'steps(1,end)',
      })),
      story.duration,
      920,
      'linear',
    );
    setTimeout(() => {
      if (host.isConnected) shine(frame, 0, frame.offsetHeight * 0.24, 0, 19);
    }, 1470);
  }
  clearTimeout(timer);
  timer = setTimeout(() => {
    close();
    if (visible(slot)) {
      pulse(slot, spring, 410);
      burst(slot, 38, 10, 60);
    }
  }, end);
}
