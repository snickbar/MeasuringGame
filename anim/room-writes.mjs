// Room writes that must not land late. Firebase keeps a write made without signal and sends it when the phone is back, by which time the
// room may be on another round or another host. Everything here is a pure transaction decision: it is re-run against the room as it is at
// the moment the write lands, and returns undefined to leave the room alone when that moment has passed.

const isTree = (v) => v !== null && typeof v === 'object';
const keysOf = (v) => (isTree(v) ? Object.keys(v).filter((k) => !isEmpty(v[k])) : []);
// The database stores nothing for null, {} and [], so they all count as "not there".
const isEmpty = (v) => v === null || v === undefined || (isTree(v) && !Object.keys(v).some((k) => !isEmpty(v[k])));

// Same data, whatever the key order and whether a list came back as an array or a map.
export function sameTree(a, b) {
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) && isEmpty(b);
  if (!isTree(a) || !isTree(b)) return a === b;
  const keys = keysOf(a);
  return keys.length === keysOf(b).length && keys.every((k) => sameTree(a[k], b[k]));
}

// A multi-path update ({ phase, "players/x/score": 3, answers: null }) applied to a copy of the room.
export function applyUpdates(room, updates) {
  const next = { ...room };
  for (const [path, value] of Object.entries(updates)) {
    const keys = path.split('/').filter(Boolean), last = keys.pop();
    let node = next;
    for (const k of keys) node = node[k] = isTree(node[k]) ? { ...node[k] } : {};
    if (value === null || value === undefined) delete node[last]; else node[last] = value;
  }
  return next;
}

// The host moves the room on. `expect` is what the host was looking at when it decided (phase, round, the answers it scored ...): if any of it
// has changed, or somebody else is host now, the step is dropped and the host decides again from the fresh room.
export function commitHostStep(room, { hostId, expect = {}, allowPaused = false }, updates) {
  if (room === null) return null;
  if (!room || !room.players?.[hostId]?.isHost || (room.paused && !allowPaused)) return undefined;
  for (const [key, value] of Object.entries(expect)) if (!sameTree(room[key], value)) return undefined;
  return applyUpdates(room, updates);
}

// A player's guess or second-chance pick, tied to the question it was made for. value null takes a pick back.
export const answerScope = (room) => ({ gameId: room?.gameId, round: room?.round, questionKey: room?.currentQuestion?.powerupKey });
export function commitAnswer(room, scope, playerId, field, value) {
  if (room === null) return null;
  if (!room || !['guesses', 'picks'].includes(field) || !room.players?.[playerId]) return undefined;
  const now = answerScope(room);
  if (room.phase !== (field === 'guesses' ? 'question' : 'answers')) return undefined;
  if (now.gameId !== scope.gameId || now.round !== scope.round || now.questionKey !== scope.questionKey) return undefined;
  return applyUpdates(room, { [`${field}/${playerId}`]: value });
}

// High Stakes: the answer you back (changeable for changeMs from the first tap) and the fake answers written by players who are out.
export function commitHsPick(room, { gameId, round }, playerId, index, now, changeMs) {
  if (room === null) return null;
  const hs = room?.hs;
  if (!room || room.phase !== 'hs' || room.gameId !== gameId || hs?.round !== round || hs.stage !== 'pick' || !Object.values(hs.seats || {}).includes(playerId)) return undefined;
  const first = room.hsPickAt?.[playerId];
  if (first && now >= first + changeMs) return undefined;
  return applyUpdates(room, { [`hsPicks/${playerId}`]: index, ...(first ? {} : { [`hsPickAt/${playerId}`]: now }) });
}
export function commitHsFake(room, { gameId, endsAt }, playerId, value) {
  if (room === null) return null;
  if (!room || room.phase !== 'hs' || room.gameId !== gameId || !room.hsPre || room.hsPre.endsAt !== endsAt) return undefined;
  return applyUpdates(room, { [`hsFakes/${playerId}`]: value });
}

// The host closes the room for everyone, unless somebody else has taken over (or a rematch began) while this phone had no signal.
export function commitEndGame(room, hostId, gameId) {
  if (room === null) return null;
  if (!room || room.phase === 'ended' || !room.players?.[hostId]?.isHost || (room.gameId ?? null) !== (gameId ?? null)) return undefined;
  return { ...room, phase: 'ended' };
}

// Stop waiting for a network answer after ms. The error's code is "net-timeout".
export const NET_LIMIT_MS = 9000;
export const isNetTimeout = (e) => e?.code === 'net-timeout';
export function withLimit(promise, ms = NET_LIMIT_MS) {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => reject(Object.assign(Error('No connection'), { code: 'net-timeout' })), ms);
    Promise.resolve(promise).then((v) => { clearTimeout(id); resolve(v); }, (e) => { clearTimeout(id); reject(e); });
  });
}

// Firebase bug (SDK 10.13): when this phone writes to a room twice while one of its transactions there is still in flight, and the server then
// answers that transaction with "stale", the SDK forgets it. It never resolves, and its outdated copy of the room is what every later transaction
// is given. So a plain write waits until this phone's transactions in that room are answered. Order is kept: whatever was asked first goes first.
export function createWriteGate() {
  const rooms = new Map(); // "rooms/ABCD" -> { flying, queue }
  const roomOf = (path) => /^\/?(rooms\/[^/]+)(?:\/|$)/.exec(path || '')?.[1];
  const launch = (key, gate, isTransaction, start) => {
    if (!isTransaction) return start();
    const landed = () => {
      gate.flying--;
      while (gate.queue.length && (gate.queue[0].isTransaction || !gate.flying)) gate.queue.shift().go();
      if (!gate.flying && !gate.queue.length && rooms.get(key) === gate) rooms.delete(key);
    };
    gate.flying++;
    let result;
    try { result = Promise.resolve(start()); } catch (e) { landed(); throw e; }
    result.then(landed, landed);
    return result;
  };
  return function pass(path, isTransaction, start) {
    const key = roomOf(path);
    if (!key) return start();
    let gate = rooms.get(key);
    if (!gate) { if (!isTransaction) return start(); rooms.set(key, gate = { flying: 0, queue: [] }); }
    if (!gate.queue.length && (isTransaction || !gate.flying)) return launch(key, gate, isTransaction, start);
    return new Promise((resolve, reject) => gate.queue.push({ isTransaction, go: () => {
      try { Promise.resolve(launch(key, gate, isTransaction, start)).then(resolve, reject); } catch (e) { reject(e); }
    } }));
  };
}
