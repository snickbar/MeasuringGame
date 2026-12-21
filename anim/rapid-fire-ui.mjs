// Rapid Fire screen: one fixed layout for every question. The timer row, question box and object boxes never move or change
// size; only the answer area changes (2, 3 or 4 boxes, then the reveal picture). The mode moves on by itself.
//
// createRapidFire({ root, objects, tick, playSound, vibrate, reduced, getBest, saveRun, renderIntro, onBack, now, rng })
//   root: the element to draw into.  objects: every object a question may use (needs id, name, mm, image).
//   tick(kind): the timer's tick sound ('normal' or 'fast').  getBest(): the personal best (questions right in one run).
//   saveRun({ score, asked, runId }): called when a run ends, so the app can keep the best, the run count and the high scores.
//     It may return an object (coins earned, new best, ...); that object is handed on to renderOver and onOverShown.
//   onSeen(ids, runId): called when an answer comes in, with the ids of the objects that were on screen (for "objects discovered").
//   renderOver({ score, asked, best, isBest, ...saveRun's result }): the end screen's html (buttons use data-act: start, intro, back, share).
//   onContinue(): the ad to continue. When it is given, the run's last miss is offered for forgiveness (once per run) before the end screen;
//     it returns a promise that is true when the ad was watched.  renderContinue({ score, asked }): the offer screen's html (buttons: data-act continue, finish).
//   onIntroShown(root): called right after the intro is drawn (the leaderboard loads here).
//   onOverShown(root, info): called right after the end screen is drawn (coin count-up, flair).  onAct(name, info): any other data-act (share).
//   renderIntro({ best, startSeconds, floorSeconds, window, maxMisses }): returns the intro screen's html (its Start button needs data-act="start").
//   types: limit the mix to these question types (for testing and previews); omit for every type.
//   describe(unit, target): the words for a how-many claim (noun, adjective, subject, unitPlural, notes, dimension); optional.
//   reduced(): true when Animation: Reduced is on.  onBack(): the Back button on the run-over screen.
import { standingSprite } from './rapid-fire-pose.mjs';
import { rapidMoment } from './solo-moments.mjs';
import { createRabbit, createBodyRabbit, rfPreloadRabbit } from './rapid-fire-rabbit.mjs';
import { rfNewRun, rfMakeQuestion, rfJudge, rfHoldMs, rfSeconds, rfSecondsLeft, rfTickKind, rfRevealHeights, rfFmtCount, rfRecent, rfMissesLeft, rfMissesIn, rfRightIn, rfAsked, rfCanForgive, rfForgive, RF_WINDOW, RF_MAX_MISSES, RF_FLOOR_SECONDS, RF_TYPE_LABELS, RF_LIGHT_MS } from './rapid-fire.mjs';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The question box, E style: a tiny label (what is measured), the one big thing the player needs, a tiny line under it.
// The size steps down with the text length so the box never has to grow (and nothing is cut).
export function rfFaceHtml(q) {
  const f = q.face;
  if (!f) return `<span class="rf-qt">${esc(q.text)}</span>`;
  const heavy = f.label.length > 34 || f.small.length > 30, bigLen = f.big.length;
  const sz = heavy ? (bigLen > 6 ? 's' : 'm') : (bigLen > 7 ? 's' : bigLen > 5 ? 'm' : 'l');
  return `<div class="rf-e" data-k="${f.kind}" data-t="${q.type}" data-sz="${sz}"><span class="rf-el">${esc(f.label)}</span><span class="rf-ex"><b>${esc(f.big)}</b>${f.times ? '<i>&times;</i>' : ''}</span><small class="rf-es">${esc(f.small)}</small></div>`;
}

