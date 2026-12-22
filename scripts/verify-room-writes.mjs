// Host steps and answers must never land on the wrong round, under the wrong host, or over answers the host had not seen (anim/room-writes.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sameTree, applyUpdates, commitHostStep, commitAnswer, answerScope, commitHsPick, commitHsFake, commitEndGame, withLimit, isNetTimeout, createWriteGate } from '../anim/room-writes.mjs';
const room = () => ({ gameId: 'g', phase: 'question', round: 1, currentQuestion: { powerupKey: 'q1' }, players: { h: { name: 'H', isHost: true, score: 2 }, a: { name: 'A' } }, guesses: { a: 12 } });

assert(sameTree({ a: 1, b: [1, 2] }, { b: { 0: 1, 1: 2 }, a: 1 })); assert(sameTree(null, {})); assert(sameTree(undefined, [])); assert(sameTree({ a: null }, {}));
assert(!sameTree({ a: 1 }, { a: 2 })); assert(!sameTree({ a: 1 }, {}));
{ const before = room(), after = applyUpdates(before, { phase: 'answers', guesses: null, 'players/h/score': 5, 'players/a/best/x': 1 });
  assert.equal(after.players.h.score, 5); assert.equal(after.players.h.name, 'H'); assert.equal(after.players.a.best.x, 1); assert(!('guesses' in after)); assert.deepEqual(before, room(), 'the room passed in is never changed'); }

const look = { gameId: 'g', phase: 'question', round: 1, guesses: { a: 12 } }, go = { phase: 'answers' };
assert.equal(commitHostStep(room(), { hostId: 'h', expect: look }, go).phase, 'answers');
assert.equal(commitHostStep(room(), { hostId: 'h', expect: { ...look, guesses: {} } }, go), undefined, 'an answer the host had not seen stops the step');
assert.equal(commitHostStep(room(), { hostId: 'a', expect: look }, go), undefined, 'only the current host moves the room on');
assert.equal(commitHostStep({ ...room(), round: 2 }, { hostId: 'h', expect: look }, go), undefined);
assert.equal(commitHostStep({ ...room(), paused: true }, { hostId: 'h', expect: look }, go), undefined);
assert.equal(commitHostStep({ ...room(), paused: true }, { hostId: 'h', expect: look, allowPaused: true }, { paused: false }).paused, false);
assert.equal(commitHostStep(null, { hostId: 'h' }, go), null, 'null lets the database ask again with the real room');

const scope = answerScope(room());
assert.equal(commitAnswer(room(), scope, 'a', 'guesses', 9).guesses.a, 9);
assert.equal(commitAnswer({ ...room(), round: 2, currentQuestion: { powerupKey: 'q2' } }, scope, 'a', 'guesses', 77), undefined, 'a late guess never lands in the next round');
assert.equal(commitAnswer({ ...room(), currentQuestion: { powerupKey: 'swapped' } }, scope, 'a', 'guesses', 77), undefined, 'nor on swapped objects');
assert.equal(commitAnswer({ ...room(), gameId: 'rematch' }, scope, 'a', 'guesses', 77), undefined);
assert.equal(commitAnswer(room(), scope, 'a', 'picks', { type: 'pick' }), undefined, 'no pick while guessing is open');
assert.equal(commitAnswer(room(), scope, 'gone', 'guesses', 1), undefined, 'never re-creates a player who left');
{ const r = { ...room(), phase: 'answers' }; const picked = commitAnswer(r, scope, 'a', 'picks', { type: 'doubledown' }); assert.equal(picked.picks.a.type, 'doubledown'); assert.equal(commitAnswer(picked, scope, 'a', 'picks', null).picks.a, undefined); }

