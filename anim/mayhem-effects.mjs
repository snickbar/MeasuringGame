import { MAYHEM_RULES, MAYHEM_SPIN_MS, MAYHEM_SPIN_PERIOD_MS, mayhemRevealTimes } from './mayhem.mjs';
import { createMayhemChameleon } from './mayhem-chameleon.mjs';
const ruleIndex = (id) => MAYHEM_RULES.findIndex((rule) => rule.id === id);
const $ = (el, s) => el?.querySelector(s),
  all = (el, s) => [...el.querySelectorAll(s)];
function add(el, c, html = '', tag = 'div') {
  const n = document.createElement(tag);
  n.className = c;
  n.innerHTML = html;
  el.append(n);
  return n;
}
const still = (e) => !e || !!e.closest('.mm-reduced,.mm-content:has(.mm-pause-note),.pd-skip-motion');
const go = (e, frames, d, delay = 0, easing = 'ease-out', iterations = 1) =>
  !still(e) && e.animate(frames, { duration: d, delay, easing, iterations, fill: 'both' });
const pop = (e, delay = 0) =>
  go(
    e,
    [
      { opacity: 0, scale: '.35', rotate: '-16deg' },
      { opacity: 1, scale: '1.14', rotate: '5deg', offset: 0.56 },
      { scale: '.96', rotate: '-1deg', offset: 0.83 },
      { scale: '1', rotate: '0deg', opacity: 1 },
    ],
    430,
    delay,
  );
