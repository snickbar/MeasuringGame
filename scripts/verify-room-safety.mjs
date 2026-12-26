import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { isLivePlay, hostGraceMs, markHiddenHostAway, hostIsMissing, electedHost, transferHost, returnHost, handHostOver, nextHostId, admitPlayer, soloRepair, commitHsState, hsRoundRecord, roomGameFinished, finishRoomDeparture } from '../anim/room-safety.mjs';
import * as HS from '../anim/high-stakes.mjs';
import { applyCareerRecord } from '../anim/career-ledger.mjs';
import { deleteIfStale } from './cleanup-stale-rooms.mjs';

const copy = x => structuredClone(x);
const party = { phase: 'question', settings: { hostTransferMode: 'reassign' }, players: {
  old: { isHost: true, connected: false, joinedAt: 1, disconnectedAt: 0 },
  guest: { connected: true, joinedAt: 2 }, later: { connected: true, joinedAt: 3 },
  bot: { isBot: true, joinedAt: 0 }
} };
// "Leave for now": the host steps out of a live game and the earliest-joined human who is here takes over at once.
const live = { phase: 'question', settings: { hostTransferMode: 'reassign' }, players: {
  boss: { isHost: true, connected: true, joinedAt: 1 }, second: { connected: true, joinedAt: 2 }, third: { connected: true, joinedAt: 3 },
  away: { connected: false, joinedAt: 0.5 }, bot: { isBot: true, joinedAt: 0 } } };
