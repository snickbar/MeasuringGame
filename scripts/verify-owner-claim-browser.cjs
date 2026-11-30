// Owner claim (anti-cheat stage 1): a device signs in anonymously and records itself as the owner of its guest profile (owners/<deviceId>).
// The anonymous user must never look like a Google account (label stays "Playing as a guest", coins stay on the guest profile),
// and any failure (sign-in switched off, offline) must leave the game exactly as it was.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const existing=fs.readFileSync(path.join(root,'scripts/verify-game-polish-browser.cjs'),'utf8');
const sandbox={};vm.runInNewContext(existing.slice(existing.indexOf('const dbStub='),existing.indexOf('let checks='))+';globalThis.parts={dbStub};',sandbox);
const {dbStub}=sandbox.parts;
const authStub=String.raw`
const listeners=[];let cur=null;
const auth={get currentUser(){return cur}};
export const initializeAuth=()=>auth,indexedDBLocalPersistence={},browserLocalPersistence={},inMemoryPersistence={},GoogleAuthProvider={credential:()=>({})},
signInWithCredential=async()=>({user:{uid:'test'}}),
onAuthStateChanged=(_,fn)=>{listeners.push(fn);queueMicrotask(()=>fn(cur));return ()=>{}},
signOut=async()=>{cur=null;listeners.forEach(f=>f(null))},
signInAnonymously=async()=>{window.__anonCalls=(window.__anonCalls||0)+1;
 if(localStorage.getItem('__anonFail')==='1')throw Object.assign(new Error('disabled'),{code:'auth/admin-restricted-operation'});
 cur={uid:'anon-uid-1',isAnonymous:true};listeners.forEach(f=>f(cur));return {user:cur}};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
const home="new Promise(r=>{const t=()=>document.getElementById('home-screen')?.classList.contains('active')?r(true):setTimeout(t,50);t()})";
let visit=0;
runFixture({html,widths:[390,390],height:844,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},out:'output/owner-claim',limitMs:120000,check:async({evaluate})=>{
 visit++;
 await evaluate(home);
 await evaluate('new Promise(r=>setTimeout(r,6500))');
 const id=await evaluate("localStorage.getItem('mg_deviceId')");
 assert.match(String(id),/^[a-f0-9]{32}$/,'the guest id is a 32-character secret');
 const label=await evaluate("document.getElementById('settings-account-label').textContent");
 assert.equal(label,'Playing as a guest','the hidden sign-in must not look like a Google account');
 const coinsOwner=await evaluate("window.__fakeDB.read('profiles/'+localStorage.getItem('mg_deviceId'))!=null");
 assert.equal(coinsOwner,true,'the guest profile is still the one in use');
 if(visit===1){
  const owner=await evaluate("window.__fakeDB.read('owners/'+localStorage.getItem('mg_deviceId'))");
  assert.equal(owner,'anon-uid-1','the device recorded itself as the owner of its profile');
  assert.equal(await evaluate("localStorage.getItem('mg_owner_uid')"),'anon-uid-1','the owner is remembered so it is not asked again');
  assert.equal(await evaluate('window.__anonCalls'),1,'one anonymous sign-in');
  await evaluate("localStorage.setItem('__anonFail','1');localStorage.removeItem('mg_owner_uid');1");
  console.log({claimed:owner});
  return;
 }
 // Second visit: anonymous sign-in is switched off in the console. The game still opens as a guest and nothing is claimed.
 assert.equal(await evaluate("window.__fakeDB.read('owners/'+localStorage.getItem('mg_deviceId'))"),null,'nothing is claimed when sign-in is off');
 assert.ok((await evaluate('window.__anonCalls||0'))>=1,'it tried');
 console.log('owner claim ok');
}}).catch(e=>{console.error(e);process.exit(1)});
