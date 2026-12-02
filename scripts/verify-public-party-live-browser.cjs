// Real browser buttons and real public callable, with a temporary identity.
// Local profile writes stay in the fixture; no credentials are printed/saved.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
assert.equal(process.env.PUBLIC_PARTY_LIVE_TEST,'1','Explicit live test only');
// Always enforce the real shipped policy; development HTML has no CSP.
process.env.MG_PACKED='1';
const source=fs.readFileSync('index.html','utf8'),apiKey=source.match(/apiKey:\s*"([^"]+)"/)[1],databaseURL=source.match(/databaseURL:\s*"([^"]+)"/)[1];
const endpoint='https://us-central1-measuring-game.cloudfunctions.net/publicParty';
let user;
(async()=>{
 const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});
 assert(response.ok,'Temporary sign-in works');user=await response.json();
 const polish=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),sandbox={};
 vm.runInNewContext(polish.slice(polish.indexOf('const dbStub='),polish.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',sandbox);
 const auth=sandbox.parts.authStub.replace('({currentUser:null})',`({currentUser:{uid:${JSON.stringify(user.localId)},isAnonymous:true,getIdToken:async()=>${JSON.stringify(user.idToken)}},authStateReady:async()=>{}})`);
 let html=source.replace(/https:\/\/www.gstatic.com\/firebasejs\/10.13.0\//g,'/');
 html=html.replace('  import { createPublicParty,','  import "/live-browser-service.mjs";\n  import { createPublicParty,');
 html=html.replace(/(<\/script>)(\s*<\/body>)/,`\nwindow.__liveFlow={open:()=>{currentName='OnlineCheck';openClassicInfo();},state:()=>roomState};\n$1$2`);
 const mirror=`const realFetch=window.fetch;window.fetch=async(url,options)=>{const response=await realFetch(url,options);if(String(url).includes('cloudfunctions.net/publicParty')&&response.ok){const payload=await response.clone().json(),code=(payload.result||payload.data)?.code;if(code){const result=await realFetch(${JSON.stringify(databaseURL.replace(/\/$/,''))}+'/publicViews/rooms/'+code+'.json?auth='+encodeURIComponent(${JSON.stringify(user.idToken)}));if(result.ok)window.__publicSeed('publicViews/rooms/'+code,await result.json());}}return response;};`;
 await runFixture({html,widths:[390],height:844,out:'output/public-party',modules:{
  '/firebase-app.js':'export const initializeApp=()=>({options:{projectId:"measuring-game"}});',
  '/firebase-database.js':sandbox.parts.dbStub+'\nwindow.__publicSeed=(p,v)=>{put(p,v);notify(p);};',
  '/firebase-auth.js':auth,
  '/live-browser-service.mjs':mirror
 },check:async({evaluate,screenshot})=>{
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   for(let i=0;i<150&&!await evaluate('!!window.__liveFlow');i++)await wait(100);
   assert(await evaluate('!!window.__liveFlow'),'Game loaded');
   assert(await evaluate('!!document.querySelector(\'meta[http-equiv="Content-Security-Policy"]\')'),'Live browser test must enforce shipped security policy');
   await evaluate('window.__liveFlow.open()');await wait(200);
   await evaluate('document.getElementById("classic-online").click()');await wait(250);
   await evaluate('document.getElementById("join-lobby-btn").click()');
   for(let i=0;i<150&&!await evaluate('!!window.__liveFlow.state().settings?.publicMatch');i++)await wait(200);
   assert(await evaluate('!!window.__liveFlow.state().settings?.publicMatch'),'Actual Play Online button reaches live lobby: '+await evaluate('document.getElementById("name-avatar-status").textContent'));
   assert(await evaluate('document.getElementById("lobby-screen").classList.contains("active")'),'Live waiting lobby is visible');
   await screenshot('online-live-buttons-390.png');
   console.log('Live browser: Classic Party → Play Online → avatar confirmation → real online lobby passed.');
 }});
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{
 if(!user)return;
 try {
   const request=async data=>{const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+user.idToken},body:JSON.stringify({data})});return r.json();};
   const payload=await request({action:'join',player:{name:'OnlineCheck',avatar:'av01'}}),code=(payload.result||payload.data)?.code;
   if(code)await request({action:'leave',code});
 } finally {
   await fetch('https://identitytoolkit.googleapis.com/v1/accounts:delete?key='+apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:user.idToken})});
 }
});
