// Pure transaction decisions. Re-evaluated against the latest room on every retry.
import { roundAccuracy } from './accuracy.mjs';
import { hsPayout, hsWonByBluff } from './high-stakes.mjs';
import { gameRewardKey } from './game-rewards.mjs';

export function roomGameFinished(room) {
  return room?.phase === 'final' || (room?.phase === 'hs' && room.hs?.stage === 'over') ||
    (room?.phase === 'ended' && !!room.closedAfterFinish);
}

export function finishRoomDeparture(room, roomCode, key, id) {
  if (!room?.players?.[id] || !(roomGameFinished(room) || room.phase === 'ended')) return;
  try { if (gameRewardKey(roomCode, room) !== key) return; } catch { return; }
  const players = { ...room.players };
  delete players[id];
  if (!Object.values(players).some(p => !p.isBot)) return null;
  const closing = room.phase !== 'ended' && room.players[id].isHost;
  return closing ? { ...room, players, phase: 'ended', closedAfterFinish: room.phase, finishedPlayers: room.players } : { ...room, players };
}

// How long a missing host's seat is held before another player takes over. Short while a round is running (everyone is stuck without a host),
// long in the lobby, on the results and while the game is paused, where nobody is waiting on a clock.
export const HOST_TRANSFER_GRACE_MS = 60000;
export const HOST_TRANSFER_LIVE_MS = 15000;
// A phone says when its app goes into the background (players/<id>/hiddenAt). A minimized host cannot run the game, so after this long the
// other phones mark them away. It is the others who do it because a phone may freeze a minimized app before its own timer fires.
export const HOST_HIDDEN_MS = 10000;
const LIVE_PHASES = new Set(['countdown', 'question', 'answers', 'animation', 'reveal', 'summary', 'hs', 'bluff', 'mayhem', 'hattrick']);
export const isLivePlay = room => !!room && LIVE_PHASES.has(room.phase) && !room.paused && !room.lobbyHold &&
  room.hs?.stage !== 'over' && room.mayhem?.stage !== 'over' && room.hattrick?.stage !== 'over' && room.bluff?.stage !== 'over';