const art = (src, cls = '') => '<img alt="" class="' + cls + '" src="' + src + '.webp">';
const bolts = ['#ff4d92', '#ffdd3e', '#59f4fa', '#a6fa49', '#ff9153', '#fff3b2'];
function shower(el, x, y, r = 86, n = 20, delay = 0, fallen = false) {
  if (still(el)) return;
  const g = add(el, 'mm-fun-spray');
  g.style.left = x;
  g.style.top = y;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      dx = Math.cos(a) * r * (0.65 + (i % 5) * 0.085),
      dy = Math.sin(a) * r * (0.65 + (i % 5) * 0.085);
    const e = add(g, 'mm-fun-bit ' + ['mm-fun-star', 'mm-fun-leaf', 'mm-fun-strip', 'mm-fun-pill'][i % 4]);
    e.style.backgroundColor = bolts[i % 6];
    const d = 520 + (i % 5) * 85;
    go(
      e,
      Array.from({ length: 17 }, (_, j) => {
        let t = j / 16,
          k = 1 - (1 - t) ** 2;
        return {
          transform:
            'translate(' +
            dx * k +
            'px,' +
            (dy * k + (fallen ? 94 : 32) * t * t) +
            'px) rotate(' +
            (i * 43 + 190 * t) +
            'deg) scale(' +
            (1.15 - 0.52 * t) +
            ')',
          opacity: Math.min(t * 10, (1 - t) * 4, 1),
        };
      }),
      d,
      delay + (i % 3) * 32,
      'linear',
    );
  }
  setTimeout(() => g.remove(), delay + 1030);
}
function floatText(el, label, x, y, delay = 0, tilt = -8, ms = 1050) {
  const f = add(el, 'mm-fun-word', label);
  f.style.cssText = 'top:' + y + ';left:' + x + ';transform:translate(-50%,-50%) rotate(' + tilt + 'deg)';
  go(
    f,
    [
      { scale: '.22', opacity: 0 },
      { scale: '1.1', opacity: 1, offset: 0.15 },
      { scale: '.98', offset: 0.3 },
      { scale: '1', opacity: 1, offset: 0.78 },
      { opacity: 0, translate: '0 -13px' },
    ],
    ms,
    delay,
  );
  return f;
}
function lamp(el, n = 24) {
  for (let i = 0; i < n; i++) {
    const bulb = add(el, 'mm-fun-lamp');
    bulb.style.cssText = 'rotate:' + (360 * i) / n + 'deg;animation-delay:-' + (i % 3) * 0.23 + 's';
  }
}
function comic(el) {
  return add(el, 'mm-fun-rays');
}
function schedule(el, t, fn) {
  setTimeout(() => {
    if (el.isConnected && el.closest('.active') && !still(el)) fn();
  }, t);
}
function gag(stage, canvas, paint) {
  const b = canvas.closest('button');
  stage.innerHTML = '<small>WHAT’S ON THE MENU?</small><div class="mm-snack"></div><h3>Definitely not lunch.</h3>';
  const scene = $(stage, '.mm-snack');
  scene.append(b);
  comic(scene);
  add(scene, 'mm-fun-floor');
  if (still(stage)) {
    $(stage, 'h3').textContent = 'What will they pair up?';
    return;
  }
  const eat = (i = 0) => {
    const food = add(scene, 'mm-fun-food', art(i % 2 ? 'items/pizza-slice' : 'items/donut-2'));
    const word = $(stage, 'h3');
    word.textContent = i % 2 ? 'Just one slice…' : 'Just one bite…';
    go(
      food,
      [
        { opacity: 0, translate: '60px -35px', rotate: '-35deg' },
        { opacity: 1, translate: '-14px 8px', rotate: '12deg', offset: 0.4 },
        { translate: '4px -14px', rotate: '-10deg', offset: 0.68 },
        { translate: '0px 0px', rotate: '0deg' },
      ],
      1220,
    );
    const line = add(scene, 'mm-fun-tongue');
    line.hidden = true;
    const pose = () => {
      if (canvas.dataset.reactionKind === 'tap') {
        food.remove();
        line.remove();
        return;
      }
      const r = canvas.getBoundingClientRect(),
        g = scene.getBoundingClientRect(),
        f = food.getBoundingClientRect();
      const x = r.left - g.left + r.width * 0.63,
        y = r.top - g.top + r.height * 0.416,
        dx = f.left + f.width / 2 - g.left - x,
        dy = f.top + f.height / 2 - g.top - y;
      line.hidden = false;
      line.style.cssText =
        'left:' + x + 'px;top:' + y + 'px;width:' + Math.hypot(dx, dy) + 'px;rotate:' + Math.atan2(dy, dx) + 'rad';
      go(
        line,
        [{ scale: '0 1' }, { scale: '1 1', offset: 0.39 }, { scale: '1 1', offset: 0.51 }, { scale: '0 1' }],
        390,
        0,
        'ease-in-out',
      );
      go(
        food,
        [
          { transform: 'none' },
          {
            transform: 'translate(' + -dx * 0.66 + 'px,' + -dy * 0.66 + 'px) rotate(140deg) scale(.65)',
            offset: 0.75,
          },
          { transform: 'translate(' + -dx + 'px,' + -dy + 'px) rotate(200deg) scale(.05)', opacity: 0 },
        ],
        210,
        183,
        'ease-in',
      );
      shower(scene, '74%', '41%', 48, 11, 130);
      schedule(stage, 403, () => {
        word.textContent = i % 2 ? 'What slice?' : 'What donut?';
        pop(word);
        shower(scene, '47%', '47%', 42, 8);
        const nom = floatText(scene, 'NOM!', '70%', '35%', 0, 10);
        schedule(stage, 1200, () => nom.remove());
        food.remove();
        line.remove();
      });
    };
    schedule(stage, 1070, () => paint.react('snack', 'mm-snack' + i));
    schedule(stage, 1420, pose);
    schedule(stage, 4700, () => eat(i + 1));
  };
  schedule(stage, 280, () => eat());
}
function spin(root, s) {
  const wheel = $(root, '.mm-wheel-scene'),
    paper = wheel.parentElement;
  paper.classList.add('arcade');
  comic(paper);
  if (still(root)) return;
  const delay = parseFloat($(wheel, '.mm-wheel-box').style.getPropertyValue('--spin-delay')) || 0;
  const call = add(paper, 'spin-call', 'Round and round…');
  all(wheel, '.mm-wheel-box').forEach((slot, i) => {
    const disc = $(slot, '.mm-wheel'),
      dur = MAYHEM_SPIN_MS,
      at = i * MAYHEM_SPIN_PERIOD_MS + delay,
      idx = ruleIndex(s.rules[i]);
    const hub = $(slot, '.mm-wheel-center');
    lamp(slot);
    const last = -(i ? 4 : 5) * 360 - 40 * idx - 20,
      start = i ? -20 - 40 * ruleIndex(s.rules[0]) : 0;
    const angle = (t) => start + (last - start) * (1 - Math.pow(1 - t, 3.05));
    const motion = Array.from({ length: 151 }, (_, n) => ({ transform: 'rotate(' + angle(n / 150) + 'deg)' }));
    disc.style.animation = 'none';
    disc.style.transition = 'none';
    go(disc, motion, dur, at, 'linear');
    const marker = $(slot, '.mm-pointer');
    go(
      marker,
      Array.from({ length: 180 }, (_, j) => {
        const x = -angle(j / 179) / 40;
        return { rotate: (j === 179 ? 0 : -22 * (1 - (x % 1)) ** 3) + 'deg' };
      }),
      dur,
      at,
      'linear',
    );
    const tick = () => {
      if (!slot.isConnected || !slot.closest('.active')) return;
      const t = (performance.now() - epoch - at) / dur;
      if (t >= 0 && t < 1) {
        const k = Math.floor((3600 - angle(t)) / 40) % 9;
        if (hub.dataset.k != k) {
          hub.dataset.k = k;
          hub.innerHTML = art('icons/mayhem/rule-' + k);
        }
        if (t > 0.74 && !i && call.textContent !== 'Almost there…') call.textContent = 'Almost there…';
      }
      if (t < 1) requestAnimationFrame(tick);
      else if (!hub.dataset.landed) {
        hub.dataset.landed = '1';
        hub.innerHTML = art('icons/mayhem/rule-' + idx);
        if (at + dur > 0) {
          shower(slot, '50%', '11%', 105, 28, 0, true);
          pop(hub);
          call.hidden = true;
        }
      }
    };
    const epoch = performance.now();
    tick();
  });
}
const textFor = {
  odd: 'One small, one big.',
  twins: 'Two size groups. Pick one from each.',
  family: 'Six objects from the same family.',
  mix: 'Six different worlds.',
  double: 'Stack the two larger objects.',
  triple: 'Three objects. Add the two larger sizes.',
  mystery: 'Guess the object from its shadow.',
  size: 'One object grows or shrinks.',
  highlow: 'Stay on the right side of the answer.',
};
export function ruleHint(s, id) {
  return id === 'highlow'
    ? s.hl === 'low'
      ? 'Get close without going over.'
      : 'Get close without going under.'
    : textFor[id];
}
function poster(root, s, paint) {
  const stage = $(root, '.mm-rule-announcement'),
    pair = s.rules.length === 2,
    items = all(stage, '.mm-rule-poster');
  stage.classList.add('arcade', pair ? 'finale' : 'solo-twist');
  comic(stage);
  $(stage, '.mm-stamp').textContent = pair ? 'FINAL COMBO' : 'THE TWIST';
  items.forEach((it, i) => {
    const pic = $(it, 'img'),
      sg = i ? 1 : -1;
    $(it, 'p').textContent = ruleHint(s, s.rules[i]);
    if (pair) {
      const x = stage.offsetWidth * 0.22;
      go(
        pic,
        [
          { opacity: 0, translate: sg * 40 + 'px -40px', rotate: sg * 50 + 'deg' },
          { opacity: 1, translate: sg * 9 + 'px 0', rotate: sg * 8 + 'deg', offset: 0.25 },
          { translate: sg * 23 + 'px -8px', rotate: sg * 22 + 'deg', offset: 0.43 },
          { translate: -sg * (x - 23) + 'px 5px', rotate: -sg * 12 + 'deg', offset: 0.58 },
          { translate: sg * 10 + 'px -17px', rotate: sg * 15 + 'deg', offset: 0.78 },
          { translate: '0 0', rotate: '0deg' },
        ],
        1320,
        0,
        'ease-in-out',
      );
    } else pop(pic, 110);
  });
  if (pair) {
    const note = add(stage, 'mm-fun-note', 'Everyone guesses for <b>2× points!</b>');
    pop(note, 1320);
    pop($(stage, '.mm-plus'), 1050);
  }
  const t = pair ? 760 : 290;
  shower(stage, '50%', pair ? '42%' : '39%', pair ? 164 : 114, 32, t, true);
  schedule(root, t, () => paint.react('land', 'twist' + s.round));
}

