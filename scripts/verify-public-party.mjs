import assert from 'node:assert/strict';
import {reduceParty,sweepParty,publicView,scoreRound,botName,RECONNECT_MS,LEASE_MS} from '../functions/party-engine.mjs';
let seq=0, state=null, now=1000000;
const deps={id:()=> 'O_'+String(++seq).padStart(18,'0'),random:()=>.5,avatarIds:['av01','av02','av03','av04','av05','av06'],reactions:['👍'],
  player:p=>({name:p.name,avatar:'av01',playerFrame:24}),questions:()=>Array.from({length:5},(_,i)=>({unitId:'penny',targetId:'car',prompt:'Question '+i,answer:10,animationMs:2000}))};
const act=(uid,action,extra={})=>{const v=reduceParty(state,uid,{action,...extra},now,deps);state=v.state;return v.result;};
const join=uid=>act(uid,'join',{player:{name:uid}});
const one=join('Sam'), end=state.games[one.code].room.lobbyEndsAt;
assert.equal(join('Sam').playerId,one.playerId,'retry must not create a second seat');
now+=1000; const two=join('Maria');assert.equal(two.code,one.code);assert.equal(state.games[one.code].room.lobbyEndsAt,end,'arrival must not reset timer');
assert.throws(()=>act('Sam','extend'));
act('Sam','ready');assert.equal(state.games[one.code].room.phase,'waiting');act('Maria','ready');
let room=()=>state.games[one.code].room;
assert.equal(room().phase,'countdown');assert.equal(Object.keys(room().players).length,5);
assert.equal(Object.values(room().players).filter(p=>p.isHost).length,0);
assert.equal(room().players[one.playerId].playerFrame,24);
const late=join('Late');assert.notEqual(late.code,one.code,'no late joining');
now+=3001;act('Sam','tick');act('Maria','tick');let key=room().currentQuestion.powerupKey;
assert.equal(room().currentQuestion.answer,undefined,'answer remains private');
assert(!JSON.stringify(publicView(state)).includes('"answer":'),'private answer must not leak in projection');
act('Sam','guess',{value:7,questionKey:key});act('Sam','guess',{value:13,questionKey:key});assert.equal(room().guesses[one.playerId],7,'first guess wins');
assert.throws(()=>act('Maria','guess',{value:NaN,questionKey:key}));assert.throws(()=>act('Maria','guess',{value:7,questionKey:'old'}));
const tickBoth=()=>{act('Sam','tick');act('Maria','tick');};
now+=2000;act('Maria','guess',{value:10,questionKey:key});
for(let i=0;i<30 && room().phase==='question';i++){now+=1000;tickBoth();}
assert.equal(room().phase,'answers');assert.equal(room().currentQuestion.answer,undefined);
act('Sam','pick',{value:{type:'pick',targetPlayerId:two.playerId},questionKey:key});
assert.throws(()=>act('Sam','pick',{value:{type:'pick',targetPlayerId:'unknown'},questionKey:key}));
for(let i=0;i<16;i++){now+=1000;tickBoth();}
assert(['animation','reveal'].includes(room().phase));assert.equal(room().currentQuestion.answer,10);
assert(room().players[two.playerId].score>=5);
// Maria drops out. The bot retains score/frame and cannot overwrite an answer.
const before=structuredClone(room().players[two.playerId]);now+=LEASE_MS+1;act('Sam','tick');
assert.equal(room().players[two.playerId].isBot,true);assert.equal(room().players[two.playerId].score,before.score);assert.equal(room().players[two.playerId].playerFrame,24);
act('Maria','tick');assert.equal(room().players[two.playerId].isBot,true,'return waits until question boundary');
while(room().round===1){now+=1000;tickBoth();}
now+=3001;tickBoth();assert.equal(room().phase,'question');assert.equal(room().players[two.playerId].isBot,false);
assert.equal(state.games[one.code].members.Maria.disconnectedAt,null);
// Everybody disconnects: pause rather than burn through questions.
now+=LEASE_MS+1;state=sweepParty(state,now,deps);assert.equal(room().paused,true);const deadline=room().questionEndsAt;
now+=10000;act('Sam','tick');assert.equal(room().paused,false);assert(room().questionEndsAt>deadline);
now+=LEASE_MS+RECONNECT_MS+1;state=sweepParty(state,now,deps);assert(!state.games[one.code],'abandoned room expires');
// Alone: extend then start instantly with Ready. Explicit last leave closes.
state=null;now+=1000;const solo=join('Alex');let soloGame=()=>state.games[solo.code];
const initial=soloGame().room.lobbyEndsAt;act('Alex','extend');assert.equal(soloGame().room.lobbyEndsAt,initial+30000);
act('Alex','ready');assert.equal(soloGame().room.phase,'countdown');act('Alex','leave');assert(!soloGame());
// Deadline starts automatically, while a full human lobby gets a short countdown.
state=null;const full=join('a');for(const u of ['b','c','d','e']) join(u);
assert.equal(state.games[full.code].room.lobbyEndsAt,now+3000);
now+=3001;act('a','tick');assert.equal(state.games[full.code].room.phase,'countdown');
// Exact Classic scoring, ties, hidden truth and double-down rules.
const fixture={round:1,currentQuestion:{prompt:'Test'},players:{a:{name:'a',avatar:'av01'},b:{name:'b',avatar:'av02'},c:{name:'c',avatar:'av03'}},guesses:{a:7,b:13,c:17},picks:{a:{type:'doubledown'},b:{type:'pick',targetPlayerId:'__truth__'},c:{type:'pick',targetPlayerId:'__truth__'}}};
const result=scoreRound(fixture,10);assert.equal(result.lastRoundPoints.a,5);assert.equal(result.lastRoundPoints.b,3);assert.equal(result.lastRoundPoints.c,1);
assert.equal(fixture.players.a.accuracySum,70);assert.equal(fixture.players.c.accuracySum,30);
for(const e of result.revealOrder)assert.equal(e.accuracyPercent,e.playerId==='c'?30:70);
const used=new Set();for(let i=0;i<30;i++){const name=botName(used,Math.random);assert(!used.has(name));used.add(name);}
console.log('Public Party: queue, capacity, private answers, submissions, scoring, takeover, reconnect and cleanup passed.');
