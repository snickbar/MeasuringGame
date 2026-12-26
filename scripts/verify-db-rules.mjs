// Room and leaderboard rules, against the real Firebase rules engine (the local database emulator):
//   npm run test:db-rules
// Every write the game itself makes must still be allowed, and the abuses the rules close must be refused.
// The writes below copy the game's own shapes: room creation and join, guesses, multi-path updates, Daily/Monthly/Survival posts.
import assert from 'node:assert/strict';
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
assert(host && /^(127\.0\.0\.1|localhost):/.test(host), 'This test only runs against the local emulator');
const NS = 'demo-db-rules-default-rtdb';
const url = (p) => `http://${host}/${p}.json?ns=${NS}`;
async function req(method, path, body) {
  const r = await fetch(url(path), { method, body: body === undefined ? undefined : JSON.stringify(body) });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
}
const allowed = async (label, method, path, body) => { const r = await req(method, path, body); assert(r.ok, label + ' should be allowed, got ' + r.status + ' ' + JSON.stringify(r.body)); };
const denied = async (label, method, path, body) => { const r = await req(method, path, body); assert(!r.ok, label + ' should be refused'); };
const ID = '0123456789abcdef0123456789abcdef', OTHER = 'fedcba9876543210fedcba9876543210';

// ---- Rooms ----
await denied('listing every room', 'GET', 'rooms');
await allowed('creating a room', 'PUT', 'rooms/ABCD', { phase: 'waiting', round: 0, settings: { mode: 'classic' }, players: { p_host1234: { name: 'Sam', avatar: 'av12', isHost: true, score: 0, connected: true } } });
await allowed('reading one room', 'GET', 'rooms/ABCD');
await allowed('joining (a new seat)', 'PATCH', 'rooms/ABCD/players/p_guest567', { name: 'QuantumQuinn', avatar: 'av3', isHost: false, score: 0, connected: true });
await allowed('a bot seat', 'PATCH', 'rooms/ABCD/players/bot_abc12345', { name: 'Robo', avatar: 'av40', isBot: true, botDifficulty: 'hard' });
await allowed('a host multi-path update', 'PATCH', 'rooms/ABCD', { phase: 'question', round: 1, 'players/p_guest567/connected': false, guesses: null });
await allowed('locking in a guess', 'PUT', 'rooms/ABCD/guesses/p_guest567', 12.5);
await allowed('a bot guess', 'PUT', 'rooms/ABCD/guesses/bot_abc12345', 3);
await allowed('changing your avatar', 'PATCH', 'rooms/ABCD/players/p_guest567', { avatar: 'av7', name: 'Quinn' });
await allowed('a pick', 'PUT', 'rooms/ABCD/picks/p_guest567', 'p_host1234');
// ---- Room reactions (roomReactions/<CODE>, beside the room so a reaction never re-sends the whole room) ----
const rx = (o = {}) => ({ playerId: 'p_guest567', name: 'Quinn', avatar: 'av7', emoji: '\u{1F44D}', rid: 'thumbsup', sentAt: Date.now(), ...o });
const roomBefore = (await req('GET', 'rooms/ABCD')).body;
await allowed('a player in the room sends a reaction', 'PUT', 'roomReactions/ABCD/-Nrx0001', rx());
await allowed('the host sends a bot reaction', 'PUT', 'roomReactions/ABCD/-Nrx0002', rx({ playerId: 'bot_abc12345', name: 'Robo', avatar: 'av40', rid: 'fire' }));
await allowed('a reaction without the optional fields', 'PUT', 'roomReactions/ABCD/-Nrx0003', { playerId: 'p_host1234', emoji: '\u{1F525}', sentAt: Date.now() });
assert.deepEqual((await req('GET', 'rooms/ABCD')).body, roomBefore, 'sending reactions leaves the room itself untouched (the room listener does not fire)');
await allowed('reading one room\'s reactions', 'GET', 'roomReactions/ABCD');
await denied('listing every room\'s reactions', 'GET', 'roomReactions');
await denied('a reaction from someone with no seat in the room', 'PUT', 'roomReactions/ABCD/-Nrx0010', rx({ playerId: 'p_outsider1' }));
await denied('a reaction for a room that does not exist', 'PUT', 'roomReactions/ZZZZ/-Nrx0011', rx());
await denied('a reaction under a bad room code', 'PUT', 'roomReactions/abcd/-Nrx0012', rx());
await denied('a reaction with no sentAt', 'PUT', 'roomReactions/ABCD/-Nrx0013', { playerId: 'p_guest567', emoji: '\u{1F44D}' });
await denied('a reaction with no emoji', 'PUT', 'roomReactions/ABCD/-Nrx0014', { playerId: 'p_guest567', sentAt: Date.now() });
await denied('a reaction with an extra field', 'PUT', 'roomReactions/ABCD/-Nrx0015', rx({ html: '<img src=x>' }));
await denied('a reaction stamped ten minutes ago', 'PUT', 'roomReactions/ABCD/-Nrx0016', rx({ sentAt: Date.now() - 600000 }));
await denied('a reaction stamped in the future', 'PUT', 'roomReactions/ABCD/-Nrx0017', rx({ sentAt: Date.now() + 600000 }));
await denied('a 200-character "emoji"', 'PUT', 'roomReactions/ABCD/-Nrx0018', rx({ emoji: 'x'.repeat(200) }));
await denied('a reaction id that breaks out of the HTML', 'PUT', 'roomReactions/ABCD/-Nrx0019', rx({ rid: 'x" onerror="alert(1)' }));
await denied('a reaction avatar that breaks out of the HTML', 'PUT', 'roomReactions/ABCD/-Nrx0020', rx({ avatar: 'x" onerror="alert(1)' }));
await denied('a 200-character reaction name', 'PUT', 'roomReactions/ABCD/-Nrx0021', rx({ name: 'x'.repeat(200) }));
await denied('rewriting someone else\'s reaction', 'PUT', 'roomReactions/ABCD/-Nrx0001', rx({ emoji: '\u{1F480}' }));
await denied('editing one field of a reaction', 'PUT', 'roomReactions/ABCD/-Nrx0001/emoji', '\u{1F480}');
await allowed('removing a reaction (the sender after 1.5 s, or the host pruning a stale one)', 'DELETE', 'roomReactions/ABCD/-Nrx0001');
await allowed('clearing a room\'s reactions when the room goes away', 'DELETE', 'roomReactions/ABCD');
assert.equal((await req('GET', 'roomReactions/ABCD')).body, null, 'the room\'s reactions are gone');

