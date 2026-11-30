// Airplane mode: the real app opens with no connection (database offline, navigator.onLine false), a solo Quick Game plays from the first question to
// the final screen, the coins are kept on the phone, and when the connection comes back they are merged into the server profile once.
// Firebase is faked the way the real SDK behaves offline: reads fail, writes never finish, nothing is pushed to listeners.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const existing=fs.readFileSync(path.join(root,'scripts/verify-game-polish-browser.cjs'),'utf8');
const sandbox={};vm.runInNewContext(existing.slice(existing.indexOf('const dbStub='),existing.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',sandbox);
const {authStub}=sandbox.parts;
const swap=(text,from,to)=>{assert(text.includes(from),'stub still has: '+from.slice(0,50));return text.replace(from,to)};
let dbStub=sandbox.parts.dbStub;
dbStub=swap(dbStub,"'.info':{connected:true,","'.info':{connected:globalThis.__net?.online!==false,");
dbStub=swap(dbStub,"export async function get(r){","export async function get(r){if(globalThis.__net?.online===false)throw Error('Client is offline');");
for(const fn of ['set','update','remove','runTransaction'])dbStub=swap(dbStub,`export async function ${fn}(r`,`export async function ${fn}(r`).replace(new RegExp(`(export async function ${fn}\\(r[^)]*\\)\\{)`),`$1if(globalThis.__net?.online===false)return new Promise(()=>{});`);
// Offline, listeners get nothing (except the connection flag); on reconnect every listener hears the server again.
dbStub=swap(dbStub,"export function onValue(r,fn){","export function onValue(r,fn){if(globalThis.__net?.online===false&&r.p!=='.info/connected'){const w={p:r.p,fn};watchers.push(w);return ()=>{const i=watchers.indexOf(w);if(i>=0)watchers.splice(i,1)}}");
dbStub=swap(dbStub,"window.__fakeDB={read,put};",`window.__fakeDB={read,put,watchers,seed};
globalThis.__setNet=on=>{globalThis.__net={online:on};try{Object.defineProperty(navigator,'onLine',{get:()=>on,configurable:true})}catch(e){}
 put('.info/connected',on);notify('.info/connected');window.dispatchEvent(new Event(on?'online':'offline'));
 if(on)for(const w of [...watchers])if(w.p.startsWith('profiles/')&&!read(w.p))put(w.p,seed());if(on)for(const w of [...watchers])if(w.p!=='.info/connected')queueMicrotask(()=>w.fn(snap(read(w.p))))};`);
// Launch offline when the previous page visit asked for it (the first visit is online, so the phone has a saved profile to open with).
const boot="<head><script>try{if(localStorage.getItem('__testOffline')==='1'){globalThis.__net={online:false};Object.defineProperty(navigator,'onLine',{get:()=>false,configurable:true})}}catch(e){}</script>";
const html=source.replace('<head>',boot).replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const home="new Promise(r=>{const t=()=>document.getElementById('home-screen')?.classList.contains('active')?r(true):setTimeout(t,50);t()})";
const startQuick=String.raw`(async()=>{
 const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(const id of ['menu-tour','mode-tutorial']){const d=$(id);if(d&&d.open)d.close();}
 await wait(500);$('home-solo-btn').click();await wait(900);$('sh-quick').click();await wait(900);$('create-room-btn').click();await wait(2500);
 const n=$('name-input');if(n&&$('name-avatar-screen').classList.contains('active')){n.value='Tester';n.dispatchEvent(new Event('input',{bubbles:true}));$('name-avatar-random')?.click();}
 await wait(500);$('join-lobby-btn')?.click();await wait(2500);$('host-start-btn').click();
 for(let i=0;i<80;i++){await wait(400);if($('hud').classList.contains('active')&&/^\d+$/.test($('hud-timer')?.textContent||''))return true;}
 return false;
})()`;
// Answers each question and moves on until the final screen shows. Returns what it saw.
const playGame=String.raw`(async()=>{
 const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms)),vis=el=>el&&el.offsetParent!==null&&!el.disabled;
 const log=[];let answered=0;
 for(let i=0;i<1200;i++){
  await wait(300);
  if($('final-screen').classList.contains('active'))return JSON.stringify({done:true,answered,log});
  const lock=$('submit-guess-btn');
  if(vis(lock)&&$('hud').classList.contains('active')&&!lock.dataset.__done){
   const key=document.querySelector('#numpad .num-btn[data-val="5"]');
   if(vis(key)){key.click();key.click();await wait(100);lock.click();answered++;log.push('answered '+answered);await wait(1200);continue}
  }
  for(const id of ['party-animation-skip','reveal-all-btn','next-round-btn','show-summary-btn','reveal-next-btn','final-home-btn']){const b=$(id);if(vis(b)){log.push('click '+id);b.click();await wait(600);break}}
 }
 const buttons=[...document.querySelectorAll('button')].filter(b=>vis(b)).map(b=>b.id||b.textContent.trim().slice(0,20)).slice(0,25);
 return JSON.stringify({done:false,answered,log:log.slice(-12),screens:[...document.querySelectorAll('.screen.active')].map(e=>e.id),hud:$('hud').classList.contains('active'),timer:$('hud-timer')?.textContent,buttons,status:$('guess-status')?.textContent});
})()`;
let visit=0;
runFixture({html,widths:[390,390],height:844,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},out:'output/offline-quick',limitMs:560000,check:async({evaluate,screenshot})=>{
 visit++;
 await evaluate(home);await evaluate('new Promise(r=>setTimeout(r,1500))');
 if(visit===1){
  // Online visit: the phone saves the profile it will open with later.
  await evaluate("localStorage.setItem('__testOffline','1');1");
  const cached=await evaluate("JSON.stringify(Object.keys(localStorage).filter(k=>/profile/i.test(k)))");
  console.log({firstVisitSaved:cached});
  return;
 }
 assert.equal(await evaluate("navigator.onLine"),false,'the second visit starts in airplane mode');
 const coins0=await evaluate("window.__fakeDB.read('profiles/'+localStorage.getItem('mg_deviceId')+'/coins')");
 assert.equal(await evaluate(startQuick),true,'A solo Quick game reaches its first question offline');
 const played=JSON.parse(await evaluate(playGame));
 assert(played.done,'the game reaches the final screen offline: '+JSON.stringify(played));
 // Collect the game's coins the way a player does: skip the celebration, then continue through the coin screen.
 const collect=String.raw`(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),shown=el=>!!el&&el.getClientRects().length>0,vis=el=>shown(el)&&!el.disabled;const seen=[];let opened=false;
  for(let i=0;i<60;i++){
   await wait(500);
   const skip=[...document.querySelectorAll('button')].find(b=>vis(b)&&/skip celebration/i.test(b.textContent));
   const cont=[...document.querySelectorAll('button')].find(b=>vis(b)&&/^continue$/i.test(b.textContent.trim()));
   seen.push(cont?'continue':[...document.querySelectorAll('button')].filter(vis).map(b=>b.id||b.textContent.trim().slice(0,14)).slice(-5).join('|'));
   if(skip){skip.click();continue}
   if(!cont&&!opened&&i>4){opened=true;document.getElementById('toolbar-home-btn').click();continue}
   if(cont){setTimeout(()=>cont.click(),50);return JSON.stringify({done:true,seen:seen.slice(-4)})}
  }
  return JSON.stringify({done:false,seen:seen.slice(-8)});
 })()`;
 const got=JSON.parse(await evaluate(collect));
 assert(got.done,'the coin screen can be collected offline: '+JSON.stringify(got));
 // Collecting may take the player home (the page can even reload); wait until the app is back, still offline.
 await wait(3000);
 for(let n=0;n<40;n++){try{if(await evaluate("document.getElementById('home-screen')?.classList.contains('active')&&document.readyState==='complete'"))break}catch(e){}await wait(500)}
 await wait(1500);
 assert.equal(await evaluate('navigator.onLine'),false,'still in airplane mode after collecting');
 const read=async(js)=>JSON.parse(await evaluate('JSON.stringify('+js+')'));
 const sync=()=>read("(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('mg_profileSync_'));const s=JSON.parse(localStorage.getItem(k));return{dirty:!!s.dirty,token:s.token,base:s.base&&s.base.coins,local:s.local&&s.local.coins}})()");
 const id=await evaluate("localStorage.getItem('mg_deviceId')");
 const serverCoins=()=>evaluate("window.__fakeDB.read('profiles/"+id+"/coins')");
 const pending=await sync();
 assert(pending.dirty,'the coins earned offline are waiting to be sent: '+JSON.stringify(pending));
 assert(pending.local>pending.base,'the phone kept more coins than it last synced: '+JSON.stringify(pending));
 // The server still holds what this phone last synced (the fake server forgets everything when the page reloads, so put it back).
 await evaluate("(()=>{const d=window.__fakeDB,k=Object.keys(localStorage).find(k=>k.startsWith('mg_profileSync_'));d.put('profiles/"+id+"',JSON.parse(localStorage.getItem(k)).base);1})()");
 const serverBefore=await serverCoins();
 assert.equal(serverBefore,pending.base,'nothing reached the server while offline');
 assert.equal(await evaluate("document.querySelector('#toolbar-coin-balance').textContent"),String(pending.local),'the toolbar shows the offline balance');
 // Back online: the earnings are added to the server balance once.
 await evaluate("globalThis.__setNet(true);1");
 let merged=await serverCoins();for(let n=0;n<40&&merged===serverBefore;n++){await wait(500);merged=await serverCoins()}
 assert.equal(merged,serverBefore+(pending.local-pending.base),'the offline earnings are added to the server balance: server '+merged);
 await wait(4000);
 assert.equal(await serverCoins(),merged,'a later sync does not add them again');
 const done=await sync();assert(!done.dirty,'nothing is left waiting after the merge: '+JSON.stringify(done));
 console.log({pass:true,answered:played.answered,offlineEarned:pending.local-pending.base,serverAfter:merged});
}}).catch(e=>{console.error(e);process.exitCode=1});
