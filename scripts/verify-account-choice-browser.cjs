// First-launch choice (Android app only): "How do you want to play?" with two equal buttons, asked once.
// Website: never shown. App as a guest: shown once; a failed Google sign-in keeps it open with a message; "Play as guest" closes it for good.
// App already signed in: never shown (and remembered as chosen).
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const existing=fs.readFileSync(path.join(root,'scripts/verify-game-polish-browser.cjs'),'utf8');
const sandbox={};vm.runInNewContext(existing.slice(existing.indexOf('const dbStub='),existing.indexOf('let checks='))+';globalThis.parts={dbStub};',sandbox);
const {dbStub}=sandbox.parts;
const authStub=String.raw`
const user=()=>localStorage.getItem('__signedIn')==='1'?{uid:'google-uid-1',displayName:'Sam Lee',email:'sam@example.com',isAnonymous:false}:null;
const auth={get currentUser(){return user()}};
export const initializeAuth=()=>auth,indexedDBLocalPersistence={},browserLocalPersistence={},inMemoryPersistence={},GoogleAuthProvider={credential:()=>({})},
signInWithCredential=async()=>({user:user()}),onAuthStateChanged=(_,fn)=>{queueMicrotask(()=>fn(user()));return ()=>{}},signOut=async()=>{};`;
const base=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
const native=base.replace('<head>',`<head><script>window.Capacitor={isNativePlatform:()=>true,Plugins:{FirebaseAuthentication:{signInWithGoogle:async()=>{throw new Error('cancelled')},signOut:async()=>{},addListener:async()=>({remove(){}})},App:{addListener:async()=>({remove(){}}),getLaunchUrl:async()=>({})}},registerPlugin:()=>({addListener:async()=>({remove(){}}),getPendingResult:async()=>({}),clearPendingResult:async()=>{}})};</script>`);
const home="new Promise(r=>{const t=()=>document.getElementById('home-screen')?.classList.contains('active')?r(true):setTimeout(t,50);t()})";
const modules={'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub};
const rect=(sel)=>`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}})()`;
const wait=(ms)=>`new Promise(r=>setTimeout(r,${ms}))`;
const open="document.getElementById('account-choice').open";
const closeOthers="document.querySelectorAll('dialog[open]').forEach(d=>{if(d.id!=='account-choice')d.close()});1";
let step=0;
runFixture({html:base,widths:[390],height:844,modules,out:'output/account-choice-web',limitMs:60000,check:async({evaluate})=>{
 await evaluate(home);await evaluate(wait(5000));
 assert.equal(await evaluate(open),false,'the website never asks');
 console.log('web ok');
}}).then(()=>runFixture({html:native,widths:[390,360],height:844,modules,out:'output/account-choice-app',limitMs:120000,check:async({evaluate})=>{
 step++;
 await evaluate(home);
 if(step===1){
  await evaluate(`new Promise(r=>{const t=()=>{${closeOthers};document.getElementById('account-choice').open?r(1):setTimeout(t,200)};t()})`);
  assert.equal(await evaluate("document.getElementById('account-choice-title').textContent"),'How do you want to play?');
  const g=await evaluate(rect('#ac-google-btn')),u=await evaluate(rect('#ac-guest-btn')),vw=await evaluate('innerWidth'),vh=await evaluate('innerHeight');
  assert.ok(Math.abs(g.w-u.w)<1&&Math.abs(g.h-u.h)<1,'both buttons are the same size');
  assert.ok(g.h>=48,'big enough to tap');
  assert.ok(g.x>=0&&g.r<=vw&&u.b<=vh,'inside the screen');
  // Google fails or is cancelled: stays open, says so, and the guest button still works.
  await evaluate("document.getElementById('ac-google-btn').click();1");await evaluate(wait(500));
  assert.equal(await evaluate(open),true,'still open after a failed sign-in');
  assert.match(await evaluate("document.getElementById('ac-status').textContent"),/play as guest/i);
  assert.equal(await evaluate("localStorage.getItem('mg_acctChoice')"),null,'nothing chosen yet');
  await evaluate("document.getElementById('ac-guest-btn').click();1");await evaluate(wait(200));
  assert.equal(await evaluate(open),false,'closes on Play as guest');
  assert.equal(await evaluate("localStorage.getItem('mg_acctChoice')"),'guest');
  console.log('app first launch ok',g,u);
 } else {
  // Same storage, second run: already chosen, so never asked again.
  await evaluate(wait(6500));
  assert.equal(await evaluate(open),false,'not asked twice');
  console.log('not asked twice ok');
 }
}})).then(()=>runFixture({html:native,widths:[390],height:844,modules,out:'output/account-choice-in',limitMs:90000,check:async({evaluate})=>{
 await evaluate("localStorage.setItem('__signedIn','1');1");
 await evaluate(home);await evaluate(wait(6500));
 assert.equal(await evaluate(open),false,'signed in players are not asked');
 console.log('signed in ok');
}})).catch(e=>{console.error(e);process.exit(1)});