assert.equal(nextHostId(live, 'boss'), 'second', 'bots and away players never take over');
const handed = handHostOver(copy(live), 'boss');
assert.equal(handed.players.second.isHost, true);
assert.equal(handed.players.boss.isHost, false);
assert.equal(handed.hostOriginal, 'boss', 'the seat can be handed back when the host returns');
assert.equal(Object.values(handed.players).filter(p => p.isHost).length, 1, 'exactly one host');
const handedBack = returnHost({ ...handed, players: { ...handed.players, boss: { ...handed.players.boss, connected: true } } }, 'boss');
assert.equal(handedBack.players.boss.isHost, true, 'returning host gets the seat back');
assert.equal(handHostOver(copy(live), 'second'), undefined, 'only the host can hand over');
assert.equal(handHostOver({ ...copy(live), phase: 'ended' }, 'boss'), undefined, 'nothing to hand over in a closed room');
const alone = copy(live); alone.players.second.connected = false; alone.players.third.connected = false;
assert.equal(handHostOver(alone, 'boss'), undefined, 'nobody else here: the host has to end the game instead');
assert.equal(handHostOver(null, 'boss'), null);
const finalRoom = { ...party, phase: 'final', gameId: 'match' };
const closed = finishRoomDeparture(finalRoom, 'CODE', 'CODE_match', 'old');
assert.equal(closed.phase, 'ended');
assert.equal(closed.closedAfterFinish, 'final');
assert.deepEqual(closed.finishedPlayers, finalRoom.players, 'Late guests can still see the full standings');
assert.equal(closed.players.old, undefined);
assert.equal(roomGameFinished(closed), true);
const guestLeft = finishRoomDeparture(finalRoom, 'CODE', 'CODE_match', 'guest');
assert.equal(guestLeft.phase, 'final', 'Guest departure leaves the host and rematch in place');
assert.equal(guestLeft.players.guest, undefined);
assert.equal(finishRoomDeparture(finalRoom, 'CODE', 'CODE_previous', 'old'), undefined, 'Old receipts cannot leave a new game');
assert.equal(finishRoomDeparture({ ...finalRoom, phase: 'question' }, 'CODE', 'CODE_match', 'old'), undefined);
assert.equal(finishRoomDeparture({ ...finalRoom, players: { old: finalRoom.players.old, bot: finalRoom.players.bot } }, 'CODE', 'CODE_match', 'old'), null, 'Clean up bot-only finished rooms');
assert.equal(finishRoomDeparture({ ...finalRoom, phase: 'hs', hs: { stage: 'over' } }, 'CODE', 'CODE_match', 'old').closedAfterFinish, 'hs');
assert.equal(roomGameFinished({ ...finalRoom, phase: 'ended' }), false, 'An early end still needs the closure screen');
assert.equal(electedHost(party), 'guest');
for(const elapsed of [0,10000,14999]){
 assert.equal(electedHost(party,elapsed),null,'Brief absence keeps host: '+elapsed);
 assert.equal(transferHost(party,'guest',elapsed),undefined,'Transaction enforces the same grace');
}
assert.equal(electedHost(party,15000),'guest','A running round gets a new host after 15 seconds');
for(const calm of [{phase:'waiting'},{phase:'final'},{paused:true},{lobbyHold:{at:1}},{phase:'hs',hs:{stage:'over'}}]){
 assert.equal(electedHost({...party,...calm},59999),null,'Nobody is stuck, so the seat is held a full minute: '+JSON.stringify(calm));
 assert.equal(electedHost({...party,...calm},60000),'guest');
}
for(const phase of ['countdown','question','answers','animation','reveal','summary','hs','bluff','mayhem'])assert.equal(hostGraceMs({phase}),15000,phase+' is live play');
// A minimized host: marked away after 10 seconds by the player who would take over, then the normal takeover.
{const t=100000,hid=copy(live);hid.players.boss.hiddenAt=t;
 assert.equal(markHiddenHostAway(hid,'second',t+9999),undefined,'a quick app switch keeps the host');
 const gone=markHiddenHostAway(hid,'second',t+10000);assert.equal(gone.players.boss.connected,false);assert.equal(gone.players.boss.disconnectedAt,t+10000);assert.equal(gone.players.boss.isHost,true,'still the host until the wait runs out');
 assert.equal(electedHost(gone,t+24999),null);assert.equal(electedHost(gone,t+25000),'second');
 assert.equal(markHiddenHostAway(hid,'third',t+10000),undefined,'only the next in line does it');
 assert.equal(markHiddenHostAway({...hid,paused:true},'second',t+99999),undefined,'a paused game waits');assert.equal(markHiddenHostAway({...hid,phase:'waiting'},'second',t+99999),undefined);
 assert.equal(markHiddenHostAway(null,'second',t),null);
 const backAgain=copy(hid);backAgain.players.boss.hiddenAt=null;assert.equal(markHiddenHostAway(backAgain,'second',t+10000),undefined,'the host came back first');
 const both=copy(hid);both.players.second.hiddenAt=t;assert.equal(markHiddenHostAway(both,'third',t+10000).players.boss.connected,false);assert.equal(electedHost(markHiddenHostAway(both,'third',t+10000),t+25000),'third','a minimized player never becomes host');
 const nobody=copy(live);nobody.players={boss:{...nobody.players.boss,hiddenAt:t},bot:nobody.players.bot};assert.equal(markHiddenHostAway(nobody,'boss',t+99999),undefined,'nobody to take over: the host is left alone');
 assert.equal(returnHost({...live,hostOriginal:'second',players:{...live.players,second:{...live.players.second,hiddenAt:t}}},'second'),undefined,'not back until the app is open again');
 assert.equal(nextHostId(both,'boss'),'third','leaving for now hands over to somebody who is looking');
 assert.equal(hostIsMissing(gone,'second',t+12499),false,'a blip shows nothing');assert.equal(hostIsMissing(gone,'second',t+12500),true);assert.equal(hostIsMissing(gone,'boss',t+20000),false);
 assert.equal(hostIsMissing(transferHost(gone,'second',t+25000),'third',t+25001),false,'the message goes when somebody takes over');assert.equal(hostIsMissing(live,'second',t+99999),false);assert.equal(hostIsMissing({...gone,paused:true},'second',t+99999),false);
}
const back=copy(party);back.players.old.connected=true;back.players.old.disconnectedAt=null;
assert.equal(transferHost(back,'guest',60001),undefined,'Reconnect defeats a pending transfer');
const left=copy(party);delete left.players.old;assert.equal(electedHost(left,0),'guest','Explicit departure transfers immediately');
const unknown=copy(party);delete unknown.players.old.disconnectedAt;assert.equal(electedHost(unknown,60001),null,'Unknown disconnect time is not permission for instant transfer');
const transferred = transferHost(party, 'guest');
assert.equal(transferred.players.old.isHost, false);
assert.equal(transferred.players.guest.isHost, true);
assert.equal(transferred.hostOriginal, 'old', 'remember the real host');
assert.equal(returnHost(transferred, 'old'), undefined, 'cannot take it back while still disconnected');
const comeback = copy(transferred); comeback.players.old.connected = true; comeback.players.old.disconnectedAt = null;
const restored = returnHost(comeback, 'old');
assert.equal(restored.players.old.isHost, true); assert.equal(restored.players.guest.isHost, false); assert.equal(restored.hostOriginal, null);
assert.equal(returnHost(comeback, 'guest'), undefined, 'only the original host takes it back');
assert.equal(transferHost(transferred, 'later'), undefined, 'second election retries against the promoted host');
assert.equal(electedHost({ ...party, settings: { hostTransferMode: 'reclaim' } }), null);
assert.equal(transferHost({ ...party, phase: 'ended' }, 'guest'), undefined);
assert.equal(electedHost({ ...party, players: { old: party.players.old } }), null);