await allowed('a whole-room transaction-style rewrite with valid data', 'PUT', 'rooms/ABCD', { phase: 'waiting', players: { p_host1234: { name: 'Sam', avatar: 'av12', isHost: true } } });
await denied('an avatar that breaks out of the HTML', 'PATCH', 'rooms/ABCD/players/p_guest567', { avatar: 'x" onerror="alert(1)' });
await denied('a seat id with a quote in it', 'PUT', 'rooms/ABCD/players/' + encodeURIComponent('p_"x'), { name: 'X', avatar: 'av1' });
await denied('a 200-character name', 'PATCH', 'rooms/ABCD/players/p_guest567', { name: 'x'.repeat(200) });
await denied('a guess that is not a number', 'PUT', 'rooms/ABCD/guesses/p_guest567', '<img src=x>');
await denied('a bad room code', 'PUT', 'rooms/abcd', { phase: 'waiting' });
await allowed('removing a seat', 'DELETE', 'rooms/ABCD/players/p_guest567');
await allowed('deleting an empty room', 'DELETE', 'rooms/ABCD');

// ---- Daily ----
const day = '2026-11-25';
await allowed('a Daily score', 'PUT', `daily/${day}/${ID}`, { h: 1, n: 'Sam', s: 251.4, a: [88, 79, 85], t: Date.now() });
await denied('a second Daily score', 'PUT', `daily/${day}/${ID}`, { h: 1, n: 'Sam', s: 290, a: [99, 95, 96], t: Date.now() });
await denied('Daily over 300', 'PUT', `daily/${day}/${OTHER}`, { h: 1, n: 'Cheat', s: 301, a: [100, 100, 100], t: Date.now() });
await denied('Daily score above its own accuracies', 'PUT', `daily/${day}/${OTHER}`, { h: 1, n: 'Cheat', s: 300, a: [10, 10, 10], t: Date.now() });
await denied('Daily extra field', 'PUT', `daily/${day}/${OTHER}`, { h: 1, n: 'Cheat', s: 30, a: [10, 10, 10], t: Date.now(), x: 1 });
await denied('Daily 13-character name', 'PUT', `daily/${day}/${OTHER}`, { h: 1, n: 'x'.repeat(13), s: 30, a: [10, 10, 10], t: Date.now() });
await denied('Daily accuracy over 100', 'PUT', `daily/${day}/${OTHER}`, { h: 1, n: 'Cheat', s: 30, a: [150, 0, 0], t: Date.now() });
await denied('deleting a Daily score', 'DELETE', `daily/${day}/${ID}`);
assert.equal((await req('GET', `daily/${day}/${ID}`)).body.s, 251.4, 'the first Daily score stands');

