const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const polish=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),sandbox={};
vm.runInNewContext(polish.slice(polish.indexOf('const dbStub='),polish.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',sandbox);
let html=fs.readFileSync('index.html','utf8').replace(/https:\/\/www.gstatic.com\/firebasejs\/10.13.0\//g,'/');
// Each viewport is a separate phone/account. An unfinished receipt from a
// previous viewport must not be restored over the next phone's toolbar test.
html=html.replace('<head>','<head><script>localStorage.clear();</script>');
const injected=`
window.__onlineTest={join:async()=>{currentName='Sam';currentAvatar='av01';await joinOnlineParty();},
  prepare:()=>{currentName='Daddiooo';nameInput.value=currentName;},
  navState:()=>({phase:roomState.phase,active:ALL_SCREEN_ELS.filter(el=>el.classList.contains('active')).map(el=>el.id),rewardActive:gameRewards.active,rewardPending:gameRewards.pending,qrGuard:Date.now()<qrScanGuardUntil}),
  state:()=>roomState,seat:()=>currentPlayerId,classic:()=>openClassicInfo(),leave:()=>leaveOnlineParty(),
  savedRows:()=>{window.__fakeDB.put('rooms/ABCD',{phase:'waiting',settings:{mode:'classic'},players:{p_friend:{name:'Private friend',avatar:'av02'}}});addRecentRoom('ABCD','p_friend');renderRecentRooms();},
  revealNow:()=>{
    onlineParty.stop();
    const scene=roomState;
    window.__publicSeed('publicViews/rooms/'+currentRoomCode,{...scene,phase:'animation',animStartAt:Date.now(),animEndsAt:Date.now()+120000,
      currentQuestion:{...scene.currentQuestion,answer:400}});
  },
  saveHighLow:()=>{
    const code='HILO', id='p_low', host='p_high', start=Date.now(), currentQuestion=dailyQuestionFor({unitId:'nail',targetId:'hammer'});
    window.__fakeDB.put('rooms/'+code,{phase:'animation',gameId:'high-low-fixture',round:1,animStartAt:start,animEndsAt:start+120000,
      settings:{mode:'teamworlds',variant:'hl',autoAdvanceEnabled:false,lives:3},
      players:{[id]:{name:currentName,avatar:'av01',connected:false,frameIndex:1},[host]:{name:'High player',avatar:'av02',connected:true,isHost:true,frameIndex:2}},
      hlRoles:{[id]:'low',[host]:'high'},hlLives:3,currentQuestion});
    addRecentRoom(code,id);
    showJoinScreen();
  },
  comparison:()=>({code:currentRoomCode,round:roomState.round,mode:roomState.settings?.mode,
    variant:roomState.settings?.variant,prompt:questionPromptTextEl.textContent,expected:roomState.currentQuestion?.answer,ratio:animScene?.R,
    canvases:animStageEl.querySelectorAll('canvas').length}),
  submit:()=>{currentGuessStr='7';hasSubmittedThisRound=false;document.getElementById('lock-in-btn')?.click();},
  api:onlineParty,code:()=>currentRoomCode,ref:path=>ref(db,path),write:(path,value)=>set(ref(db,path),value)};
`;
html=html.replace(/(<\/script>)(\s*<\/body>)/,injected+'\n$1$2');
// Insert inside the game's last module, independent of any scripts after it.
if(!html.includes(injected))throw Error('Could not inject test API');
const fake=`
import {reduceParty,publicView} from '/test-party-engine.mjs';
let state=null,seq=0,now=Date.now();
const deps={id:()=> 'O_'+String(++seq).padStart(18,'0'),random:()=>.5,avatarIds:['av01','av02','av03','av04','av05'],reactions:[],player:p=>({...p,playerFrame:24}),
 questions:()=>Array.from({length:5},()=>({unitId:'ant',targetId:'door',unitName:'ant',targetName:'door',prompt:'How many ants long is the height of a door?',answer:400,animationMs:1500}))};
function run(uid,action,extra={}){now=Math.max(now,Date.now());const next=reduceParty(state,uid,{action,...extra},now,deps);state=next.state;window.__publicSeed('publicViews',publicView(state));return next.result;}
const realFetch=window.fetch;window.fetch=async(url,opts)=>{if(!String(url).includes('cloudfunctions.net/publicParty'))return realFetch(url,opts);if(window.__onlineFailOnce){window.__onlineFailOnce=false;await new Promise(r=>setTimeout(r,200));return new Response(JSON.stringify({error:{message:'Connection test: please try again.',status:'UNAVAILABLE'}}),{status:503});}try{const data=JSON.parse(opts.body).data;return new Response(JSON.stringify({result:run('test',data.action,data)}),{status:200});}catch(e){return new Response(JSON.stringify({error:{message:e.message,status:'FAILED_PRECONDITION'}}),{status:400});}};
window.__onlineServer={advance:ms=>{now+=ms;return run('test','tick');},friend:()=>run('friend','join',{player:{name:'Maria',avatar:'av02'}}),ready:()=>run('friend','ready'),leaveFriend:()=>run('friend','leave')};
`;
// Import the fake service before any app work can call fetch.
html=html.replace('  import { createPublicParty,','  import "/test-public-server.mjs";\n  import { createPublicParty,');
const auth=sandbox.parts.authStub.replace('({currentUser:null})','({currentUser:{uid:"test",isAnonymous:true,getIdToken:async()=>"test-token"},authStateReady:async()=>{}})')+'\nexport const signInAnonymously=async auth=>({user:auth.currentUser});';
const modules={
 '/firebase-app.js':'export const initializeApp=()=>({options:{projectId:"demo"}});',
 '/firebase-database.js':sandbox.parts.dbStub+'\nwindow.__publicSeed=(path,value)=>{put(path,value);notify(path);};',
 '/firebase-auth.js':auth,
 '/test-public-server.mjs':fake,
 '/test-party-engine.mjs':fs.readFileSync('functions/party-engine.mjs','utf8'),
 '/public-bots.mjs':fs.readFileSync('functions/public-bots.mjs','utf8')
};
runFixture({html,modules,widths:[360,412],height:780,out:'output/public-party',check:async({evaluate,screenshot,width})=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<150&&!await evaluate('!!window.__onlineTest');i++)await wait(100);
 assert(await evaluate('!!window.__onlineTest'),'Game must load');
 await evaluate('window.__onlineTest.classic()');await wait(250);
 assert(await evaluate('!!document.getElementById("classic-online")'),'Online entry exists in Classic Party');
 assert(await evaluate('document.getElementById("classic-online").classList.contains("menu-action-art")'),'Online uses matching illustrated action style');
 assert(await evaluate('document.getElementById("classic-online").parentElement.matches(".classic-online-entry.dc-card")&&document.getElementById("classic-online").parentElement.querySelector(".dc-note")'),'Button and description share one card');
 assert(await evaluate('document.getElementById("classic-start").getBoundingClientRect().bottom<=document.querySelector(".classic-online-entry").getBoundingClientRect().top+1'),'Online sits below Create new room');
 await screenshot('online-menu-'+width+'.png');
 await evaluate('window.__onlineTest.prepare();window.scrollTo(0,600);document.getElementById("classic-online").click()');await wait(400);
 assert(await evaluate('document.getElementById("name-avatar-screen").classList.contains("active")'),'Actual Online button opens avatar setup');
 assert.equal(await evaluate('window.scrollY'),0,'Avatar screen resets inherited page scroll');
 await evaluate('window.__onlineFailOnce=true;document.getElementById("join-lobby-btn").click()');await wait(40);
 assert(await evaluate('document.getElementById("join-lobby-btn").disabled&&document.getElementById("name-avatar-status").textContent.includes("Connecting")'),'Button immediately shows connection progress');
 await wait(400);
 assert(await evaluate('document.getElementById("name-avatar-status").textContent.includes("Connection test")'),'Connection error is visible near the action');
 assert(await evaluate('document.getElementById("name-avatar-status").getBoundingClientRect().bottom<innerHeight'),'Failure never hides below the avatar grid');
 assert(await evaluate('!document.getElementById("join-lobby-btn").disabled'),'Retry button is usable');
 await screenshot('online-avatar-'+width+'.png');
 await evaluate('document.getElementById("name-avatar-back-btn").click()');await wait(250);
 assert(await evaluate('document.getElementById("classic-online")?.offsetWidth>0'),'Back returns to Classic Party');
 await evaluate('document.getElementById("classic-online").click()');await wait(250);
 await evaluate('document.getElementById("join-lobby-btn").click()');await wait(800);
 assert(await evaluate('document.getElementById("lobby-screen").classList.contains("public-party")'),'Public lobby displayed');
 assert(await evaluate('getComputedStyle(document.getElementById("lobby-rules")).display!=="none"'),'Online shows the shared rules panel');
 assert(await evaluate('["5 rounds","60 seconds","Anything goes","Power-ups off","Automatic rounds","Standard + monthly","Closest guess: +3"].every(text=>document.getElementById("lobby-rules").textContent.includes(text))'),'Online shows its actual rules and scoring');
 assert(await evaluate('[...document.querySelectorAll("#online-lobby [data-online]")].every(button=>button.classList.contains("menu-action-art"))'),'Online actions use the same illustrated buttons as the other modes');
 assert(await evaluate('document.getElementById("online-countdown").textContent.includes("30")'),'30-second default');
 assert(await evaluate('document.querySelectorAll("#player-list .player-frame-art").length===1'),'Equipped frame in lobby');
 assert(await evaluate('getComputedStyle(document.querySelector(".lobby-room-box")).display==="none"'),'No private invitation in public room');
 await screenshot('online-lobby-'+width+'.png');
 await evaluate(`window.onlineActionBounds=()=>["ready","leave"].map(action=>document.querySelector('[data-online="'+action+'"]').getBoundingClientRect().toJSON());
   window.waitBounds=document.querySelector('[data-online="extend"]').getBoundingClientRect().toJSON();
   window.waitPress={x:waitBounds.x+waitBounds.width/2,y:waitBounds.y+waitBounds.height/2};
   true`);
 const soloActions=await evaluate('onlineActionBounds()');
 await evaluate('window.__onlineServer.friend()');await wait(300);
 assert(await evaluate('document.querySelector("[data-online=extend]").hidden'),'Extension only when alone');
 assert.deepEqual(await evaluate('onlineActionBounds()'),soloActions,'Ready and Leave stay fixed when a player joins');
 assert(await evaluate('!document.elementFromPoint(waitPress.x,waitPress.y)?.closest("[data-online]")'),'Old Wait position has no action after a player joins');
 await evaluate('window.__onlineServer.leaveFriend()');await wait(300);
 assert.deepEqual(await evaluate('onlineActionBounds()'),soloActions,'Ready and Leave stay fixed when a player leaves');
 assert(await evaluate('document.elementFromPoint(waitPress.x,waitPress.y)?.closest("[data-online]")?.dataset.online==="extend"'),'Wait returns to its original position');
 await evaluate('window.__onlineServer.friend()');await wait(300);
 await evaluate('document.querySelector("[data-online=ready]").click()');await wait(250);
 assert.equal(await evaluate('window.__onlineTest.state().phase'),'waiting');
 assert(await evaluate('document.querySelector("[data-online=ready]").disabled&&document.querySelector("[data-online=ready]").textContent.includes("ready")'),'Ready state stays selected while waiting for the other player');
 await evaluate('window.__onlineServer.ready()');await wait(400);
 assert.equal(await evaluate('window.__onlineTest.state().phase'),'countdown');
 await evaluate('window.__onlineServer.advance(3100)');await wait(1000);
 assert.equal(await evaluate('window.__onlineTest.state().phase'),'question');
 assert(await evaluate('document.getElementById("hud-room-code").textContent.includes("Online game")&&!document.getElementById("hud-room-code").textContent.includes(window.__onlineTest.code())'),'Public header uses a generic label, not its internal ID');
 assert(await evaluate('document.getElementById("hud-room-code").disabled'),'Public label has no copy/share action');
 await evaluate('window.__onlineTest.savedRows()');await wait(150);
 assert(await evaluate('document.querySelector("#recent-rooms-list [data-public-match=true] .rr-code").textContent==="Online game"'),'Saved public game uses a generic label');
 assert(await evaluate('!document.querySelector("#recent-rooms-list [data-public-match=true] .rr-people").textContent&&!document.querySelector("#recent-rooms-list [data-public-match=true] .rr-people img")'),'Saved public game has no human count or human-only avatar strip');
 assert(await evaluate('document.querySelector("#recent-rooms-list [data-public-match=false] .rr-code").textContent==="ABCD"&&document.querySelector("#recent-rooms-list [data-public-match=false] .rr-people").textContent.includes("1 player")'),'Private saved game retains its code and player count');
 assert(await evaluate('window.__onlineTest.state().currentQuestion.answer===undefined'),'Answer hidden on question screen');
 assert(await evaluate('document.querySelectorAll(".score-card .player-frame-art").length>=1'),'Frame preserved in play');
 await screenshot('online-question-'+width+'.png');
 await evaluate('window.__onlineTest.write("rooms/"+window.__onlineTest.code()+"/guesses/"+window.__onlineTest.seat(),7)');
 // Use the actual adapter reference so a legacy caller cannot bypass the service.
 assert(await evaluate('Object.values(window.__onlineTest.state().guesses||{}).includes(7)'),'Guess reaches trusted service');
 // Exercise the visible navigation controls during a live question, rather
 // than only calling the leave helper after results.
 for(const button of ['toolbar-home-btn','exit-btn-guest']) {
   const prior=await evaluate('({code:window.__onlineTest.code(),state:window.__onlineTest.state()})');
   await evaluate(`document.getElementById(${JSON.stringify(button)}).click()`);await wait(100);
   assert(await evaluate('document.getElementById("exit-confirm-overlay").classList.contains("show")'),'Leaving a live online game asks for confirmation: '+button+' '+JSON.stringify(await evaluate('window.__onlineTest.navState()')));
   await evaluate('document.getElementById("exit-confirm-yes-btn").click()');await wait(400);
   assert(await evaluate('document.getElementById("home-screen").classList.contains("active")'),'Confirmed leave returns home');
   assert(await evaluate('window.__onlineTest.code()===null'),'Room is detached');
   const chrome=['hud-sub-toolbar','hud-room-code-group','hud-round-label','bottom-toolbar'];
   assert(await evaluate(`!${JSON.stringify(chrome)}.some(id=>document.getElementById(id)?.classList.contains('active'))`),'Home has no stale game bars or reactions');
   await evaluate(`window.__publicSeed('publicViews/rooms/'+${JSON.stringify(prior.code)},${JSON.stringify(prior.state)});document.getElementById('hud-sub-toolbar').classList.add('active');document.getElementById('bottom-toolbar').classList.add('active')`);await wait(100);
   assert(await evaluate('!document.getElementById("hud-sub-toolbar").classList.contains("active")&&!document.getElementById("bottom-toolbar").classList.contains("active")'),'Late updates cannot restore game controls over Home');
   await screenshot('online-left-'+button+'-'+width+'.png');
   if(button==='toolbar-home-btn') {
     assert(await evaluate('!!window.__onlineTest.api.saved()'),'Home keeps a resume marker while a friend is playing');
     await evaluate('window.__onlineTest.classic()');await wait(200);
     await evaluate('document.getElementById("classic-online").click()');await wait(500);
     assert.equal(await evaluate('window.__onlineTest.code()'),prior.code,'Resume reclaims original game');
     assert(await evaluate('document.querySelectorAll(".score-card .player-frame-art").length>=1'),'Resumed player keeps equipped frame');
     await evaluate('window.__onlineServer.leaveFriend()');await wait(100);
     continue;
   }
   await evaluate('window.__onlineTest.join()');await wait(200);
   await evaluate('document.querySelector("[data-online=ready]").click()');await wait(100);
   await evaluate('window.__onlineServer.advance(3100)');await wait(200);
   assert.equal(await evaluate('window.__onlineTest.state().phase'),'question','A new online match starts normally after leaving');
 }
 for(let i=0;i<200&&await evaluate('window.__onlineTest.state().phase!=="final"');i++) {
   await evaluate('window.__onlineServer.advance(5000)');await wait(35);
 }
 assert.equal(await evaluate('window.__onlineTest.state().phase'),'final','All five rounds complete automatically');
 assert(await evaluate('document.getElementById("final-screen").classList.contains("active")'),'Final results visible');
 assert(await evaluate('document.querySelectorAll("#final-list .player-frame-art").length>=1'),'Equipped frame survives final results');
 await screenshot('online-final-'+width+'.png');
 // Finish the receipt through its real Continue button so no unfinished reward
 // is restored in the next phone-size test and blocks toolbar navigation.
 await wait(500);
 const rewardOpen=await evaluate('!document.getElementById("coin-reward-screen").hidden');
 if(rewardOpen) { await evaluate('document.querySelector("#coin-reward-screen [data-continue]").click()');await wait(500); }
 else { await evaluate('window.__onlineTest.leave()');await wait(300); }
 assert(await evaluate('document.getElementById("home-screen").classList.contains("active")'),'Leave returns home');
 // Both rooms are in round 1. Rejoin the private High/Low game through the same
 // saved-room control players use after leaving a live public reveal.
 await evaluate('window.__onlineTest.join()');await wait(350);
 await evaluate('document.querySelector("[data-online=ready]").click()');await wait(180);
 await evaluate('window.__onlineServer.advance(3100)');await wait(300);
 assert.equal(await evaluate('__onlineTest.state().phase'),'question');
 await evaluate('__onlineTest.revealNow()');
 for(let i=0;i<100&&!await evaluate('__onlineTest.comparison().ratio>100');i++)await wait(60);
 const publicReveal=await evaluate('__onlineTest.comparison()');
 assert.equal(publicReveal.round,1);
 assert(publicReveal.ratio>100,'Public comparison actually prepared before leaving');
 await evaluate('document.getElementById("toolbar-home-btn").click()');await wait(100);
 await evaluate('document.getElementById("exit-confirm-yes-btn").click()');await wait(400);
 assert(await evaluate('document.getElementById("home-screen").classList.contains("active")'));
 await evaluate('__onlineTest.saveHighLow()');await wait(360);
 assert(await evaluate('[...document.querySelectorAll("#recent-rooms-list .recent-room-row")].some(e=>e.textContent.includes("HILO"))'),'High/Low is in the saved room list');
 await evaluate('[...document.querySelectorAll("#recent-rooms-list .recent-room-row")].find(e=>e.textContent.includes("HILO")).querySelector("button").click()');
 for(let i=0;i<100&&!await evaluate('__onlineTest.comparison().code==="HILO"&&!!__onlineTest.comparison().ratio');i++)await wait(60);
 const highLow=await evaluate('__onlineTest.comparison()');
 assert.equal(highLow.code,'HILO');assert.equal(highLow.round,publicReveal.round);assert.equal(highLow.variant,'hl');
 assert.notEqual(highLow.ratio,publicReveal.ratio,'High/Low must prepare its own scene at the same round number');
 assert(Math.abs(highLow.ratio-highLow.expected)<.02,'Animation tally matches the new question');
 assert.match(highLow.prompt,/nails?.*hammer/i);
 assert.equal(highLow.canvases,1,'Only the current scene owns a canvas');
 console.log('Public Party browser passed at '+width+'px');
}}).catch(e=>{console.error(e);process.exitCode=1;});
