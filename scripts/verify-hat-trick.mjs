// Hat Trick rules: full games, scoring sums, the Encore, time-outs, away players, and safe commits.
import assert from 'node:assert/strict';
import {newHatTrick, htAsk, htAdvance, htAction, commitHatTrick, htOptions, htDeciders, htRevealPlan, htExtra, htOver, htPlayer, htWrong, htFell, htBotPick, htBotChoice, htFirebaseValue, htStandings, HT_ROUNDS, HT_MAX_AIR, HT_PILE_MIN, HT_LAST_PICK_PAUSE_MS} from '../anim/hat-trick.mjs';

let seed = 7; const rng = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
const ask = () => { const answer = Math.exp(rng() * 5); return {unitId: 'a', targetId: 'b', answer, prompt: 'How many?'}; };
// The database drops empty maps and nulls, so every step is sent through that.
const stored = v => { if (v == null) return undefined; if (typeof v !== 'object') return v; const e = Object.entries(v).map(([k, x]) => [k, stored(x)]).filter(([, x]) => x !== undefined); return e.length ? (Array.isArray(v) ? e.map(([, x]) => x) : Object.fromEntries(e)) : undefined; };

for (let i = 0; i < 4000; i++) {
  const answer = i % 50 === 0 ? .4 : Math.exp(rng() * 8), {options, real} = htOptions(answer, 1 + i % 11, rng);
  assert.equal(options.length, 3); assert.equal(new Set(options).size, 3); assert.equal(options[real], Number(Math.max(.01, answer).toFixed(2))); assert(options.every(o => o > 0)); assert.deepEqual([...options].sort((a, b) => a - b), options);
}
const slots = [0, 0, 0]; for (let i = 0; i < 6000; i++) slots[htOptions(20, 3, rng).real]++; assert(slots.every(n => n > 1700), 'The real answer is in each place about equally often: ' + slots);