export function dealCards(root) {
  all(root, '.mm-object-box').forEach((e, i) => {
    const sign = i % 2 ? 1 : -1;
    go(
      e,
      [
        { translate: sign * 52 + 'px 42px', rotate: sign * 17 + 'deg', opacity: 0 },
        { translate: '0 -5px', rotate: -sign * 2 + 'deg', opacity: 1, offset: 0.74 },
        { translate: '0 0', rotate: '0deg' },
      ],
      460,
      i * 64,
    );
  });
}
export function showPicks(root, selected, tapped) {
  if (!$(root, '.mm-fun-picks')) return;
  all(root, '.mm-fun-pick').forEach((slot, i) => {
    const id = selected[i] || '';
    if (slot.dataset.id === id) return;
    slot.dataset.id = id;
    const tile = all(root, '[data-mm-select]').find((b) => b.dataset.mmSelect === id);
    slot.replaceChildren(tile ? $(tile, 'img').cloneNode() : '?');
    if (tapped && id) pop(slot);
  });
  if (!tapped || still(tapped)) return;
  const btn = $(root, '[data-mm-confirm]');
  if (tapped.getAttribute('aria-pressed') === 'true') {
    shower(tapped, '84%', '28%', 34, 9);
    pop($(tapped, '.mm-check'));
    go(
      $(tapped, 'img'),
      [{ translate: '0 0' }, { translate: '0 -7px', rotate: '8deg' }, { translate: '0 0' }],
      315,
    );
  }
  if (!btn.disabled) {
    go(btn, [{ scale: '1' }, { scale: '1.035' }, { scale: '1' }], 300);
    shower(btn, '18%', '40%', 44, 11);
    shower(btn, '82%', '40%', 44, 11);
  }
}
export function factTurn(f, paint) {
  if (still(f)) return;
  go(
    f,
    [
      { rotate: '3deg', translate: '15px 0', opacity: 0 },
      { rotate: '-1deg', translate: '-5px 0', opacity: 1, offset: 0.7 },
      { translate: '0 0', rotate: '0deg' },
    ],
    470,
  );
  pop($(f, 'img'), 190);
  shower(f, '15%', '28%', 45, 8, 310);
  paint.react('tap');
}
export function seatIn(seat, paint) {
  shower(seat, '50%', '44%', 33, 10, 80);
  schedule(seat, 160, () => paint.react('tap'));
}
export function landingBurst(el, it, i) {
  const x = el.clientWidth / 2,
    p = Math.min(it.w * 0.43, el.clientWidth * 0.25);
  for (const dir of [-1, 1]) shower(el, x + dir * p + 'px', it.bottom - 8 + 'px', i ? 40 : 60, 12);
  const f = floatText(
    el,
    i ? 'BOOP!' : 'THUD!',
    i ? '22%' : '24%',
    Math.min(el.clientHeight - 70, it.bottom - 32) + 'px',
    0,
    i ? 8 : -8,
    620,
  );
  f.style.fontSize = '23px';
}
export function presentStage(el, s, room, me, paint, age) {
  const r = $(el, '.mm-content'),
    q = (sel) => $(r, sel),
    stage = s.stage,
    maker = s.maker === me,
    final = !s.maker;

  const say = q('.mm-player-copy>span');
  if (stage === 'intro') {
    const card = q('.mm-opening');
    card.classList.add('spotlight');
    q('.mm-wheel-scene')?.remove();
    const makerLabel = s.round === 1 ? 'FIRST MAKER' : 'NEXT MAKER';
    q('.mm-stamp').textContent = final ? 'DOUBLE POINTS' : s.rules?.length ? 'BRING ON THE WHEEL!' : makerLabel;
    if (final) {
      add(card, 'mm-fun-joker', '? + ?');
      $(card, 'h3').textContent = 'Everybody plays!';
    }
    q('.mm-opening p').textContent = final
      ? 'Two spins. One ridiculous question.'
      : s.rules?.length
        ? 'The wheel gets a say this time.'
        : 'Pick two objects. Make it weird.';
    const portrait = q('.mm-showcase') || q('.mm-fun-joker');
    comic(portrait);
    pop(portrait, 160);
    shower(portrait, '50%', '45%', 130, 26, 550, true);
    schedule(r, 470, () => paint.react('land'));
  }
  if (stage === 'make') {
    if (q('.mm-first-wait')) gag(q('.mm-first-wait'), q('canvas'), paint);
    if (q('.mm-deal')) dealCards(r);
  }
  if (stage === 'spin' || stage === 'rule') {
    if (!final && say)
      say.textContent = maker ? 'You’re the Maker!' : stage === 'spin' ? 'is up after the spin' : 'is the Maker';
    else if (final) q('.mm-player')?.remove();
    if (stage === 'spin') spin(r, s);
    else poster(r, s, paint);
  }
  if (q('.mm-question-objects')) {
    all(r, '.mm-question-objects [data-mm-mystery=false]').forEach((c) => {
      if ($(c, ':scope > img')) c.classList.add('mm-measured');
    });
    if (q('.mm-silhouette')) {
      const target = q('.mm-silhouette').parentElement;
      const mark = add(target, 'mm-fun-question', '?');
      pop(mark, 350);
    }
  }
  if (stage === 'preview' || stage === 'locked') {
    const box = q('.mm-short');
    box.innerHTML =
      '<span>' +
      (stage === 'locked' ? 'Time to measure!' : maker ? 'Your turn to watch' : 'Get ready to guess!') +
      '</span><div class="mm-fun-pips"></div>';
    const chips = $(box, '.mm-fun-pips');
    for (let i = 0; i < 5; i++) {
      const k = add(chips, 'mm-fun-pip', '✦');
      go(
        k,
        [{ opacity: 1 }, { opacity: 0.25, translate: '0 -4px', rotate: '-25deg' }],
        185,
        s.endsAt - s.startedAt - age - (4 - i) * 1000 - 185,
      );
    }
    schedule(r, 500, () => {
      shower(q('.mm-prompt'), '8%', '70%', 46, 9);
      shower(q('.mm-prompt'), '92%', '70%', 46, 9);
      paint.react('tap');
    });
  }
  if (q('.mm-wait')) {
    const w = q('.mm-wait'),
      head = q('.mm-wait-title');
    $(w, 'p').textContent = maker ? 'You made it. Can they guess it?' : '';
    pop(head, 60);
    shower(head, '95%', '35%', 48, 12, 220);
    all(r, '.mm-seat').forEach((seat, i) => {
      all(seat, '.mm-seat-dots b').forEach((e, j) => (e.style.animationDelay = j * 0.15 - i * 0.29 + 's'));
    });
  }
  if (stage === 'reveal') {
    const results = s.result.entries.filter((e) => e.closest),
      win = q('.mm-winners'),
      answer = q('.mm-real-answer');
    pop(answer, 100);
    all(r, '.mm-mini').forEach((it, i) => it.style.setProperty('--pop-delay', 250 + i * 98 - age + 'ms'));
    if (win) {
      const when = mayhemRevealTimes(s).winner - age;
      const top = add(
        win,
        'mm-fun-sash',
        results.length > 1 ? 'TIED!' : results[0].bullseye ? 'BULLSEYE!' : 'CLOSEST!',
      );
      pop(top, when + 320);
      schedule(r, when, () => paint.react(results.some((e) => e.id === me) ? 'win' : 'land'));
      for (const x of ['10%', '90%']) shower(win, x, '48%', 70, 20, when + 370, true);
      const pts = q('.mm-points-notice');
      if (pts && final && results.every((e) => e.points === results[0].points))
        pts.textContent = '+' + results[0].points + (results.length > 1 ? ' each' : ' points') + ' · 2×';
    } else {
      const line = q('.mm-centered');
      if (line && s.q.hl && s.result.entries.length)
        line.textContent = s.q.hl === 'low' ? 'Everyone went over!' : 'Everyone went under!';
      schedule(r, 300, () => paint.react('lose'));
    }
  }
  if (stage === 'summary') {
    const lead = q('.mm-rank-entry');
    if (lead && all(r, '.mm-rank-medal').filter((m) => m.textContent === '1').length === 1) {
      const crown = add(lead, 'mm-fun-crown', art('icons/reactions/crown'));
      pop(crown, 1170);
      for (const x of ['12%', '88%']) shower(lead, x, '35%', 46, 12, 1320);
    }
    for (const e of all(r, '.mm-score em')) {
      go(
        e,
        [
          { opacity: 0, translate: '0 10px' },
          { opacity: 1, translate: '0 -3px', offset: 0.65 },
          { opacity: 1, translate: '0 0' },
        ],
        360,
        480,
      );
    }
  }
}

