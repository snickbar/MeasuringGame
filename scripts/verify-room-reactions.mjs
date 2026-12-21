// Room reactions live beside the room (roomReactions/<CODE>), not inside it:
//   node scripts/verify-room-reactions.mjs
// 1. A phone-only room (Quick Game, anim/local-rooms.mjs): sending a reaction must not re-fire the room listener, reactions are
//    not saved with the room, and they go away with it.
// 2. The game's own watchReactions / roomReactionsRef (index.html): the new path for party rooms, the old in-room path for public
//    online games (the server keeps those), stale or unstamped reactions hidden, and only the host deletes them.
// The database rules for the new path are checked against the emulator by npm run test:db-rules.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createLocalRooms } from '../anim/local-rooms.mjs';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

// ---- 1. Phone-only rooms ----
const saved = new Map();
const storage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) };
const local = createLocalRooms({ storage });
local.create('QK12', { phase: 'question', players: { p_me: { name: 'Me', avatar: 'av17', isHost: true }, bot_a: { name: 'Robo', avatar: 'av40', isBot: true } } });
assert(local.owns('roomReactions/QK12'), 'a local room owns its reactions path');
assert(!local.owns('roomReactions/ZZ99'), 'reactions of a room this phone does not have are not local');
let roomFires = 0, seen = [];
const offRoom = local.onValue(local.ref('rooms/QK12'), () => { roomFires++; });
const offRx = local.onChildAdded(local.ref('roomReactions/QK12'), (snap) => seen.push(snap.val().emoji));
await tick(); await tick();
const firesBefore = roomFires;
const entry = local.push(local.ref('roomReactions/QK12'));
await local.set(entry, { playerId: 'p_me', emoji: 'A', sentAt: Date.now() });
await tick(); await tick();
assert.equal(roomFires, firesBefore, 'sending a reaction does not re-fire the room listener');
assert.deepEqual(seen, ['A'], 'the reactions listener sees the reaction');
await local.remove(entry);
await tick(); await tick();
assert.equal(roomFires, firesBefore, 'removing a reaction does not re-fire the room listener');
await local.set(local.push(local.ref('roomReactions/QK12')), { playerId: 'bot_a', emoji: 'B', sentAt: Date.now() });
local.flush();
assert(!/roomReactions|~rx~|"emoji"/.test(saved.get('mg_localRooms') || ''), 'reactions are not saved with the room');
assert.deepEqual(local.codes(), ['QK12'], 'the reactions store is not listed as a room');
await local.remove(local.ref('rooms/QK12'));
assert.equal((await local.get(local.ref('roomReactions/QK12'))).val(), null, 'deleting the room deletes its reactions');
offRoom(); offRx();

// ---- 2. The game's watchReactions and roomReactionsRef ----
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = html.indexOf('  const roomReactionsRef = (code, key) => {');
const end = html.indexOf('\n  }\n', html.indexOf('function watchReactions')) + 4;
assert(start > 0 && end > start, 'found roomReactionsRef and watchReactions in index.html');
const source = html.slice(start, end).replace(/function sendReaction[\s\S]*?\n  }\n/, '');
const removed = [], shown = [];
let added = null;
const sandbox = vm.createContext({
  db: {}, ref: (_db, path) => path, onlineParty: { owns: (p) => /^rooms\/O_[a-f0-9]{18}(?:\/|$)/.test(p) },
  reactionsUnsub: null, isHost: true, currentRoomCode: 'ABCD', nowMs: () => 100000,
  remove: (path) => { removed.push(path); return Promise.resolve(); },
  onChildAdded: (path, cb) => { added = { path, cb }; return () => {}; },
  renderReactionBubble: (r) => shown.push(r.emoji),
});
vm.runInContext(source + '\nthis.roomReactionsRef = roomReactionsRef; this.watchReactions = watchReactions;', sandbox);
assert.equal(sandbox.roomReactionsRef('ABCD'), 'roomReactions/ABCD', 'party rooms use the new path');
assert.equal(sandbox.roomReactionsRef('ABCD', 'k1'), 'roomReactions/ABCD/k1');
assert.equal(sandbox.roomReactionsRef('O_0123456789abcdef01'), 'rooms/O_0123456789abcdef01/reactions', 'public online games keep the server-run path');
sandbox.watchReactions('ABCD');
assert.equal(added.path, 'roomReactions/ABCD', 'watchReactions listens to the new path');
const snap = (key, v) => ({ key, val: () => v });
added.cb(snap('fresh', { emoji: 'A', sentAt: 98000 }));
added.cb(snap('old', { emoji: 'B', sentAt: 90000 }));
added.cb(snap('nostamp', { emoji: 'C' }));
sandbox.isHost = false;
added.cb(snap('old2', { emoji: 'D', sentAt: 1 }));
assert.deepEqual(shown, ['A'], 'only the fresh reaction shows (older than 4 s or unstamped is hidden)');
assert.deepEqual(removed, ['roomReactions/ABCD/old', 'roomReactions/ABCD/nostamp'], 'only the host deletes stale reactions');

console.log('PASS: reactions live beside the room (no room-listener re-fire), public games keep their path, stale reactions hidden and pruned by the host only.');
