import assert from 'node:assert/strict';
import {reduceParty,sweepParty,matchMaxDuration,RECONNECT_MS,CLEANUP_BUFFER_MS,FINAL_KEEP_MS,LOBBY_MAX_MS} from '../functions/party-engine.mjs';
import {animationMs} from '../functions/reveal-timing.mjs';
let state=null,now=1000000,seq=0;
const questions=Array.from({length:5},(_,i)=>({answer:10,prompt:'Test '+i,animationMs:animationMs({mm:1,timing:{leanL:true,styled:true}},{mm:10**(i+1),timing:{leanR:true}})}));
const deps={id:()=> 'O_'+String(++seq).padStart(18,'0'),random:()=>.5,avatarIds:['av01','av02','av03','av04','av05'],reactions:[],player:p=>p,questions:()=>structuredClone(questions)};
const act=(action,extra={})=>{const next=reduceParty(state,'alice',{action,...extra},now,deps);state=next.state;return next.result;};
const create=()=>{state=null;now+=1000000;const result=act('join',{player:{name:'Sam',avatar:'av01'}});act('ready');return result.code;};
assert.equal(matchMaxDuration(questions),5*(3000+60000+15000+1000+1500+4*2500+5500+6000)+questions.reduce((n,q)=>n+q.animationMs,0));
let code=create(),game=()=>state.games[code],deadline=game().expiresAt;
assert.equal(deadline,now+matchMaxDuration(questions)+RECONNECT_MS+CLEANUP_BUFFER_MS);
// An active client cannot keep a room alive forever, even with corrupt/stuck phase deadlines.
game().room.countdownEndsAt=deadline+100000;
while(now+10000<deadline){now+=10000;act('tick');assert.equal(game().expiresAt,deadline);}
now=deadline-1;act('tick');assert(game());now=deadline;state=sweepParty(state,now,deps);assert(!game(),'hard deadline deletes even a room with an active member');
// Run the complete slowest-answer path with normal two-second service polling.
code=create();deadline=game().expiresAt;
while(game().room.phase!=='final'){
 now+=2000;act('tick');assert(game(),'legitimate five-round game must reach final before expiry');
}
assert.equal(game().room.round,5);assert(now<deadline-RECONNECT_MS,'normal slow game fits without consuming reconnect allowance');
const finished=now;now+=FINAL_KEEP_MS-1;state=sweepParty(state,now,deps);assert(game());
// Keep presence current so this assertion measures the results deadline alone.
game().members.alice.seenAt=now;now=finished+FINAL_KEEP_MS;state=sweepParty(state,now,deps);assert(!game(),'results do not linger for an hour');
// A pause consumes time within the absolute budget instead of extending it.
code=create();deadline=game().expiresAt;now+=25000;state=sweepParty(state,now,deps);assert(game().room.paused);
now+=RECONNECT_MS-10000;act('join',{resumeCode:code});assert.equal(game().expiresAt,deadline);assert(!game().room.paused);
// Repeated lobby extensions have a finite cap, then the game starts normally.
state=null;now+=1000000;const waiting=act('join',{player:{name:'Sam',avatar:'av01'}});code=waiting.code;
for(let i=0;i<20;i++)act('extend');assert.equal(game().room.lobbyEndsAt,game().room.createdAt+LOBBY_MAX_MS);
now=game().room.lobbyEndsAt;game().members.alice.seenAt=now;act('tick');assert.equal(game().room.phase,'countdown');
console.log(`Public lifetime passed: ${Math.ceil(matchMaxDuration(questions)/60000)}-minute worst-case sample, exact phase budget, active/stuck expiry, two-minute results retention, bounded reconnect allowance and lobby extensions.`);
