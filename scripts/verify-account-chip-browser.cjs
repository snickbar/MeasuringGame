// Guest / sign-in indicator on the home screen (Android app only): a small chip under the menu bar and a red "!" on the Settings button.
// Checks: web build shows neither; app build shows "Guest · Sign in" that does not overlap the toolbar, title text box edge or tiles;
// the "!" goes away once Settings (or the chip) was opened and stays away; tapping the chip opens Settings at the Account card;
// a signed-in user shows a green chip with the first name and no "!".
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const existing=fs.readFileSync(path.join(root,'scripts/verify-game-polish-browser.cjs'),'utf8');
const sandbox={};vm.runInNewContext(existing.slice(existing.indexOf('const dbStub='),existing.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',sandbox);
const {dbStub}=sandbox.parts;
const authStub=String.raw`
const listeners=[];
const user=()=>localStorage.getItem('__signedIn')==='1'?{uid:'google-uid-1',displayName:'Sam Lee',email:'sam@example.com',isAnonymous:false}:null;
const auth={get currentUser(){return user()}};
export const initializeAuth=()=>auth,indexedDBLocalPersistence={},browserLocalPersistence={},inMemoryPersistence={},GoogleAuthProvider={credential:()=>({})},
signInWithCredential=async()=>({user:user()}),onAuthStateChanged=(_,fn)=>{listeners.push(fn);queueMicrotask(()=>fn(user()));return ()=>{}},signOut=async()=>{};`;
const base=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
const native=base.replace('<head>',`<head><script>window.Capacitor={isNativePlatform:()=>true,Plugins:{FirebaseAuthentication:{signInWithGoogle:async()=>({}),signOut:async()=>{},addListener:async()=>({remove(){}})},App:{addListener:async()=>({remove(){}}),getLaunchUrl:async()=>({})}},registerPlugin:()=>({addListener:async()=>({remove(){}}),getPendingResult:async()=>({}),clearPendingResult:async()=>{}})};</script>`);
const home="new Promise(r=>{const t=()=>document.getElementById('home-screen')?.classList.contains('active')?r(true):setTimeout(t,50);t()})";
const modules={'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub};
const rect=(sel)=>`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}})()`;
const quiet=`document.querySelectorAll('dialog[open]').forEach(d=>d.close());const ib=document.getElementById('install-banner');if(ib)ib.style.display='none';1`;
const wait=(ms)=>`new Promise(r=>setTimeout(r,${ms}))`;
let step=0;
// 1) website: nothing shown
runFixture({html:base,widths:[390],height:844,modules,out:'output/account-chip-web',limitMs:60000,check:async({evaluate})=>{
 await evaluate(home);await evaluate(wait(1500));await evaluate(quiet);
 assert.equal(await evaluate("document.getElementById('home-account-chip').hidden"),true,'the website has no Google sign-in, so no chip');
 assert.equal(await evaluate("document.getElementById('toolbar-settings-btn').classList.contains('has-account-hint')"),false,'no "!" on the website');
 console.log('web ok');
}}).then(()=>runFixture({html:native,widths:[360,390],height:844,modules,out:'output/account-chip-app',limitMs:90000,check:async({evaluate})=>{
 step++;
 await evaluate(home);await evaluate(wait(2500));await evaluate(quiet);await evaluate(wait(300));
 assert.equal(await evaluate("document.getElementById('home-account-chip').hidden"),false,'chip shows in the app');
 assert.equal(await evaluate("document.querySelector('#home-account-chip .hac-text').textContent"),'Guest · Sign in');
 if(step===1)assert.equal(await evaluate("document.getElementById('toolbar-settings-btn').classList.contains('has-account-hint')"),true,'"!" shows for a new guest');
 const chip=await evaluate(rect('#home-account-chip')),tb=await evaluate(rect('#toolbar-right-group')),tiles=await evaluate(rect('#home-btn-row')),vw=await evaluate('innerWidth');
 assert.ok(chip.r<=vw-4&&chip.x>=0,'chip inside the screen');
 assert.ok(chip.y>=tb.b-2,'chip sits under the menu buttons, not on them');
 assert.ok(chip.b<tiles.y-20,'chip is far above the tiles');
 assert.ok(chip.h<=24&&chip.w<=125,'chip stays small');
 if(step>1){console.log('app guest ok (narrow)',chip);return;}
 // Tap the chip: Settings opens at the Account card and the "!" is gone for good.
 await evaluate("document.getElementById('home-account-chip').click();1");await evaluate(wait(600));
 assert.equal(await evaluate("document.getElementById('settings-screen').classList.contains('active')"),true,'chip opens Settings');
 const card=await evaluate(rect('#settings-account-card')),vh=await evaluate('innerHeight');
 assert.ok(card&&card.y<vh&&card.b>0,'the Account card is on screen');
 assert.equal(await evaluate("document.getElementById('toolbar-settings-btn').classList.contains('has-account-hint')"),false,'"!" cleared after looking');
 assert.equal(await evaluate("localStorage.getItem('mg_acctHintSeen')"),'1','remembered');
 console.log('app guest ok',chip);
}})).then(()=>runFixture({html:native,widths:[390],height:844,modules,out:'output/account-chip-in',limitMs:90000,check:async({evaluate})=>{
 await evaluate("localStorage.setItem('__signedIn','1');1");
 await evaluate(home);await evaluate(wait(3500));await evaluate(quiet);
 const label=await evaluate("document.querySelector('#home-account-chip .hac-text').textContent"),signed=await evaluate("document.getElementById('home-account-chip').classList.contains('signed')");
 assert.equal(label,'Sam','first name only');assert.equal(signed,true);
 assert.equal(await evaluate("document.getElementById('toolbar-settings-btn').classList.contains('has-account-hint')"),false,'no "!" once signed in');
 console.log('signed in ok');
}})).catch(e=>{console.error(e);process.exit(1)});