export const hostGraceMs = room => isLivePlay(room) ? HOST_TRANSFER_LIVE_MS : HOST_TRANSFER_GRACE_MS;
const longHidden = (p, now) => Number.isFinite(p?.hiddenAt) && now - p.hiddenAt >= HOST_HIDDEN_MS;
const byJoined = ([a, p], [b, q]) => (p.joinedAt || 0) - (q.joinedAt || 0) || a.localeCompare(b);
export function electedHost(room, now = Date.now()) {
  if (!room || room.phase === 'ended' || room.settings?.hostTransferMode !== 'reassign') return null;
  // A temporary disconnect is not a resignation. Explicit departures remove
  // the host's seat, so those can still elect a replacement immediately.
  if (Object.values(room.players || {}).some(p => p.isHost && !p.isBot &&
    (p.connected !== false || !Number.isFinite(p.disconnectedAt) || now - p.disconnectedAt < hostGraceMs(room)))) return null;
  const humans = Object.entries(room.players || {}).filter(([, p]) => !p.isBot && p.connected !== false && !longHidden(p, now));
  if (humans.some(([, p]) => p.isHost)) return null;
  return humans.sort(byJoined)[0]?.[0] || null;
}
// The host has had the app in the background too long while a round is running: mark them away, and the normal takeover starts from there.
// Done by the player who would take over, so a host nobody can replace is left alone.
export function markHiddenHostAway(room, byId, now = Date.now()) {
  if (room === null) return null;
  if (!isLivePlay(room) || room.settings?.solo || room.settings?.hostTransferMode !== 'reassign') return undefined;
  const people = Object.entries(room.players || {}).filter(([, p]) => p && !p.isBot && p.connected !== false);
  const host = people.find(([, p]) => p.isHost);
  if (!host || !longHidden(host[1], now)) return undefined;
  if (people.filter(([, p]) => !p.isHost && !longHidden(p, now)).sort(byJoined)[0]?.[0] !== byId) return undefined;
  return { ...room, players: { ...room.players, [host[0]]: { ...host[1], connected: false, disconnectedAt: now } } };
}
// The host is gone and somebody else is about to take over (for the "Finding a new host" message; after a moment, so a blip shows nothing).
export const HOST_LOST_NOTICE_MS = 2500;
export function hostIsMissing(room, viewerId, now = Date.now()) {
  if (!isLivePlay(room) || room.settings?.solo || room.settings?.publicMatch || room.settings?.hostTransferMode !== 'reassign') return false;
  const me = room.players?.[viewerId], host = Object.values(room.players || {}).find(p => p?.isHost && !p.isBot);
  return !!me && !me.isHost && me.connected !== false && !!host && host.connected === false && Number.isFinite(host.disconnectedAt) && now - host.disconnectedAt >= HOST_LOST_NOTICE_MS;
}
export function transferHost(room, id, now = Date.now()) {
  if (room === null) return null;
  if (electedHost(room, now) !== id) return undefined;
  // Remember who the host really was: the seat is handed back when they return (see returnHost).
  const oldHost = Object.entries(room.players || {}).find(([pid, p]) => p.isHost && pid !== id)?.[0];
  return { ...room, hostOriginal: room.hostOriginal || oldHost || null, players: Object.fromEntries(Object.entries(room.players).map(([pid, p]) => [pid, { ...p, isHost: pid === id }])) };
}
// The host hands the room to another human from the lobby. Only the current host can do it, only to a human who is here,
// and only before the game starts. Nobody takes the seat back automatically afterwards (hostOriginal is cleared).
export function chooseHost(room, fromId, toId) {
  if (room === null) return null;
  const from = room?.players?.[fromId], to = room?.players?.[toId];
  if (!room || (room.phase !== 'waiting' && !room.lobbyHold) || !from?.isHost || !to || to.isBot || to.connected === false || fromId === toId) return undefined;
  return { ...room, hostOriginal: null, pendingHostReclaim: null, players: Object.fromEntries(Object.entries(room.players).map(([pid, p]) => [pid, { ...p, isHost: pid === toId }])) };
}
// The next person who would host: the earliest-joined human who is here (not a bot, not away), other than the one leaving.
export function nextHostId(room, fromId) {
  const humans = Object.entries(room?.players || {}).filter(([id, p]) => id !== fromId && p && !p.isBot && p.connected !== false);
  humans.sort((a, b) => !!a[1].hiddenAt - !!b[1].hiddenAt || byJoined(a, b)); // somebody looking at the game before somebody with it minimized
  return humans[0]?.[0] || null;
}
// "Leave for now": the host steps away from a live game and the next human takes over at once (no grace wait). The leaving
// host is remembered as hostOriginal, so the seat is handed back if they return (see returnHost). Nothing happens when nobody
// else is here to take over - the host would have to end the game instead.
export function handHostOver(room, fromId) {
  if (room === null) return null;
  if (!room || room.phase === 'ended' || !room.players?.[fromId]?.isHost) return undefined;
  const to = nextHostId(room, fromId);
  if (!to) return undefined;
  return { ...room, hostOriginal: fromId, players: Object.fromEntries(Object.entries(room.players).map(([pid, p]) => [pid, { ...p, isHost: pid === to }])) };
}
// The original host is back online: they take the host seat back from whoever was covering for them.
export function returnHost(room, id) {
  if (room === null) return null;
  const me = room?.players?.[id];
  if (!room || room.phase === 'ended' || room.hostOriginal !== id || !me || me.isBot || me.connected === false || me.hiddenAt || me.isHost) return undefined;
  return { ...room, hostOriginal: null, players: Object.fromEntries(Object.entries(room.players).map(([pid, p]) => [pid, { ...p, isHost: pid === id }])) };
}
// A Quick Game (solo vs bots) has exactly one person in it. If an older resume left a second copy of that
// person behind (a "ghost" holding the host seat, so nobody ran the clock or the bots), drop the copy and
// hand the host seat to whoever is actually playing.
export function soloRepair(room, id) {
  if (room === null) return null;
  const players = room?.players || {}, me = players[id];
  if (!room?.settings?.solo || room.phase === 'ended' || !me || me.isBot) return undefined;
  const ghosts = Object.keys(players).filter(pid => pid !== id && !players[pid]?.isBot);
  if (!ghosts.length && me.isHost && me.connected !== false) return undefined;
  const next = { ...room, players: {} };
  for (const [pid, p] of Object.entries(players)) if (!ghosts.includes(pid)) next.players[pid] = pid === id ? { ...p, isHost: true, connected: true, disconnectedAt: null } : { ...p, isHost: false };
  for (const field of ['guesses', 'picks', 'hsPicks']) if (room[field]) { const kept = { ...room[field] }; ghosts.forEach(g => delete kept[g]); next[field] = kept; }
  if (room.answers && typeof room.answers === 'object') next.answers = Object.values(room.answers).filter(a => a && !ghosts.includes(a.playerId));
  if (ghosts.includes(room.hostOriginal)) next.hostOriginal = null;
  return next;
}
export const roomCapacity = room => room?.settings?.mode === 'teamworlds' ? 2 : 10;
export function admitPlayer(room, id, player, reclaim = false) {
  if (room === null) return null;
  if (!room || room.phase === 'ended') return undefined;
  const players = room.players || {}, old = players[id];
  if(['bluff','mayhem','hattrick'].includes(room.settings?.mode)&&room.phase!=='waiting'&&!old)return undefined;
  if (reclaim === 'own') {
    // This phone's own seat (its id is saved on the phone): take it back even if the room still thinks it is
    // connected - after a crash or a quick reopen the server may not have noticed the old connection dropped yet.
    if (!old || old.isBot) return undefined;
  } else if (reclaim) {
    if (!old || old.isBot || old.connected !== false || old.name?.trim().toLowerCase() !== player.name?.trim().toLowerCase()) return undefined;
  } else if (old || Object.keys(players).length >= roomCapacity(room)) return undefined;
  const frames = new Set(Object.values(players).map(p => p.frameIndex));
  // The slot colour (it tints the player's card and border) is a random free one, so the first player is not always the same colour.
  const free = Array.from({ length: 10 }, (_, i) => i + 1).filter(i => !frames.has(i));
  const frameIndex = old?.frameIndex || free[Math.floor(Math.random() * free.length)];
  if (!frameIndex) return undefined;
  // A returning old host cannot become a second host after a transfer.
  const otherHost = Object.entries(players).some(([pid, p]) => pid !== id && p.isHost && p.connected !== false);
  return { ...room, players: { ...players, [id]: { ...old, ...player, frameIndex, isHost: !!player.isHost && !otherHost } } };
}

