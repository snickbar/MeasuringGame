// A level-up pop-up may only show on the Home screen: it waits through every game screen (including intro and end-of-run screens) and appears the next time the player lands on Home.
// Full actual app with an in-memory Firebase adapter. No live player writes.
const fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const dbStub=String.raw`
const root={profiles:{},rooms:{},'.info':{connected:true,serverTimeOffset:0}},watchers=[];
const copy=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
const seed=()=>({coins:5000,hostUnlocked:true,levelPaid:99,freePulls:1,stats:{rounds:24,gamesPlayed:8,gamesWon:3,roundWins:8,spotOns:4,perfects:2,bestStreak:3},seenObjects:{ant:true,door:true,nail:true,hammer:true},seenCombos:{'ant|door':true},worlds:{tiny:{l1:3,l2:3,l3:3,l4:3}},worldRecords:{tiny:{l1:{bestAccuracy:97,attempts:4}}},survival:{best:8,runs:3},history:[{u:'ant',g:'door',r:.8,rawR:.7,s:1,t:1},{u:'ant',g:'door',r:.9,rawR:.8,s:1,t:2},{u:'nail',g:'hammer',r:1,rawR:1,s:3,t:3}],modeStats:{quick:{games:8,wins:3,rounds:20,answered:20,accuracyTotal:1600},worlds:{attempts:4,rounds:20,answered:20,accuracyTotal:1800}},cosmetics:{owned:{homeScreens:{ants:true}},equipped:{homeScreen:'ants'}}});
const at=p=>p.split('/').filter(Boolean);
function read(p){let v=root;for(const k of at(p)){if(v==null)return null;v=v[k];}return copy(v);}
function put(p,v){const keys=at(p),last=keys.pop();let n=root;for(const k of keys)n=n[k]||(n[k]={});if(v==null)delete n[last];else n[last]=copy(v);}
function snap(v,key=null){return {key,val:()=>copy(v),exists:()=>v!=null,size:v?Object.keys(v).length:0,forEach:fn=>Object.entries(v||{}).forEach(([k,x])=>fn(snap(x,k)))};}
function notify(p){for(const w of [...watchers])if(w.p===p||w.p.startsWith(p+'/')||p.startsWith(w.p+'/'))queueMicrotask(()=>w.fn(snap(read(w.p))));}
export const getDatabase=()=>root,ref=(_,p='')=>({p,key:at(p).at(-1)});
export async function get(r){return snap(read(r.p));}
export async function set(r,v){const old=read(r.p);put(r.p,v);if(JSON.stringify(old)!==JSON.stringify(v))notify(r.p);}
export async function update(r,v){const old=JSON.stringify(read(r.p));for(const [k,x]of Object.entries(v))put(r.p+'/'+k,x);if(old!==JSON.stringify(read(r.p)))notify(r.p);}
export async function remove(r){put(r.p,null);notify(r.p);}
export const push=r=>ref(null,r.p+'/'+crypto.randomUUID());
export function onValue(r,fn){if(r.p.startsWith('profiles/')&&at(r.p).length===2&&!read(r.p))put(r.p,seed());const w={p:r.p,fn};watchers.push(w);queueMicrotask(()=>fn(snap(read(r.p))));return ()=>{const i=watchers.indexOf(w);if(i>=0)watchers.splice(i,1);};}
export const onChildAdded=()=>()=>{},serverTimestamp=()=>Date.now(),onDisconnect=()=>({cancel:async()=>{},set:async()=>{},update:async()=>{},remove:async()=>{}});
export async function runTransaction(r,fn){const previous=read(r.p),next=fn(previous);if(next===undefined)return {committed:false,snapshot:snap(previous)};put(r.p,next);if(JSON.stringify(previous)!==JSON.stringify(next))notify(r.p);return {committed:true,snapshot:snap(next)};}
export const query=r=>r,orderByChild=k=>k,limitToLast=n=>n,limitToFirst=n=>n,startAfter=n=>n;
window.__fakeDB={read,put};
`;
const authStub='export const initializeAuth=()=>({currentUser:null}),indexedDBLocalPersistence={},browserLocalPersistence={},inMemoryPersistence={},GoogleAuthProvider={credential:()=>({})},signInWithCredential=async()=>({user:{uid:"test"}}),onAuthStateChanged=(_,fn)=>{queueMicrotask(()=>fn(null));return ()=>{}},signOut=async()=>{};';

const injected=`window.__lu={blocked:()=>levelUpBlocked(),queue:g=>queueLevelUp(g),open:()=>levelUpOpen,
  setSolo(mode,phase){const o={phase};if(mode==='sv')sv=o;if(mode==='wl')wl=o;if(mode==='wb')wb=o;if(mode==='daily')daily=o;if(mode==='mo')mo=o;},
  clearSolo(){sv=null;wl=null;wb=null;daily=null;mo=null;}};`;
