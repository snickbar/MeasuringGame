// Review ask in the game: Settings has Rate (Play Store page, stops the automatic ask) and Send feedback (email); after a good finished
// game the automatic ask waits for Home with no level-up pop-ups showing, asks Google once, and never shows on the website.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),fixture=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),context={};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='),fixture.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',context);
const api=`window.__rv={ready:()=>!!myProfile.stats?.gamesPlayed,run:(code)=>eval(code)};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',api+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,height:740,widths:[390],out:'output/review-ask',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':context.parts.dbStub,'/__fake/auth.mjs':context.parts.authStub},check:async({evaluate,screenshot})=>{
 for(let i=0;i<400&&!await evaluate('window.__rv?.ready()');i++)await wait(20);await wait(400);
 await evaluate("document.querySelector('[data-skip]')?.click();document.querySelectorAll('dialog[open]').forEach(d=>d.close())");
 // A stand-in for Google's review plugin, and four earlier games three days ago.
 await evaluate(`window.__asked=0;__rv.run("reviewPlugin=()=>({requestReview:()=>{window.__asked++;return Promise.resolve()}});levelUpWaiting.length=0;levelUpOpen=false");
  localStorage.setItem('mg_review',JSON.stringify({first:Date.now()-3*86400000,games:4,good:false,asks:0,lastAt:0,lastGames:0,done:false}))`);
 // A bad fifth game: no ask.
 await evaluate(`__rv.run("careerLedger.save({kind:'match',key:'rv1',mode:'quick',t:Date.now(),won:false,place:4,accuracy:40,opponents:['easy','easy','easy']})")`);await wait(2500);
 assert.equal(await evaluate('__asked'),0,'no ask after a bad game');
 // A win while a level-up pop-up is waiting: the ask waits for it.
 await evaluate(`__rv.run("levelUpOpen=true;levelUpWaiting.push({from:3,to:3,coins:100,pulls:1})");__rv.run("careerLedger.save({kind:'match',key:'rv2',mode:'quick',t:Date.now(),won:true,place:1,accuracy:70,opponents:['easy']})")`);await wait(2500);
 assert.equal(await evaluate('__asked'),0,'the ask waits while a level-up pop-up is waiting');
 await evaluate(`__rv.run("levelUpOpen=false;pumpLevelUps()")`);await wait(800);
 assert(await evaluate("!!document.getElementById('levelup-overlay')"),'the level-up shows first');
 await evaluate("document.getElementById('lu-close').click();document.querySelectorAll('dialog[open]').forEach(d=>d.close())");await wait(2600);
 assert.equal(await evaluate('__asked'),1,'then Google is asked once');
 const st=JSON.parse(await evaluate("localStorage.getItem('mg_review')"));assert(st.asks===1&&!st.good&&st.games===6,'the ask is recorded: '+JSON.stringify(st));
 await evaluate(`__rv.run("careerLedger.save({kind:'match',key:'rv3',mode:'quick',t:Date.now(),won:true,place:1,accuracy:90,opponents:['easy']})")`);await wait(2600);
 assert.equal(await evaluate('__asked'),1,'not again right away');
 // The website (no plugin): nothing is shown and nothing is counted.
 await evaluate(`__rv.run("reviewPlugin=()=>null");localStorage.setItem('mg_review',JSON.stringify({first:Date.now()-3*86400000,games:9,good:false,asks:0,lastAt:0,lastGames:0,done:false}));__rv.run("careerLedger.save({kind:'match',key:'rv4',mode:'quick',t:Date.now(),won:true,place:1,accuracy:90,opponents:['easy']})")`);await wait(2600);
 const web=JSON.parse(await evaluate("localStorage.getItem('mg_review')"));assert(web.asks===0&&!web.good,'website: no ask counted');
 // Settings rows.
 await evaluate(`window.__opened=[];window.open=(u)=>{window.__opened.push(u);return null};__rv.run("showScreen(settingsScreen)")`).catch(()=>{});
 await evaluate(`document.getElementById('toolbar-settings-btn')?.click()`);await wait(500);
 const rows=await evaluate(`[...document.querySelectorAll('#settings-support-card .settings-nav-row')].map(b=>{const r=b.getBoundingClientRect();return {t:b.innerText.replace(/\\s+/g,' ').trim(),w:r.width,h:r.height}})`);
 assert.equal(rows.length,2,'Rate and Send feedback rows');assert.match(rows[0].t,/Rate Size Em Up!/);assert.match(rows[1].t,/SizeEmUpGame@gmail\.com/);assert(rows.every(r=>r.w>200&&r.h>=50),'rows are full size');
 await evaluate(`document.getElementById('settings-support-card').scrollIntoView({block:'center'})`);await wait(300);await screenshot('settings-rows.png');
 await evaluate(`document.getElementById('settings-rate-btn').click()`);
 assert.deepEqual(await evaluate('__opened'),['https://play.google.com/store/apps/details?id=com.vazostudios.sizeemup'],'Rate opens the Play Store page');
 assert.equal(JSON.parse(await evaluate("localStorage.getItem('mg_review')")).done,true,'Rate stops the automatic ask');
 console.log({pass:true});
}}).catch(e=>{console.error(e);process.exitCode=1});
