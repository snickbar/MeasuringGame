// Rapid Fire screen: one fixed layout for every question. The timer row, question box and object boxes never move or change
// size; only the answer area changes (2, 3 or 4 boxes, then the reveal picture). The mode moves on by itself.
//
// createRapidFire({ root, objects, tick, playSound, vibrate, reduced, getBest, saveBest, onBack, now, rng })
//   root: the element to draw into.  objects: every object a question may use (needs id, name, mm, image).
//   tick(kind): the timer's tick sound ('normal' or 'fast').  getBest()/saveBest(n): the personal best.
//   types: limit the mix to these question types (for testing and previews); omit for every type.
//   describe(unit, target): the words for a how-many claim (noun, adjective, subject, unitPlural, notes, dimension); optional.
//   reduced(): true when Animation: Reduced is on.  onBack(): the Back button on the run-over screen.
import { measurementGuideAxis, objectEntrancePose } from './measurement-guides.mjs';
import { rfNewRun, rfMakeQuestion, rfJudge, rfHoldMs, rfSeconds, rfSecondsLeft, rfTickKind, rfRevealHeights, rfFmtCount, RF_LIGHT_MS } from './rapid-fire.mjs';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function createRapidFire({ root, objects, describe, types, tick = () => {}, playSound = () => {}, vibrate = () => {}, reduced = () => false,
  getBest = () => 0, saveBest = () => {}, onBack = () => {}, now = () => performance.now(), rng = Math.random }) {
  let run = null, deadline = 0, total = 0, loop = 0, lastTick = 0, hiddenAt = 0, timers = [], phase = 'idle';
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const clearAll = () => { clearInterval(loop); loop = 0; timers.forEach(clearTimeout); timers = []; };

  function intro() {
    clearAll(); phase = 'intro'; root.dataset.rfPhase = 'intro';
    const best = getBest();
    root.innerHTML = `<div class="rf-card"><h2 class="rf-title">Rapid Fire</h2>
      <p class="rf-sub">${best ? `Your best: ${best} round${best === 1 ? '' : 's'}` : 'One life. Every question is a quick tap.'}</p>
      <div class="rf-note">You get ${rfSeconds(1)} seconds a question, one life, and a wrong answer ends the run. It keeps moving by itself.</div>
      <button type="button" class="rf-btn rf-go" data-act="start">Go!</button></div>`;
  }

  function start() {
    clearAll(); run = rfNewRun();
    root.dataset.rfPhase = 'play';
    root.innerHTML = `<div class="rf-play"><div class="rf-top"><div class="rf-clock" aria-hidden="true"></div>
      <div class="rf-bar"><i class="rf-fill"></i><span class="rf-round"></span></div><div class="rf-sec" role="timer"></div></div>
      <div class="rf-q"></div><div class="rf-stage"></div><div class="rf-ans"></div></div>`;
    nextQuestion();
  }

  function nextQuestion() {
    const q = rfMakeQuestion({ objects, run, rng, describe, names: types && types.length ? types : undefined });
    phase = 'question'; root.dataset.rfPhase = 'question';
    root.querySelector('.rf-round').textContent = 'ROUND ' + run.round;
    const qb = root.querySelector('.rf-q');
    qb.textContent = q.text; qb.dataset.len = q.text.length > 90 ? 'xl' : q.text.length > 55 ? 'l' : 's';
    root.querySelector('.rf-stage').innerHTML = q.objects.map((o) => `<div class="rf-obj"><img src="${esc(o.image)}" alt="" draggable="false"><span class="rf-name">${esc(o.name)}</span></div>`).join('');
    const ans = root.querySelector('.rf-ans');
    ans.className = 'rf-ans rf-answers';
    ans.dataset.n = String(q.answers.length);
    ans.innerHTML = q.answers.map((a, i) => `<button type="button" class="rf-a" data-i="${i}">${esc(a.label)}</button>`).join('');
    total = rfSeconds(run.round) * 1000; deadline = now() + total; lastTick = 0;
    setClock(total);
    loop = setInterval(frame, 100);
  }

  function setClock(msLeft) {
    const f = Math.max(0, Math.min(1, msLeft / total)), s = rfSecondsLeft(msLeft);
    root.querySelector('.rf-fill')?.style.setProperty('--f', f.toFixed(3));
    const sec = root.querySelector('.rf-sec');
    if (sec && sec.textContent !== String(s)) sec.textContent = String(s);
    root.querySelector('.rf-play')?.classList.toggle('rf-low', s <= 3);
  }

  function frame() {
    if (phase !== 'question') return;
    const left = deadline - now();
    setClock(left);
    const s = rfSecondsLeft(left), kind = rfTickKind(s), gap = kind === 'fast' ? 500 : 1000;
    if (left > 0 && now() - lastTick >= gap) { lastTick = now(); tick(kind); }
    if (left <= 0) answer(null);
  }

  function answer(choice) {
    if (phase !== 'question') return;
    phase = 'judged'; clearInterval(loop); loop = 0;
    const { ok, timedOut } = rfJudge(run, choice);
    if (!timedOut) { playSound('pick'); vibrate(15); }
    const ans = root.querySelector('.rf-ans');
    // The tapped box lights up right away; the reveal follows a beat later (no wait after a timeout).
    ans.querySelectorAll('.rf-a').forEach((b, i) => { b.classList.toggle('rf-pick', i === choice); b.classList.toggle('rf-dim', i !== choice); b.disabled = true; });
    root.querySelector('.rf-play').classList.remove('rf-low');
    later(() => reveal(ok, timedOut), timedOut ? 0 : RF_LIGHT_MS);
  }

  function reveal(ok, timedOut) {
    phase = 'reveal'; root.dataset.rfPhase = 'reveal';
    const q = run.q, heights = rfRevealHeights(q), animate = !reduced();
    playSound(ok ? 'roundwin' : 'error'); if (!ok) vibrate([20, 40, 20]);
    const said = run.picked === null ? '' : esc(q.answers[run.picked].label);
    const verdict = ok ? `<div class="rf-verdict ok">&#10004; RIGHT <small>${said ? 'you said ' + said : ''}</small></div>`
      : `<div class="rf-verdict bad">&#10008; ${timedOut ? "TIME'S UP" : 'NOT QUITE'} <small>${said ? 'you said ' + said : ''}</small></div>`;
    const ans = root.querySelector('.rf-ans');
    ans.className = 'rf-ans rf-rev';
    ans.removeAttribute('data-n');
    const pic = q.type === 'bigger' ? biggerPicture(q, heights, animate) : measurePicture(q, animate);
    ans.innerHTML = `${verdict}<div class="rf-panel">${pic}</div>`;
    if (q.type !== 'bigger') fitMeasure(ans);
    later(afterReveal, rfHoldMs(ok));
  }


  // Which Is Bigger: both objects to scale, the bigger one tagged.
  function biggerPicture(q, heights, animate) {
    const cols = q.objects.map((o, i) => `<div class="rf-colw"><div class="rf-colpic${i === q.correct ? ' win' : ''}${i === run.picked ? ' mine' : ''}" style="height:${heights[i]}%">
      ${i === run.picked ? '<span class="rf-tag">YOUR PICK</span>' : ''}<img src="${esc(o.image)}" alt="" draggable="false"></div></div>`).join('');
    return `<div class="rf-cols${animate ? ' rf-wipe' : ''}">${cols}${animate ? '<i class="rf-edge"></i>' : ''}</div>
      <div class="rf-big"><small>The bigger one</small>${esc(q.objects[q.correct].name)}</div>`;
  }

  // How-many types: the big object with a measuring strip of the small objects laid end to end, to scale. A count with a
  // fraction ends in the real piece, cut at exactly that fraction. Counts too big to read are drawn as a few units, a gap
  // and the last one (not to scale, and labelled). Each picture is turned the way the game's reveal turns it (orient-data),
  // and the strip runs along the measured side: under a picture measured across, beside one measured up and down.
  const STRIP_MAX = 24;
  const quarter = (rot) => Math.abs(rot) % 180 === 90;
  function stripHtml(unit, n) {
    const img = esc(unit.image), pic = `<i class="rf-ub"><img src="${img}" alt="" draggable="false"></i>`;
    if (n > STRIP_MAX) {
      const cell = (inner) => `<span class="rf-u" style="flex:1 1 0">${inner}</span>`;
      return `<div class="rf-strip" data-span="5">${cell(pic)}${cell(pic)}${cell(pic)}${cell('<b class="rf-gap">&hellip;</b>')}${cell(pic)}</div>`;
    }
    const whole = Math.floor(n + 1e-9), frac = n - whole, cells = [];
    for (let i = 0; i < whole; i++) cells.push(`<span class="rf-u" style="flex:0 0 ${(100 / n).toFixed(4)}%">${pic}</span>`);
    if (frac > 0.005) cells.push(`<span class="rf-u rf-part" style="flex:0 0 ${(100 * frac / n).toFixed(4)}%">${pic}</span>`);
    return `<div class="rf-strip" data-span="${n}">${cells.join('')}</div>`;
  }
  function measurePicture(q, animate) {
    const [unit, target] = q.objects;
    const note = q.ratio > STRIP_MAX ? `about ${rfFmtCount(q.real)} in a row` : '';
    const claim = q.type === 'truefalse' ? `<small>${rfFmtCount(q.shown)} was claimed</small>` : '';
    return `<div class="rf-cols${animate ? ' rf-wipe' : ''}"><div class="rf-colw rf-meas"><div class="rf-mbox">
      <i class="rf-mbig"><img src="${esc(target.image)}" alt="" draggable="false"></i>${stripHtml(unit, q.ratio)}</div></div>${animate ? '<i class="rf-edge"></i>' : ''}</div>
      <div class="rf-big"><small>${esc(note || 'Really about')}</small>${rfFmtCount(q.real)} ${esc(unit.plural || unit.name)}${claim}</div>`;
  }
  // Put a picture into a box of w x h px, turned by rot (and mirrored). A quarter turn swaps the picture's own width and height.
  function place(img, w, h, pose) {
    const q = quarter(pose.rot);
    img.style.width = (q ? h : w).toFixed(1) + 'px'; img.style.height = (q ? w : h).toFixed(1) + 'px';
    img.style.transform = `translate(-50%,-50%) ${pose.flip ? 'scaleX(-1) ' : ''}${pose.rot ? `rotate(${pose.rot}deg)` : ''}`;
  }
  const poseOf = (o, onRight, extra = 0) => { const p = objectEntrancePose(o.id, onRight); return { rot: (p.rotation || 0) + extra, flip: p.mirrored }; };
  // Size the big picture to fit its column and the strip to exactly its measured side, then fill the strip with turned units.
  function fitMeasure(scope) {
    const box = scope.querySelector('.rf-mbox'); if (!box) return;
    const col = box.parentElement, bigBox = box.querySelector('.rf-mbig'), bigImg = bigBox.querySelector('img'), strip = box.querySelector('.rf-strip');
    const unitImg = strip.querySelector('.rf-ub img'), [unit, target] = run.q.objects;
    const go = () => {
      const W = col.clientWidth, H = col.clientHeight; if (!W || !H) return;
      const tn = { width: bigImg.naturalWidth || 1, height: bigImg.naturalHeight || 1 }, un = { width: unitImg.naturalWidth || 1, height: unitImg.naturalHeight || 1 };
      const axis = measurementGuideAxis(target, tn), v = axis === 'vertical';
      col.classList.toggle('v', v); strip.classList.toggle('v', v);
      const tp = poseOf(target, true), ar = quarter(tp.rot) ? tn.height / tn.width : tn.width / tn.height, T = 38, gap = 6;
      const h = v ? Math.min(H, (W - T - gap) / ar) : Math.min(H - T - gap, W / ar), w = h * ar;
      bigBox.style.width = w.toFixed(1) + 'px'; bigBox.style.height = h.toFixed(1) + 'px'; place(bigImg, w, h, tp);
      const len = v ? h : w;
      strip.style.width = (v ? T : len).toFixed(1) + 'px'; strip.style.height = (v ? len : T).toFixed(1) + 'px';
      const ul = len / Number(strip.dataset.span), up = poseOf(unit, false, measurementGuideAxis(unit, un) === axis ? 0 : 90);
      strip.querySelectorAll('.rf-ub').forEach((ub) => {
        ub.style.width = (v ? T : ul).toFixed(2) + 'px'; ub.style.height = (v ? ul : T).toFixed(2) + 'px';
        place(ub.querySelector('img'), v ? T : ul, v ? ul : T, up);
      });
    };
    const imgs = [bigImg, unitImg].filter((i) => !(i.complete && i.naturalWidth));
    if (!imgs.length) go(); else { let left = imgs.length; imgs.forEach((i) => i.addEventListener('load', () => { if (!--left) go(); }, { once: true })); }
  }

  function afterReveal() {
    if (run.over) return finish();
    nextQuestion();
  }

  function finish() {
    clearAll(); phase = 'over'; root.dataset.rfPhase = 'over';
    const old = getBest(), score = run.passed, isBest = score > old;
    if (isBest) saveBest(score);
    root.innerHTML = `<div class="rf-card"><h2 class="rf-title">Run over</h2>
      <div class="rf-score"><b>${score}</b><span>${score === 1 ? 'round passed' : 'rounds passed'}</span></div>
      <p class="rf-sub">${isBest ? 'New best!' : `Your best: ${Math.max(old, score)}`}</p>
      <button type="button" class="rf-btn rf-go" data-act="start">Go again</button>
      <button type="button" class="rf-btn rf-alt" data-act="back">Back</button></div>`;
  }

  // Taps answer on touch-down (no waiting for the finger to lift); a keyboard press arrives as a click with no pointer.
  root.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.rf-a');
    if (b && phase === 'question') { e.preventDefault(); answer(Number(b.dataset.i)); return; }
    const act = e.target.closest('[data-act]');
    if (act) handleAct(act.dataset.act);
  });
  root.addEventListener('click', (e) => {
    if (e.detail !== 0) return;   // a real tap was already handled on pointerdown
    const b = e.target.closest('.rf-a');
    if (b && phase === 'question') { answer(Number(b.dataset.i)); return; }
    const act = e.target.closest('[data-act]');
    if (act) handleAct(act.dataset.act);
  });
  function handleAct(a) { if (a === 'start') start(); else if (a === 'back') onBack(); }

  // The clock never runs while the app is hidden.
  const onVisibility = () => {
    if (document.hidden) hiddenAt = now();
    else if (hiddenAt && phase === 'question') { deadline += now() - hiddenAt; hiddenAt = 0; }
    else hiddenAt = 0;
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    open: intro,
    stop() { clearAll(); phase = 'idle'; },
    destroy() { clearAll(); document.removeEventListener('visibilitychange', onVisibility); phase = 'idle'; root.innerHTML = ''; },
    get phase() { return phase; },
    get run() { return run; },
  };
}