let fixture=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
fixture=fixture.replace('\n</script>\n</body>',injected+'\n</script>\n</body>');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname==='/test'){res.setHeader('Content-Type','text/html');res.end(fixture);return;}if(url.pathname.startsWith('/__fake/')){res.setHeader('Content-Type','text/javascript');res.end(url.pathname.endsWith('app.mjs')?'export const initializeApp=()=>({});':url.pathname.endsWith('db.mjs')?dbStub:authStub);return;}const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));try{res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
server.listen(0,'127.0.0.1',async()=>{
 const {chromium}=require('playwright');const b=await chromium.launch();const errs=[];
 const p=await b.newPage({viewport:{width:390,height:780}});p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://127.0.0.1:'+server.address().port+'/test');await p.waitForFunction('window.__lu',null,{timeout:20000});await p.waitForTimeout(1500);
 const fail=m=>{console.error('FAIL',m);process.exitCode=1;};
 const SCREEN={sv:'survival-screen',wl:'worlds-screen',wb:'wb-screen',daily:'daily-screen',mo:'monthly-screen'};
 // [mode, phase, should the pop-up wait?]: always, because none of these is the Home screen
 const cases=[['sv','question',1],['sv','reveal',1],['sv','result',1],['sv','intro',1],['sv','over',1],
  ['wl','question',1],['wl','reveal',1],['wl','result',1],['wl','list',1],['wl','done',1],
  ['wb','question',1],['wb','reveal',1],['wb','result',1],['wb','intro',1],['wb','over',1],
  ['daily','question',1],['daily','reveal',1],['daily','result',1],['daily','intro',1],['daily','complete',1],
  ['mo','question',1],['mo','reveal',1],['mo','hub',1],['mo','done',1]];
 for(const [mode,phase,wait] of cases){
  const got=await p.evaluate(([m,ph,id])=>{window.__lu.clearSolo();document.querySelectorAll('.screen.active').forEach(e=>e.classList.remove('active'));document.getElementById(id).classList.add('active');window.__lu.setSolo(m,ph);return window.__lu.blocked();},[mode,phase,SCREEN[mode]]);
  if(got!==!!wait)fail(`${mode} ${phase}: pop-up ${got?'waits':'would show'}, expected it to ${wait?'wait':'show'}`);
 }
 // Leaving the game to no particular screen is not enough: only Home frees the pop-up.
 const left=await p.evaluate(()=>{window.__lu.clearSolo();document.querySelectorAll('.screen.active').forEach(e=>e.classList.remove('active'));document.getElementById('survival-screen').classList.add('active');window.__lu.setSolo('sv','result');document.getElementById('survival-screen').classList.remove('active');return window.__lu.blocked();});
 if(!left)fail('with no screen shown the pop-up should still wait for Home');
 for(const id of ['career-screen','gacha-screen','achievements-screen','settings-screen']){const b=await p.evaluate(i=>{document.querySelectorAll('.screen.active').forEach(e=>e.classList.remove('active'));document.getElementById(i)?.classList.add('active');return window.__lu.blocked();},id);if(!b)fail(id+': the pop-up should wait for Home');}
 const home=await p.evaluate(()=>{window.__lu.clearSolo();document.querySelectorAll('.screen.active').forEach(e=>e.classList.remove('active'));document.getElementById('home-screen').classList.add('active');return window.__lu.blocked();});
 if(home)fail('on the Home screen the pop-up should be free to show');
 // End to end: queued during the between-rounds screen, it stays hidden, then appears after leaving.
 await p.evaluate(()=>{window.__lu.clearSolo();document.querySelectorAll('.screen.active').forEach(e=>e.classList.remove('active'));document.getElementById('survival-screen').classList.add('active');window.__lu.setSolo('sv','result');window.__lu.queue({from:22,to:22,coins:100,pulls:1});});
 await p.waitForTimeout(400);
 if(await p.evaluate(()=>window.__lu.open()))fail('the level-up pop-up opened during a Survival run');
 await p.waitForTimeout(1600);
 if(await p.evaluate(()=>window.__lu.open()))fail('the level-up pop-up opened on a Survival end screen before Home');
 await p.evaluate(()=>{document.getElementById('survival-screen').classList.remove('active');document.getElementById('home-screen').classList.add('active');});
 await p.waitForFunction('window.__lu.open()',null,{timeout:4000}).catch(()=>fail('the level-up pop-up never appeared on Home'));
 console.log(process.exitCode?'':'Level-up pop-up waits for every in-progress game screen and shows only once the player is on Home: '+cases.length+' phases checked.');
 if(errs.length)fail('page errors '+errs.join('; '));
 await b.close();server.close();});
