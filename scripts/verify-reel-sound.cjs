// A level-up pop-up must wait while a game is in progress, including the screen between rounds, and show once the player has left.
// The question reels have sound: a rolling tick while the pictures spin and a clink as each reel lands; a redraw of the same question stays silent.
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

const injected=`window.__rs={start(q,h,sel,bt,pair){return startQuestionReel(q,h,sel,bt,pair)},stop(){stopQuestionReels()},objs:()=>[...OBJECT_BY_ID.values()].filter(o=>o.image).slice(0,2).map(o=>({id:o.id,image:o.image,name:o.name,plural:o.plural})),snd:()=>(animAudioInit(),!!animAudio),ready:()=>!!animAudio&&Object.keys(animAudio.bufs).length,
  party(){const o=[...OBJECT_BY_ID.values()].filter(x=>x.image).slice(0,2);currentPlayers.p1={name:'Me',avatar:'cat',score:0};currentPlayerId='p1';const d={phase:'question',round:1,settings:{mode:'party'},players:{p1:{name:'Me'}},currentQuestion:{prompt:'How many '+(o[0].plural||o[0].name)+' long is '+o[1].name+'?',unitId:o[0].id,targetId:o[1].id,answer:10}};roomState=d;applyPhase(d);},
  stale(){questionPromptTextEl.dataset.txt='';setTimeout(()=>window.__rs.party(),40);document.getElementById('lobby-screen').classList.add('active');}};`;
