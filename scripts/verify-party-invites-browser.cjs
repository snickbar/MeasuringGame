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
const injected=String.raw`
window.__polish={
 inviteLobby:async(mode,unlocked=true,guest=false)=>{await window.__polish.lobby();roomState.settings={...roomState.settings,mode,solo:mode==='solo',...(mode==='hlsurvival'?{mode:'teamworlds',variant:'hl'}:{})};myProfile.hostUnlocked=unlocked;isHost=!guest;applyLobbyMode(roomState);renderHostUnlockUi();},
 recentGameList:async rooms=>{
  currentName='Player';
  const players={me:{name:currentName,avatar:'av07',isHost:true,connected:false,frameIndex:1}};
  for(const {code,phase,settings} of rooms){
   const room={phase,settings,players,round:phase==='waiting'?0:7};
   if(phase==='hs')room.hs={...HS.hsNewGame(['me']),round:7,waitHost:true};
   if(code.startsWith('0'))localRooms.create(code,room);
   else await set(ref(db,'rooms/'+code),room);
  }
  localStorage.setItem('mg_recentRooms',JSON.stringify(rooms.map(({code})=>({code,playerId:'me',joinedAt:Date.now()}))));
  showJoinScreen();
 },
 reactionBluff:()=>{ALL_SCREEN_ELS.forEach(el=>el.classList.remove('active'));bluffScreenEl.classList.add('active');roomState.phase='bluff';roomState.bluff={stage:'vote'};document.getElementById('bluff-content').innerHTML='<div style="position:fixed;top:200px;left:20px;width:70px;height:200px"><div style="width:70px;height:100px;margin-top:50px" data-bluff-player="friend" data-bluff-side="l">Friend</div></div>';renderReactionBubble({playerId:'friend',name:'Friend',emoji:Object.keys(REACTIONS)[0]});return document.querySelector('.rx-stage')?.getBoundingClientRect().toJSON();},
 owner:()=>deviceId,profile:()=>myProfile,flush:()=>careerLedger.flush(),stats:()=>{statsMode='all';showCareerTab('stats');},objects:()=>showCareerTab('objects'),
 world:()=>{openWorlds();wl.wi=0;wl.phase='world';renderWorlds();},startWorld:()=>{openWorlds();wl.wi=0;worldStartLevel(1);},
 answerWorld:()=>{wl.input=String(wl.questions[wl.guesses.length].answer*.85);renderWorlds();document.getElementById('wl-submit').click();},
 abandonWorld:()=>document.getElementById('worlds-close-btn').click(),survival:()=>openSurvival(),
 lobby:async(final=false,solo=false)=>{
  currentRoomCode='TEST';currentPlayerId='me';isHost=true;currentName='Player';finalRendered=false;
  roomState={phase:final?'final':'waiting',gameId:'polish-game',round:3,settings:{solo:false,timerSeconds:30,totalRounds:3,itemSelectionMode:'anything',autoAdvanceEnabled:false},players:{me:{name:'Player',avatar:'av07',isHost:true,score:10,roundsCounted:3,accuracySum:270,joinedAt:1},friend:{name:'Friend',avatar:'av19',score:10,roundsCounted:3,accuracySum:240,joinedAt:2}},currentQuestion:{unitId:'ant',targetId:'door',answer:400,prompt:'Test'},lastRoundPoints:{me:3,friend:0}};
  if(solo){roomState.settings.solo=true;roomState.players={me:roomState.players.me,...Object.fromEntries(['av19','av06','av20'].map((avatar,i)=>['bot'+i,{name:'Bot '+(i+1),avatar,isBot:true,botDifficulty:'medium',joinedAt:i+2}]))};}else roomState.players.third={name:'Third player',avatar:'av06',joinedAt:3,score:0};
  currentPlayers=roomState.players;await set(ref(db,'rooms/TEST'),roomState);ALL_SCREEN_ELS.forEach(el=>el.classList.remove('active'));hudEl.classList.remove('active');
  if(final){finalScreenEl.classList.add('active');renderFinal();}else{lobbyScreenEl.classList.add('active');hostStartBtn.style.display='flex';window.scrollTo(0,0);document.getElementById('install-banner').classList.remove('active');roomCodeDisplay.textContent='TEST';renderHostUnlockUi();applyLobbyMode(roomState);renderPlayerList();}
 },
 quickLobby:()=>window.__polish.lobby(false,true),
 refreshLobby:async()=>{roomState=(await get(ref(db,'rooms/TEST'))).val();currentPlayers=roomState.players;applyLobbyMode(roomState);renderPlayerList();},
 collect:()=>gameRewards.open(),settings:()=>openOverlay(settingsScreen),join:()=>{ALL_SCREEN_ELS.forEach(el=>el.classList.remove('active'));showJoinScreen();}
 ,worldList:()=>{openWorlds();wl.phase='list';renderWorlds();},
 unlockDemo:()=>uiDelight.unlock({name:'Garden home screen',image:'home-bg.jpg',wide:true,equip:async()=>{window.__unlockEquipped=(window.__unlockEquipped||0)+1;}})
};
`;
let checks=String.raw`
<pre id="polish-result" hidden></pre><script type="module">
const wait=ms=>new Promise(r=>setTimeout(r,ms)),assert=(v,m)=>{if(!v)throw Error(m)};
try{
 for(let n=0;n<300&&!window.__polish?.profile()?.stats?.gamesPlayed;n++)await wait(20);const api=window.__polish,$=id=>document.getElementById(id);
 const original=window.qrcode;window.qrcode=(...args)=>{const qr=original(...args),add=qr.addData;qr.addData=value=>{window.__invite=value;add(value);};return qr;};
 for(const mode of ['classic','teamvteam','teamworlds','hlsurvival','highstakes','bluff'])for(const [unlocked,guest]of [[true,false],[false,false],[false,true]]){
  await api.inviteLobby(mode,unlocked,guest);await wait(80);const button=$('share-room-btn'),box=button.getBoundingClientRect();
  assert(box.width>0&&getComputedStyle(button).display!=='none','Show QR visible '+mode+' '+unlocked+' '+guest);assert(!$('room-code-display').classList.contains('code-locked'),'Valid party invite not blurred');
  assert(document.documentElement.scrollWidth<=innerWidth+1,'Invite row fits phone');const code=$('room-code-display');code.textContent='MWMW';assert(parseFloat(getComputedStyle(code).fontSize)>=26,'Large readable lobby code');assert(code.scrollWidth<=code.clientWidth+1,'Wide room letters fit without clipping');assert($('lobby-title-room').textContent.includes('Room code'),'Explicit room code label');code.textContent='TEST';button.click();const modal=$('party-room-qr');assert(modal?.open,'Modal opens '+mode);assert(modal.querySelector('svg'),'Local QR artwork');assert(modal.textContent.includes('TEST'),'Correct room code');assert(window.__invite==='https://size-em-up.web.app/?join=TEST','Phone-accessible invite, not computer localhost');
  assert(modal.getBoundingClientRect().width<=innerWidth,'QR popup fits');modal.querySelector('.qr-close').click();await wait(150);assert(!$('party-room-qr'),'Close removes popup');
 }
 await api.inviteLobby('bluff');$('share-room-btn').click();$('lobby-screen').classList.remove('active');await wait(50);assert(!$('party-room-qr'),'Starting or leaving closes QR');
 await api.inviteLobby('solo');assert(!$('share-room-btn').getClientRects().length,'Solo has no room invite');
 const reaction=api.reactionBluff();assert(reaction&&reaction.left>30&&reaction.top>150&&reaction.bottom<innerHeight,'Reaction emerges inward from visible player card');
 const recent=[
  {code:'HSTK',phase:'hs',settings:{mode:'highstakes'},label:'High Stakes',kind:'highstakes'},
  {code:'HLOB',phase:'waiting',settings:{mode:'highstakes'},label:'High Stakes',kind:'highstakes'},
  {code:'CLAS',phase:'waiting',settings:{mode:'classic'},label:'Classic Party',kind:'classic'},
  {code:'OLDC',phase:'waiting',settings:{},label:'Classic Party',kind:'classic'},
  {code:'TEAM',phase:'waiting',settings:{mode:'teamvteam'},label:'Team vs Team',kind:'tvt'},
  {code:'WRLD',phase:'waiting',settings:{mode:'teamworlds',worldId:'tiny'},label:'Team Worlds: Tiny Things',kind:'worlds'},
  {code:'HIGH',phase:'waiting',settings:{mode:'teamworlds',variant:'hl'},label:'High/Low Survival',kind:'hl'},
  {code:'BLUF',phase:'waiting',settings:{mode:'bluff'},label:'Bluff the Room',kind:'bluff'},
  {code:'0QIK',phase:'waiting',settings:{solo:true},label:'Quick Game',kind:'quick'}
 ];
 await api.recentGameList(recent);
 for(let n=0;n<100&&$('recent-rooms-list').querySelectorAll('.rr-code').length<recent.length;n++)await wait(20);
 const cards=[...$('recent-rooms-list').querySelectorAll('.recent-room-row')];
 for(const {code,label,kind} of recent){
  const card=cards.find(row=>row.querySelector('.rr-code')?.textContent===code);
  assert(card?.getClientRects().length && card.dataset.kind===kind && card.querySelector('.rr-kind').textContent===label,'Recent game label '+code+' should be '+label);
 }
 cards[0].querySelector('.rr-btns button').click();
 for(let n=0;n<100&&!$('hs-screen').classList.contains('active');n++)await wait(20);
 assert($('hs-screen').classList.contains('active'),'High Stakes rejoin opens High Stakes');
 $('polish-result').textContent=JSON.stringify({pass:true,width:innerWidth,checks:'Party invites, inward Bluff reactions, all My games labels, and High Stakes rejoin'});
}catch(e){document.getElementById('polish-result').textContent=JSON.stringify({pass:false,error:String(e),stack:e.stack});}
</script>`;
let fixture=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
fixture=fixture.replace('\n</script>\n</body>',injected+'\n</script>'+checks+'\n</body>');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname==='/test'){res.setHeader('Content-Type','text/html');res.end(fixture);return;}if(url.pathname.startsWith('/__fake/')){res.setHeader('Content-Type','text/javascript');res.end(url.pathname.endsWith('app.mjs')?'export const initializeApp=()=>({});':url.pathname.endsWith('db.mjs')?dbStub:authStub);return;}const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}try{res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
server.listen(0,'127.0.0.1',()=>{const child=spawn(require('./chrome-path.cjs').path,[...require('./chrome-path.cjs').args,'--headless=new','--autoplay-policy=no-user-gesture-required','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+path.join(os.tmpdir(),'polish-tests-'+process.pid),'about:blank'],{windowsHide:true});let stderr='',started=false,socket;const timer=setTimeout(()=>{child.kill();server.close();process.exitCode=1;},90000);
 child.stderr.on('data',async chunk=>{stderr+=chunk;const match=stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(started||!match)return;started=true;
 try{socket=new WebSocket(match[1]);await new Promise((yes,no)=>{socket.onopen=yes;socket.onerror=no;});let serial=0;const pending=new Map(),errors=[];
 socket.onmessage=e=>{const r=JSON.parse(e.data);if(r.id){const p=pending.get(r.id);if(p){pending.delete(r.id);r.error?p.no(Error(r.error.message)):p.yes(r.result);}}else if(r.method==='Runtime.exceptionThrown')errors.push(r.params.exceptionDetails.exception?.description||r.params.exceptionDetails.text);};
 const call=(method,params={},sessionId)=>new Promise((yes,no)=>{const id=++serial;pending.set(id,{yes,no});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});fs.mkdirSync(path.join(root,'output','party-invite-tests'),{recursive:true});
 for(const width of [320,390,430]){const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});await call('Runtime.enable',{},sessionId);await call('Emulation.setDeviceMetricsOverride',{width,height:width===320?650:800,deviceScaleFactor:1,mobile:true},sessionId);await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/test'},sessionId);let result;
 for(let n=0;n<800;n++){const r=await call('Runtime.evaluate',{expression:'document.getElementById("polish-result")?.textContent',returnByValue:true},sessionId);if(r.result?.value){result=JSON.parse(r.result.value);break;}await new Promise(r=>setTimeout(r,20));}console.log(result||{error:'No result',exceptions:errors});if(!result?.pass)throw Error(result?.stack||errors.join('\n')||'No browser result');
 for(const page of (process.env.UI_DELIGHT_ONLY==='1'?['worldList','settings','lobby','quickLobby','unlockDemo']:['lobby'])){await call('Runtime.evaluate',{expression:page==='lobby'?'window.__polish.lobby()':'window.__polish.'+page+'()',awaitPromise:true},sessionId);await new Promise(r=>setTimeout(r,350));const shot=await call('Page.captureScreenshot',{format:'png'},sessionId);fs.writeFileSync(path.join(root,'output','party-invite-tests',page+'-'+width+'.png'),Buffer.from(shot.data,'base64'));}
 if(errors.length)throw Error(errors.join('\n'));await call('Target.closeTarget',{targetId});}
 }catch(e){console.error(e);process.exitCode=1;}finally{clearTimeout(timer);socket?.close();child.kill();server.close();}});
});
