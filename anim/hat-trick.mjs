// Hat Trick rules (no screen code). Every step is committed against the current room snapshot, like Maker Mayhem.
// Ten questions with three answers. A right answer puts 1 safe star in your hat plus a star to juggle that is worth more each time in a row
// (1, 2, 3, 4). Between rounds you tuck what you are juggling, or keep going and risk dropping it all. Dropped stars pile up on the stage for
// the Encore: one more question whose winners share the pile. Nothing is staked, bought or taken from another player.
export const HT_ROUNDS = 10, HT_ANSWERS = 3, HT_MAX_AIR = 4;
export const HT_PILE_MIN = 3;            // the Encore's pile is never smaller than this many per player
export const HT_SECONDS = [15, 30, 60], HT_DEFAULT_SECONDS = 30, HT_CHOOSE_MS = 15000;
export const HT_CURTAIN_MS = 1500, HT_ENCORE_CURTAIN_MS = 4200;   // the clock waits for the curtain (and the pig's extra stars)
export const HT_LAST_PICK_PAUSE_MS = 900, HT_SETTLED_MS = 120000, HT_CONTINUE_MS = 900;
export const htExtra = s => s.round > HT_ROUNDS;
export const htWorth = run => run;       // the star for the run-th right answer in a row
export const htAir = run => Array.from({length: run}, (_, i) => htWorth(i + 1));
export const htOver = s => htExtra(s) && s.stage === 'settled' && s.won > 0;
const round2 = n => Number(n.toFixed(2));
export const htFormat = n => Number(n).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const hash = str => { let h = 0; for (const c of str) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h; };
// The SDK rejects undefined children; the database also removes empty maps and null fields. Keep every step writable.
export const htFirebaseValue = value => JSON.parse(JSON.stringify(value));
function shape(v) { if (v == null) return null; if (typeof v !== 'object') return v; const e = (Array.isArray(v) ? v.map((x, i) => [String(i), shape(x)]) : Object.keys(v).sort().map(k => [k, shape(v[k])])).filter(([, x]) => x !== null); return e.length ? Object.fromEntries(e) : null; }
const same = (a, b) => JSON.stringify(shape(a)) === JSON.stringify(shape(b));

// The real answer's place is chosen first; fakes sit at least about 15% apart, and closer to the real one in the second half.
export function htOptions(answer, round = 1, rng = Math.random) {
  const real = Math.max(.01, round2(answer)), taken = [Math.log(real)], fakes = [], GAP = .15, SPAN = Math.log(round > HT_ROUNDS / 2 ? 2.5 : 5), slot = Math.floor(rng() * HT_ANSWERS);
  const add = (sign, want) => {
    for (let tries = 0, made = 0; made < want && tries < 2000; tries++) {
      const span = SPAN + (tries > 400 ? .8 : 0), lv = Math.log(real) + sign * (GAP + rng() * (span - GAP)), v = round2(Math.exp(lv));
      if (v < .01 || v === real || fakes.includes(v) || taken.some(t => Math.abs(t - lv) < GAP)) continue;
      if (v < 1 && real >= 1) continue;  // an answer under 1 would give itself away
      fakes.push(v); taken.push(lv); made++;
    }
  };
  add(-1, slot); add(1, HT_ANSWERS - 1 - fakes.length);
  const options = [...fakes, real].sort((a, b) => a - b);
  return {options, real: options.indexOf(real)};
}

export function newHatTrick(ids, {secs = HT_DEFAULT_SECONDS, anim = true} = {}) {
  if (new Set(ids).size !== ids.length || ids.length < 2 || ids.length > 10) throw Error('Hat Trick needs 2-10 players');
  return {version: 1, order: [...ids], secs: HT_SECONDS.includes(secs) ? secs : HT_DEFAULT_SECONDS, anim: !!anim, round: 0, stage: 'ready', loose: 0,
    p: Object.fromEntries(ids.map(id => [id, {score: 0, air: 0, run: 0, hits: 0, best: 0, lost: 0}])), log: {}};
}
const player = (s, id) => ({score: 0, air: 0, run: 0, hits: 0, best: 0, lost: 0, ...s.p?.[id]});
export const htPlayer = player;
const stage = (s, name, now, ms) => ({...s, stage: name, startedAt: now, endsAt: now + ms});

// q comes from the game's own question maker, so packs, make-believe and the wording all match the other modes.
export function htAsk(s, q, now, rng = Math.random) {
  const round = s.round + 1, encore = round > HT_ROUNDS, tossed = round === HT_ROUNDS + 1 ? Math.max(0, HT_PILE_MIN * s.order.length - (s.loose || 0)) : 0, wait = encore ? HT_ENCORE_CURTAIN_MS : HT_CURTAIN_MS;
  const {options, real} = htOptions(q.answer, round, rng);
  return {...stage(s, 'question', now, wait + s.secs * 1000), opensAt: now + wait, round, q, options, real, picks: {}, choices: {}, hits: {}, dropped: {}, before: null, tossed, loose: (s.loose || 0) + tossed, pile: 0, won: 0, caught: 0, lastPickAt: null};
}