let encores = 0, repeats = 0, fulls = 0;
for (let game = 0; game < 300; game++) {
  const ids = Array.from({length: 2 + game % 9}, (_, i) => 'p' + i), anim = game % 2 === 0;
  let now = 1000, room = {phase: 'hattrick', gameId: 'g', players: Object.fromEntries(ids.map((id, i) => [id, {isHost: !i, connected: true, score: 0}])), hattrick: htAsk(newHatTrick(ids, {secs: 15, anim}), ask(), now, rng)};
  room = stored(htFirebaseValue(room));
  const step = opts => { const next = htAdvance(room.hattrick, now, {ask, rng, animationMs: 9000, ...opts}); assert(next, 'moves on from ' + room.hattrick.stage); const r = commitHatTrick(room, structuredClone(room), next, 'p0'); assert(r, 'commits'); room = stored(r); return room.hattrick; };
  const act = a => { const r = htAction(room, {gameId: 'g', round: room.hattrick.round, stage: room.hattrick.stage, ...a}, now); if (r) room = stored(r); return !!r; };
  let safety = 0, drops = 0;
  while (room.phase === 'hattrick' && safety++ < 400) {
    const s = room.hattrick;
    if (s.stage === 'question') {
      assert.equal(htAdvance(s, now, {ask}), null, 'A question waits for answers');
      if (htExtra(s) && s.round === HT_ROUNDS + 1) { encores++; assert(s.loose >= HT_PILE_MIN * ids.length); assert.equal(s.loose, drops + (s.tossed || 0), 'The pile is every dropped star plus the pig’s own'); }
      const total = Object.values(s.p).reduce((a, p) => a + (p.score || 0) + (p.air || 0), 0), silent = rng() < .1 ? ids[Math.floor(rng() * ids.length)] : null;
      for (const id of ids) if (id !== silent) { const v = htBotPick(s, ['easy', 'medium', 'hard'][ids.indexOf(id) % 3], 1, rng); assert(act({actor: id, action: 'pick', value: v})); assert(!act({actor: id, action: 'pick', value: 0}), 'One pick each'); }
      if (silent) { assert.equal(htAdvance(room.hattrick, now + 5000, {ask}), null, 'A silent player gets the whole clock'); assert(htAdvance(room.hattrick, now + 5000, {ask, away: [silent]}), 'Somebody away does not hold it up'); now = s.endsAt; } else { assert.equal(htAdvance(room.hattrick, now + 100, {ask}), null); now += HT_LAST_PICK_PAUSE_MS + 10; }
      let r = step(); if (anim) { assert.equal(r.stage, 'animation'); assert.equal(r.hits, undefined, 'Nothing is given away while it measures'); now = r.endsAt; r = step(); }
      assert.equal(r.stage, 'reveal');
      const plan = htRevealPlan(r); assert(Math.abs(r.endsAt - r.startedAt - plan.end) < 1); assert.equal(plan.lit.length, anim ? 0 : 7); assert(plan.real > plan.wrong[1].at && plan.wrong[1].at > plan.wrong[0].at); assert(plan.end < 16000, 'reveal length ' + plan.end);
      for (const id of ids) { const p = htPlayer(r, id), was = {score: 0, air: 0, run: 0, ...r.before?.[id]}, hit = !!r.hits?.[id]; if (hit) assert.equal(s.picks?.[id] ?? room.hattrick.picks[id], r.real); else assert(htWrong(r).includes(htFell(r, id)));
        if (htExtra(r)) assert.equal(p.score, was.score + (hit ? r.caught || 0 : 0)); else if (hit) { assert.equal(p.score, was.score + 1); assert.equal(p.air, was.air + was.run + 1); } else { assert.equal(p.air || 0, 0); assert.equal(r.dropped?.[id] || 0, was.air); drops += was.air; } }
      if (htExtra(r)) { const won = ids.filter(id => r.hits?.[id]).length; assert.equal(r.caught || 0, won ? Math.floor((r.pile || 0) / won) : 0); if (!won) { repeats++; assert.equal(r.loose, r.pile); } }
      else assert.equal(Object.values(r.p).reduce((a, p) => a + (p.score || 0) + (p.air || 0), 0), total - ids.reduce((a, id) => a + (r.dropped?.[id] || 0), 0) + ids.reduce((a, id) => a + (r.hits?.[id] ? 1 + (r.p[id].run || 0) : 0), 0));
      now = r.endsAt; step();
    } else if (s.stage === 'choose') {
      const who = htDeciders(s); assert(who.length); assert(s.round < HT_ROUNDS); assert.equal(htAdvance(s, now, {ask}), null);
      const slow = rng() < .2 ? who[0] : null; for (const id of who) if (id !== slow) assert(act({actor: id, action: 'choose', value: htBotChoice(s, id, 'medium', .5, rng)}));
      for (const id of ids.filter(id => !who.includes(id))) assert(!act({actor: id, action: 'choose', value: 'keep'}), 'Nothing to decide, nothing to send');
      const chosen = {...room.hattrick.choices}, was = room.hattrick.p; now = slow ? s.endsAt : now + HT_LAST_PICK_PAUSE_MS + 10; const r = step();
      for (const id of who) { const p = htPlayer(r, id); if (chosen[id] === 'keep') assert.equal(p.air, was[id].air); else { assert.equal(p.air, 0, 'Out of time tucks it for you'); assert.equal(p.score, was[id].score + was[id].air); } }
    } else {
      assert.equal(s.stage, 'settled'); if (s.round >= HT_ROUNDS) assert(ids.every(id => !htPlayer(s, id).air), 'Nobody takes a streak into the Encore'); fulls += ids.filter(id => s.tucked?.[id] === 10).length; assert(ids.every(id => htPlayer(s, id).run < HT_MAX_AIR));
      assert.equal(htAdvance(s, now, {force: true, ask}), null, 'Continue cannot be tapped through instantly'); now += 1000; const last = htOver(s), r = step({force: true}); if (last) { assert.equal(r.stage, 'over'); assert.equal(room.phase, 'final'); }
    }
  }
  assert.equal(room.phase, 'final'); assert(room.hattrick.round > HT_ROUNDS);
  for (const id of ids) { assert.equal(room.players[id].score, htPlayer(room.hattrick, id).score); assert.equal(room.players[id].roundsCounted, HT_ROUNDS); assert.equal(room.players[id].accuracySum || 0, htPlayer(room.hattrick, id).hits * 100); }
  assert.equal(htStandings(room.hattrick)[0].score, Math.max(...ids.map(id => room.players[id].score)));
}
assert(encores === 300 && repeats > 5 && fulls > 0, `encores ${encores} repeats ${repeats} full juggles ${fulls}`);

// Commits are refused when the room moved on, is paused, or somebody else is host.
{ const s = htAsk(newHatTrick(['a', 'b']), ask(), 0, rng), room = {phase: 'hattrick', gameId: 'g', players: {a: {isHost: true, connected: true}, b: {}}, hattrick: s}, next = htAdvance(s, s.endsAt, {ask, rng});
  assert(commitHatTrick(room, room, next, 'a')); assert.equal(commitHatTrick(room, room, next, 'b'), undefined); assert.equal(commitHatTrick({...room, paused: true}, room, next, 'a'), undefined); assert.equal(commitHatTrick({...room, hattrick: {...s, picks: {b: 1}}}, room, next, 'a'), undefined); assert.equal(commitHatTrick(null, room, next, 'a'), null);
  const a = {gameId: 'g', round: 1, stage: 'question', actor: 'b', action: 'pick', value: 1}; assert.equal(htAction(room, a, s.endsAt), undefined, 'Too late'); assert.equal(htAction({...room, paused: true}, a, 1), undefined); assert.equal(htAction(room, {...a, value: 3}, 1), undefined); assert.equal(htAction(room, {...a, actor: 'x'}, 1), undefined); }
assert.throws(() => newHatTrick(['a'])); assert.throws(() => newHatTrick(['a', 'a']));
console.log('Hat Trick rules passed:', encores, 'games,', repeats, 'repeated Encores,', fulls, 'full juggles');
