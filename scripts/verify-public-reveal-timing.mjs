import assert from 'node:assert/strict';
import {reduceParty,REVEAL_GAP_MS,WINNER_HOLD_MS} from '../functions/party-engine.mjs';
const start=1000000,code='O_000000000000000001';
let state={games:{[code]:{code,members:{human:{seat:'p_me',seenAt:start}},questions:[{answer:10,prompt:'Test'}],room:{settings:{mode:'classic',publicMatch:true},phase:'animation',gameId:'pacing',round:1,animEndsAt:start,players:{p_me:{name:'Sam',score:3,isBot:false}},revealOrder:Array.from({length:5},(_,i)=>({playerId:'p_'+i,guess:i+1})),revealIndex:0}}},version:1};
const deps={random:()=>.5,avatarIds:['av01'],reactions:[]};
const initial=structuredClone(state);
const tick=time=>{const next=reduceParty(state,'human',{action:'tick'},time,deps);state=next.state;return state.games[code].room;};
let room=tick(start);assert.equal(room.phase,'reveal');assert.equal(room.revealIndex,1,'First answer appears immediately after the stacking animation');
assert.equal(room.revealAdvanceAt-start,REVEAL_GAP_MS);
assert.equal(tick(start+REVEAL_GAP_MS-1).revealIndex,1,'No early flip');
for(let i=2;i<=5;i++){room=tick(start+(i-1)*REVEAL_GAP_MS);assert.equal(room.revealIndex,i);}
const lastAt=start+4*REVEAL_GAP_MS;
assert.equal(room.revealAdvanceAt-lastAt,WINNER_HOLD_MS);
assert.equal(tick(lastAt+WINNER_HOLD_MS-1).phase,'reveal');
assert.equal(tick(lastAt+WINNER_HOLD_MS).phase,'summary');
assert.equal(REVEAL_GAP_MS,2500);assert.equal(WINNER_HOLD_MS,5500);
assert(WINNER_HOLD_MS>=2300+11*90+420+350+450,'Longest paper draw, winner flair and trophy have room to finish');
state=structuredClone(initial);state.games[code].room.revealOrder=[{playerId:'p_me',guess:10}];
assert.equal(tick(start).revealAdvanceAt-start,WINNER_HOLD_MS,'A lone winner gets the full animation hold');
state=structuredClone(initial);delete state.games[code].room.revealOrder; // RTDB drops empty arrays.
assert.equal(tick(start).revealIndex,0);assert.equal(tick(start+REVEAL_GAP_MS).phase,'summary','No submissions still progresses without an empty-list error');
console.log('Public reveals: first answer immediate, 2.5s gaps and 5.5s winner hold; winner animation completes before summary.');
