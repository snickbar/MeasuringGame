// Hat Trick's screen. The room decides everything (anim/hat-trick.mjs); this draws the current step and plays its timetable from the shared clock.
import {HT_ROUNDS, HT_MAX_AIR, HT_CONTINUE_MS, htExtra, htWorth, htAir, htOver, htFormat, htPlayer, htFell, htDeciders, htMustTuck, htRevealPlan, htAdvance, htCanContinue, htStandings, htBotPick, htBotChoice} from './hat-trick.mjs';
import {createHatPig, hatPigHtml, HAT_UP_MS} from './hat-trick-pig.mjs';
import {createHatTrickShow} from './hat-trick-show.mjs';
import {personalityFor, botActionDelay, effectiveSpread} from './bot-personalities.mjs';
import {setText} from './set-text.mjs';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const HAT = '<svg class="ht-hat" viewBox="0 0 34 26" aria-hidden="true"><path d="M7 4Q17 -1 27 4L25 18H9Z" fill="#3a3035" stroke="#24100c" stroke-width="2"/><path d="M8.6 13.500Q17 17 25.4 13.500L25 19H9Z" fill="#f5b62a" stroke="#24100c" stroke-width="1.4"/><path d="M1.500 19Q17 14.500 32.500 19Q33 25 17 25T1.500 19Z" fill="#4a3d43" stroke="#24100c" stroke-width="2"/></svg>';
const hash = str => { let h = 0; for (const c of str) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h; };
const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; };
// The floating star is what is at risk, the hat is what is safe.
const points = p => `<span class="ht-up${p.air ? '' : ' none'}"><b>${p.air}</b></span><span class="ht-bank">${HAT}<b class="ht-s">${p.score}</b></span>`;
export function hatTrickCard(p, stars, {id, side, tag = '', you = false, avatar, frameCls, frameArt, name}) {
  return `<div class="ht-pl${you ? ' me' : ''}${stars.run >= 3 ? ' hot' : ''}${frameCls(p)}" data-ht-pl="${esc(id)}" data-ht-side="${side}"><span class="avatar">${avatar(p?.avatar)}</span><b class="ht-n">${you ? 'You' : name(p, 'Gone')}</b><span class="ht-pts">${points(stars)}</span><span class="ht-t">${tag}</span>${frameArt(p)}</div>`;
}
export function hatTrickRow(p, stars, {id, place, news, look, you = false, set = false, avatar, frameCls, frameArt, name}) {
  return `<div class="ht-row ${look}${you ? ' me' : ''}${frameCls(p)}" data-ht-pl="${esc(id)}">${rowCells(p, stars, {place, news, set, you, avatar, frameArt, name})}</div>`;
}
const rowCells = (p, stars, {place, news, set, you, avatar, frameArt, name}) => `<b class="ht-pn">${place}</b><span class="avatar">${avatar(p?.avatar)}</span><span class="ht-rn"><b>${you ? 'You' : name(p, 'Gone')}</b><small>${news}${set ? ' <i class="ht-set-tick" aria-label="Decided">✓</i>' : ''}</small></span><span class="ht-star ht-risk${stars.air ? '' : ' none'}"><b>${stars.air}</b></span><span class="ht-kept">${HAT}<b class="ht-s">${stars.score}</b></span>${frameArt(p)}`;

