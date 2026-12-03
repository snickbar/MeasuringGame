// Explicit production smoke test: temporary anonymous identities and rooms only.
// Never prints credentials. Always leaves test seats and deletes the identities.
import fs from 'node:fs';
import assert from 'node:assert/strict';
assert.equal(process.env.PUBLIC_PARTY_LIVE_TEST,'1','Set PUBLIC_PARTY_LIVE_TEST=1 to run against the live service.');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const apiKey=html.match(/apiKey:\s*"([^"]+)"/)[1], databaseURL=html.match(/databaseURL:\s*"([^"]+)"/)[1];
const endpoint='https://us-central1-measuring-game.cloudfunctions.net/publicParty', users=[];
async function identity(){const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});const v=await r.json();assert(r.ok,'Anonymous test sign-in failed');users.push(v);return v;}
async function call(user,action,extra={}){const r=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+user.idToken,'Content-Type':'application/json'},body:JSON.stringify({data:{action,code:user.code,...extra}})});const v=await r.json();if(!r.ok||v.error)throw Error(v.error?.message||'Public service refused test action');return v.result||v.data;}
async function read(user){const r=await fetch(databaseURL.replace(/\/$/,'')+'/publicViews/rooms/'+user.code+'.json?auth='+encodeURIComponent(user.idToken));const body=await r.json();assert(r.ok,'Public room read refused');return body;}
try {
 const a=await identity(),b=await identity();
 const one=await call(a,'join',{player:{name:'OnlineCheck',avatar:'av01',playerFrame:24}});a.code=one.code;
 const two=await call(b,'join',{player:{name:'OnlineCheck2',avatar:'av02'}});b.code=two.code;
 assert.equal(a.code,b.code,'Two humans must share the waiting lobby');
 const lobby=await read(a);assert.equal(lobby.settings.publicMatch,true);
 assert.equal(lobby.settings.autoAdvanceSeconds,2.5,'Live online games use the shorter reveal interval');
 await call(a,'ready');await call(b,'ready');
 await new Promise(r=>setTimeout(r,3200));await call(a,'tick');
 let room=await read(a);assert.equal(room.phase,'question');assert.equal(room.currentQuestion.answer,undefined);
 assert.equal(Object.keys(room.players).length,5);assert.equal(room.players[one.playerId].playerFrame,24);
 await call(a,'guess',{value:7,questionKey:room.currentQuestion.powerupKey});
 assert.equal((await read(b)).guesses[one.playerId],7);
 const departure=await call(a,'leave');a.left=true;assert.equal(departure.canRejoin,true);await call(b,'tick');
 room=await read(b);assert.equal(room.players[one.playerId].isBot,true);assert.equal(room.players[one.playerId].playerFrame,24);
 assert.equal((await read(a)).phase,'question','reserved seat can still read its game');
 const resumed=await call(a,'join',{resumeCode:a.code,player:{name:'ShouldNotReplace',avatar:'av05'}});a.left=false;
 assert.equal(resumed.playerId,one.playerId);assert.equal(resumed.code,one.code);
 const returned=await read(a);assert.equal(returned.players[one.playerId].name,'OnlineCheck');assert.equal(returned.players[one.playerId].playerFrame,24);assert.equal(returned.guesses[one.playerId],7);assert.equal(returned.players[one.playerId].isBot,true,'current question stays with bot');
 if(process.env.PUBLIC_BOT_LIVE_TEST==='1') {
   const botIds=Object.keys(room.players).filter(id=>room.players[id].isBot&&id!==one.playerId);
   for(let i=0;i<28&&botIds.filter(id=>room.guesses?.[id]!==undefined).length<2;i++) {
     await new Promise(resolve=>setTimeout(resolve,2000));await call(b,'tick');room=await read(b);
   }
   const submitted=botIds.filter(id=>room.guesses?.[id]!==undefined);
   assert(submitted.length>=2,'Live bots must submit their planned answers');
   assert(submitted.every(id=>Number.isFinite(room.guesses[id])&&room.guesses[id]>=.01&&room.guesses[id]<=99999999.99));
   assert.equal(room.botProfiles,undefined);assert.equal(room.botPlans,undefined);
   console.log('Live bot plans submitted valid guesses without exposing their private personalities.');
 }
 console.log('Live Public Party passed: two identities matched, bots filled seats, answer stayed hidden, guess synced, takeover kept the equipped frame.');
} finally {
 for(const u of users) {
   if(u.code&&!u.left)await call(u,'leave').catch(()=>{});
   await fetch('https://identitytoolkit.googleapis.com/v1/accounts:delete?key='+apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:u.idToken})}).catch(()=>{});
 }
}