export function showMayhemInfo(container, reduce) {
  const hero = $(container, '.mm-info-hero'),
    canvas = $(hero, 'canvas');
  const paint = createMayhemChameleon();
  if (!reduce) paint.react('land');
  void paint(canvas, ['#a4d743'], reduce, () => !!hero.closest('.active'));
  if (reduce) return;
  all(container, '.mm-info-laps>div').forEach((el, i) => pop(el, i * 130 + 100));
  shower(hero, '20%', '65%', 69, 15, 530);
}
export function showMayhemLobby(lobby, reduce) {
  if (!reduce) all(lobby, '.lr-chip').forEach((e, i) => pop(e, 150 + 180 * i));
}
export function mayhemPopper(pd, rules) {
  for (const [i, id] of (rules || []).slice(0, 2).entries()) {
    const index = ruleIndex(id);
    if (index < 0) continue;
    const sign = i ? 1 : -1;
    const n = add(pd, 'mm-fun-popper', art('icons/mayhem/rule-' + index));
    go(
      n,
      Array.from({ length: 37 }, (_, i) => {
        const t = i / 36;
        return {
          opacity: Math.min(t * 9, (1 - t) * 5, 1),
          transform:
            'translate(' +
            sign * t * 41 +
            'px,' +
            (-64 * Math.sin(Math.PI * t) + t * 22) +
            'px) rotate(' +
            sign * t * 360 +
            'deg)',
        };
      }),
      1320,
      0,
      'linear',
    );
  }
  shower(pd, '50%', '45%', 77, 16, 140, true);
}