// The order the wrong answers vanish in, the same on every phone. Somebody who ran out of time falls with the first one.
export const htWrong = s => [0, 1, 2].filter(i => i !== s.real).sort((a, b) => hash(s.round + ':' + s.options[a]) - hash(s.round + ':' + s.options[b]));
export const htFell = (s, id) => Number.isInteger(s.picks?.[id]) ? s.picks[id] : htWrong(s)[0];
function score(s) {
  const encore = htExtra(s), p = {}, hits = {}, dropped = {}, before = {};
  for (const id of s.order) {
    const was = player(s, id), now = {...was}, hit = s.picks?.[id] === s.real; before[id] = {score: was.score, air: was.air, run: was.run}; hits[id] = hit;
    if (!encore) {
      if (hit) { now.hits++; now.score++; now.run++; now.air += htWorth(now.run); now.best = Math.max(now.best, now.run); }
      else { if (now.air) dropped[id] = now.air; now.lost += now.air; now.air = 0; now.run = 0; }
    }
    p[id] = now;
  }
  const winners = s.order.filter(id => hits[id]), pile = encore ? s.loose || 0 : 0, caught = encore && winners.length ? Math.floor(pile / winners.length) : 0;
  winners.forEach(id => { p[id].score += caught; });
  const loose = encore ? (winners.length ? 0 : pile) : (s.loose || 0) + Object.values(dropped).reduce((a, b) => a + b, 0);
  return {...s, p, hits, dropped, before, won: winners.length, pile, caught, loose, floor: s.loose || 0};
}

// The reveal is one shared timetable: every phone plays it from the same clock, and the host knows when it is over.
export function htRevealPlan(s) {
  const n = s.order.length, quick = s.measured, plan = {faces: 250, lit: [], wrong: [], real: 0, winners: [], say: 0, catches: 0, end: 0};
  let at = quick ? 700 + n * 55 : 550 + n * 65;
  if (!quick) for (let k = 0; k < 7; k++) { plan.lit.push(at); at += 130 + k * 34; }    // the light hunts from answer to answer, slowing down
  plan.dark = at;
  for (const i of htWrong(s)) { plan.wrong.push({i, at}); at += s.order.some(id => s.dropped?.[id] && htFell(s, id) === i) ? 1650 : 950; }
  plan.real = at; at += 900;
  for (const id of s.order) if (s.hits?.[id]) { plan.winners.push({id, at}); at += 200; }
  if (plan.winners.length) at += 760;
  at += s.order.some(id => s.hits?.[id] && player(s, id).run >= 2) ? 1400 : 300;
  if (s.caught) { plan.catches = at; at += 500 + Math.min(4, s.caught) * 190 + 900; }
  plan.end = at + 1200; return plan;
}

// Who still has a decision: they are juggling, it is not the last round, and the pig's hands are not full (a 4th star tucks itself).
export const htMustTuck = (s, id) => { const p = player(s, id); return p.air > 0 && (p.run >= HT_MAX_AIR || s.round >= HT_ROUNDS); };
export const htDeciders = s => htExtra(s) ? [] : s.order.filter(id => player(s, id).air > 0 && !htMustTuck(s, id));
function settle(s, now) {
  const p = {}, tucked = {};
  for (const id of s.order) { const me = player(s, id); if (me.air && (htMustTuck(s, id) || s.choices?.[id] !== 'keep')) { tucked[id] = me.air; me.score += me.air; me.air = 0; me.run = 0; } p[id] = me; }
  return {...stage(s, 'settled', now, HT_SETTLED_MS), p, tucked, log: htExtra(s) ? s.log || {} : {...s.log, ['r' + s.round]: {u: s.q.unitId, g: s.q.targetId, a: s.q.answer, hits: s.hits, picks: s.picks || {}}}};
}
export const htCanContinue = (s, now) => s.stage === 'settled' && now >= s.startedAt + HT_CONTINUE_MS || s.stage === 'animation' && now >= s.startedAt + 1500;

