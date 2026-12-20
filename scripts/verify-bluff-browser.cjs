// Full actual app with an in-memory Firebase adapter. No live player writes.
const fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const dbStub=String.raw`
const root={profiles:{},rooms:{},'.info':{connected:true,serverTimeOffset:0}},watchers=[];
const copy=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
function dbShape(v){if(v==null)return null;if(typeof v!=='object')return v;if(Array.isArray(v))return v.map(dbShape);const entries=Object.keys(v).sort().map(k=>[k,dbShape(v[k])]).filter(([,x])=>x!==null);return entries.length?Object.fromEntries(entries):null;}
const seed=()=>({coins:5000,hostUnlocked:true,levelPaid:99,freePulls:1,stats:{rounds:24,gamesPlayed:8,gamesWon:3,roundWins:8,spotOns:4,perfects:2,bestStreak:3},seenObjects:{ant:true,door:true,nail:true,hammer:true},seenCombos:{'ant|door':true},worlds:{tiny:{l1:3,l2:3,l3:3,l4:3}},worldRecords:{tiny:{l1:{bestAccuracy:97,attempts:4}}},survival:{best:8,runs:3},history:[{u:'ant',g:'door',r:.8,rawR:.7,s:1,t:1},{u:'ant',g:'door',r:.9,rawR:.8,s:1,t:2},{u:'nail',g:'hammer',r:1,rawR:1,s:3,t:3}],modeStats:{quick:{games:8,wins:3,rounds:20,answered:20,accuracyTotal:1600},worlds:{attempts:4,rounds:20,answered:20,accuracyTotal:1800}},cosmetics:{owned:{homeScreens:{ants:true}},equipped:{homeScreen:'ants'}}});
const at=p=>p.split('/').filter(Boolean);
function read(p){let v=root;for(const k of at(p)){if(v==null)return null;v=v[k];}return copy(v);}
function put(p,v){if(p.startsWith('rooms/'))v=dbShape(v);const keys=at(p),last=keys.pop();let n=root;for(const k of keys)n=n[k]||(n[k]={});if(v==null)delete n[last];else n[last]=copy(v);}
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
 bluffPreviewMaker:async()=>{await window.__polish.bluffStart();await new Promise(r=>setTimeout(r,100));window.__polish.bluffInspect();},
 bluffPreviewDense:async()=>{await window.__polish.bluffStart(10);await window.__polish.bluffPreviewVote();},
 bluffPreviewVote:async()=>{const state=roomState.bluff;await window.__polish.bluffDo(state.maker,'claim',state.options.findIndex(o=>o.kind==='high'));await new Promise(r=>setTimeout(r,100));const old=currentPlayerId;currentPlayerId=state.order.find(id=>id!==state.maker);bluffUI.refresh();currentPlayerId=old;},
 bluffPreviewAnimation:async()=>{const s=roomState.bluff;await update(ref(db,'rooms/BLUF/bluff'),{stage:'animation',startedAt:nowMs(),endsAt:nowMs()+30000});},
 bluffPreviewSummary:async(kind='low')=>{const s=roomState.bluff,voters=s.order.filter(id=>id!=='b'),claim=s.options.find(o=>o.kind===kind),votes=Object.fromEntries(voters.map((id,i)=>[id,i===0?kind:['low','correct','high'].find(k=>k!==kind)]));await set(ref(db,'rooms/BLUF/bluff'),(await import('/anim/bluff.mjs')).revealBluff({...s,stage:'animation',maker:'b',claim,votes},nowMs()));},
 bluffPreviewRankings:()=>update(ref(db,'rooms/BLUF/bluff'),{showStand:true}),
 bluffPreviewFinal:()=>update(ref(db,'rooms/BLUF'),{phase:'final',bluff:{...roomState.bluff,stage:'over'}}),
 bluffState:()=>roomState.bluff,bluffRoom:()=>roomState,bluffTick:()=>bluffUI.advance(),
 bluffExpireBuffer:async()=>{const s=roomState.bluff;await update(ref(db,'rooms/BLUF/bluff'),{voteAt:Object.fromEntries(Object.keys(s.votes||{}).map(id=>[id,nowMs()-10001]))});},
 bluffDo:async(actor,action,value)=>runTransaction(ref(db,'rooms/BLUF'),cur=>bluffAction(cur,{gameId:cur.gameId,round:cur.bluff.round,stage:cur.bluff.stage,actor,action,value},nowMs()),{applyLocally:false}),
 bluffInspect:()=>{const old=currentPlayerId;currentPlayerId=roomState.bluff.maker;bluffUI.refresh();currentPlayerId=old;},bluffRestore:()=>bluffUI.refresh(),
 bluffInfo:()=>openBluffInfo(),bluffStats:()=>{statsMode='bluff';showCareerTab('stats');},
 bluffStart:async(count=3)=>{currentRoomCode='BLUF';currentPlayerId='a';isHost=true;leavingGame=false;finalRendered=false;
 const extras=Object.fromEntries(Array.from({length:count-3},(_,i)=>['p'+i,{name:'Guest '+(i+1),avatar:'av05',joinedAt:i+4}]));
 await set(ref(db,'rooms/BLUF'),{phase:'waiting',round:0,settings:{mode:'bluff',bluffTurns:1,hostTransferMode:'reassign'},players:{a:{name:'Player',avatar:'av07',isHost:true,joinedAt:1,frameIndex:1},b:{name:'Friend',avatar:'av19',joinedAt:2,frameIndex:2},c:{name:'LongPlayerName',avatar:'av06',joinedAt:3,frameIndex:3},...extras}});
 watchRoom('BLUF');await new Promise(r=>setTimeout(r,50));await startBluffGame();},
 bluffPause:()=>togglePause(),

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
const wait=ms=>new Promise(r=>setTimeout(r,ms)),assert=(v,m)=>{if(!v)throw Error(m)},until=async(fn,m,limit=500)=>{for(let n=0;n<limit;n++){if(fn())return;await wait(20)}throw Error(m);};
try{
 await until(()=>window.__polish?.profile()?.stats?.gamesPlayed===8,'App bootstrap');const api=window.__polish,$=id=>document.getElementById(id),content=$('bluff-content');
 for(const src of ['icons/bluff-scale-beam.svg','icons/bluff-scale-stand.svg']){const img=new Image();img.src=src;await img.decode();assert(img.naturalWidth>0,'Scale vector decodes: '+src);}
 api.bluffInfo();$('bluff-start').click();assert(document.querySelectorAll('[data-bluff-turns]').length===3,'Auto/one/two settings');
 assert(document.querySelector('[data-bluff-turns="auto"]').getAttribute('aria-pressed')==='true','Auto default');
 const fit=label=>{{const meta=content.querySelector('.bl-meta');assert(meta.hidden||meta.getBoundingClientRect().top>=$('hud-sub-toolbar').getBoundingClientRect().bottom-1,'Timer row clears fixed controls');}assert(document.documentElement.scrollWidth<=innerWidth+1,'Phone fit: '+label);for(const b of content.querySelectorAll('button'))assert(b.scrollWidth<=b.clientWidth+1,'Button fits '+b.textContent);};
 await api.bluffStart();await until(()=>api.bluffState()?.stage==='make','Game starts');assert($('bluff-screen').classList.contains('active')&&!$('hud').classList.contains('active'),'Exclusive Bluff screen');
 assert(api.bluffState().total===3,'One full cycle');
 const owner=api.owner(),oldGames=api.profile().stats.gamesPlayed;
 for(let round=1;round<=3;round++){
  await until(()=>api.bluffState()?.round===round&&api.bluffState().stage==='make','Maker round '+round);const s=api.bluffState();
  for(let n=0;n<40&&content.querySelectorAll('[data-claim]').length!==3;n++){api.bluffInspect();await wait(100);} // the Bluffer's-turn spotlight covers the choices for a moment
  assert(content.querySelectorAll('[data-claim]').length===3,'Maker gets exactly three private labeled choices');fit('Maker');assert(content.querySelector('[data-send-claim]').textContent==='Set as answer','Clear maker confirmation label');api.bluffRestore();
  if(s.maker!=='a')assert(!content.querySelector('[data-claim]')&&!content.textContent.includes('Only you see'),'Waiting player sees no options');
  const kind=['low','correct','high'][round-1],index=s.options.findIndex(o=>o.kind===kind);
  if(s.maker==='a'){content.querySelector('[data-claim="'+index+'"]').click();assert(content.querySelector('[data-send-claim]').getBoundingClientRect().bottom<=$('bottom-toolbar').getBoundingClientRect().top,'Maker confirm clears bottom toolbar');content.querySelector('[data-send-claim]').click();}else await api.bluffDo(s.maker,'claim',index);
  await until(()=>api.bluffState().stage==='vote','Claim appears');await wait(150);assert(!content.querySelector('[data-claim]'),'Only selected claim visible');assert(content.querySelectorAll('.bl-claim strong').length===1,'Exactly one claim number');fit('Vote');for(const card of content.querySelectorAll('[data-bluff-player]')){const r=card.getBoundingClientRect();assert(r.top>0&&r.bottom<$('bottom-toolbar').getBoundingClientRect().top,'All three player cards visible beside voting');}assert(!content.querySelector('.bl-banner'),'No large mode banner in play');
  assert(!content.textContent.includes('That step has closed')&&![...content.querySelectorAll('.bl-error')].some(e=>e.textContent.trim()),'No red error text after the claim is set');
  // Phones under 760px tall hide the raccoon beside the scale and show a small portrait in the top bar instead (bluff.css), so check
  // whichever voting raccoon is showing. The screen redraws whenever a vote lands, so look it up fresh each time.
  const raccoon=()=>{const writing=[...content.querySelectorAll('.bl-raccoon-voting')].find(r=>getComputedStyle(r).display!=='none'&&r.getClientRects().length);return {writing,frames:writing?[...writing.querySelectorAll('.bl-raccoon-frame')]:[]};};
  await Promise.all(raccoon().frames.map(f=>f.decode().catch(()=>{})));
  await until(()=>{const {writing,frames}=raccoon();return writing&&writing.isConnected&&writing.getAttribute('aria-hidden')==='true'&&frames.length===4&&frames.some(f=>f.getAnimations().some(a=>a.animationName==='blNotes'));},'Raccoon keeps notes during voting');
  await api.bluffPause();await wait(350);assert($('paused-overlay').classList.contains('active'),'Pause overlay');await api.bluffPause();
  const state=api.bluffState(),voters=state.order.filter(id=>id!==state.maker);
  for(const [i,id]of voters.entries()){
   const choice=i===0?kind:(kind==='low'?'high':'low');
   if(id==='a'){assert([...content.querySelectorAll('[data-vote]')].map(b=>b.dataset.vote).join(',')==='high,correct,low','High / Correct / Low order');content.querySelector('[data-vote="'+choice+'"]').click();await until(()=>api.bluffState().votes?.a===choice,'One tap submits');assert(content.textContent.includes('Change your vote'),'Ten-second change window visible');assert(!content.querySelector('[data-send-vote]'),'No extra lock button');}
   else await api.bluffDo(id,'vote',choice);
  }
  await wait(400);assert(api.bluffState().stage==='vote','Host waits for voters change windows');const questionTop=content.querySelector('.bl-question').getBoundingClientRect().top;await api.bluffExpireBuffer();
  await until(()=>api.bluffState().stage==='animation','Animation starts after buffers');assert(content.querySelector('.bl-reveal-overlay #bluff-animation-slot'),'Size reveal overlays existing board');fit('Animation');assert(Math.abs(content.querySelector('.bl-question').getBoundingClientRect().top-questionTop)<2,'Animation does not move question');assert(!content.querySelector('[data-skip-reveal]'),'No Skip button during the size animation');assert(content.querySelector('[data-clock]').getBoundingClientRect().right<=innerWidth,'Timer stays inside viewport');assert(document.querySelectorAll('#hud-round-label .round-slot').length===api.bluffState().total,'Progress squares in the top bar match round count');assert(content.querySelectorAll('[data-bluff-player]').length===3,'Board remains behind animation');assert(content.querySelector('.bl-pick-circle b').textContent===(state.maker==='a'?({low:'Too Low',correct:'Correct',high:'Too High'})[kind]:({low:'Too Low',correct:'Correct',high:'Too High'})[api.bluffState().votes.a]),'Reveal remembers own vote or maker claim');const number=content.querySelector('.bl-pick-number'),pickCopy=content.querySelector('.bl-pick-copy');assert(number.textContent===Number(api.bluffState().claim.value).toLocaleString('en-US',{maximumFractionDigits:2}),'Both maker and guesser see claim number');assert(number.getBoundingClientRect().left>=pickCopy.getBoundingClientRect().right,'Number to right of both text rows');assert(!content.textContent.includes('The real answer'),'No result spoilers before animation');await until(()=>content.querySelector('#bluff-animation canvas,#bluff-animation svg,#bluff-animation img'),'Real size-reveal artwork mounted');await until(()=>content.querySelector('#bluff-animation').getBoundingClientRect().height>=240,'Reveal window grows',3000).catch(()=>{});await wait(350);const anim=content.querySelector('#bluff-animation').getBoundingClientRect(),reminder=content.querySelector('.bl-pick-circle').getBoundingClientRect();assert(anim.height>=240,'Taller reveal window');assert(reminder.top>=anim.bottom&&reminder.bottom<$('bottom-toolbar').getBoundingClientRect().top,'Choice circle below reveal and above reactions');await until(()=>api.bluffState().stage==='reveal','Animation automatically advances to results',9000);await wait(100);fit('Reveal');assert(content.querySelector('.bl-summary')&&!content.querySelector('.bl-rankings'),'Results and rankings are separate pages');assert(!content.querySelector('.bl-stage').classList.contains('bl-judged')&&content.querySelectorAll('.bl-result-person.bl-drop').length===2,'Voters drop in before the bins are judged');assert([...content.querySelectorAll('.bl-bins .bl-result-choice')].map(el=>el.dataset.resultChoice).join(',')==='low,correct,high','Three bins in fixed order');await until(()=>content.querySelector('.bl-stage.bl-judged'),'Bins are judged after the drops',6000);assert(content.querySelector('.bl-result-choice.win').dataset.resultChoice===kind,'Winning bin matches the claim kind');const ownAvatar=content.querySelector('.is-you .avatar');if(ownAvatar)assert(getComputedStyle(ownAvatar).outlineStyle==='none','No border around own result avatar');assert(content.querySelectorAll('[data-result-player]').length===2&&!content.querySelector('[data-result-player="'+state.maker+'"]'),'Every voter avatar appears once; maker excluded');assert(!content.querySelector('.bl-reveal-overlay'),'Overlay cleaned up after reveal');
  assert(content.querySelector('.bl-ss-scale .on').textContent===({low:'Too Low',correct:'Correct',high:'Too High'})[kind]&&getComputedStyle(content.querySelector('.bl-seesaw')).getPropertyValue('--t2').trim()===({low:'-9deg',correct:'0deg',high:'9deg'})[kind],'Seesaw tips toward the heavier side and names the verdict');assert(content.querySelector('.bl-ss-end.l .bl-ss-hang.real')&&content.querySelector('.bl-ss-end.r .bl-ss-hang.claim'),'The real answer is always on the left and the claim on the right');await new Promise(r=>setTimeout(r,400));const actionRect=content.querySelector('[data-next]').getBoundingClientRect();assert(content.querySelector('[data-next]').textContent==='Show standings'&&actionRect.bottom<=$('bottom-toolbar').getBoundingClientRect().top+1&&actionRect.top>=0,'Show standings button is anchored in view above the toolbar');assert(content.querySelector('.bl-ss-hang.real .bl-ss-num').textContent===Number(state.q.answer).toLocaleString('en-US',{maximumFractionDigits:2})&&content.querySelectorAll('.bl-result-choice').length===3,'Answer and all choice groups revealed');const binTops=[...content.querySelectorAll('.bl-bins .bl-result-choice')].map(el=>el.offsetTop);assert(Math.abs(binTops[0]-binTops[2])<1&&Math.abs(binTops[0]-binTops[1])<1,'Three bins sit in one row');
  assert(content.querySelectorAll('[data-mascot-id="bluffrefined"]').length===1&&!content.querySelector('.bl-raccoon-outcome-before'),'One registered raccoon replaces the legacy notepad overlay');
  assert(content.querySelector('[data-mascot-id="bluffrefined"]').dataset.mascotMood==='soso','Split votes use the split-room reaction');
  assert(api.bluffState().result.points[state.maker]===1,'Maker gets one fooled voter');
  await api.flush();assert(api.profile().stats.gamesPlayed===oldGames,'Round alone is not finished game');
  const beforeRanks=JSON.stringify(api.bluffState().scores);content.querySelector('[data-next]').click();await until(()=>api.bluffState().showStand,'Rankings page opens');assert(!content.querySelector('.bl-summary')&&!content.querySelector('.bl-question')&&content.querySelectorAll('[data-bluff-rank]').length===3,'Dedicated rankings page with every player');assert(JSON.stringify(api.bluffState().scores)===beforeRanks,'Showing rankings cannot award points again');fit('Rankings');await until(()=>content.querySelector('[data-next]')&&!content.querySelector('[data-next]').disabled,'Next maker available');await new Promise(r=>setTimeout(r,400));assert(content.querySelector('[data-next]').getBoundingClientRect().bottom<=$('bottom-toolbar').getBoundingClientRect().top+1,'Next round is visible without scrolling');content.querySelector('[data-next]').click();
 }
 await until(()=>$('final-screen').classList.contains('active'),'Final results');await api.flush();await wait(200);
 assert(!$('bluff-screen').classList.contains('active'),'No game board below final screen');assert(document.querySelectorAll('#final-list .final-row').length===3,'All final standings');assert($('final-screen').classList.contains('bluff-final')&&document.querySelector('#final-list .bl-final-card[data-bluff-winner]'),'Compact styled winner card');await until(()=>document.querySelector('#final-session-recap .bl-win-dance'),'Winner dances for all clients');await until(()=>document.querySelector('.flair-layer'),'Winning flair plays even when viewer did not win');for(const card of document.querySelectorAll('#final-list .bl-final-card')){assert(card.getBoundingClientRect().height<117,'Final cards are compact');const color=getComputedStyle(card.querySelector('.bl-final-score')).color;assert(color==='rgb(59, 39, 24)','Points use solid dark ink');}
 assert($('final-session-recap').textContent.includes('vote accuracy'),'Correct classification label');assert(api.profile().stats.gamesPlayed===oldGames+1,'One finished game');
 assert(api.profile().modeStats.bluff.rounds===3,'All rounds once');assert(api.profile().modeStats.bluff.makerTurns===1,'Own maker turn recorded');assert(api.profile().objectFrequency.modes.bluff,'Object frequency recorded');
 assert(api.profile().stats.answeredRounds===undefined,'No classification pollution of measurement accuracy');
 api.bluffStats();await wait(250);assert($('career-content').textContent.includes('Players fooled')&&$('career-content').textContent.includes('Vote accuracy'),'Bluff stats view');

 const B=await import('/anim/bluff.mjs'),{createBluffUI,bluffSummaryHtml,bluffRevealTimes}=await import('/anim/bluff-ui.mjs');const demo=document.createElement('div');demo.id='bluff-content';demo.style.width=(innerWidth-24)+'px';document.body.append(demo);const ids=Array.from({length:10},(_,i)=>'p'+i);for(const truth of ['low','correct','high']){const sample={order:ids,maker:'p0',q:{answer:10},claim:{kind:truth,value:truth==='low'?7:truth==='high'?13:10},votes:Object.fromEntries(ids.slice(1).map((id,i)=>[id,i<7?truth:['low','correct','high'].find(k=>k!==truth)])),result:{points:{p0:2},wrong:2}};demo.innerHTML=bluffSummaryHtml(sample,{},()=>'<img class="avatar-icon" src="avatars/av07.webp">','p1');assert(demo.querySelectorAll('.win [data-result-player]').length===7&&demo.querySelectorAll('[data-result-player]').length===9,'Ten-player result groups every voter exactly once');for(const el of demo.querySelectorAll('.bl-result-choice,.bl-result-people,.bl-result-person'))assert(el.scrollWidth<=el.clientWidth+1,'Large avatar groups wrap without overflow');}demo.remove();
 let fakeNow=1000,localRoom={phase:'bluff',gameId:'bot-test',players:{a:{isHost:true},b:{isBot:true},c:{isBot:true}},settings:{mode:'bluff'}};
 localRoom.bluff=B.dealBluff(B.newBluff(['a','b','c'],1),{unitId:'pencil',targetId:'door',answer:11.6,prompt:'Test'},fakeNow);localRoom.bluff.maker='b';
 const box=document.createElement('div');box.hidden=true;document.body.append(box);
 const ui=createBluffUI({element:box,context:()=>({room:localRoom,me:'a',host:true}),now:()=>fakeNow,
 transact:async(expected,next,host)=>{const result=B.commitBluff(localRoom,expected,next,host);if(result)localRoom=result;return {committed:!!result};},
 act:async action=>{const result=B.bluffAction(localRoom,action,fakeNow);if(result)localRoom=result;return {committed:!!result};},
 question:()=>({unitId:'pencil',targetId:'door',answer:11.6,prompt:'Test'}),object:id=>({name:id,image:'items/'+id+'.webp'}),avatar:()=>'',sound:()=>{throw Error('No offscreen audio');},visible:()=>false});
 fakeNow=10000;await ui.advance();assert(localRoom.bluff.stage==='vote','Bot maker picks automatically');fakeNow=20000;await ui.advance();assert(localRoom.bluff.votes.c,'Bot voter submits');
 const paused=JSON.stringify(localRoom.bluff);localRoom.paused=true;fakeNow=localRoom.bluff.endsAt;await ui.advance();assert(JSON.stringify(localRoom.bluff)===paused,'Paused host does not advance');localRoom.paused=false;
 await ui.advance();assert(localRoom.bluff.stage==='reveal'&&localRoom.bluff.result.submitted===1,'Deadline reveals, missing vote is excluded from fooled count');
 localRoom.bluff=B.dealBluff(localRoom.bluff,{unitId:'pencil',targetId:'door',answer:11.6,prompt:'Test'},fakeNow);localRoom.bluff.maker='gone';
 await ui.advance();assert(localRoom.bluff.stage==='vote'&&localRoom.bluff.autoClaim,'Departed maker gets automatic no-points claim');
 localRoom.bluff.maker='a';localRoom.bluff.votes={};fakeNow=localRoom.bluff.endsAt+1000;await ui.advance();assert(localRoom.bluff.stage==='reveal','Late host does not get stuck trying expired bot votes');
 localRoom.bluff=B.dealBluff({...localRoom.bluff,round:1},{unitId:'pencil',targetId:'door',answer:11.6,prompt:'Test'},fakeNow);localRoom.bluff.maker='b';fakeNow=localRoom.bluff.endsAt+1000;await ui.advance();assert(localRoom.bluff.stage==='vote'&&localRoom.bluff.autoClaim,'Late bot maker falls back after backgrounding');box.remove();

 let celebrationTime=1000,shown=true,quiet=false,laughs=0;
 const party={phase:'bluff',gameId:'celebration',players:{a:{name:'Maker'},b:{name:'Winner'},c:{name:'Fooled'}},bluff:{order:['a','b','c'],round:1,total:3,stage:'reveal',maker:'a',q:{unitId:'pencil',targetId:'door',answer:10,prompt:'Test'},claim:{kind:'high',value:15},votes:{b:'high',c:'low'},scores:{a:1,b:2,c:0},result:{points:{a:1,b:2,c:0},wrong:1},endsAt:99999}};
 const effects=document.createElement('div');effects.hidden=true;document.body.append(effects);
 const celebrations=createBluffUI({element:effects,context:()=>({room:party,me:'b',host:false}),now:()=>celebrationTime,object:id=>({name:id,image:'items/pencil.webp'}),avatar:()=>'<img class="avatar-icon" src="avatars/av07.webp">',question:()=>party.bluff.q,transact:async()=>{},act:async()=>{},sound:()=>{},visible:()=>shown,reduced:()=>quiet,laugh:()=>laughs++});
 const judgedAt=celebrationTime+bluffRevealTimes(party.bluff).judged;
 celebrations.refresh();assert(!effects.querySelector('.bl-win-dance'),'Nobody dances before the bins are judged');celebrationTime=judgedAt+20;await wait(320);assert(effects.querySelector('.win .bl-win-dance'),'Correct voters dance first');assert(laughs===0&&effects.querySelector('.bl-maker-laugh').hidden,'No laugh while winners dance');celebrationTime=judgedAt+1900;await wait(320);assert(laughs===0,'Dance finishes before laughter');celebrationTime=judgedAt+2001;await wait(320);assert(laughs===1&&!effects.querySelector('.bl-maker-laugh').hidden,'Laugh and reaction follow dance');assert(effects.querySelector('[data-maker-points]').textContent==='+1','Point count-up starts with first fooled player');party.players.a.name='Changed';celebrations.refresh();await wait(320);assert(laughs===1,'Room updates cannot repeat laughter');
 party.bluff.result.points.a=3;celebrationTime=judgedAt+2801;await wait(320);assert(effects.querySelector('[data-maker-points]').textContent==='+3','Point display counts each fooled player without changing stored scores');party.bluff.result.points.a=1;party.gameId='hidden-celebration';celebrations.refresh();shown=false;celebrations.refresh();celebrationTime+=3000;shown=true;celebrations.refresh();await wait(320);assert(laughs===1,'Leaving screen cancels old laughter');
 party.gameId='reduced-celebration';quiet=true;celebrations.refresh();assert(!effects.querySelector('.bl-win-dance')&&laughs===2,'Reduced motion skips dance and keeps one laugh');assert(effects.querySelector('.bl-raccoon-outcome-after:not(.moving)')&&!effects.querySelector('.bl-raccoon-outcome-before'),'Reduced motion shows the raccoon result still, without the pad flip');party.phase='final';celebrations.refresh();effects.remove();
 const checkDenseMascot=async stage=>{
   assert(content.querySelectorAll('.bl-table.dense [data-bluff-player]').length===10,'Ten players on the '+stage+' screen');
   const dock=content.querySelector('.bl-scale-dock'),docked=dock.querySelector('.bl-raccoon-write');
   // Phones under 760px tall hide the scale and its raccoon and show a small raccoon portrait in the top bar instead (bluff.css).
   if(getComputedStyle(docked).display==='none'){
     const portrait=content.querySelector('.bl-compact-portrait .bl-raccoon-write');
     assert(portrait&&getComputedStyle(dock.querySelector('.bl-scale')).display==='none','Short screens swap the scale raccoon for the top-bar portrait during '+stage);
     await portrait.querySelector('img').decode();
     const r=portrait.getBoundingClientRect(),toolbarTop=$('bottom-toolbar').getBoundingClientRect().top;
     assert(r.width>0&&r.top>=0&&r.bottom<=toolbarTop&&r.left>=0&&r.right<=innerWidth,'Raccoon portrait visible without scrolling during '+stage);
     // The portrait rides in the top bar, so its centre and feet are compared within the bar rather than on the screen.
     const bar=portrait.closest('.bl-meta').getBoundingClientRect();
     return {left:r.left-bar.left,right:r.right-bar.left,top:r.top-bar.top,bottom:r.bottom-bar.top};
   }
   const writing=docked;
   await writing.querySelector('img').decode();
   const mascot=writing.getBoundingClientRect(),bounds=content.querySelector('.bl-panel').getBoundingClientRect();
   const scale=dock.querySelector('.bl-scale');
   const dockBounds=dock.getBoundingClientRect(),scaleBounds=scale.getBoundingClientRect();
   const toolbarTop=$('bottom-toolbar').getBoundingClientRect().top;
   assert(mascot.width>0&&mascot.top>=$('hud-sub-toolbar').getBoundingClientRect().bottom&&mascot.top+20<toolbarTop,'Raccoon visible without scrolling during '+stage);
   assert(mascot.left>=bounds.left-1&&mascot.right<=bounds.right+1,'Raccoon stays between the player columns');
   assert(getComputedStyle(dock).position==='fixed'&&getComputedStyle(scale).width==='178px'&&Math.abs((scaleBounds.left+scaleBounds.right)-(dockBounds.left+dockBounds.right))<2,'Scale stays centered in its original bottom dock');
   assert(Math.abs((mascot.left+mascot.right)-(scaleBounds.left+scaleBounds.right)-44)<2&&mascot.bottom>=scaleBounds.bottom-1,'Raccoon sits low between the scale cups');
   return mascot;
 };
 await api.bluffStart(10);await until(()=>api.bluffState()?.stage==='make','Ten-player game starts');const beforeClaim=await checkDenseMascot('make');
 await api.bluffPreviewVote();await until(()=>api.bluffState()?.stage==='vote','Ten-player vote opens');const afterClaim=await checkDenseMascot('vote');
 assert(Math.abs((beforeClaim.left+beforeClaim.right)-(afterClaim.left+afterClaim.right))<1&&Math.abs(beforeClaim.bottom-afterClaim.bottom)<1,'Raccoon keeps its centre and feet in the same place when a claim is made (the voting art is drawn larger on purpose)');
 $('polish-result').textContent=JSON.stringify({pass:true,width:innerWidth,checks:'Actual app: setup, full 3-player cycle, maker-only three choices, single voter claim, all three claim kinds, one-tap voting/change buffer, Firebase empty-map roundtrip, overlay/skip, summary/rankings, pause, simultaneous scores, progress, final/coins, classification stats and phone fit'});
}catch(e){document.getElementById('polish-result').textContent=JSON.stringify({pass:false,error:String(e),stack:e.stack,state:window.__polish?.bluffState(),buttons:[...document.querySelectorAll("#bluff-content button")].map(b=>({text:b.textContent,disabled:b.disabled}))});}
</script>`;
if(process.env.BLUFF_PREVIEW_ONLY==='1')checks='<pre id="polish-result" hidden></pre><script>const ready=setInterval(()=>{if(window.__polish?.profile()){clearInterval(ready);document.getElementById("polish-result").textContent=JSON.stringify({pass:true,preview:true});}},20);</script>';
let fixture=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
fixture=fixture.replace('\n</script>\n</body>',injected+'\n</script>'+checks+'\n</body>');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname==='/test'){res.setHeader('Content-Type','text/html');res.end(fixture);return;}if(url.pathname.startsWith('/__fake/')){res.setHeader('Content-Type','text/javascript');res.end(url.pathname.endsWith('app.mjs')?'export const initializeApp=()=>({});':url.pathname.endsWith('db.mjs')?dbStub:authStub);return;}const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}try{res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
server.listen(0,'127.0.0.1',()=>{const child=spawn(require('./chrome-path.cjs').path,[...require('./chrome-path.cjs').args,'--headless=new','--autoplay-policy=no-user-gesture-required','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+path.join(os.tmpdir(),'polish-tests-'+process.pid),'about:blank'],{windowsHide:true});let stderr='',started=false,socket;const timer=setTimeout(()=>{child.kill();server.close();process.exitCode=1;},240000);
 child.stderr.on('data',async chunk=>{stderr+=chunk;const match=stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);if(started||!match)return;started=true;
 try{socket=new WebSocket(match[1]);await new Promise((yes,no)=>{socket.onopen=yes;socket.onerror=no;});let serial=0;const pending=new Map(),errors=[];
 socket.onmessage=e=>{const r=JSON.parse(e.data);if(r.id){const p=pending.get(r.id);if(p){pending.delete(r.id);r.error?p.no(Error(r.error.message)):p.yes(r.result);}}else if(r.method==='Runtime.exceptionThrown')errors.push(r.params.exceptionDetails.exception?.description||r.params.exceptionDetails.text);};
 const call=(method,params={},sessionId)=>new Promise((yes,no)=>{const id=++serial;pending.set(id,{yes,no});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});fs.mkdirSync(path.join(root,'output','bluff-tests'),{recursive:true});
 for(const width of (process.env.BLUFF_TEST_WIDTH?[Number(process.env.BLUFF_TEST_WIDTH)]:[320,390,430])){const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});await call('Runtime.enable',{},sessionId);await call('Page.enable',{},sessionId);await call('Page.addScriptToEvaluateOnNewDocument',{source:'try{localStorage.clear();}catch{}'},sessionId);await call('Emulation.setDeviceMetricsOverride',{width,height:width===320?650:800,deviceScaleFactor:1,mobile:true},sessionId);await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/test'},sessionId);let result;
 for(let n=0;n<8000;n++){const r=await call('Runtime.evaluate',{expression:'document.getElementById("polish-result")?.textContent',returnByValue:true},sessionId);if(r.result?.value){result=JSON.parse(r.result.value);break;}await new Promise(r=>setTimeout(r,20));}if(!result){const debug=await call('Runtime.evaluate',{expression:'JSON.stringify({state:window.__polish?.bluffState(),text:document.getElementById("bluff-content")?.textContent})',returnByValue:true},sessionId);console.log(debug.result?.value);}console.log(result||{error:'No result',exceptions:errors});if(!result?.pass)throw Error(result?.stack||errors.join('\n')||'No browser result');
 for(const page of (process.env.UI_DELIGHT_ONLY==='1'?['worldList','settings','lobby','quickLobby','unlockDemo']:['bluffInfo','bluffPreviewMaker','bluffPreviewVote','bluffPreviewAnimation','bluffPreviewSummary','bluffPreviewRankings','bluffPreviewFinal','bluffPreviewDense'])){await call('Runtime.evaluate',{expression:page==='lobby'?'window.__polish.lobby()':'window.__polish.'+page+'()',awaitPromise:true},sessionId);await new Promise(r=>setTimeout(r,page==='bluffPreviewFinal'?850:350));const shot=await call('Page.captureScreenshot',{format:'png'},sessionId);fs.writeFileSync(path.join(root,'output','bluff-tests',page+'-'+width+'.png'),Buffer.from(shot.data,'base64'));
  if(page==='bluffPreviewSummary'&&width===390){
    await call('Runtime.evaluate',{expression:"Promise.all(document.querySelector('.bl-raccoon-pad').getAnimations().map(a=>a.finished))",awaitPromise:true},sessionId);
    const reveal=await call('Page.captureScreenshot',{format:'png'},sessionId);
    fs.writeFileSync(path.join(root,'output','bluff-tests','bluffRaccoonReveal-390.png'),Buffer.from(reveal.data,'base64'));
  }
 }
 if(errors.length)throw Error(errors.join('\n'));await call('Target.closeTarget',{targetId});}
 }catch(e){console.error(e);process.exitCode=1;}finally{clearTimeout(timer);socket?.close();child.kill();server.close();}});
});