const duo = { phase: 'waiting', settings: { mode: 'teamworlds' }, players: {
  host: { name: 'Host', frameIndex: 1, connected: true, isHost: true }
} };
const friend = { name: 'Friend', connected: true, frameIndex: 1 };
const joined = admitPlayer(duo, 'friend', friend);
assert.ok(joined.players.friend.frameIndex >= 2 && joined.players.friend.frameIndex <= 10, 'allocate a free frame inside the transaction');
const seenFrames = new Set(Array.from({ length: 60 }, () => admitPlayer(duo, 'friend', friend).players.friend.frameIndex));
assert.ok(seenFrames.size > 3 && !seenFrames.has(1), 'the slot colour is random among the free ones, never one that is taken');
assert.equal(admitPlayer(joined, 'third', friend), undefined, 'concurrent human loses the final-seat race');
assert.equal(admitPlayer(joined, 'bot', { ...friend, isBot: true }), undefined, 'bot cannot exceed duo cap');
assert.equal(admitPlayer({ ...joined, settings: { mode: 'teamworlds', variant: 'hl' } }, 'third', friend), undefined);
const away = copy(joined); away.players.friend.connected = false; away.players.friend.score = 17;
assert.equal(admitPlayer(away, 'friend', friend, true).players.friend.score, 17, 'rejoin full room preserves progress');
assert.equal(admitPlayer(joined, 'friend', friend, true), undefined, 'cannot reclaim an active seat');
const oldReturning = copy(transferred); oldReturning.players.old.name = 'Old';
assert.equal(admitPlayer(oldReturning, 'old', { name: 'Old', connected: true, isHost: true }, true).players.old.isHost, false);
let classic = { ...duo, settings: { mode: 'classic' } };
for (let i = 2; i <= 10; i++) classic = admitPlayer(classic, 'p' + i, { name: 'P' + i });
assert.equal(Object.keys(classic.players).length, 10);
assert.equal(admitPlayer(classic, 'eleven', friend), undefined);

