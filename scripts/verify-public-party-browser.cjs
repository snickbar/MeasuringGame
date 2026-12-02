const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const polish=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),sandbox={};
vm.runInNewContext(polish.slice(polish.indexOf('const dbStub='),polish.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',sandbox);
let html=fs.readFileSync('index.html','utf8').replace(/https:\/\/www.gstatic.com\/firebasejs\/10.13.0\//g,'/');
const injected=`
window.__onlineTest={join:async()=>{currentName='Sam';currentAvatar='av01';await joinOnlineParty();},
  state:()=>roomState,seat:()=>currentPlayerId,classic:()=>openClassicInfo(),leave:()=>leaveOnlineParty(),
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
function run(uid,action,extra={}){const next=reduceParty(state,uid,{action,...extra},now,deps);state=next.state;window.__publicSeed('publicViews',publicView(state));return next.result;}
const realFetch=window.fetch;window.fetch=async(url,opts)=>{if(!String(url).includes('cloudfunctions.net/publicParty'))return realFetch(url,opts);try{const data=JSON.parse(opts.body).data;return new Response(JSON.stringify({result:run('test',data.action,data)}),{status:200});}catch(e){return new Response(JSON.stringify({error:{message:e.message,status:'FAILED_PRECONDITION'}}),{status:400});}};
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
 '/test-party-engine.mjs':fs.readFileSync('functions/party-engine.mjs','utf8')
};
runFixture({html,modules,widths:[360,412],height:780,out:'output/public-party',check:async({evaluate,screenshot,width})=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<150&&!await evaluate('!!window.__onlineTest');i++)await wait(100);
 assert(await evaluate('!!window.__onlineTest'),'Game must load');
 await evaluate('window.__onlineTest.classic()');await wait(250);
 assert(await evaluate('!!document.getElementById("classic-online")'),'Online entry exists in Classic Party');
 await evaluate('window.__onlineTest.join()');await wait(800);
 assert(await evaluate('document.getElementById("lobby-screen").classList.contains("public-party")'),'Public lobby displayed');
 assert(await evaluate('document.getElementById("online-countdown").textContent.includes("30")'),'30-second default');
 assert(await evaluate('document.querySelectorAll("#player-list .player-frame-art").length===1'),'Equipped frame in lobby');
 assert(await evaluate('getComputedStyle(document.querySelector(".lobby-room-box")).display==="none"'),'No private invitation in public room');
 await screenshot('online-lobby-'+width+'.png');
 await evaluate('window.__onlineServer.friend()');await wait(300);
 assert(await evaluate('document.querySelector("[data-online=extend]").hidden'),'Extension only when alone');
 await evaluate('document.querySelector("[data-online=ready]").click()');await wait(250);
 assert.equal(await evaluate('window.__onlineTest.state().phase'),'waiting');
 await evaluate('window.__onlineServer.ready()');await wait(400);
 assert.equal(await evaluate('window.__onlineTest.state().phase'),'countdown');
 await evaluate('window.__onlineServer.advance(3100)');await wait(1000);
 assert.equal(await evaluate('window.__onlineTest.state().phase'),'question');
 assert(await evaluate('window.__onlineTest.state().currentQuestion.answer===undefined'),'Answer hidden on question screen');
 assert(await evaluate('document.querySelectorAll(".score-card .player-frame-art").length>=1'),'Frame preserved in play');
 await screenshot('online-question-'+width+'.png');
 await evaluate('window.__onlineTest.write("rooms/"+window.__onlineTest.code()+"/guesses/"+window.__onlineTest.seat(),7)');
 // Use the actual adapter reference so a legacy caller cannot bypass the service.
 assert(await evaluate('Object.values(window.__onlineTest.state().guesses||{}).includes(7)'),'Guess reaches trusted service');
 await evaluate('window.__onlineServer.leaveFriend()');
 for(let i=0;i<200&&await evaluate('window.__onlineTest.state().phase!=="final"');i++) {
   await evaluate('window.__onlineServer.advance(5000)');await wait(35);
 }
 assert.equal(await evaluate('window.__onlineTest.state().phase'),'final','All five rounds complete automatically');
 assert(await evaluate('document.getElementById("final-screen").classList.contains("active")'),'Final results visible');
 assert(await evaluate('document.querySelectorAll("#final-list .player-frame-art").length>=1'),'Equipped frame survives final results');
 await screenshot('online-final-'+width+'.png');
 await evaluate('window.__onlineTest.leave()');await wait(300);
 assert(await evaluate('document.getElementById("home-screen").classList.contains("active")'),'Leave returns home');
 console.log('Public Party browser passed at '+width+'px');
}}).catch(e=>{console.error(e);process.exitCode=1;});
