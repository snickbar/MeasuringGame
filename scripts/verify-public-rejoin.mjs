import assert from 'node:assert/strict';
import {reduceParty,sweepParty,RECONNECT_MS,LEASE_MS} from '../functions/party-engine.mjs';
let seq=0,now=1000000,state;
const deps={id:()=> 'O_'+String(++seq).padStart(18,'0'),random:()=>.5,avatarIds:['av01','av02','av03','av04','av05'],reactions:[],player:p=>({...p,playerFrame:24}),questions:()=>Array.from({length:5},()=>({answer:10,prompt:'Test',animationMs:120000}))};
const act=(uid,action,extra={})=>{const next=reduceParty(state,uid,{action,...extra},now,deps);state=next.state;return next.result;};
function setup(){state=null;now+=1000000;const a=act('alice','join',{player:{name:'Original',avatar:'av01'}}),b=act('bob','join',{player:{name:'Bob',avatar:'av02'}});act('alice','ready');act('bob','ready');now+=3001;act('alice','tick');act('bob','tick');return {a,b};}
for(const explicit of [false,true]){
 const {a}=setup(),code=a.code,seat=a.playerId;
 if(explicit){assert.equal(act('alice','leave').canRejoin,true);assert.throws(()=>act('alice','tick'),/closed/);}
 for(let elapsed=0;elapsed<RECONNECT_MS+120000;elapsed+=2000){now+=2000;act('bob','tick');}
 const game=state.games[code],before=structuredClone(game.room.players[seat]),guess=game.room.guesses[seat];
 assert(game&&game.room.phase!=='final','friend keeps the match alive beyond five minutes');
 assert.equal(before.isBot,true);
 const resumed=act('alice','join',{resumeCode:code,player:{name:'Replacement',avatar:'av05'}});
 assert.equal(resumed.code,code);assert.equal(resumed.playerId,seat);
 assert.deepEqual(state.games[code].room.players[seat],before,'resume preserves score, frame and appearance');
 assert.equal(state.games[code].room.guesses[seat],guess,'current bot answer remains intact');
 assert.equal(state.games[code].members.alice.pendingReturn,true);
 assert.throws(()=>act('stranger','join',{resumeCode:code,player:{name:'Eve'}}),/ended/);
 for(let i=0;i<160&&state.games[code].room.players[seat].isBot;i++){now+=2000;act('alice','tick');act('bob','tick');}
 assert.equal(state.games[code].room.players[seat].isBot,false,'control returns at next question');
 assert.equal(state.games[code].room.players[seat].playerFrame,24);
}
// An older absent seat must not consume the last human's grace window.
{
 const {a}=setup();
 for(let i=0;i<RECONNECT_MS/2000+10;i++){now+=2000;act('bob','tick');}
 const lastSeen=now;now+=LEASE_MS+1;state=sweepParty(state,now,deps);
 assert.equal(state.games[a.code].room.pausedAt,lastSeen+LEASE_MS);
 now+=RECONNECT_MS-2000;state=sweepParty(state,now,deps);assert(state.games[a.code]);
 act('alice','join',{resumeCode:a.code});assert.equal(state.games[a.code].room.paused,false);
 now+=LEASE_MS+RECONNECT_MS+1;state=sweepParty(state,now,deps);assert(!state.games[a.code]);
 assert.throws(()=>act('alice','join',{resumeCode:a.code}),/ended/);
}
{
 const {a}=setup();act('alice','leave');assert.equal(act('bob','leave').canRejoin,false);assert(!state.games[a.code],'all explicit departures close immediately');
 state=null;const waiting=act('alice','join',{player:{name:'Alice'}});assert.equal(act('alice','leave').canRejoin,false);assert(!state.games[waiting.code]);
}
console.log('Public rejoin: long absences, Home departures, original seat/cosmetics, question boundary, ownership and last-human cleanup passed.');