// ---- Monthly (Mega level has 15 questions) ----
await allowed('a Monthly score', 'PUT', `monthly/2026-11-L4/${ID}`, { h: 1, n: 'Sam', s: 412.5, a: Array.from({ length: 15 }, () => 82), t: Date.now() });
await denied('Monthly over 500', 'PUT', `monthly/2026-11-L4/${OTHER}`, { h: 1, n: 'Cheat', s: 501, a: [100], t: Date.now() });
await denied('a second Monthly score', 'PUT', `monthly/2026-11-L4/${ID}`, { h: 1, n: 'Sam', s: 499, a: [100], t: Date.now() });

// ---- Old-style entries under a raw device id (no h:1) are refused for guests ----
await denied('a Daily score without the hashed-key marker', 'PUT', `daily/${day}/${OTHER}`, { n: 'Old', s: 30, a: [10, 10, 10], t: Date.now() });
await denied('a Survival score without the hashed-key marker', 'PUT', `survival/${OTHER}`, { n: 'Old', s: 3, t: Date.now() });

// ---- Survival (best score only) ----
await allowed('a Survival score', 'PUT', `survival/${ID}`, { h: 1, n: 'Sam', s: 10, t: Date.now() });
await denied('a lower Survival score over it', 'PUT', `survival/${ID}`, { h: 1, n: 'Faker', s: 5, t: Date.now() });
await denied('an equal Survival score over it', 'PUT', `survival/${ID}`, { h: 1, n: 'Faker', s: 10, t: Date.now() });
await allowed('a new Survival best', 'PUT', `survival/${ID}`, { h: 1, n: 'Sam', s: 12, t: Date.now() });
await denied('Survival over 5000', 'PUT', `survival/${OTHER}`, { h: 1, n: 'Cheat', s: 5001, t: Date.now() });
await denied('Survival extra field', 'PUT', `survival/${OTHER}`, { h: 1, n: 'Cheat', s: 3, t: Date.now(), x: 1 });
await denied('a Survival time far in the future', 'PUT', `survival/${OTHER}`, { h: 1, n: 'Cheat', s: 3, t: Date.now() + 7 * 86400000 });
await denied('deleting a Survival score', 'DELETE', `survival/${ID}`);
assert.equal((await req('GET', `survival/${ID}`)).body.s, 12, 'the best Survival score stands');

// ---- Rapid Fire (best score only, same shape as Survival) ----
await allowed('a Rapid Fire score', 'PUT', `rapidfire/${ID}`, { h: 1, n: 'Sam', s: 14, t: Date.now() });
await denied('a lower Rapid Fire score over it', 'PUT', `rapidfire/${ID}`, { h: 1, n: 'Faker', s: 9, t: Date.now() });
await allowed('a new Rapid Fire best', 'PUT', `rapidfire/${ID}`, { h: 1, n: 'Sam', s: 20, t: Date.now() });
await denied('a Rapid Fire score without the hashed-key marker', 'PUT', `rapidfire/${OTHER}`, { n: 'Old', s: 3, t: Date.now() });
await denied('Rapid Fire over 5000', 'PUT', `rapidfire/${OTHER}`, { h: 1, n: 'Cheat', s: 5001, t: Date.now() });
await denied('Rapid Fire extra field', 'PUT', `rapidfire/${OTHER}`, { h: 1, n: 'Cheat', s: 3, t: Date.now(), x: 1 });
await denied('deleting a Rapid Fire score', 'DELETE', `rapidfire/${ID}`);
assert.equal((await req('GET', `rapidfire/${ID}`)).body.s, 20, 'the best Rapid Fire score stands');