// A room listener and a transaction can present the same tree with different key order.
function sameHsState(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && sameHsState(a[key], b[key]));
}

export function commitHsState(room, gameId, expected, fields) {
  if (room === null) return null;
  if (!room || room.phase !== 'hs' || room.gameId !== gameId || !sameHsState(room.hs, expected)) return undefined;
  const next = { ...room, ...fields }, hs = fields.hs;
  if (hs?.stage === 'reveal' && hs.result && room.hsQ) {
    // Prefix numeric keys so Firebase does not deserialize this map as an array.
    next.hsRounds = { ...room.hsRounds, ['r' + hs.round]: { q: room.hsQ, hs } };
  }
  return next;
}

export function hsRoundRecord(match, round, saved, playerId, players, t) {
  const { q, hs } = saved;
  if (!hs.seats?.includes(playerId)) return null; // spectators did not play this round
  const pick = hs.picks?.[playerId], guess = hs.options?.[pick];
  const answered = Number.isInteger(pick) && Number.isFinite(guess) && q.answer > 0;
  const r = answered ? guess / q.answer : null, accuracy = answered ? roundAccuracy(r) : 0;
  const won = !!hs.result?.winners?.includes(playerId), payout = hsPayout(hs, playerId), perfect = answered && Math.abs(guess - q.answer) < .005;
  return { kind: 'round', key: match + '_round_' + round, mode: 'highstakes', playerId,
    players: Object.fromEntries(hs.seats.filter(id => players[id]).map(id => [id, players[id]])),
    history: { t, u: q.unitId, g: q.targetId, r, rawR: r, answered, p: payout,
      f: (accuracy >= 99 ? 1 : 0) | (perfect ? 2 : 0), s: 9, mode: 'highstakes', buffer: false, match, round: Number(round) },
    hsProgress: { won, bluff: hsWonByBluff(hs, playerId),
      payout, peak: Math.max(hs.startChips?.[playerId] || 0, hs.chips?.[playerId] || 0) },
    inc: { spotOns: accuracy >= 99 ? 1 : 0, perfects: perfect ? 1 : 0, roundWins: won ? 1 : 0 } };
}