const hs = { phase: 'hs', gameId: 'g', hs: { stage: 'pick', round: 3, seats: ['a'] }, hsPre: { endsAt: 50 } }, at = { gameId: 'g', round: 3 };
{ const first = commitHsPick(hs, at, 'a', 1, 100, 10); assert.deepEqual([first.hsPicks.a, first.hsPickAt.a], [1, 100]); const second = commitHsPick(first, at, 'a', 2, 105, 10); assert.deepEqual([second.hsPicks.a, second.hsPickAt.a], [2, 100]); assert.equal(commitHsPick(first, at, 'a', 2, 111, 10), undefined); }
assert.equal(commitHsPick({ ...hs, hs: { ...hs.hs, round: 4 } }, at, 'a', 1, 100, 10), undefined); assert.equal(commitHsPick(hs, at, 'z', 1, 100, 10), undefined);
assert.equal(commitHsFake(hs, { gameId: 'g', endsAt: 50 }, 'a', 7).hsFakes.a, 7); assert.equal(commitHsFake(hs, { gameId: 'g', endsAt: 49 }, 'a', 7), undefined);

assert.equal(commitEndGame(room(), 'h', 'g').phase, 'ended'); assert.equal(commitEndGame(room(), 'a', 'g'), undefined, 'a host who was replaced cannot close the game'); assert.equal(commitEndGame(room(), 'h', 'old'), undefined);
await assert.rejects(withLimit(new Promise(() => {}), 20), isNetTimeout); assert.equal(await withLimit(Promise.resolve(4), 20), 4);

// The write gate: nothing plain is sent into a room while a transaction of ours is in flight there (Firebase would lose that transaction).
{ const pass = createWriteGate(), sent = [], land = {}, tick = () => new Promise((r) => setTimeout(r)); const txn = (id) => () => { sent.push(id); return new Promise((ok, no) => { land[id] = { ok, no }; }); }, plain = (id) => () => { sent.push(id); return Promise.resolve(id); };
  pass('rooms/AAAA/ready', false, plain('w0')); const t1 = pass('rooms/AAAA', true, txn('t1')); const w1 = pass('rooms/AAAA/players/me', false, plain('w1')); pass('rooms/AAAA', true, txn('t2')); pass('/rooms/AAAA/lastActive', false, plain('w2'));
  pass('rooms/BBBB/x', false, plain('other room')); pass('profiles/me', false, plain('profile')); pass(undefined, false, plain('no path'));
  assert.deepEqual(sent, ['w0', 't1', 'other room', 'profile', 'no path'], 'only the same room waits');
  land.t1.no(Error('disconnect')); await assert.rejects(t1); await tick(); assert.deepEqual(sent.slice(5), ['w1', 't2'], 'a failed transaction also opens the gate, in the order asked'); assert.equal(await w1, 'w1');
  land.t2.ok(); await tick(); assert.equal(sent.at(-1), 'w2');
  assert.throws(() => pass('rooms/AAAA', true, () => { throw Error('bad data'); }), /bad data/); pass('rooms/AAAA/y', false, plain('after a throw')); assert.equal(sent.at(-1), 'after a throw', 'a throwing transaction does not close the gate for good');
}

// The game itself: no phase change, guess or pick may go back to a plain write that Firebase would replay later.
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const [bad, why] of [[/(?:set|update)\(ref\(db, ?`rooms\/\$\{[^`]*\}\/(?:guesses|picks|hsPicks|hsFakes|graceEndsAt)/, 'answers go through sendAnswer'], [/update\(ref\(db, ?`rooms\/\$\{\w+\}`\), \{[^}]*phase:/, 'phase changes go through hostStep'], [/onlyOnce: true \}\);\s*\}\);\s*const data/, 'joins use readRoom, which gives up']]) assert(!bad.test(html), why);
assert(/function healPresence\(\)[\s\S]{0,500}if \(roomOffline\(\)\) return;/.test(html), 'presence is not claimed without a connection');
for (const kind of ['Set', 'Update', 'Remove', 'RunTransaction']) assert(new RegExp(`return roomGate\\(r\\?\\.__room, ${kind === 'RunTransaction'}, \\(\\) => fb${kind}\\(`).test(html), kind + ' goes through the room gate');
console.log('PASS room writes: late answers, stale host steps, replaced hosts and time limits');