// What the host's phone commits next, or null if it is not time yet. Players who are away never hold the room up.
export function htAdvance(s, now, {force = false, away = [], ask, animationMs = 0, rng = Math.random} = {}) {
  if (!s || s.stage === 'over') return null;
  const timed = now >= s.endsAt, gone = new Set(away), waitFor = ids => { const here = ids.filter(id => !gone.has(id)); return here.length ? here : ids; };
  if (s.stage === 'question') {
    const all = waitFor(s.order).every(id => Number.isInteger(s.picks?.[id]));
    if (!timed && !(all && now >= (s.lastPickAt || 0) + HT_LAST_PICK_PAUSE_MS)) return null;
    if (s.anim && animationMs > 0) return {...stage(s, 'animation', now, Math.max(1000, Math.min(60000, animationMs)) + 900), measured: true};
    const next = {...score(s), measured: false}; return stage(next, 'reveal', now, htRevealPlan(next).end);
  }
  if (s.stage === 'animation' && (timed || force && htCanContinue(s, now))) { const next = score(s); return stage(next, 'reveal', now, htRevealPlan(next).end); }
  if (s.stage === 'reveal' && timed) return htDeciders(s).length ? stage(s, 'choose', now, HT_CHOOSE_MS + 1500) : settle(s, now);
  if (s.stage === 'choose' && (timed || waitFor(htDeciders(s)).every(id => s.choices?.[id]) && now >= (s.lastPickAt || 0) + HT_LAST_PICK_PAUSE_MS)) return settle(s, now);
  if (s.stage === 'settled' && (timed || force && htCanContinue(s, now))) return htOver(s) ? stage(s, 'over', now, 0) : ask ? htAsk(s, ask(), now, rng) : null;
  return null;
}
export function htAction(room, a, now) {
  const s = room?.hattrick;
  if (!s || room.phase !== 'hattrick' || room.paused || room.gameId !== a.gameId || s.round !== a.round || s.stage !== a.stage || !room.players?.[a.actor] || !s.order.includes(a.actor) || now >= s.endsAt) return undefined;
  let next;
  if (a.action === 'pick' && s.stage === 'question' && s.picks?.[a.actor] === undefined && Number.isInteger(a.value) && a.value >= 0 && a.value < HT_ANSWERS) next = {...s, picks: {...s.picks, [a.actor]: a.value}, lastPickAt: now};
  if (a.action === 'choose' && s.stage === 'choose' && !s.choices?.[a.actor] && htDeciders(s).includes(a.actor) && ['tuck', 'keep'].includes(a.value)) next = {...s, choices: {...s.choices, [a.actor]: a.value}, lastPickAt: now};
  return next ? htFirebaseValue({...room, hattrick: next}) : undefined;
}
// Points shown everywhere else in the game: stars are the score, and the share of right answers is the accuracy that breaks ties.
export function commitHatTrick(room, expected, next, host) {
  if (room === null) return null;
  if (!room || room.phase !== 'hattrick' || room.paused || room.gameId !== expected.gameId || !room.players?.[host]?.isHost || room.players[host].connected === false || !same(room.hattrick, expected.hattrick)) return undefined;
  const asked = Math.min(HT_ROUNDS, ['question', 'animation'].includes(next.stage) ? next.round - 1 : next.round);
  return htFirebaseValue({...room, phase: next.stage === 'over' ? 'final' : 'hattrick', round: next.round, hattrick: next,
    players: Object.fromEntries(Object.entries(room.players).map(([id, p]) => { const me = player(next, id); return [id, next.order.includes(id) ? {...p, score: me.score, accuracySum: me.hits * 100, roundsCounted: Math.max(0, asked)} : p]; }))});
}
export const htStandings = (s, ids = s.order) => { const rows = ids.map(id => ({id, ...player(s, id)})).sort((a, b) => b.score - a.score || b.air - a.air); return rows.map(r => ({...r, rank: 1 + rows.filter(q => q.score > r.score).length})); };

// ---------- bots ----------
const NOISE = {easy: 1.7, medium: .8, hard: .4}, FEEL = {easy: .43, medium: .51, hard: .65};   // measured: how often each level is right with three answers
export function htBotPick(s, level = 'medium', spread = 1, rng = Math.random) {
  const z = Math.sqrt(-2 * Math.log(Math.max(1e-9, rng()))) * Math.cos(2 * Math.PI * rng()), est = Math.log(s.q.answer) + z * (NOISE[level] ?? NOISE.medium) * spread;
  let pick = 0; const d = s.options.map(o => Math.abs(Math.log(o) - est)); d.forEach((v, i) => { if (v < d[pick]) pick = i; }); return pick;
}
// Stars a player who is right c of the time can still expect from here, choosing well after every round.
function expect(c) {
  const memo = new Map(), value = (left, run, air) => !left ? air : run >= HT_MAX_AIR ? air + go(left, 0, 0) : run ? Math.max(air + go(left, 0, 0), go(left, run, air)) : go(left, 0, 0);
  const go = (left, run, air) => { const k = left + '|' + run; if (!memo.has(k)) memo.set(k, c * value(left - 1, run + 1, air + htWorth(run + 1)) + (1 - c) * value(left - 1, 0, 0)); return memo.get(k); };
  return go;
}
// risk (0 cautious .. 1 gambler) comes from the avatar's personality.
export function htBotChoice(s, id, level = 'medium', risk = .5, rng = Math.random) {
  const p = player(s, id), left = HT_ROUNDS - s.round, lead = Math.max(0, ...s.order.filter(o => o !== id).map(o => player(s, o).score + player(s, o).air));
  let c = (FEEL[level] ?? FEEL.medium) + (rng() - .5) * .3 + (risk - .5) * .2;
  if (left <= 3) c += p.score + p.air < lead ? .12 : -.12;
  const go = expect(Math.min(.95, Math.max(.1, c))); return p.air + go(left, 0, 0) > go(left, p.run, p.air) ? 'tuck' : 'keep';
}