let hs = HS.hsStartRound(HS.hsNewGame(['a', 'b', 'c']), { options: [100, 200, 300, 400], realIdx: 0, now: 0 });
hs = HS.hsBeginBetting(hs, { a: 0, b: 0, c: 1 }, 0);
hs = HS.hsApplyAction(hs, 'a', 'raise', 1);
const betRoom = { phase: 'hs', gameId: 'game', hs, hsQ: { answer: 100, unitId: 'ant', targetId: 'door' }, players: { a: {}, b: {}, c: {} } };
const timeout = HS.hsTimeoutAction(hs, hs.bet.turnEndsAt + 1);
const call = HS.hsApplyAction(hs, 'b', 'call', 2);
const accepted = commitHsState(betRoom, 'game', hs, { hs: call });
assert.equal(accepted.hs.chips.b, 85);
assert.equal(commitHsState(accepted, 'game', hs, { hs: timeout }), undefined, 'stale timeout cannot undo the committed call');
assert.equal(commitHsState({ ...betRoom, gameId: 'rematch' }, 'game', hs, { hs: timeout }), undefined);
const timedOut = commitHsState(betRoom, 'game', hs, { hs: timeout });
assert.equal(commitHsState(timedOut, 'game', hs, { hs: call }), undefined, 'late call cannot undo a committed timeout');
const reorderFields = value => value && typeof value === 'object' && !Array.isArray(value)
  ? Object.fromEntries(Object.entries(value).reverse().map(([key, child]) => [key, reorderFields(child)])) : value;
assert.deepEqual(commitHsState({...betRoom, hs: reorderFields(hs)}, 'game', hs, { hs: timeout })?.hs, timeout,
  'a transaction snapshot with the same state in a different field order still advances');
assert.equal(commitHsState({...betRoom, hs: {...hs, bet: {...hs.bet, turnEndsAt: hs.bet.turnEndsAt + 5000}}}, 'game', hs, { hs: timeout }), undefined,
  'a timeout calculated before a pause cannot override an extended deadline');
const resolved = HS.hsApplyAction(call, 'c', 'call', 3);
assert.equal(resolved.stage, 'reveal');
const revealed = commitHsState(accepted, 'game', call, { hs: resolved });
assert.ok(revealed.hsRounds.r1, 'completed round is archived atomically with its result');
const rec = hsRoundRecord('match', 1, revealed.hsRounds.r1, 'b', betRoom.players, 123);
let profile = { coins: 0, stats: {}, xp: 0 };
profile = applyCareerRecord(profile, rec);
assert.equal(profile.stats.rounds, 1);
assert.equal(profile.hsStats.roundsPlayed, 1);
assert.equal(profile.hsStats.roundsWon, 1);
assert.ok(profile.seenObjects.ant && profile.seenObjects.door && profile.seenCombos['ant|door']);
assert.ok(!profile.stats.gamesPlayed && !profile.stats.gamesWon, 'abandoning does not complete or win a game');
assert.deepEqual(applyCareerRecord(profile, rec), profile, 'reconnect/replayed receipt does not duplicate progress');
const final = { kind: 'attempt', mode: 'highstakes', key: 'match_hs', coins: 10, rounds: 1, roundsWon: 1, roundsRecorded: true, t: 123 };
const finished = applyCareerRecord(profile, final);
assert.equal(finished.hsStats.roundsPlayed, 1);
assert.equal(finished.hsStats.roundsWon, 1);
assert.equal(finished.coins, 10);
assert.equal(hsRoundRecord('match', 1, revealed.hsRounds.r1, 'spectator', betRoom.players, 123), null);
const missed = copy(revealed.hsRounds.r1); delete missed.hs.picks.b;
assert.equal(hsRoundRecord('match', 1, missed, 'b', betRoom.players, 123).history.answered, false);