// ---- Survival and Rapid Fire "past 7 days" boards: one best score per player per day ----
for (const [label, path] of [['Survival', 'survivalDays'], ['Rapid Fire', 'rapidfireDays']]) {
  await allowed(`a ${label} day score`, 'PUT', `${path}/${day}/${ID}`, { h: 1, n: 'Sam', s: 10, t: Date.now() });
  await denied(`a lower ${label} day score over it`, 'PUT', `${path}/${day}/${ID}`, { h: 1, n: 'Faker', s: 5, t: Date.now() });
  await denied(`an equal ${label} day score over it`, 'PUT', `${path}/${day}/${ID}`, { h: 1, n: 'Faker', s: 10, t: Date.now() });
  await allowed(`a new ${label} day best`, 'PUT', `${path}/${day}/${ID}`, { h: 1, n: 'Sam', s: 12, t: Date.now() });
  await allowed(`the same player's score on another day`, 'PUT', `${path}/2026-01-02/${ID}`, { h: 1, n: 'Sam', s: 3, t: Date.now() });
  await denied(`a ${label} day score without the hashed-key marker`, 'PUT', `${path}/${day}/${OTHER}`, { n: 'Old', s: 3, t: Date.now() });
  await denied(`a ${label} day score under a bad date`, 'PUT', `${path}/not-a-date/${OTHER}`, { h: 1, n: 'Cheat', s: 3, t: Date.now() });
  await denied(`a ${label} day score over 5000`, 'PUT', `${path}/${day}/${OTHER}`, { h: 1, n: 'Cheat', s: 5001, t: Date.now() });
  await denied(`a ${label} day extra field`, 'PUT', `${path}/${day}/${OTHER}`, { h: 1, n: 'Cheat', s: 3, t: Date.now(), x: 1 });
  await denied(`a ${label} day time far in the future`, 'PUT', `${path}/${day}/${OTHER}`, { h: 1, n: 'Cheat', s: 3, t: Date.now() + 7 * 86400000 });
  await denied(`deleting a ${label} day score`, 'DELETE', `${path}/${day}/${ID}`);
  assert.equal((await req('GET', `${path}/${day}/${ID}`)).body.s, 12, `the best ${label} day score stands`);
  assert.equal((await req('GET', `${path}/${day}`)).status, 200, `${label} day boards are readable`);
}

// ---- Reports about players' names (reports/<day>/<id>): anyone may add one, nobody can read, change or delete them ----
{
  const day = 'reports/2026-01-01', board = (o = {}) => ({ n: 'Bad Name', r: 'rude', w: 'board', b: ID, v: 'd9d0ebe', t: Date.now(), ...o });
  const { b, ...room } = board({ w: 'room' });
  await allowed('a report from a leaderboard', 'PUT', day + '/-Nrep0001', board());
  await allowed('a report from a results page (no board entry)', 'PUT', day + '/-Nrep0002', room);
  await allowed('a report with no version', 'PUT', day + '/-Nrep0003', { n: 'X', r: 'other', w: 'room', t: Date.now() });
  for (const r of ['rude', 'private', 'pretend', 'other']) await allowed('the reason ' + r, 'PUT', day + '/-Nreason-' + r, board({ r }));
  await denied('reading a report', 'GET', day + '/-Nrep0001');
  await denied('reading a day of reports', 'GET', day);
  await denied('listing every report', 'GET', 'reports');
  await denied('rewriting a report', 'PUT', day + '/-Nrep0001', board({ n: 'Someone Else' }));
  await denied('editing one field of a report', 'PUT', day + '/-Nrep0001/n', 'Someone Else');
  await denied('deleting a report', 'DELETE', day + '/-Nrep0001');
  await denied('deleting a day of reports', 'DELETE', day);
  await denied('a made-up reason', 'PUT', day + '/-Nrep0010', board({ r: 'boring' }));
  await denied('a made-up place', 'PUT', day + '/-Nrep0011', board({ w: 'lobby' }));
  await denied('a report with no name', 'PUT', day + '/-Nrep0012', { r: 'rude', w: 'room', t: Date.now() });
  await denied('a report with an empty name', 'PUT', day + '/-Nrep0013', board({ n: '' }));
  await denied('a 25-character name', 'PUT', day + '/-Nrep0014', board({ n: 'x'.repeat(25) }));
  await denied('a huge board id', 'PUT', day + '/-Nrep0015', board({ b: 'x'.repeat(65) }));
  await denied('a huge version', 'PUT', day + '/-Nrep0016', board({ v: 'x'.repeat(41) }));
  await denied('a time that is not a number', 'PUT', day + '/-Nrep0017', board({ t: 'now' }));
  await denied('an extra field, like who reported', 'PUT', day + '/-Nrep0018', board({ from: 'me' }));
  await denied('a report under a bad date', 'PUT', 'reports/not-a-date/-Nrep0019', board());
}

console.log('PASS: rooms keep every game write (create, join, bots, guesses, picks, host updates, cleanup) and refuse injected avatars, bad seat ids, huge names and non-number guesses; Daily/Monthly/Survival accept real scores and refuse out-of-range, inconsistent, extra-field, duplicate, lower and deleted entries.');