export function createHatTrickUI({screen, element, context, now, transact, act, question, pair, avatar, frameCls, frameArt, name, revealAnimation, sound, vibrate, reduced, visible, canHost, isAway, onEncounter}) {
  const show = createHatTrickShow(screen, {reduced}), pig = createHatPig({reduced, live: () => visible()});
  let signature = '', view = '', timer = null, picked = null, sent = null, choice = null, roundKey = '', busy = false, busySince = 0, sending = false, retryAt = 0, retries = 0, errorText = '', beep = 9, stopAnimation = null, timers = [], curtainKey = '', encounter = '', trickKey = '', live = '', upNext = null, lastTop = '';
  const look = {avatar, frameCls, frameArt, name}, $ = q => element.querySelector(q), $$ = q => [...element.querySelectorAll(q)];
  const state = () => { const c = context(); return {...c, s: c.room?.hattrick}; };
  const person = (room, s, id) => room.players?.[id] || {name: s.names?.[id] || 'Player', avatar: s.avatars?.[id]};
  const card = id => $(`.ht-pl[data-ht-pl="${CSS.escape(id)}"]`), row = id => $(`.ht-row[data-ht-pl="${CSS.escape(id)}"]`), tag = (id, t) => { const n = card(id)?.querySelector('.ht-t'); if (n) n.textContent = t; };
  const say = t => { const n = $('.ht-say'); if (n) setText(n, t); }, announce = t => { if (t !== live) { live = t; const n = $('.ht-live'); if (n) n.textContent = t; } };
  const clock = room => room.paused ? room.pausedAt || now() : now();
  const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const later = (fn, ms) => { const key = signature; timers.push(setTimeout(() => { if (signature === key && visible()) fn(); }, ms)); };
  const flash = (el, n, reach) => { if (el) { const [x, y] = mid(el); show.sparks(x, y, n, reach); } };

  // ---------- the question ----------
  const objects = s => { const p = pair(s.q); return p ? p.map(o => `<div class="dc-pic"><img src="${esc(o.image)}" alt="" draggable="false"><span>${esc(o.name)}</span></div>`).join('') : ''; };
  function board(s, room, me, stars) {
    const cards = s.order.map((id, i) => hatTrickCard(person(room, s, id), stars(id), {...look, id, side: i % 2 ? 'r' : 'l', you: id === me, tag: '&nbsp;'}));
    return `<div class="hs-q ht-q"><div class="dc-pics">${objects(s)}</div><div class="hs-qtext">${esc(s.q.prompt)}</div></div>
      <div class="ht-board${s.order.length > 4 ? ' many' : ''}${s.order.length > 6 ? ' crowd' : ''}${s.order.length > 8 ? ' full' : ''}"><div class="ht-col">${cards.filter((_, i) => !(i % 2)).join('')}</div>
      <div class="ht-opts">${s.options.map((o, i) => `<button type="button" class="ht-op" data-no-autofit data-ht-op="${i}" aria-pressed="false"><b>${htFormat(o)}</b></button>`).join('')}${hatPigHtml}</div>
      <div class="ht-col">${cards.filter((_, i) => i % 2).join('')}</div></div>
      <div class="ht-foot"><span class="ht-tray"></span><div class="ht-say"></div><div class="ht-acts"></div></div>`;
  }
  function questionPrompt(s, me) {
    const p = htPlayer(s, me), star = htWorth(p.run + 1);
    if (!s.order.includes(me)) return 'Watching this one';
    if (sent !== null || s.picks?.[me] !== undefined) return 'Locked in! Waiting for the others…';
    if (htExtra(s)) return picked === null ? `Which one is real? ${s.loose} stars to split!` : `Right: a share of all ${s.loose} stars`;
    if (picked === null) return 'Which one is real?';
    return p.run === HT_MAX_AIR - 1 ? `Right: all ${p.air + star} are safe. Miss: −${p.air}` : `Right: +${star} and 1 safe${p.air ? `. Miss: −${p.air}` : ''}`;
  }
  // Only repaints what a tap, a lock or somebody else's lock changed.
  function syncQuestion(s, room, me) {
    const mine = s.picks?.[me] ?? sent, chosen = mine ?? picked, playing = s.order.includes(me), star = htExtra(s) ? '?' : htWorth(htPlayer(s, me).run + 1);
    $$('.ht-op').forEach((b, i) => { b.setAttribute('aria-pressed', String(chosen === i)); b.disabled = mine !== null && mine !== undefined || !playing || !!room.paused; const has = b.querySelector('.ht-mine'); if (chosen === i && !has) b.insertAdjacentHTML('beforeend', `<span class="ht-star ht-mine">${star}</span>`); else if (chosen !== i) has?.remove(); });
    const tray = $('.ht-tray'); if (tray) { const html = playing && chosen === null ? `<span class="ht-star">${star}</span>` : ''; if (tray.innerHTML !== html) tray.innerHTML = html; }
    for (const id of s.order) { const c = card(id), done = s.picks?.[id] !== undefined || id === me && sent !== null; if (!c) continue; c.classList.toggle('ready', done); const t = done ? 'Ready' : 'Thinking'; if (c.querySelector('.ht-t').textContent !== t) c.querySelector('.ht-t').textContent = t; }
    const acts = $('.ht-acts'), locked = mine !== null && mine !== undefined, html = !playing ? '' : locked ? '' : `<button type="button" class="ht-go green" data-ht-lock${picked === null || room.paused ? ' disabled' : ''}>Lock it in</button>`;
    if (acts && acts.dataset.html !== html) { acts.dataset.html = html; acts.innerHTML = html; } say(questionPrompt(s, me)); // compared with what was asked for: the browser spells the same button differently
  }

  // ---------- the reveal ----------
  function reveal(s, room, me) {
    const plan = htRevealPlan(s), shown = Object.fromEntries(s.order.map(id => [id, {score: 0, air: 0, run: 0, ...s.before?.[id]}])), ref = clock(room) - s.startedAt, ops = $$('.ht-op'), floorWord = 'loose';
    let floor = htExtra(s) ? s.pile : s.floor || 0; const mine = s.order.includes(me), hit = !!s.hits?.[me];
    const paint = id => { const n = card(id)?.querySelector('.ht-pts'); if (n) n.innerHTML = points(shown[id]); card(id)?.classList.toggle('hot', shown[id].run >= 3); };
    // Past moments are applied at once (a late join, a resumed game); the rest wait for their turn on the shared clock.
    const at = (ms, fn) => { const late = ref - ms; if (late > 250 || reduced() && late >= 0) fn(true); else if (!room.paused) later(() => fn(false), Math.max(0, -late)); };
    ops.forEach(b => { b.disabled = true; b.querySelector('.ht-mine')?.remove(); }); const tray = $('.ht-tray'); if (tray) tray.innerHTML = '';
    show.light('dim'); pig.mood('conjure'); pig.air(mine ? htAir(shown[me].run) : []); pig.floor(floor, floorWord); $('.ht-acts').innerHTML = $('.ht-acts').dataset.html = '';
    const out = mine && s.picks?.[me] === undefined; say(out ? 'Time’s up! Abracadabra!' : 'Abracadabra!'); if (ref < 600) sound('drumroll-end');
    // The faces take their room from the start, hidden, so nothing moves when they pop in.
    s.options.forEach((_, i) => { const who = s.order.filter(id => s.picks?.[id] === i); if (who.length && !ops[i].querySelector('.ht-who')) ops[i].insertAdjacentHTML('beforeend', `<span class="ht-who wait">${who.map((id, k) => `<span style="animation-delay:${k * 110}ms"><span class="avatar">${avatar(person(room, s, id).avatar)}</span></span>`).join('')}</span>`); });
    at(plan.faces, () => $$('.ht-who').forEach(n => n.classList.remove('wait')));
    plan.lit.forEach((ms, k) => at(ms, skip => { if (!skip) ops.forEach((b, n) => b.classList.toggle('lit', n === k % ops.length)); })); at(plan.dark, () => ops.forEach(b => b.classList.remove('lit')));
    for (const {i, at: ms} of plan.wrong) at(ms, skip => {
      ops[i].classList.add('gone'); say(`Not ${htFormat(s.options[i])}…`); if (!skip) { sound('flair-pop'); sound('flair-swish'); const [x, y, w] = mid(ops[i]); show.smoke(x, y, w * .9); }
      for (const id of s.order) { if (s.hits?.[id] || htFell(s, id) !== i) continue; const lost = s.dropped?.[id] || 0, c = card(id), from = c && lost ? mid(c.querySelector('.ht-up')) : null; c?.classList.remove('ready'); c?.classList.add('miss'); tag(id, lost ? `Dropped ${lost}!` : 'Missed'); Object.assign(shown[id], {air: 0, run: 0});
        if (lost) { const was = floor; floor += lost; if (skip || reduced()) pig.floor(floor, floorWord); else void spill(lost, from, was, floor, id === me); } paint(id);
        if (id === me) { pig.air([]); pig.mood('lose'); if (lost && !skip) { show.shake($('.ht')); sound('flair-boing'); vibrate(40); } } }
    });
    at(plan.real, skip => {
      ops[s.real].classList.add('real'); show.light(htExtra(s) ? 'encore' : ''); const real = htFormat(s.options[s.real]); say(hit ? `You got it! ${real} is real!` : `The real one was ${real}!`); announce(`${hit ? 'You got it.' : mine ? 'You missed.' : ''} The real answer was ${real}.`);
      if (skip) return; const [x, y] = mid(ops[s.real]); show.sparks(x, y, 16, 90); sound(hit ? 'star' : 'flair-sparkle'); if (hit) { vibrate(18); show.confetti(x, y, htPlayer(s, me).run >= 3 || htExtra(s) ? 46 : 24, 380); }
    });
    for (const {id, at: ms} of plan.winners) at(ms, async skip => {
      const after = htPlayer(s, id), c = card(id), from = mid(ops[s.real]), encore = htExtra(s), key = signature;
      if (!skip && !encore && c) { await show.fly(htWorth(after.run), [from[0], from[1], 30], id === me ? pig.hat() : mid(c.querySelector('.avatar')), {ms: 700, lift: id === me ? 10 : 40}); if (signature !== key) return; }
      c?.classList.remove('ready'); c?.classList.add('hit'); if (!skip) { sound('tap'); flash(c, 7, 36); }
      tag(id, encore ? 'Got it!' : '+' + htWorth(after.run)); if (!encore) { Object.assign(shown[id], {score: after.score, air: after.air, run: after.run}); paint(id); }
      if (id === me) { pig.air(encore ? [] : htAir(after.run)); pig.mood('win'); if (!skip && !encore && after.run >= 2) { show.banner(after.run >= HT_MAX_AIR ? 'Full juggle!' : after.run === 3 ? 'On fire!' : '2 in a row!', after.run === 3 ? 'hot' : ''); sound(after.run >= 3 ? 'flair-fire' : 'flair-sparkle'); if (after.run >= HT_MAX_AIR) show.cannons(); } }
    });
    if (s.caught) at(plan.catches, skip => {
      say(s.won === 1 ? `Caught ${s.caught} stars!` : `${s.won} players caught ${s.caught} each!`); if (!skip) sound('flair-coinshower'); const key = signature;
      const get = id => { if (signature !== key) return; Object.assign(shown[id], {score: htPlayer(s, id).score}); paint(id); tag(id, `Caught ${s.caught}!`); if (!skip) flash(card(id), 7, 36); };
      for (const [k, id] of s.order.entries()) if (s.hits?.[id]) { if (skip || reduced()) { get(id); continue; } const n = Math.min(4, s.caught); for (let j = 0; j < n; j++) later(() => void show.fly('', pig.ground(k * 2 + j), mid(card(id).querySelector('.avatar')), {ms: 900, lift: 80}).then(() => { if (j === n - 1) get(id); }), 400 + j * 190); }
      if (skip) pig.floor(0); else later(() => pig.floor(0), 500); if (hit && !skip) later(() => show.cannons(), 1500);
    });
  }
  // Dropped stars keep their full value: a 6 in the air bursts into 6 single stars on the floor.
  async function spill(lost, from, was, total, mine) {
    const key = signature, spot = pig.ground(was); if (!spot || !from) { pig.floor(total); return; } const over = [spot[0], spot[1] - 26, mine ? 46 : 34];
    await show.fly(lost, [from[0], from[1], mine ? 46 : 34], over, {ms: 700, lift: 40, spin: 200}); if (signature !== key) return; sound('bluff-thud'); show.sparks(over[0], over[1], 6, 40);
    await Promise.all(Array.from({length: Math.min(8, lost)}, (_, i) => show.fly('1', [over[0], over[1], 22], pig.ground(was + i), {ms: 620 + i * 60, lift: 54, spin: 300})));
    if (signature === key) pig.floor(Math.max(total, Number($('.ht-floor')?.dataset.n) || 0));
  }

  // ---------- the round summary, where you tuck or keep juggling ----------
  // Before everybody's choice is in (and while your own hat trick still plays) the rows show the stars still in the air.
  const before = (s, id) => { const p = htPlayer(s, id), t = s.stage === 'settled' ? s.tucked?.[id] || 0 : 0; return t ? {...p, score: p.score - t, air: t} : p; };
  const news = (s, id, done) => htExtra(s) ? (s.hits?.[id] ? `Caught ${s.caught}!` : 'Missed') : !s.hits?.[id] ? (s.dropped?.[id] ? `Dropped ${s.dropped[id]}!` : 'Missed') : done ? (s.tucked?.[id] ? `Tucked ${s.tucked[id]}` : 'Juggling!') : `+${htWorth(before(s, id).air ? runOf(s, id) : 1)} juggling, +1 safe`;
  const runOf = (s, id) => (s.before?.[id]?.run || 0) + 1;
  const mood = (s, id, done) => !s.hits?.[id] ? 'miss' : done && s.tucked?.[id] || htExtra(s) ? 'safe' : 'hit';
  const rankOf = (list, id) => 1 + list.filter(x => x.score > list.find(y => y.id === id).score).length;
  const listed = (s, value) => s.order.map(id => ({id, ...value(id)})).sort((a, b) => b.score - a.score || b.air - a.air);
  const pileNews = s => !htExtra(s) ? '' : s.caught ? (s.won === 1 ? `1 player caught all ${s.caught} loose stars!` : `${s.won} players caught ${s.caught} loose stars each!`) : `Nobody got it! All ${s.pile} stars stay.`;
  function summary(s, room, me, settledNow) {
    const mine = s.order.includes(me), hit = !!s.hits?.[me], list = listed(s, id => settledNow ? htPlayer(s, id) : before(s, id)), out = mine && s.picks?.[me] === undefined, objs = pair(s.q) || [];
    return `<div class="ht-res">${objs.map(o => `<img src="${esc(o.image)}" alt="">`).join('')}<p>${mine ? `<b class="${hit ? 'ok' : 'no'}">${hit ? 'You got it!' : out ? 'Out of time!' : 'Not this time'}</b>` : ''}The real answer was <b>${htFormat(s.options[s.real])}</b>${pileNews(s) ? `<small>${pileNews(s)}</small>` : ''}</p></div>
      <div class="ht-stage">${hatPigHtml}</div>
      <div class="ht-rows${list.length > 4 ? ' many' : ''}${list.length > 6 ? ' crowd' : ''}${list.length > 8 ? ' full' : ''}">${htExtra(s) ? '' : '<div class="ht-head"><span>Juggling</span><span>Safe</span></div>'}${list.map((p, i) => hatTrickRow(person(room, s, p.id), p, {...look, id: p.id, place: rankOf(list, p.id), news: news(s, p.id, settledNow), look: mood(s, p.id, settledNow), you: p.id === me}).replace('class="ht-row', `style="animation-delay:${(list.length - 1 - i) * 150}ms" class="ht-row in`)).join('')}</div>
      <div class="ht-foot"><div class="ht-say"></div><div class="ht-acts"></div></div>`;
  }
  // Everybody shows what they did and the rows slide to their new places.
  function reorder(s, room, me) {
    const box = $('.ht-rows'); if (!box) return; const was = new Map($$('.ht-row').map(r => [r, r.getBoundingClientRect().top])), list = listed(s, id => htPlayer(s, id));
    for (const p of list) { const r = row(p.id), who = person(room, s, p.id); if (!r) continue; r.className = `ht-row ${mood(s, p.id, true)}${p.id === me ? ' me' : ''}${frameCls(who)}`; r.style.animationDelay = ''; r.innerHTML = rowCells(who, p, {...look, place: rankOf(list, p.id), news: news(s, p.id, true), you: p.id === me}); if (s.tucked?.[p.id] && p.id !== me) r.querySelector('.ht-kept').classList.add('bump'); box.append(r); }
    if (!reduced()) was.forEach((y, r) => { const d = y - r.getBoundingClientRect().top; if (d) r.animate([{transform: `translateY(${d}px)`}, {transform: 'none'}], {duration: 750, easing: 'cubic-bezier(.3,.8,.3,1)'}); });
  }
  function tuckMine(s, room, me, n) {               // your own row first, while the hat trick plays
    const r = row(me); if (!r) return; const p = htPlayer(s, me), who = person(room, s, me), score = s.stage === 'settled' ? p.score : p.score + n;
    r.className = `ht-row safe me${frameCls(who)}`; r.innerHTML = rowCells(who, {score, air: 0}, {...look, place: r.querySelector('.ht-pn').textContent, news: `Tucked ${n}`, you: true}); r.querySelector('.ht-kept').classList.add('bump');
  }
  // The hat floats up, turns over, and the stars hop in one by one.
  async function hatTrick(run) {
    const key = view, had = htAir(run), wait = ms => new Promise(r => setTimeout(r, reduced() ? 0 : ms)), on = () => view === key && visible(); sound('shuffle'); pig.mood('tuck', 640 + had.length * 260); await wait(HAT_UP_MS + 20); if (!on()) return;
    pig.air([]); const to = pig.opening(), W = pig.width(); if (!to) return;
    await Promise.all(had.map(async (v, i) => { await wait(i * 260); if (!on()) return; await show.fly(v, [to[0] + (i % 2 ? .55 : -.55) * W, to[1] + W * .45, 40], to, {ms: 640, lift: W * .42}); if (!on()) return; sound('flair-pop'); show.sparks(to[0], to[1], 6, 34); }));
    await wait(620); if (on()) { sound('bluff-thud'); sound('flair-sparkle'); show.sparks(to[0], to[1] + W * .4, 14, 70); }
  }
  const trickMs = run => reduced() ? 0 : 1500 + run * 260;
  function syncSummary(s, room, me, host) {
    const acts = $('.ht-acts'), p = htPlayer(s, me), deciding = s.stage === 'choose' && htDeciders(s).includes(me), mine = s.choices?.[me] || (choice?.key === roundKey ? choice.value : null); let html = '', line = '';
    if (s.stage === 'choose') {
      if (deciding && !mine) { const next = htWorth(p.run + 1); line = `You’re juggling ${p.air}. Tuck or risk it?`; html = `<button type="button" class="ht-go" data-ht-choose="tuck"${room.paused ? ' disabled' : ''}>Tuck ${p.air} in the hat<small>makes ${p.score + p.air} safe</small></button><button type="button" class="ht-go green" data-ht-choose="keep"${room.paused ? ' disabled' : ''}>Keep juggling<small>${p.run === HT_MAX_AIR - 1 ? `right = ${p.air + next} safe` : `right +${next}`}, miss −${p.air}</small></button>`; }
      else line = mine === 'keep' ? `Brave! The next one is worth ${htWorth(p.run + 1)}.` : mine === 'tuck' ? `${p.air} safe in the hat!` : 'Waiting for everyone to choose…';
      for (const id of htDeciders(s)) { const small = row(id)?.querySelector('small'); if (small && (s.choices?.[id] || id === me && mine) && !small.querySelector('.ht-set-tick')) small.insertAdjacentHTML('beforeend', ' <i class="ht-set-tick" aria-label="Decided">✓</i>'); }
    } else {
      const t = s.tucked?.[me], full = t === 10 && s.before?.[me]?.run === HT_MAX_AIR - 1, late = !!t && !htMustTuckWas(s, me) && s.choices?.[me] === undefined && choice?.key !== roundKey;
      line = htExtra(s) ? (!s.won ? 'Nobody got it, so he asks another one!' : s.hits?.[me] ? `You caught ${s.caught} stars!` : 'No stars for you this time.') : !s.order.includes(me) ? '' : t ? (full ? `Full juggle! All ${t} are safe.` : late ? `Time’s up! ${t === 1 ? 'Your star' : `All ${t} stars`} went in the hat.` : s.round >= HT_ROUNDS ? `Round ${HT_ROUNDS} is done! ${t} in the hat.` : `${t} safe in the hat! Back to 1.`) : s.hits?.[me] ? `Brave! The next one is worth ${htWorth(p.run + 1)}.` : s.dropped?.[me] ? `Oh no! You dropped ${s.dropped[me]}.` : 'Missed, but you had nothing to drop.';
      const label = htOver(s) ? 'See who won' : htExtra(s) ? 'Ask another one' : s.round >= HT_ROUNDS ? 'On to the Encore!' : 'Next round';
      html = host ? `<button type="button" class="ht-go" data-ht-next${room.paused || !htCanContinue(s, now()) ? ' disabled' : ''}>${label}</button>` : `<p class="ht-wait">Waiting for the host…</p>`;
    }
    if (acts && acts.dataset.html !== html) { acts.dataset.html = html; acts.innerHTML = html; } say(line); announce(line);
  }
  const htMustTuckWas = (s, id) => s.round >= HT_ROUNDS || (s.before?.[id]?.run || 0) + (s.hits?.[id] ? 1 : 0) >= HT_MAX_AIR;

  // ---------- drawing ----------
  function refresh() {
    const {room, me, host, leaving, s} = state(), inRoom = room?.phase === 'hattrick' && !leaving, active = inRoom && visible();
    if (!inRoom) { halt(); clearInterval(timer); timer = null; signature = view = ''; errorText = ''; retries = 0; retryAt = 0; choice = null; return; }
    if (!timer) timer = setInterval(tick, 200);     // keeps running under Settings or Stats, so a host who opens one never freezes the room
    if (!active) { halt(); signature = view = ''; return; }
    if (!s || s.stage === 'over') return;
    const key = room.gameId + ':' + s.round; if (key !== roundKey) { roundKey = key; picked = null; sent = null; choice = null; beep = 9; trickKey = ''; }
    if (encounter !== key) { encounter = key; onEncounter?.(key.replace(/[.#$\[\]/:]/g, '_') + '_hattrick', [s.q.unitId, s.q.targetId]); }
    const looks = s.stage === 'question' ? s.order.map(id => { const p = room.players?.[id]; return [p?.avatar, p?.playerFrame, p?.name]; }) : null, sig = JSON.stringify([key, s.stage, s.startedAt, !!room.paused, reduced(), looks]);
    if (sig !== signature) { const was = signature; signature = sig; draw(s, room, me, host, was); }
    if (s.stage === 'question') syncQuestion(s, room, me); if (['choose', 'settled'].includes(s.stage)) syncSummary(s, room, me, host);
    updateClock(s, room, me);
  }
  function halt() { stopTimers(); stopAnimation?.(); stopAnimation = null; show.clear(); pig.stop(); }
  function draw(s, room, me, host, was) {
    clearBar();
    stopTimers(); stopAnimation?.(); stopAnimation = null; const kind = s.stage === 'animation' ? 'measure' : ['question', 'reveal'].includes(s.stage) ? 'board' : 'summary', nextView = roundKey + ':' + kind, fresh = nextView !== view; screen.dataset.htStage = s.stage;
    const shell = body => { element.innerHTML = `<div class="ht" data-ht-view="${kind}"><span class="ht-clock off" role="timer"><b></b></span>${body}<p class="ht-error" role="alert">${esc(errorText)}</p>${room.paused ? '<div class="ht-paused">Paused</div>' : ''}<div class="ht-live" aria-live="polite"></div></div>`; $$('img').forEach(i => { i.decoding = 'sync'; }); pig.attach($('.ht-pig')); }; // sync: a redrawn board shows its pictures in the same frame, never blank first
    const age = clock(room) - s.startedAt; if (fresh && kind !== 'measure') show.clear(); view = nextView;
    if (s.stage === 'question') {
      shell(board(s, room, me, id => htPlayer(s, id))); show.light(htExtra(s) ? 'encore' : ''); pig.air(s.order.includes(me) ? htAir(htPlayer(s, me).run) : []); const again = htExtra(s) && !s.tossed && s.round > HT_ROUNDS + 1;
      if (curtainKey !== roundKey && age < 1200 && !room.paused) {
        curtainKey = roundKey; show.curtain(htExtra(s) ? '' : s.round === HT_ROUNDS ? 'Last round!' : `Round ${s.round}`); sound(htExtra(s) ? 'flair-firework' : 'swipe'); if (htExtra(s)) show.banner(again ? 'One more!' : 'Encore!'); vibrate(18);
        if (htExtra(s)) toss(s); else { pig.mood('idle'); pig.floor(s.loose); }
      } else { pig.mood('idle'); pig.floor(s.loose); }
    } else if (s.stage === 'animation') {
      show.light(''); element.dataset.measure = '1';
      shell(`<div class="hs-q ht-q ht-measure"><div class="hs-qtext">${esc(s.q.prompt)}</div><div class="ht-anim" aria-label="Animated measurement reveal"></div></div><div class="ht-mini">${s.options.map((o, i) => `<span class="${(s.picks?.[me] ?? sent) === i ? 'sel' : ''}">${htFormat(o)}</span>`).join('')}</div>`);
      if (!room.paused) stopAnimation = revealAnimation.mount($('.ht-anim'), s.q, s);
    } else if (s.stage === 'reveal') { shell(board(s, room, me, id => ({score: 0, air: 0, run: 0, ...s.before?.[id]}))); $$('.ht-op').forEach((b, i) => { b.setAttribute('aria-pressed', String((s.picks?.[me] ?? null) === i)); }); s.order.forEach(id => { card(id)?.classList.add('ready'); tag(id, s.picks?.[id] === undefined ? 'Out of time' : 'Ready'); }); if (was) $('.ht-opts').classList.add('still'); reveal(s, room, me); }
    else {
      const run = runOf(s, me), tucks = s.stage === 'settled' && s.tucked?.[me], played = trickKey === roundKey, late = age > 3500;
      if (fresh || !$('.ht-row')) {
        shell(summary(s, room, me, s.stage === 'settled' && late)); show.light(htExtra(s) ? 'encore' : ''); pig.floor(htOver(s) ? 0 : s.loose, 'for the Encore');
        pig.air(s.order.includes(me) && !htExtra(s) ? htAir(tucks && !late ? run : htPlayer(s, me).run) : []); pig.mood(s.hits?.[me] ? 'win' : s.order.includes(me) ? 'lose' : 'idle');
      }
      if (s.stage === 'settled' && !late && !htExtra(s)) {
        // Whatever tucked itself (a full juggle, round 10, no time left) gets its trick now; one you already watched is not played twice.
        const trick = tucks && !played, first = fresh ? 700 : 0; if (trick) { trickKey = roundKey; later(() => { tuckMine(s, room, me, tucks); void hatTrick(run); if (tucks === 10 && run >= HT_MAX_AIR) show.cannons(); }, first); }
        later(() => reorder(s, room, me), first + (trick ? trickMs(run) : fresh ? 500 : 250));
      } else if (s.stage === 'settled' && late && !fresh) reorder(s, room, me);
    }
    requestAnimationFrame(fit); if (lastTop !== nextView) { lastTop = nextView; window.scrollTo({top: 0, behavior: 'instant'}); }
  }
  async function toss(s) {                          // the Encore: the pig throws in extra stars for everyone to share
    const key = signature, n = s.tossed || 0; pig.floor(s.loose - n); pig.mood('conjure'); await new Promise(r => setTimeout(r, reduced() ? 0 : 1500)); if (signature !== key) return; const from = pig.hat();
    await Promise.all(Array.from({length: Math.min(10, n)}, async (_, i) => { await new Promise(r => setTimeout(r, reduced() ? 0 : i * 160)); if (signature !== key) return; await show.fly('', from, pig.ground(i), {ms: 780, lift: 60}); if (signature === key) sound('tap'); }));
    if (signature !== key) return; pig.floor(s.loose); pig.mood('idle');
  }
  const pageTop = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };   // layout position: ignores the slide-in animations
  // Start right under the Pause/Exit bar, whatever its height (measured before drawing, so the measuring scene gets the right room).
  function clearBar() {
    const el = document.getElementById('hud-sub-toolbar'), low = el?.offsetHeight ? el.offsetTop + el.offsetHeight : 0, top = pageTop(screen), pad = Math.max(4, Math.ceil(low - top + 10)); // offsets, not the painted box: the bar slides in
    if (screen.style.paddingTop !== pad + 'px') screen.style.paddingTop = pad + 'px';
    screen.style.setProperty('--ht-top', Math.ceil(low || top) + 'px');
  }
  // Fill the space between the two bars exactly: tighter steps kick in only when a short phone or a full room needs them.
  function fit() {
    const box = $('.ht'); if (!box || !visible()) return; clearBar(); const bottom = document.getElementById('bottom-toolbar')?.getBoundingClientRect(), edge = bottom?.height ? bottom.top : innerHeight, top = pageTop(box);
    const room = Math.max(300, Math.floor(edge - top - 6)); box.style.setProperty('--ht-h', room + 'px'); box.dataset.tight = '0';
    for (let level = 1; level <= 5 && Math.max(box.offsetHeight, box.scrollHeight) > room + 1; level++) box.dataset.tight = String(level);
    const stage = $('.ht-stage'); if (stage) { stage.style.setProperty('--sh', '0px'); const left = stage.clientHeight - 24; stage.style.setProperty('--sh', (left < 40 ? 0 : left) + 'px'); stage.style.visibility = left < 40 ? 'hidden' : ''; }
    pig.wake();
  }
  window.addEventListener('resize', () => requestAnimationFrame(fit));
  const barWatch = document.getElementById('hud-sub-toolbar'); if (barWatch) new ResizeObserver(() => requestAnimationFrame(fit)).observe(barWatch);
  function updateClock(s, room, me) {
    const el = $('.ht-clock'); if (!el) return; const t = clock(room), asking = s.stage === 'question', choosing = s.stage === 'choose', on = asking || choosing, from = asking ? s.opensAt || s.startedAt : s.startedAt + 1500, left = Math.max(0, s.endsAt - Math.max(t, from)), n = Math.ceil(left / 1000);
    el.classList.toggle('off', !on); if (!on) { beep = 9; return; } setText(el.firstChild, n); const low = n <= 5, busyMe = asking ? s.picks?.[me] === undefined && sent === null && s.order.includes(me) : htDeciders(s).includes(me) && !s.choices?.[me] && choice?.key !== roundKey; el.classList.toggle('low', low);
    if (n > 5) beep = 9; else if (n < beep && n > 0 && !room.paused) { beep = n; if (busyMe) { sound('tick'); vibrate(12); } } if (n === 0 && beep > 0 && !room.paused) { beep = 0; if (busyMe) sound('timesup'); }
    // An answer picked but never locked in is sent just before the clock ends, so it still beats the host closing the round.
    if (asking && !room.paused && left > 0 && left <= 1200 && picked !== null && sent === null && s.picks?.[me] === undefined) lock();
  }

  // ---------- taps ----------
  // A network call that never answers must not leave the screen stuck.
  const limit = (promise, ms = 9000) => new Promise((resolve, reject) => { const id = setTimeout(() => reject(Error('timeout')), ms); Promise.resolve(promise).then(v => { clearTimeout(id); resolve(v); }, e => { clearTimeout(id); reject(e); }); });
  const complain = t => { errorText = t; const n = $('.ht-error'); if (n) setText(n, t); };
  async function send(action, value) {
    const {room, me, s} = state(); if (sending || !s) return; sending = true;
    try { const r = await limit(act({gameId: room.gameId, round: s.round, stage: s.stage, actor: me, action, value})); const cur = state(); if (r?.committed === false && cur.s?.stage === s.stage && cur.s.round === s.round && cur.s.picks?.[me] === undefined && !cur.s.choices?.[me]) throw Error('refused'); complain(''); }
    catch { const cur = state(); if (cur.s?.stage === s.stage && cur.s.round === s.round) { if (action === 'pick') sent = null; else { choice = null; trickKey = ''; signature = view = ''; } complain('Could not send. Try again.'); refresh(); } }
    finally { sending = false; }
  }
  function lock() { const {s, me, room} = state(); if (!s || s.stage !== 'question' || room.paused || picked === null || sent !== null || s.picks?.[me] !== undefined || now() >= s.endsAt) return; sent = picked; sound('submit'); vibrate(14); syncQuestion(s, room, me); void send('pick', picked); }
  element.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const {room, me, s} = state(); if (!s || room.paused) return;
    if (b.dataset.htOp !== undefined && s.stage === 'question') { if (sent !== null || s.picks?.[me] !== undefined || !s.order.includes(me)) return; picked = Number(b.dataset.htOp); sound('tap'); vibrate(8); syncQuestion(s, room, me); flash(b.querySelector('.ht-mine'), 7, 30); }
    else if (b.hasAttribute('data-ht-lock')) lock();
    else if (b.dataset.htChoose && s.stage === 'choose' && !(choice?.key === roundKey) && !s.choices?.[me]) {
      const value = b.dataset.htChoose, p = htPlayer(s, me); choice = {key: roundKey, value}; vibrate(14);
      if (value === 'tuck') { trickKey = roundKey; tuckMine(s, room, me, p.air); void hatTrick(p.run); } else sound('tap'); syncSummary(s, room, me); void send('choose', value);
    } else if (b.hasAttribute('data-ht-next')) { sound('tap'); void advance(true); }
  });

  // ---------- the host's phone keeps the game moving ----------
  async function advance(force = false) {
    const {room, me, host, leaving, s} = state(); if (!host || leaving || room?.phase !== 'hattrick' || room.paused || busy || !s || s.stage === 'over' || now() < retryAt) return; busy = true; busySince = now();
    try {
      const away = isAway ? s.order.filter(id => isAway(room.players?.[id])) : [], ready = s.stage === 'question' && htAdvance(s, now(), {away}), animationMs = ready && s.anim ? await limit(revealAnimation.duration(s.q), 6000).catch(() => 0) : 0;
      const cur = state(); if (cur.leaving || !cur.host || cur.room?.phase !== 'hattrick' || cur.room.gameId !== room.gameId || cur.s.startedAt !== s.startedAt) return;
      const next = htAdvance(cur.s, now(), {force: force && htCanContinue(cur.s, now()), away, ask: () => upNext ||= question(), animationMs}); if (!next) return;
      const r = await limit(transact(cur.room, next, me)); if (r?.committed !== false) upNext = null; retries = 0; retryAt = 0; if (errorText) complain('');
    } catch { const cur = state(); if (!cur.leaving && cur.room?.phase === 'hattrick' && cur.room.gameId === room.gameId) { retryAt = now() + Math.min(15000, 2000 * 2 ** Math.min(3, retries++)); complain('Connection interrupted. Retrying shortly…'); } }
    finally { busy = false; }
  }
  async function bots(s, room) {
    if (now() >= s.endsAt || busy) return; const asking = s.stage === 'question';
    for (const id of asking ? s.order : htDeciders(s)) {
      const p = room.players?.[id]; if (!p?.isBot || (asking ? s.picks?.[id] !== undefined : s.choices?.[id])) continue; const persona = personalityFor(p.avatar), level = ['easy', 'hard'].includes(p.botDifficulty) ? p.botDifficulty : 'medium', h = hash(id + room.gameId + s.round + s.stage);
      const wait = asking ? botActionDelay(2600 + h % Math.min(9000, s.secs * 400), persona, 1500, s.secs * 1000 - 4000) : 2400 + h % 3600; if (now() < (asking ? s.opensAt || s.startedAt : s.startedAt) + wait) continue;
      busy = true; busySince = now(); try { await limit(act({gameId: room.gameId, round: s.round, stage: s.stage, actor: id, action: asking ? 'pick' : 'choose', value: asking ? htBotPick(s, level, effectiveSpread(persona)) : htBotChoice(s, id, level, persona.risk ?? .5)})); } catch { /* the next tick tries again */ } finally { busy = false; } return;
    }
  }
  function tick() {
    const {room, host, s} = state(); refresh(); if (room?.phase !== 'hattrick' || !s || s.stage === 'over') return; if (room.paused) return;
    if (host && (canHost ? canHost() : visible())) { if (busy && now() - busySince > 12000) busy = false; if (['question', 'choose'].includes(s.stage)) void bots(s, room); void advance(); }
  }
  // A phone can kill the timer or leave a call hanging while the app is minimized. Coming back restarts everything.
  function wake() { clearInterval(timer); timer = null; if (busy && now() - busySince > 8000) busy = false; sending = false; retryAt = 0; retries = 0; signature = view = ''; refresh(); }
  return {refresh, wake, advance, fit, stop() { halt(); clearInterval(timer); timer = null; signature = view = ''; }, standings: () => { const {s} = state(); return s ? htStandings(s) : []; }};
}