// Exercise the actual host driver, holding its transaction until a human call commits.
const source = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function actual(name) {
  const start = source.indexOf('  function ' + name + '(');
  assert.ok(start >= 0, name);
  return source.slice(start, source.indexOf('\n  }', start) + 4);
}
let pending, dbRoom = copy(betRoom), clock = 50000, writes = 0;
const context = vm.createContext({ shapeConfidence: (c) => c, personalityFor: () => ({}), HS, commitHsState, electedHost, transferHost, console,
  db: {}, ref: (_, path) => path, currentRoomCode: 'TEST', currentPlayerId: 'a', roomState: betRoom,
  isHost: true, hsBusyUntil: 0, hsBusyTok: 0, leavingGame: false, nowMs: () => hs.bet.turnEndsAt + 1,
  Date: { now: () => clock }, hsHash: () => 0, hsEnsureTicker: () => {}, hostTransfers: new Set(),
  runTransaction: (_ref, callback) => { pending = callback; writes++; return new Promise(() => {}); },
  update: () => { throw Error('bet state must use a transaction'); }
});
dbRoom.players.a.isHost = true;
let offline = true; context.roomOffline = () => offline;
vm.runInContext(actual('hsWrite') + '\n' + actual('hsHostTick') + '\nhsHostTick();', context);
assert.equal(writes, 0, "a host without a connection does nothing");
offline = false;
vm.runInContext(actual('hsWrite') + '\n' + actual('hsHostTick') + '\nhsHostTick();', context);
assert.equal(typeof pending, 'function');
assert.equal(pending(dbRoom).hs.bet.folded.b, true, 'timeout works if nobody acted');
dbRoom = { ...dbRoom, hs: call };
assert.equal(pending(dbRoom), undefined, 'actual host driver rejects timeout after a human call');
clock += 5999;
vm.runInContext('hsHostTick()', context);
assert.equal(writes, 1, 'a pending host write has time to settle');
clock++;
vm.runInContext('hsHostTick()', context);
assert.equal(writes, 2, 'an overdue host write can be retried even if its original callbacks never ran');
context.roomState = {...betRoom, hsActs: {b: {k: `${hs.round}:${hs.bet.n}`, a: 'check'}}};
context.hsBusyUntil = 0;
dbRoom = {...context.roomState, players: {...betRoom.players, a: {isHost: true}}, hs: reorderFields(hs)};
vm.runInContext('hsHostTick()', context);
assert.equal(writes, 3, 'an illegal queued check cannot block an expired turn facing a bet');
assert.equal(pending(dbRoom)?.hs.bet.folded.b, true, 'the actual host driver advances from the reordered snapshot');
const spectatorState = {...hs, out: {host: 1}, chips: {...hs.chips, host: 0}, seatsAll: [...hs.seatsAll, 'host']};
const spectatorRoom = {...betRoom, hs: spectatorState, players: {...betRoom.players, b: {isBot: true}, host: {isHost: true}}};
Object.assign(context, {roomState: spectatorRoom, currentPlayerId: 'host', hsBusyUntil: 0,
  document: {hidden: false}, nativeAudioActive: true, hsScreenEl: {classList: {contains: () => true}},
  clearInterval: () => {}, hsTickHandle: 1, hsRefreshTimers: () => {}});
