// Rapid Fire screen: one fixed layout for every question. The timer row, question box and object boxes never move or change
// size; only the answer area changes (2, 3 or 4 boxes, then the reveal picture). The mode moves on by itself.
//
// createRapidFire({ root, objects, tick, playSound, vibrate, reduced, getBest, saveBest, onBack, now, rng })
//   root: the element to draw into.  objects: every object a question may use (needs id, name, mm, image).
//   tick(kind): the timer's tick sound ('normal' or 'fast').  getBest()/saveBest(n): the personal best.
//   reduced(): true when Animation: Reduced is on.  onBack(): the Back button on the run-over screen.
import { rfNewRun, rfMakeQuestion, rfJudge, rfHoldMs, rfSeconds, rfSecondsLeft, rfTickKind, rfRevealHeights, RF_LIGHT_MS } from './rapid-fire.mjs';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function createRapidFire({ root, objects, tick = () => {}, playSound = () => {}, vibrate = () => {}, reduced = () => false,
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
    const q = rfMakeQuestion({ objects, run, rng });
    phase = 'question'; root.dataset.rfPhase = 'question';
    root.querySelector('.rf-round').textContent = 'ROUND ' + run.round;
    root.querySelector('.rf-q').textContent = q.text;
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
    const cols = q.objects.map((o, i) => `<div class="rf-colw"><div class="rf-colpic${i === q.correct ? ' win' : ''}${i === run.picked ? ' mine' : ''}" style="height:${heights[i]}%">
      ${i === run.picked ? '<span class="rf-tag">YOUR PICK</span>' : ''}<img src="${esc(o.image)}" alt="" draggable="false"></div></div>`).join('');
    const ans = root.querySelector('.rf-ans');
    ans.className = 'rf-ans rf-rev';
    ans.removeAttribute('data-n');
    ans.innerHTML = `${verdict}<div class="rf-panel"><div class="rf-cols${animate ? ' rf-wipe' : ''}">${cols}${animate ? '<i class="rf-edge"></i>' : ''}</div>
      <div class="rf-big"><small>The bigger one</small>${esc(q.objects[q.correct].name)}</div></div>`;
    later(afterReveal, rfHoldMs(ok));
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