export function createRapidFire({ root, objects, describe, types, tick = () => {}, playSound = () => {}, vibrate = () => {}, reduced = () => false,
  getBest = () => 0, saveRun = () => {}, onSeen = () => {}, onContinue = null, renderContinue = null, renderOver = null, onOverShown = () => {}, onIntroShown = null, onAct = () => {}, renderIntro = null, onBack = () => {}, now = () => performance.now(), rng = Math.random }) {
  rfPreloadRabbit();
  let stopMoment;
  let rabbit = null, bodyRabbit = null, overInfo = null, sprites = null, spritesLoading = null, run = null, deadline = 0, total = 0, loop = 0, lastTick = 0, hiddenAt = 0, timers = [], phase = 'idle';
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const clearAll = () => { stopMoment?.(); stopMoment=null; clearInterval(loop); loop = 0; timers.forEach(clearTimeout); timers = []; if (rabbit) { rabbit.destroy(); rabbit = null; } if (bodyRabbit) { bodyRabbit.destroy(); bodyRabbit = null; } };
  // The full-body rabbit on the intro, offer and end screens: the app's html holds an empty <div data-rf-body="intro|offer|cheer|sad">.
  function mountBody() {
    const el = root.querySelector('[data-rf-body]');
    if (el) bodyRabbit = createBodyRabbit(el, { mode: el.dataset.rfBody, reduced, key: run?.id ? run.id+':'+phase : '' });
  }

  function intro() {
    clearAll(); phase = 'intro'; root.dataset.rfPhase = 'intro';
    const best = getBest();
    if (renderIntro) {   // the app's own intro (title, rules, records, Start) built from the same pieces as the other solo modes
      root.innerHTML = `<div class="rf-intro">${renderIntro({ best, startSeconds: rfSeconds(1), floorSeconds: RF_FLOOR_SECONDS, window: RF_WINDOW, maxMisses: RF_MAX_MISSES })}</div>`;
      mountBody();
      if (onIntroShown) { try { onIntroShown(root); } catch (e) { /* the intro still works */ } }
      return;
    }
    root.innerHTML = `<div class="rf-card"><h2 class="rf-title">Rapid Fire</h2>
      <p class="rf-sub">${best ? `Your best: ${best} right` : 'Every question is a quick tap.'}</p>
      <div class="rf-note">You start with ${rfSeconds(1)} seconds a question and get less the longer you last. A wrong answer or running out of time is a miss: miss more than ${RF_MAX_MISSES} of your last ${RF_WINDOW} and the run ends. It keeps moving by itself.</div>
      <button type="button" class="rf-btn rf-go" data-act="start">Go!</button></div>`;
  }

  function start() {
    clearAll(); run = rfNewRun(); run.id = 'rf_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); overInfo = null;
    mountPlay();
  }

  // The fixed play layout (also redrawn when a run goes on after the ad to continue).
  function mountPlay() {
    root.dataset.rfPhase = 'play';
    root.innerHTML = `<div class="rf-play"><div class="rf-top"><div class="rf-rab" aria-hidden="true"></div>
      <div class="rf-bar"><i class="rf-fill"></i><span class="rf-round"></span></div><div class="rf-sec" role="timer"></div></div>
      <div class="rf-meter" role="img"><span class="rf-dots"></span><span class="rf-left"></span></div>
      <div class="rf-q"></div><div class="rf-stage"></div><div class="rf-ans"></div></div>`;
    rabbit = createRabbit(root.querySelector('.rf-rab'), { reduced });
    drawMeter(false);
    nextQuestion();
  }

  // The meter: the last 10 answers (oldest first) and how many misses the run can still take. Redrawn when an answer comes in,
  // so the question screen and the answer screen both show the same thing.
  function drawMeter(shift) {
    const m = root.querySelector('.rf-meter'); if (!m) return;
    const recent = rfRecent(run), left = rfMissesLeft(run);
    const dots = m.querySelector('.rf-dots');
    const animate = shift && !reduced();
    const sliding = animate && rfAsked(run) > RF_WINDOW;
    // Capture the old slots before the new miss count changes the available width.
    const before = sliding ? [...dots.children].map(dot => dot.getBoundingClientRect()) : [];
    const expired = sliding && dots.firstElementChild.classList.contains('bad') ? before[0] : null;
    dots.innerHTML = Array.from({ length: RF_WINDOW }, (_, i) => `<i class="rf-d${i < recent.length ? (recent[i] === 'saved' ? ' saved' : recent[i] ? ' ok' : ' bad') : ''}${animate && i === recent.length - 1 ? ' rf-new' : ''}"></i>`).join('');
    const lab = m.querySelector('.rf-left');
    lab.classList.toggle('rf-last', left === 0);
    lab.innerHTML = `<b>${left}</b> ${left === 1 ? 'miss' : 'misses'} left`;
    m.setAttribute('aria-label', `Last ${RF_WINDOW} answers: ${rfRightIn(run)} right, ${rfMissesIn(run)} missed. ${left} ${left === 1 ? 'miss' : 'misses'} left.`);
    if (sliding) {
      // Leave room for the previous rightmost dot to move out of the way.
      dots.lastElementChild.style.animationDelay = '160ms';
      const retained = [...dots.children].slice(0,-1);
      const dx = retained.map((dot,i) => before[i+1].left - dot.getBoundingClientRect().left);
      retained.forEach((dot,i) => dot.animate([{translate:dx[i]+'px 0'},{translate:'0 0'}],{duration:300,easing:'ease-out'}));
    }
    return expired;
  }

  function nextQuestion() {
    stopMoment?.(); stopMoment=null;
    const q = rfMakeQuestion({ objects, run, rng, describe, names: types && types.length ? types : undefined });
    phase = 'question'; root.dataset.rfPhase = 'question';
    root.querySelector('.rf-round').textContent = 'ROUND ' + run.round;
    const qb = root.querySelector('.rf-q');
    qb.innerHTML = `<b class="rf-type" data-t="${q.type}">${esc(q.label || RF_TYPE_LABELS[q.type] || q.type)}</b>${rfFaceHtml(q)}`; qb.setAttribute('role', 'group'); qb.setAttribute('aria-label', q.text);
    root.querySelector('.rf-stage').innerHTML = q.type === 'orderup'
      ? [1, 2, 3].map((k) => `<div class="rf-slotbox" data-k="${k}"><b>${k}</b></div>`).join('')
      : q.objects.map((o) => `<div class="wb-card rf-obj"><img src="${esc(o.image)}" alt="" draggable="false"><span class="wb-n">${esc(o.name)}</span></div>`).join('');
    sprites = null; const mine = q; spritesLoading = loadSprites(q).then((s) => { if (run && run.q === mine) sprites = s; });
    const ans = root.querySelector('.rf-ans');
    ans.className = 'rf-ans rf-answers';
    ans.dataset.n = String(q.answers.length);
    // Order Up: the three objects are the tappable boxes (the game's own object card, so the measuring arrow shows).
    ans.innerHTML = q.type === 'orderup'
      ? q.objects.map((o, i) => `<button type="button" class="wb-card rf-a rf-oa" data-i="${i}"><img src="${esc(o.image)}" alt="" draggable="false"><span class="wb-n">${esc(o.name)}</span></button>`).join('')
      : q.answers.map((a, i) => `<button type="button" class="rf-a${/^\d[\d.,\s–-]{0,9}$/.test(a.label)?' rf-number':''}" data-i="${i}">${esc(a.label)}</button>`).join('');
    total = rfSeconds(run.round) * 1000; deadline = now() + total; lastTick = 0;
    rabbit.idle();
    setClock(total);
    loop = setInterval(frame, 100);
  }

  function setClock(msLeft) {
    const f = Math.max(0, Math.min(1, msLeft / total)), s = rfSecondsLeft(msLeft);
    root.querySelector('.rf-fill')?.style.setProperty('--f', f.toFixed(3));
    const sec = root.querySelector('.rf-sec');
    if (sec && sec.textContent !== String(s)) sec.textContent = String(s);
    const play = root.querySelector('.rf-play');
    play?.classList.toggle('rf-urgent', s <= 5);
    play?.classList.toggle('rf-low', s <= 3);
    if (rabbit && phase === 'question') rabbit.follow(s);
  }

  function frame() {
    if (phase !== 'question') return;
    const left = deadline - now();
    setClock(left);
    const s = rfSecondsLeft(left), kind = rfTickKind(s), gap = kind === 'fast' ? 500 : 1000;
    if (left > 0 && now() - lastTick >= gap) { lastTick = now(); tick(kind); }
    if (left <= 0) answer(null);
  }

  // Order Up: each tap must be the next object in line. The last right tap ends the question; a wrong tap ends the run.
  function tapOrder(i) {
    const q = run.q, btn = root.querySelector(`.rf-a[data-i="${i}"]`);
    if (!btn || btn.disabled) return;
    playSound('pick'); vibrate(15);
    if (i !== q.sequence[run.seq.length]) { btn.classList.add('rf-pick', 'rf-wrongtap'); return answer(i, true); }
    run.seq.push(i); btn.disabled = true; btn.classList.add('rf-pick'); btn.dataset.pos = String(run.seq.length);
    const slot = root.querySelector(`.rf-slotbox[data-k="${run.seq.length}"]`);
    if (slot) { slot.classList.add('rf-filled'); slot.innerHTML = `<img src="${esc(q.objects[i].image)}" alt="" draggable="false"><span>${esc(q.objects[i].name)}</span>`; }
    if (run.seq.length === 3) answer(q.correct, true);
  }
  function onTap(i) { if (run.q.type === 'orderup') tapOrder(i); else answer(i); }

  function answer(choice, ordered = false) {
    if (phase !== 'question') return;
    phase = 'judged'; clearInterval(loop); loop = 0;
    const left=deadline-now(), allowance=rfMissesLeft(run);
    const { ok, timedOut } = rfJudge(run, choice);
    const expired = drawMeter(true);
    const recovered=rfMissesLeft(run)>allowance;
    const lastSecond=ok && left>0 && left<1000;
    if(!reduced() && (recovered || lastSecond)){
      stopMoment=rapidMoment(root,recovered && expired,lastSecond);
      if(recovered)later(()=>rabbit?.relief(),RF_LIGHT_MS+50);
    }
    try { onSeen(run.q.used || [], run.id); } catch (e) { /* discoveries are never worth breaking a question */ }
    if (run.q.type === 'orderup' && !ok && !timedOut) run.picked = choice;   // the wrong object that was tapped (rfJudge keeps a number choice)
    if (!timedOut && !ordered) { playSound('pick'); vibrate(15); }
    const ans = root.querySelector('.rf-ans');
    // The tapped box lights up right away; the reveal follows a beat later (no wait after a timeout).
    if (run.q.type === 'orderup') ans.querySelectorAll('.rf-a').forEach((b) => { if (!b.classList.contains('rf-pick')) b.classList.add('rf-dim'); b.disabled = true; });
    else ans.querySelectorAll('.rf-a').forEach((b, i) => { b.classList.toggle('rf-pick', i === choice); b.classList.toggle('rf-dim', i !== choice); b.disabled = true; });
    root.querySelector('.rf-play').classList.remove('rf-low');
    if (rabbit) rabbit.set(timedOut ? 'wince' : 'surprise');   // the answer is in; a timeout goes straight to the wince
    later(() => reveal(ok, timedOut), timedOut ? 0 : RF_LIGHT_MS);
  }

  // The standing pictures for a question, loaded while the player thinks (so the reveal never waits for them).
  // Which Is Bigger draws the two objects where they sit in the question; the how-many types draw the small one (left) and the big one (right).
  function loadSprites(q) {
    const list = q.type === 'orderup' ? q.sequence.map((i) => q.objects[i]) : q.objects;   // Order Up: smallest to largest
    return Promise.all(list.map((o, i) => standingSprite(o, q.type === 'orderup' ? i === 2 : i === 1).catch(() => ({ url: o.image, w: 1, h: 1 }))));
  }

  function reveal(ok, timedOut) {
    phase = 'reveal'; root.dataset.rfPhase = 'reveal';
    const q = run.q;
    if (rabbit) rabbit.set(ok ? 'cheer' : 'wince');
    playSound(ok ? 'roundwin' : 'error'); if (!ok) vibrate([20, 40, 20]);
    const said = run.picked === null || (q.type === 'orderup' && ok) ? '' : esc(q.answers[run.picked].label);
    const verdict = ok ? `<div class="rf-verdict ok">&#10004; RIGHT <small>${said ? 'you said ' + said : ''}</small></div>`
      : `<div class="rf-verdict bad">&#10008; ${timedOut ? "TIME'S UP" : 'NOT QUITE'} <small>${said ? (q.type === 'orderup' ? 'you tapped ' : 'you said ') + said : ''}</small></div>`;
    const ans = root.querySelector('.rf-ans');
    ans.className = 'rf-ans rf-rev';
    ans.removeAttribute('data-n');
    ans.innerHTML = `${verdict}<div class="rf-panel"></div>`;
    later(afterReveal, rfHoldMs(ok));
    const draw = (s) => { if (phase !== 'reveal' || run.q !== q) return; drawPicture(ans.querySelector('.rf-panel'), q, s || q.objects.map((o) => ({ url: o.image, w: 1, h: 1 }))); };
    if (sprites) draw(sprites); else spritesLoading.then(() => draw(sprites));
  }

  // Which Is Bigger: both standing, to scale, the bigger one tagged. How many: the small objects stacked on the left, the big one on the right.
  const STRIP_MAX = 24;   // above this many units the stack is drawn as a few units, a gap and the last one
  function drawPicture(panel, q, s) {
    const animate = !reduced(), pic = (sp, cls = '', extra = '') => `<i class="rf-slot${cls}"><img src="${sp.url}" alt="" draggable="false">${extra}</i>`;
    let cols, label;
    if (q.type === 'orderup') {
      const sorted = q.sequence.map((i) => q.objects[i]);
      cols = sorted.map((o, j) => `<div class="rf-colw">${pic(s[j], q.sequence[j] === run.picked && !run.ok ? ' mine' : '')}<b class="rf-num">${j + 1}</b></div>`).join('');
      label = `<small>Smallest to largest</small>${sorted.map((o) => esc(o.name)).join(' \u2192 ')}`;
    } else if (q.type === 'bigger') {
      cols = q.objects.map((o, i) => `<div class="rf-colw">${pic(s[i], (i === q.correct ? ' win' : '') + (i === run.picked ? ' mine' : ''), i === run.picked ? '<span class="rf-tag">YOUR PICK</span>' : '')}</div>`).join('');
      label = `<small>The bigger one</small>${esc(q.objects[q.correct].name)}`;
    } else {
      const unit = q.objects[0], n = q.ratio, squeezed = n > STRIP_MAX, whole = Math.floor(n + 1e-9), frac = n - whole, cells = [];
      const cell = () => `<span class="rf-u">${pic(s[0])}</span>`;
      if (squeezed) cells.push(cell(), '<span class="rf-u rf-gapcell"><i></i></span>', cell());   // object, a dotted line, object (the stack is drawn bottom to top)
      else { for (let i = 0; i < whole; i++) cells.push(cell()); if (frac > 0.005) cells.push(`<span class="rf-u rf-part">${pic(s[0])}</span>`); }
      // The claim is drawn as a dashed box, as tall as that many of the small objects, beside the real stack.
      // High Stakes has no claim: the dashed box is the choice the player made, when it was wrong.
      const guess = q.shown !== undefined ? { n: q.shown, text: `${rfFmtCount(q.shown)} was claimed (dashed)` }
        : q.values && run.picked !== null && run.picked !== q.correct ? { n: q.values[run.picked], text: `You said ${rfFmtCount(q.values[run.picked])} (dashed)` } : null;
      const claim = !squeezed && guess && guess.n <= STRIP_MAX * 1.5 ? `<div class="rf-colw rf-claimw"><div class="rf-claim" data-n="${guess.n}"></div></div>` : '';
      cols = `${claim}<div class="rf-colw"><div class="rf-stack" data-span="${squeezed ? 5 : n}">${cells.join('')}</div></div><div class="rf-colw">${pic(s[1])}</div>`;
      label = `<small>${squeezed ? `about ${rfFmtCount(q.real)} in a row` : 'Really about'}</small>${rfFmtCount(q.real)} ${esc(unit.plural || unit.name)}${guess ? `<small>${guess.text}</small>` : ''}${q.note ? `<small>${esc(q.note)}</small>` : ''}`;
    }
    panel.innerHTML = `<div class="rf-cols${animate ? ' rf-wipe' : ''}">${cols}${animate ? '<i class="rf-edge"></i>' : ''}</div><div class="rf-big">${label}</div>`;
    fitPicture(panel, q, s);
  }

  // Everything is sized in pixels from the room the panel really has, so the pictures stay to scale.
  function fitPicture(panel, q, s) {
    const cols = panel.querySelector('.rf-cols'), W = cols.clientWidth, H = cols.clientHeight, GAP = 18, half = (W - GAP) / 2;
    if (!W || !H) return;
    const px = (el, w, h) => { el.style.width = w.toFixed(2) + 'px'; el.style.height = h.toFixed(2) + 'px'; };
    const asp = s.map((x) => x.w / x.h);
    if (q.type === 'orderup') {
      const pct = rfRevealHeights(q), NUM = 28, widthUnits = pct.reduce((t, p, i) => t + Math.max(p * asp[i] / 100, NUM / Math.max(1, H)), 0);
      const h0 = Math.min(H - NUM - 4, (W - GAP * 2) / Math.max(0.01, widthUnits));
      cols.querySelectorAll('.rf-colw').forEach((col, i) => { const h = h0 * pct[i] / 100; px(col.querySelector('.rf-slot'), h * asp[i], h); col.style.width = Math.max(h * asp[i], NUM) + 'px'; });
      floor(cols, H, h0 + NUM + 4);
      return;
    }
    if (q.type === 'bigger') {
      const pct = rfRevealHeights(q), widthUnits = pct.reduce((t, p, i) => t + p * asp[i] / 100, 0);
      const room = run && run.picked === q.correct ? 26 : 8;   // room above the biggest object for the YOUR PICK tag when it is the pick
      let h0 = Math.min(H - room * 2, (W - GAP) / Math.max(0.01, widthUnits));   // as big as the whole row allows, the biggest object centred
      // A very wide big object next to a small one could squeeze the small one to a speck: it keeps a readable minimum height and the big one gives way.
      const MIN = 26, hs = pct.map((p) => (p < 100 ? Math.min(MIN, h0 * 0.6) : 0));
      if (pct.some((p, i) => p < 100 && h0 * p / 100 < hs[i])) {
        const bigW = pct.reduce((t, p, i) => t + (p < 100 ? 0 : asp[i]), 0), smallW = pct.reduce((t, p, i) => t + (p < 100 ? hs[i] * asp[i] : 0), 0);
        h0 = Math.max(hs[0] + hs[1], Math.min(h0, (W - GAP - smallW) / Math.max(0.01, bigW)));
      }
      cols.querySelectorAll('.rf-colw').forEach((col, i) => { const h = Math.max(h0 * pct[i] / 100, hs[i]); px(col, h * asp[i], h); px(col.querySelector('.rf-slot'), h * asp[i], h); });
      floor(cols, H, h0);
      return;
    }
    const stack = cols.querySelector('.rf-stack'), span = Number(stack.dataset.span), claimEl = cols.querySelector('.rf-claim');
    const claimN = claimEl ? Number(claimEl.dataset.n) : 0, maxN = Math.max(span, claimN), n = claimEl ? 3 : 2;
    // One small-object height (uh) for the whole picture: the tallest column fits the height, all the columns fit the width.
    const uh = Math.min(H / maxN, (W - GAP * (n - 1)) / ((claimEl ? 2 : 1) * asp[0] + span * asp[1])), uw = uh * asp[0], hb = uh * span, whole = Math.floor(span + 1e-9);
    const [first, second, third] = cols.querySelectorAll(':scope > .rf-colw'), bigCol = third || second, stackCol = third ? second : first;
    px(stackCol, uw, hb); px(stack, uw, hb); px(bigCol, hb * asp[1], hb); px(bigCol.querySelector('.rf-slot'), hb * asp[1], hb);
    if (claimEl) { px(first, uw, uh * claimN); px(claimEl, uw, uh * claimN); }
    stack.querySelectorAll('.rf-u').forEach((u) => {
      const part = u.classList.contains('rf-part'), gap = u.classList.contains('rf-gapcell');
      px(u, uw, gap ? uh * (span - 2) : part ? uh * (span - whole) : uh);
      const slot = u.querySelector('.rf-slot'); if (slot) px(slot, uw, uh);
    });
    floor(cols, H, uh * maxN);
  }
  // Every column stands on one floor and the whole row is centred in the picture area: each column is as tall as the area and
  // gets the same room under it, so the biggest object sits in the middle and the smaller ones line up with its bottom.
  function floor(cols, H, rowH) {
    const pad = Math.max(0, (H - rowH) / 2);
    cols.querySelectorAll(':scope > .rf-colw').forEach((c) => { c.style.height = H.toFixed(2) + 'px'; c.style.paddingBottom = pad.toFixed(2) + 'px'; });
  }

  function afterReveal() {
    if (run.over) return onContinue && rfCanForgive(run) ? offer() : finish();
    nextQuestion();
  }

  // The run just ended on its third miss: one chance per run to watch an ad and have that miss forgiven.
  function offer() {
    clearAll(); phase = 'offer'; root.dataset.rfPhase = 'offer';
    const info = { score: run.passed, asked: rfAsked(run), recent: rfRecent(run) };
    root.innerHTML = `<div class="rf-offer">${renderContinue ? renderContinue(info) : `<div class="rf-card"><h2 class="rf-title">One more chance?</h2>
      <p class="rf-sub">Watch an ad and that last miss is forgiven.</p>
      <button type="button" class="rf-btn rf-go" data-act="continue">Watch ad: keep going</button>
      <button type="button" class="rf-btn rf-alt" data-act="finish">See my score</button></div>`}</div>`;
    mountBody();
  }
  async function continueRun() {
    if (phase !== 'offer') return;
    const buttons = [...root.querySelectorAll('.rf-offer button')]; buttons.forEach((b) => { b.disabled = true; });
    let watched = false;
    try { watched = await onContinue(); } catch (e) { watched = false; }
    if (phase !== 'offer') return;   // the player left while the ad was showing
    if (!watched || !rfForgive(run)) { buttons.forEach((b) => { b.disabled = false; }); return; }
    mountPlay();
  }

  function finish() {
    clearAll(); phase = 'over'; root.dataset.rfPhase = 'over';
    const old = getBest(), score = run.passed, asked = rfAsked(run), isBest = score > old;
    let saved = null;
    try { saved = saveRun({ score, asked, runId: run.id }); } catch (e) { /* the screen still shows the result */ }
    overInfo = { score, asked, best: Math.max(old, score), isBest, runId: run.id, ...(saved || {}) };
    if (renderOver) {
      root.innerHTML = `<div class="rf-over">${renderOver(overInfo)}</div>`;
      mountBody();
      try { onOverShown(root, overInfo); } catch (e) { /* ditto */ }
      return;
    }
    root.innerHTML = `<div class="rf-card"><h2 class="rf-title">Run over</h2>
      <div class="rf-score"><b>${score}</b><span>right out of ${asked}</span></div>
      <p class="rf-sub">${isBest ? 'New best!' : `Your best: ${Math.max(old, score)}`}</p>
      <button type="button" class="rf-btn rf-go" data-act="start">Go again</button>
      <button type="button" class="rf-btn rf-alt" data-act="back">Back</button></div>`;
  }

  // Taps answer on touch-down (no waiting for the finger to lift); a keyboard press arrives as a click with no pointer.
  root.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.rf-a');
    if (b && phase === 'question') { e.preventDefault(); onTap(Number(b.dataset.i)); return; }
    const act = e.target.closest('[data-act]');
    if (act) handleAct(act.dataset.act);
  });
  root.addEventListener('click', (e) => {
    if (e.detail !== 0) return;   // a real tap was already handled on pointerdown
    const b = e.target.closest('.rf-a');
    if (b && phase === 'question') { onTap(Number(b.dataset.i)); return; }
    const act = e.target.closest('[data-act]');
    if (act) handleAct(act.dataset.act);
  });
  function handleAct(a) { if (a === 'start') start(); else if (a === 'intro') intro(); else if (a === 'continue') continueRun(); else if (a === 'finish') finish(); else if (a === 'back') onBack(); else onAct(a, overInfo); }

  // The clock keeps running while the app is hidden: there is no pausing to think it over. Coming back to an expired clock is a miss.

  return {
    open: intro,
    // No pause and no resume: leaving a run in progress (or at the ad offer) ends it and counts what was answered.
    stop() { const was = phase; clearAll(); phase = 'idle'; if (['question', 'reveal', 'offer'].includes(was) && run && rfAsked(run) > 0) { try { saveRun({ score: run.passed, asked: rfAsked(run), runId: run.id }); } catch (e) { /* ignore */ } } },
    destroy() { clearAll(); phase = 'idle'; root.innerHTML = ''; },
    get phase() { return phase; },
    get run() { return run; },
  };
}
