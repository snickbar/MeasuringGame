import assert from 'node:assert/strict';
import {createPublicParty} from '../anim/public-party.mjs';
globalThis.document={hidden:false,addEventListener(){}};
const saved=new Map();globalThis.localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
const user={getIdToken:async()=>'test'};
const client=auth=>createPublicParty({app:{options:{projectId:'demo'}},auth,room:()=>null,seat:()=>null,question:()=>null,requestTimeoutMs:25});
let requests=0;
globalThis.fetch=async()=>{requests++;return new Response(JSON.stringify({result:{code:'O_000000000000000001',playerId:'p_test'}}));};
await assert.rejects(client({authStateReady:()=>new Promise(()=>{}),currentUser:user}).join({}),/took too long/,'Auth initialization cannot leave button stuck');
await assert.rejects(client({authStateReady:async()=>{},currentUser:{getIdToken:()=>new Promise(()=>{})}}).join({}),/took too long/,'Token refresh cannot leave button stuck');
assert.equal(requests,0,'Timed-out authentication must not create a late game');
const ready=client({authStateReady:async()=>{},currentUser:user});
assert.equal((await ready.join({})).playerId,'p_test');assert(ready.saved());
globalThis.fetch=async()=>{throw new TypeError('Failed to fetch');};
await assert.rejects(ready.join({}),/check your connection/);
console.log('Public Party connection: auth and token deadlines, successful join and clear network errors passed.');
// A heartbeat can finish after Leave has revoked membership. It must not open
// a closed-room screen while the player is returning Home.
let tickHandler,finishTick,finishLeave,closed=0;
const realInterval=globalThis.setInterval,realClear=globalThis.clearInterval;
globalThis.setInterval=fn=>{tickHandler=fn;return 1;};globalThis.clearInterval=()=>{};
try {
 const racing=createPublicParty({app:{options:{projectId:'demo'}},auth:{authStateReady:async()=>{},currentUser:user},room:()=>'O_000000000000000001',seat:()=>null,question:()=>null,onClosed:()=>closed++,requestTimeoutMs:1000});
 globalThis.fetch=async(_,options)=>new Promise(resolve=>{const action=JSON.parse(options.body).data.action;if(action==='tick')finishTick=resolve;else finishLeave=resolve;});
 racing.start();const ticking=tickHandler();
 for(let i=0;i<10&&!finishTick;i++)await Promise.resolve();
 const leaving=racing.leave();for(let i=0;i<10&&!finishLeave;i++)await Promise.resolve();
 finishTick(new Response(JSON.stringify({error:{status:'FAILED_PRECONDITION',message:'This online game has closed.'}}),{status:400}));
 await ticking;assert.equal(closed,0,'An intentional leave suppresses a late closed-room heartbeat');
 finishLeave(new Response(JSON.stringify({result:{code:'O_000000000000000001'}})));await leaving;
}finally{globalThis.setInterval=realInterval;globalThis.clearInterval=realClear;}
console.log('Public Party leave: late heartbeat cannot replace Home with a closed-room screen.');
const old={code:'O_000000000000000001',playerId:'p_test',seenAt:Date.now()-3600000};
saved.set('mg_public_party',JSON.stringify(old));assert.equal(ready.saved().code,old.code,'local age cannot expire a server-held seat');
const resumable=createPublicParty({app:{options:{projectId:'demo'}},auth:{authStateReady:async()=>{},currentUser:user},room:()=>old.code,seat:()=>old.playerId,question:()=>null});
globalThis.fetch=async()=>new Response(JSON.stringify({result:{...old,canRejoin:true}}));
assert.equal((await resumable.leave()).canRejoin,true);assert(resumable.saved(),'Home preserves resumable seat');
globalThis.fetch=async(_,options)=>{assert.equal(JSON.parse(options.body).data.resumeCode,old.code);return new Response(JSON.stringify({error:{status:'FAILED_PRECONDITION',message:'That online game has ended.'}}),{status:400});};
await assert.rejects(resumable.join({},old.code),/ended/);assert.equal(resumable.saved(),null,'expired server reservation clears local marker');
console.log('Public Party saved seats: server-authoritative expiry, Home reservation and targeted resume passed.');
