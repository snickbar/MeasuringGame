// Sign-out (Android app): a confirm message first ("Sign out?" - stay or go), and signing out never pays the guest Welcome bonus
// again on a phone that has been signed in before. A phone that was never signed in still gets Welcome once (control).
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const existing=fs.readFileSync(path.join(root,'scripts/verify-game-polish-browser.cjs'),'utf8');
const sandbox={};vm.runInNewContext(existing.slice(existing.indexOf('const dbStub='),existing.indexOf('let checks='))+';globalThis.parts={dbStub};',sandbox);
const {dbStub}=sandbox.parts;
const authStub=String.raw`
const listeners=[];
const user=()=>localStorage.getItem('__signedIn')==='1'?{uid:'google-uid-1',displayName:'Sam Lee',email:'sam@example.com',isAnonymous:false,providerData:[{providerId:'google.com'}]}:null;
const auth={get currentUser(){return user()}};
export const initializeAuth=()=>auth,indexedDBLocalPersistence={},browserLocalPersistence={},inMemoryPersistence={},GoogleAuthProvider={credential:()=>({})},
signInWithCredential=async()=>({user:user()}),onAuthStateChanged=(_,fn)=>{listeners.push(fn);queueMicrotask(()=>fn(user()));return ()=>{}},
signOut=async()=>{localStorage.setItem('__signedIn','0');listeners.forEach(f=>f(null))};`;
const base=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
const native=base.replace('<head>',`<head><script>window.Capacitor={isNativePlatform:()=>true,Plugins:{FirebaseAuthentication:{signInWithGoogle:async()=>({}),signOut:async()=>{},addListener:async()=>({remove(){}})},App:{addListener:async()=>({remove(){}}),getLaunchUrl:async()=>({})}},registerPlugin:()=>({addListener:async()=>({remove(){}}),getPendingResult:async()=>({}),clearPendingResult:async()=>{}})};localStorage.setItem('mg_acctChoice','guest');</script>`);
const home="new Promise(r=>{const t=()=>document.getElementById('home-screen')?.classList.contains('active')?r(true):setTimeout(t,50);t()})";
const modules={'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub};
const wait=(ms)=>`new Promise(r=>setTimeout(r,${ms}))`;
const guestProfile="(()=>{const id=localStorage.getItem('mg_deviceId');return window.__fakeDB.read('profiles/'+id)})()";
let controlCoins=null;
// Control: never signed in, so the guest is paid Welcome once.
runFixture({html:native,widths:[390],height:844,modules,out:'output/signout-control',limitMs:60000,check:async({evaluate})=>{
 await evaluate(home);await evaluate(wait(4000));
 const g=await evaluate(guestProfile);
 assert.equal(!!g?.achClaimed?.['welcome-size-em-up'],true,'a new guest gets the Welcome receipt');
 controlCoins=g.coins;
 console.log('control ok',controlCoins);
}}).then(()=>runFixture({html:native,widths:[390],height:844,modules,out:'output/signout-flow',limitMs:90000,check:async({evaluate})=>{
 // Signed in, then sign out through the message.
 await evaluate("localStorage.setItem('__signedIn','1');1");
 await evaluate(home);await evaluate(wait(3500));
 assert.equal(await evaluate("document.getElementById('home-account-chip').classList.contains('signed')"),true,'signed in');
 assert.equal(await evaluate("localStorage.getItem('mg_everSignedIn')"),'1','the phone remembers it was signed in');
 await evaluate("document.getElementById('toolbar-settings-btn').click();1");await evaluate(wait(500));
 assert.equal(await evaluate("document.getElementById('settings-sign-out-btn').checkVisibility()"),true,'Sign out stays visible');
 assert.equal(await evaluate("document.getElementById('settings-updates-card').checkVisibility()"),true,'Native app has a separate Updates section');
 assert.equal(await evaluate("document.getElementById('settings-update-btn').closest('.settings-card').id"),'settings-updates-card');
 await evaluate("document.querySelector('#update-net-seg [data-v=any]').click();1");
 assert.equal(await evaluate("localStorage.getItem('seu_updateNet')"),'any','Update connection control still saves');
 await evaluate("document.getElementById('settings-sign-out-btn').click();1");await evaluate(wait(300));
 const dlg="document.getElementById('sign-out-confirm').open";
 assert.equal(await evaluate(dlg),true,'asks first');
 assert.match(await evaluate("document.getElementById('sign-out-confirm').textContent"),/stay saved on your Google account/);
 await evaluate("document.getElementById('so-stay-btn').click();1");await evaluate(wait(300));
 assert.equal(await evaluate(dlg),false,'Stay signed in closes it');
 assert.equal(await evaluate("localStorage.getItem('__signedIn')"),'1','still signed in');
 // Fresh guest profile that never recorded Welcome (an older guest): after sign-out it must NOT be paid again.
 await evaluate("(()=>{const id=localStorage.getItem('mg_deviceId');window.__fakeDB.put('profiles/'+id,null);return 1})()");
 await evaluate("document.getElementById('settings-sign-out-btn').click();1");await evaluate(wait(300));
 await evaluate("document.getElementById('so-go-btn').click();1");await evaluate(wait(5000));
 assert.equal(await evaluate("localStorage.getItem('__signedIn')"),'0','signed out');
 assert.equal(await evaluate("document.getElementById('home-account-chip').classList.contains('signed')"),false,'back to guest');
 const g=await evaluate(guestProfile);
 const coins=g?.coins??0;
 assert.ok(g?.achClaimed?.['welcome-size-em-up'],'Welcome is marked as already paid');
 assert.equal(coins,controlCoins-100,'no second +100 Welcome coins');
 console.log('signed out ok, guest coins',coins);
}})).catch(e=>{console.error(e);process.exit(1)});