let fixture=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
fixture=fixture.replace('\n</script>\n</body>',injected+'\n</script>\n</body>');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname==='/test'){res.setHeader('Content-Type','text/html');res.end(fixture);return;}if(url.pathname.startsWith('/__fake/')){res.setHeader('Content-Type','text/javascript');res.end(url.pathname.endsWith('app.mjs')?'export const initializeApp=()=>({});':url.pathname.endsWith('db.mjs')?dbStub:authStub);return;}const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));try{res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
server.listen(0,'127.0.0.1',async()=>{
 const {chromium}=require('playwright');const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const errs=[];
 const p=await b.newPage({viewport:{width:390,height:780}});p.on('pageerror',e=>errs.push(String(e)));
 await p.addInitScript(()=>{window.__rec=[];const AC=window.AudioContext;const oc=AC.prototype.createBufferSource;
  AC.prototype.createBufferSource=function(){const s=oc.call(this);const o=s.start.bind(s),st=s.stop.bind(s);const rec={t:this.currentTime,loop:false,dur:0,starts:[],stops:[]};window.__rec.push(rec);
   s.start=(t)=>{rec.dur=s.buffer?+s.buffer.duration.toFixed(3):0;rec.loop=s.loop;rec.starts.push(t);return o(t)};s.stop=(t)=>{rec.stops.push(t);return st(t)};return s;};});
 await p.goto('http://127.0.0.1:'+server.address().port+'/test');await p.waitForFunction('window.__rs',null,{timeout:20000});await p.waitForTimeout(1500);
 await p.evaluate(()=>{try{localStorage.setItem('mg_sound','on')}catch(e){}});
 const r=await p.evaluate(async()=>{
  window.__rs.snd();await new Promise(r=>setTimeout(r,2000));const objs=window.__rs.objs();
  const host=document.createElement('div');host.id='reel-test';host.style.cssText='position:fixed;left:0;top:0;width:360px;z-index:99999';
  host.innerHTML=objs.map(o=>`<div class="qp" style="display:inline-block"><img src="${o.image}" style="width:120px;height:120px"></div>`).join('');document.body.appendChild(host);
  await new Promise(r=>setTimeout(r,600));
  const q={prompt:'Which is bigger, '+objs[0].name+' or '+objs[1].name+'?'};
  window.__rec.length=0;
  window.__rs.start(q,host,'.qp',false,objs);
  await new Promise(r=>setTimeout(r,300));
  const first=window.__rec.map(x=>({loop:x.loop,dur:x.dur,starts:x.starts.map(v=>+v.toFixed(2)),stops:x.stops.map(v=>+v.toFixed(2)),now:x.t}));
  const n1=window.__rec.length;
  window.__rs.start(q,host,'.qp',false,objs);   // same question redrawn: must stay silent
  await new Promise(r=>setTimeout(r,200));
  const n2=window.__rec.length;
  window.__rs.stop();
  await new Promise(r=>setTimeout(r,300));
  const stopped=window.__rec.slice(0,4).filter(x=>x.loop).every(x=>x.stops.length>=2);
  return {first,n1,n2,stopped};
 });
 // Classic Party starts its reels while the game screen is still switching in, and the audio lifecycle cancels every sound when the screen changes.
 // The sounds must come back on their own.
 await p.evaluate(()=>window.__rs.stop());await p.waitForTimeout(300);
 const party=await p.evaluate(async()=>{window.__rec.length=0;window.__rs.party();await new Promise(r=>setTimeout(r,1500));
  return window.__rec.map(x=>({loop:x.loop,stops:x.stops}));});
 // The host's first question is drawn from the countdown's timer, set on an earlier screen. With the real database the draw happens inside that
 // timer's callback, where the audio lifecycle says "not now" because the screen changed since. The sounds must still come, a moment later.
 const p4=await b.newPage({viewport:{width:390,height:780}});
 await p4.addInitScript(()=>{window.__rec=[];const AC=window.AudioContext;const oc=AC.prototype.createBufferSource;
  AC.prototype.createBufferSource=function(){const s=oc.call(this);const o=s.start.bind(s),st=s.stop.bind(s);const rec={loop:false,stops:[]};window.__rec.push(rec);s.start=(t)=>{rec.loop=s.loop;return o(t)};s.stop=(t)=>{rec.stops.push(t);return st(t)};return s;};});
 await p4.goto('http://127.0.0.1:'+server.address().port+'/test');await p4.waitForFunction('window.__rs',null,{timeout:20000});await p4.waitForTimeout(1500);
 await p4.mouse.click(200,400);await p4.waitForTimeout(2500);
 const stale=await p4.evaluate(async()=>{window.__rec.length=0;window.__rs.stale();await new Promise(r=>setTimeout(r,2500));
  return window.__rec.filter(x=>x.loop&&x.stops.length>=1).length;});
 // A fresh session: nothing has started the animation audio yet. The first tap must warm it, and a question that starts before the files have
 // loaded must still get its sound.
 const p2=await b.newPage({viewport:{width:390,height:780}});
 await p2.addInitScript(()=>{window.__rec=[];const AC=window.AudioContext;const oc=AC.prototype.createBufferSource;
  AC.prototype.createBufferSource=function(){const s=oc.call(this);const o=s.start.bind(s),st=s.stop.bind(s);const rec={loop:false,stops:[]};window.__rec.push(rec);s.start=(t)=>{rec.loop=s.loop;return o(t)};s.stop=(t)=>{rec.stops.push(t);return st(t)};return s;};});
 await p2.goto('http://127.0.0.1:'+server.address().port+'/test');await p2.waitForFunction('window.__rs',null,{timeout:20000});await p2.waitForTimeout(1500);
 const before=await p2.evaluate(()=>window.__rs.ready());
 await p2.mouse.click(200,400);await p2.waitForTimeout(2500);
 const warmed=await p2.evaluate(()=>window.__rs.ready());
 const p3=await b.newPage({viewport:{width:390,height:780}});
 await p3.addInitScript(()=>{window.__rec=[];const AC=window.AudioContext;const oc=AC.prototype.createBufferSource;
  AC.prototype.createBufferSource=function(){const s=oc.call(this);const o=s.start.bind(s),st=s.stop.bind(s);const rec={loop:false,stops:[]};window.__rec.push(rec);s.start=(t)=>{rec.loop=s.loop;return o(t)};s.stop=(t)=>{rec.stops.push(t);return st(t)};return s;};});
 await p3.goto('http://127.0.0.1:'+server.address().port+'/test');await p3.waitForFunction('window.__rs',null,{timeout:20000});await p3.waitForTimeout(1500);
 const cold=await p3.evaluate(async()=>{window.__rs.party();await new Promise(r=>setTimeout(r,2500));return window.__rec.filter(x=>x.loop&&x.stops.every(t=>t>0)).length;});
 const fail=m=>{console.error('FAIL',m);process.exitCode=1;};
 const rolls=r.first.filter(x=>x.loop),clinks=r.first.filter(x=>!x.loop);
 if(rolls.length!==2)fail('expected two rolling sounds (one per reel), got '+rolls.length);
 if(clinks.length!==2)fail('expected two clinks (one per reel), got '+clinks.length);
 rolls.forEach((x,i)=>{if(Math.abs(x.dur-0.07)>0.005)fail('the roll must be one 70 ms tick per picture, got '+x.dur+' s');});
 if(rolls.length===2&&clinks.length===2){
  rolls.forEach((x,i)=>{const land=x.stops[0]-0.55;if(!(clinks[i].starts[0]>land&&clinks[i].starts[0]<land+0.4))fail('clink '+i+' is not right after its reel lands ('+clinks[i].starts[0]+' vs landing '+land+')');});
  if(!(rolls[1].stops[0]>rolls[0].stops[0]))fail('the second reel must stop after the first');
 }
 if(r.n2!==r.n1)fail('redrawing the same question started more sounds ('+(r.n2-r.n1)+')');
 if(!r.stopped)fail('stopping the reels must silence the rolling');
 const live=party.filter(x=>x.stops.every(t=>t>0));
 if(live.filter(x=>x.loop).length<2)fail('Classic Party: the rolling sound did not survive the screen change ('+live.filter(x=>x.loop).length+' live)');
 if(live.filter(x=>!x.loop).length<2)fail('Classic Party: the landing clinks did not survive the screen change');
 if(stale<2)fail('the first question drawn from a timer set on an earlier screen got no rolling sound ('+stale+' of 2 reels)');
 // The "go" chime at the start of the first round plays inside the host's countdown deadline; it must use the plain timer (a wrapped one is silenced once the screen changed).
 if(!/function scheduleHostDeadline\([^)]*\) \{[^{}]*?return window\.setTimeout\(/.test(source))fail('scheduleHostDeadline must use window.setTimeout so the round-start chime is not silenced by the lobby-to-game screen change');
 if(before)fail('the test expects audio not to be started before the first tap');
 if(!warmed)fail('the first tap must start the animation audio and load its files');
 if(cold<1)fail('a question that starts before the sound files have loaded got no rolling sound');
 if(errs.length)fail('page errors '+errs.join('; '));
 if(!process.exitCode)console.log('Question reels: rolling tick per reel, clink on each landing, silent on redraw, silenced on stop, and still heard when drawn from a stale timer.');
 await b.close();server.close();});