dbRoom = {...spectatorRoom, hs: reorderFields(spectatorState)};
vm.runInContext(actual('hsResumeTicker') + '\nhsResumeTicker();', context);
assert.equal(writes, 4, 'a returning host still advances an expired bot turn while spectating');
assert.equal(pending(dbRoom)?.hs.bet.n, hs.bet.n + 1, 'the bot action commits once after returning');
let armed = [], botGuesses = 0;
const hostContext = vm.createContext({ console, appAway: () => false, electedHost, transferHost, db: {}, ref: (_, path) => path,
  nowMs: () => 100000, isHost: false, currentPlayerId: 'guest', hostTransfers: new Set(),
  runTransaction: (_ref, callback, options) => {
    assert.equal(options.applyLocally, false);
    assert.equal(callback(party).players.guest.isHost, true);
    return Promise.resolve({ committed: true });
  },
  scheduleHostDeadline: (deadline, callback) => armed.push([deadline, callback]),
  checkQuestionAdvance: () => {}, checkAnswersAdvance: () => {}, checkCountdownAdvance: () => {},
  checkAnimationAdvance: () => {}, checkRevealAdvance: () => {}, checkSummaryAdvance: () => {},
  scheduleBotGuesses: () => { botGuesses++; }, scheduleBotPicks: () => {}, hsEnsureTicker: () => {}
});
vm.runInContext(actual('rearmHostDuties') + '\n' + actual('maybeReassignHost'), hostContext);
hostContext.room = party;
vm.runInContext('maybeReassignHost(room, "TEST")', hostContext);
assert.equal(hostContext.isHost, false, 'wait for a confirmed host election before driving the game');
hostContext.room = { ...transferred, questionEndsAt: 200, currentQuestion: {} };
vm.runInContext('maybeReassignHost(room, "TEST")', hostContext);
assert.equal(hostContext.isHost, true);
assert.equal(armed[0][0], 200);
assert.equal(botGuesses, 1);
hostContext.isHost = false; hostContext.room = { ...transferred, phase: 'countdown', countdownEndsAt: 300 };
vm.runInContext('maybeReassignHost(room, "TEST")', hostContext);
assert.equal(armed.at(-1)[0], 300, 'countdown also resumes after a transfer');
// Confirm the client uses the same atomic archive and waits for committed state.
const human = actual('hsAct');
assert.ok(human.includes('commitHsState(cur, gameId, state, { hs: next })'));
assert.ok(human.includes('applyLocally: false'));
assert.ok(source.includes('cur => gaveUp ? undefined : admitPlayer(cur, id, player, ownSeat ? "own" : !!staleOwnId)'));
// A phone takes back its own seat by id even while the room still shows it connected (no duplicate player).
assert.equal(admitPlayer(joined, 'friend', { ...friend, connected: true }, 'own').players.friend.frameIndex, joined.players.friend.frameIndex);
assert.equal(admitPlayer(joined, 'nobody', friend, 'own'), undefined, 'own reclaim needs the seat to exist');
// A Quick Game left with a second copy of you (holding the host seat) is repaired.
const ghosted = { phase: 'question', settings: { solo: true }, players: { ghost: { name: 'Dad', isHost: true, connected: true }, me: { name: 'Dad' }, bot: { name: 'B', isBot: true } }, guesses: { ghost: 1, me: 3 } };
const repaired = soloRepair(ghosted, 'me');
assert.deepEqual(Object.keys(repaired.players).sort(), ['bot', 'me']);
assert.equal(repaired.players.me.isHost, true);
assert.deepEqual(repaired.guesses, { me: 3 });
assert.equal(soloRepair(repaired, 'me'), undefined, 'nothing to repair twice');
assert.equal(soloRepair({ ...ghosted, settings: {} }, 'me'), undefined, 'party rooms are never touched');
assert.ok(source.includes('return admitPlayer(cur, botId, newPlayer)'));
assert.ok(source.includes('hsRounds: null'), 'rematches clear old round archives');

const now = 1e12, oldRoom = { lastActive: now - 26 * 3600000 };
let deletion;
await deleteIfStale({ transaction: async fn => { deletion = fn; return { committed: true }; } }, () => now);
assert.equal(deletion(oldRoom), null);
assert.equal(deletion({ ...oldRoom, players: { a: { connected: true } } }), undefined, 'reconnected room survives cleanup retry');
assert.equal(deletion({ lastActive: now }), undefined, 'recently reused room code survives cleanup retry');
assert.equal(deletion(null), null, 'the uncached first guess must not cancel the delete before the server is asked');
console.log('Room safety: host transfer, concurrent capacity, bet/timeout races, durable HS progress, and cleanup retries passed.');

assert(source.includes('maybeReassignHost(roomState, roomCode);'),'Periodic sweep retries election after grace without needing another room write');
