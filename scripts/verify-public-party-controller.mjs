// Exercise the actual callable transaction/publishing code against an isolated
// database, rather than only the pure reducer or a fake browser database.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const host=process.env.FIREBASE_DATABASE_EMULATOR_HOST;
assert(host&&/^(localhost|127\.0\.0\.1):/.test(host),'Local emulator only');
process.env.FIREBASE_CONFIG=JSON.stringify({projectId:'demo-db-rules',databaseURL:'https://demo-db-rules-default-rtdb.firebaseio.com'});
const {publicParty,publicPartyCleanup}=await import('../functions/index.mjs');
const require=createRequire(new URL('../functions/package.json',import.meta.url));
const {getDatabase}=require('firebase-admin/database');const db=getDatabase();
await db.ref('publicMatchState').remove();await db.ref('publicViews').remove();
const call=(uid,action,extra={})=>publicParty.run({auth:{uid},data:{action,...extra}});
const a=await call('alice','join',{player:{name:'Sam',avatar:'av01',playerFrame:24}});
const b=await call('bob','join',{player:{name:'Maria',avatar:'av02'}});
assert.equal(a.code,b.code);
await call('alice','ready',{code:a.code});await call('bob','ready',{code:b.code});
let r=(await db.ref('publicViews/rooms/'+a.code).get()).val();
assert.equal(r.phase,'countdown');assert.equal(Object.keys(r.players).length,5);
assert.equal(r.players[a.playerId].playerFrame,24);
await assert.rejects(()=>call('eve','ready',{code:a.code}),/closed/);
await assert.rejects(()=>call('alice','tick',{code:'O_000000000000000000'}),/closed/);
assert((await db.ref('publicMatchState/games/'+a.code).get()).exists(),'missing-room request cannot delete a real match');
await call('alice','leave',{code:a.code});
r=(await db.ref('publicViews/rooms/'+a.code).get()).val();assert.equal(r.players[a.playerId].isBot,true);
// A fresh function instance has no local root cache. It must fetch the real
// membership rather than aborting a valid saved-seat resume on its first null.
const coldScript=`import {publicParty} from './functions/index.mjs';import {createRequire} from 'node:module';const require=createRequire(new URL('./functions/package.json',import.meta.url));const result=await publicParty.run({auth:{uid:'alice'},data:{action:'join',resumeCode:${JSON.stringify(a.code)}}});process.stdout.write(JSON.stringify(result));await require('firebase-admin/database').getDatabase().app.delete();`;
const cold=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',coldScript],{encoding:'utf8'}));
assert.equal(cold.code,a.code);assert.equal(cold.playerId,a.playerId);
await call('alice','leave',{code:a.code});
let now=Date.now();const realNow=Date.now;Date.now=()=>now;
try {
  for(let i=0;i<250&&r.phase!=='final';i++) {
    now+=5000;await call('bob','tick',{code:a.code});
    r=(await db.ref('publicViews/rooms/'+a.code).get()).val();
    if(r.phase==='question'&&!r.guesses?.[b.playerId]) await call('bob','guess',{code:a.code,value:7,questionKey:r.currentQuestion.powerupKey});
  }
  assert.equal(r.phase,'final','Actual database game completes all five rounds');
  assert.equal(r.round,5);assert.equal(r.players[b.playerId].roundsCounted,5);
} finally {Date.now=realNow;}
const expired=(await db.ref('publicMatchState/games/'+a.code).get()).val();
await call('bob','leave',{code:a.code});assert(!(await db.ref('publicMatchState/games/'+a.code).get()).exists());
// A stale game with a recent heartbeat is still removed by the scheduled
// absolute deadline, independently of the ordinary all-human-offline cleanup.
expired.expiresAt=Date.now()-1;expired.members.bob.seenAt=Date.now();
await db.ref('publicMatchState/games/'+a.code).set(expired);
await publicPartyCleanup.run({scheduleTime:new Date().toISOString()});
assert(!(await db.ref('publicMatchState/games/'+a.code).get()).exists(),'scheduled sweep removes expired active game');
console.log('Actual Public Party callable: admission, cold transactions, publication, authorization and last-leave cleanup passed.');
await db.app.delete();
