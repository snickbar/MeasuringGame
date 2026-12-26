// Runs the actual app with the existing isolated Firebase fixture. No live rooms/profiles are touched.
const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const harness=fs.readFileSync(path.join(__dirname,'verify-bluff-browser.cjs'),'utf8');
const {dbStub,authStub}=new Function('require','__dirname',harness.slice(0,harness.indexOf('const injected='))+';return {dbStub,authStub};')(require,__dirname);
const strictDB=dbStub.replace("function put(p,v){", "function put(p,v){if(p.startsWith('rooms/')){const check=(x)=>{if(x===undefined)throw Error('Firebase rejects undefined');if(x&&typeof x==='object')Object.values(x).forEach(check);};check(v);}");
const injected=String.raw`
function mayhemAdvanceDiag(){return window.__mayhemModule?.mayhemAdvance(roomState.mayhem,mayhemPool(),mayhemFamilies(),nowMs(),{force:true,describe:measurementQuestionPrompt});}
import * as mayhemModule from './anim/mayhem.mjs';window.__mayhemModule=mayhemModule;
window.__mayhemTest={
 ready:()=>!!myProfile?.stats?.gamesPlayed,
 diag:()=>{const n=mayhemAdvanceDiag();return {me:currentPlayerId,host:isHost,leaving:leavingGame,players:roomState.players,advance:n,commit:n?commitMayhem(roomState,roomState,n,currentPlayerId):null};},
 profile:()=>myProfile,state:()=>roomState,
 hub:()=>openPartyHub(),info:()=>openMayhemInfo(),item:id=>openItemPopup(id),flush:()=>careerLedger.flush(),
 start:async(count=3)=>{window.__mayhemClock=nowMs();currentRoomCode='MAYH';currentPlayerId='a';isHost=true;leavingGame=false;finalRendered=false;overlayReturnScreen=null;ALL_SCREEN_ELS.forEach(el=>el.classList.remove('active'));const players=Object.fromEntries(Array.from({length:count},(_,i)=>[i?'p'+i:'a',{name:i?'Guest '+i:'Test Player',avatar:i?'av19':'av07',isHost:i===0,connected:true,playerFrame:1,frameIndex:i+1,joinedAt:i+1}]));await set(ref(db,'rooms/MAYH'),{phase:'waiting',settings:{mode:'mayhem',totalRounds:5,hostTransferMode:'reassign',showTutorial:false},round:0,players});watchRoom('MAYH');await new Promise(r=>setTimeout(r,30));return startMayhemGame();},
 act:(actor,action,value)=>runTransaction(ref(db,'rooms/MAYH'),cur=>mayhemAction(cur,{actor,action,value,gameId:cur.gameId,round:cur.mayhem.round,stage:cur.mayhem.stage},window.__mayhemClock||nowMs(),mayhemPool(),measurementQuestionPrompt),{applyLocally:false}),
 inspectMaker:()=>{currentPlayerId=roomState.mayhem.maker||'a';isHost=!!roomState.players[currentPlayerId]?.isHost;mayhemUI.refresh();},
 host:()=>{currentPlayerId='a';isHost=true;mayhemUI.refresh();},
 staleBotMake:async()=>{const s=roomState.mayhem;window.__mayhemClock=nowMs();currentPlayerId='a';isHost=true;await update(ref(db,'rooms/MAYH'),{players:{...roomState.players,p1:{...roomState.players.p1,isBot:true}},mayhem:{...s,stage:'make',maker:'p1',guesses:{},startedAt:window.__mayhemClock-60000,endsAt:window.__mayhemClock-1000}});},
 cover:on=>{window.__covered=on;if(!window.__coverWatch){window.__coverWatch=new MutationObserver(()=>{if(window.__covered&&mayhemScreenEl.classList.contains('active')){mayhemScreenEl.classList.remove('active');mayhemUI.refresh();}});window.__coverWatch.observe(mayhemScreenEl,{attributes:true,attributeFilter:['class']});}mayhemScreenEl.classList.toggle('active',!on);mayhemUI.refresh();},
 expire:()=>{window.__mayhemClock=Math.max(window.__mayhemClock||nowMs(),roomState.mayhem.endsAt+1);},
 as:id=>{currentPlayerId=id;isHost=!!roomState.players[id]?.isHost;mayhemUI.refresh();},
 elapse:ms=>{window.__mayhemClock+=ms;mayhemUI.refresh();},
 pause:()=>togglePause(),next:expected=>!expected||roomState.mayhem.stage===expected?mayhemUI.advance(true):Promise.resolve(),
 repaint:()=>mayhemUI.refresh(),
 stackReveal:async()=>{const pool=[...mayhemPool()].filter(o=>o.mm>0).sort((a,b)=>a.mm-b.mm),n=pool.length,ids=[Math.floor(n*.35),Math.floor(n*.72),Math.floor(n*.8)].map(i=>pool[i].id),s=roomState.mayhem,q=mayhemModule.mayhemQuestion({rules:['double'],cards:ids,scale:1},ids,mayhemPool(),measurementQuestionPrompt);currentPlayerId='a';isHost=true;window.__mayhemClock=nowMs();await update(ref(db,'rooms/MAYH'),{phase:'mayhem',mayhem:{...s,stage:'animation',q,maker:'p1',guesses:{},startedAt:window.__mayhemClock,endsAt:window.__mayhemClock+40000}});},
 longQuestion:async()=>{const objects=[...mayhemPool()].sort((a,b)=>b.name.length-a.name.length).slice(0,3),ids=objects.map(o=>o.id),s=roomState.mayhem,q=mayhemModule.mayhemQuestion({rules:['double'],cards:ids,scale:4},ids,mayhemPool(),measurementQuestionPrompt);currentPlayerId='a';isHost=true;await update(ref(db,'rooms/MAYH'),{phase:'mayhem',mayhem:{...s,stage:'question',q,maker:'p1',guesses:{},startedAt:window.__mayhemClock,endsAt:window.__mayhemClock+60000}});},
 recap:async()=>{const s=roomState.mayhem;currentPlayerId='a';isHost=true;window.__mayhemClock=nowMs();await update(ref(db,'rooms/MAYH'),{phase:'mayhem',mayhem:{...s,stage:'make',round:2,maker:'p1',previous:s.history.r1.q,rules:[],startedAt:window.__mayhemClock,endsAt:window.__mayhemClock+10000}});},
 rotate:()=>{window.__mayhemClock+=7100;},
 preview:async(stage)=>{await window.__mayhemTest.start();await new Promise(r=>setTimeout(r,40));const s=roomState.mayhem;if(stage==='make'){window.__mayhemTest.inspectMaker();return;}if(stage==='wait'){currentPlayerId=s.order.find(id=>id!==s.maker);isHost=false;mayhemUI.refresh();return;}const ids=s.cards.slice(0,2);await window.__mayhemTest.act(s.maker,'select',ids);if(stage==='question'){currentPlayerId=roomState.mayhem.order.find(id=>id!==roomState.mayhem.maker);isHost=false;mayhemUI.refresh();return;}const answer=roomState.mayhem.q.answer;await window.__mayhemTest.act(roomState.mayhem.order.find(id=>id!==roomState.mayhem.maker),'guess',answer);window.__mayhemTest.host();await window.__mayhemTest.next();await window.__mayhemTest.expire();await window.__mayhemTest.next();},
};
`;
let source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
source=source.replace(/mayhemUI=createMayhemUI\(([\s\S]*?)now:nowMs,/,(_,part)=>'mayhemUI=createMayhemUI('+part+'now:()=>window.__mayhemClock||nowMs(),');
source=source.replace(/(mayhemUI=createMayhemUI[\s\S]*?transact:\(expected,next,host\)=>)/,prefix=>prefix+'window.__mayhemFail?(window.__mayhemFailures=(window.__mayhemFailures||0)+1,Promise.reject(Error("offline"))):');
source=source.replace('cueForRun:()=>audioLifecycle.guard(playAnimCue)','cueForRun:()=>audioLifecycle.guard(c=>{(window.__mayhemCues||=[]).push(c.name);playAnimCue(c);})');
source=source.replace('clock:animClock,reduced:prefersReducedMotion','clock:()=>window.__mayhemClock||animClock(),reduced:prefersReducedMotion').replace('cur,a,nowMs(),mayhemPool()','cur,a,window.__mayhemClock||nowMs(),mayhemPool()');
source=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',injected+'\n</script>\n</body>');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname==='/test'){res.setHeader('Content-Type','text/html');return res.end(source);}if(url.pathname.startsWith('/__fake/')){res.setHeader('Content-Type','text/javascript');return res.end(url.pathname.endsWith('app.mjs')?'export const initializeApp=()=>({});':url.pathname.endsWith('db.mjs')?strictDB:authStub);}const f=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end();}try{res.setHeader('Content-Type',({'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf'})[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404);res.end();}});
const assert=(v,m)=>{if(!v)throw Error(m);};
server.listen(0,'127.0.0.1',async()=>{let browser,lastPage;try{
 browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});fs.mkdirSync(path.join(root,'output/mayhem-tests'),{recursive:true});
 for(const [width,height] of [[360,640],[360,740],[390,650],[392,830],[412,915]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];lastPage=page;page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{
   window.__mayhemMedia=[];window.__mayhemBuffers=0;
   HTMLMediaElement.prototype.play=function(){window.__mayhemMedia.push(this.src);return Promise.resolve();};
   const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.__mayhemBuffers++;return start.apply(this,args);};
  });await page.goto('http://127.0.0.1:'+server.address().port+'/test');await page.waitForFunction(()=>window.__mayhemTest?.ready());
  await page.evaluate(()=>window.__mayhemTest.hub());assert(await page.locator('#party-content .sh-card#pm-mayhem').count()===1,'One Mayhem entry in Party menu');await page.locator('#pm-mayhem').click();await page.waitForSelector('#mayhem-start');assert((await page.locator('#teamvteam-content').innerText()).includes('30 seconds'),'Rules shown');
  assert(await page.evaluate(()=>window.__mayhemTest.start(2))===false&&await page.evaluate(()=>window.__mayhemTest.state().phase)==='waiting','Maker Mayhem will not start with only 2 players');
  await page.evaluate(()=>window.__mayhemTest.start());await page.waitForFunction(()=>window.__mayhemTest.state().phase==='mayhem');
 { // Minimized past the pick deadline: a bot's late pick is refused and must not block the timeout that moves the game on.
  await page.evaluate(()=>window.__mayhemTest.staleBotMake());await page.waitForFunction(()=>window.__mayhemTest.state().mayhem.stage!=='make',null,{timeout:6000}).catch(()=>{throw Error('A bot pick that is already late blocked the timeout: the game is stuck after minimizing');});
  await page.evaluate(()=>window.__mayhemTest.start());await page.waitForFunction(()=>window.__mayhemTest.state().phase==='mayhem');
 }
 { // The host opens Settings/Stats (the Mayhem screen is covered): the room must keep moving, like the other modes.
  await page.evaluate(()=>{window.__mayhemTest.cover(true);window.__mayhemTest.expire();});
  await page.waitForFunction(()=>window.__mayhemTest.state().mayhem.stage!=='intro',null,{timeout:6000}).catch(()=>{throw Error('A host with an overlay open froze the room (Mayhem clock stopped when the screen was covered)');});
  await page.evaluate(()=>window.__mayhemTest.cover(false));await page.evaluate(()=>window.__mayhemTest.start());await page.waitForFunction(()=>window.__mayhemTest.state().phase==='mayhem');
 }

  const stage=()=>page.evaluate(()=>window.__mayhemTest.state().mayhem.stage);
  const step=async()=>{await page.evaluate(()=>window.__mayhemTest.host());const old=await stage();await page.evaluate(()=>window.__mayhemTest.expire());await page.evaluate(()=>window.__mayhemTest.next());await page.waitForFunction(old=>window.__mayhemTest.state().mayhem.stage!==old,old,{timeout:20000});};
  for(let turn=1;turn<=7;turn++){
   await page.evaluate(()=>window.__mayhemTest.host());
   if(turn<=3)assert(await page.locator('.mm-wheel-scene').count()===0,'No wheel anywhere in first lap');
   while(['intro','spin','rule'].includes(await stage())){
    if(await stage()==='spin'){
     const wheel=page.locator('.mm-wheel-scene.spinning');
     await page.emulateMedia({reducedMotion:'reduce'});
     assert(await wheel.getAttribute('data-mm-landed')==='0','Rules stay hidden before the wheel lands');
     assert(await wheel.locator('.mm-wheel-result').first().isHidden(),'First twist is unreadable before landing, including reduced motion');
     await page.emulateMedia({reducedMotion:'no-preference'});
     await page.screenshot({path:path.join(root,'output/mayhem-tests/spin-'+width+'.png')});
     if(turn===7&&width===360&&height===640){
      await page.evaluate(()=>window.__mayhemTest.elapse(5200));
      await page.waitForSelector('.mm-wheel-scene[data-mm-landed="1"] .mm-twist-a .mm-wheel-result');
      assert(await wheel.locator('.mm-twist-b .mm-wheel-result').isHidden(),'Second twist stays hidden during the first landing');
     }
    }
    if(await stage()==='rule'){await page.waitForTimeout(750);assert(await page.locator('.mm-rule-poster img').evaluateAll(ns=>ns.every(n=>n.complete&&n.naturalWidth>100)),'Large matching rule artwork loaded');await page.screenshot({path:path.join(root,'output/mayhem-tests/rule-'+width+'.png')});}
    await step();
   }
   const state=await page.evaluate(()=>window.__mayhemTest.state().mayhem);
   if(state.stage==='make'){
    assert(state.endsAt-state.startedAt===30000,'Maker has 30 seconds');
    if(turn===1){
     await page.evaluate(id=>window.__mayhemTest.as(id),state.order.find(id=>id!==state.maker));await page.waitForTimeout(120);
     assert(await page.locator('.mm-wheel-scene').count()===0,'First waiting screen has no wheel');assert(await page.locator('.mm-chameleon').count()===1,'One mascot beside timer');
     const c=page.locator('.mm-time-mascot canvas');
     await page.waitForSelector('.mm-time-mascot canvas[data-renderer=drawn]');
     const seen=new Set([await c.getAttribute('data-frame')]);await page.locator('[data-mm-mascot]').click();
     for(let i=0;i<6;i++){await page.waitForTimeout(72);seen.add(await c.getAttribute('data-frame'));}
     assert(await c.getAttribute('data-reaction-kind')==='tap'&&seen.size>=3,'Tap plays its drawn gesture');
     assert(await page.locator('.mm-first-wait .mm-time-mascot').evaluate(n=>n.getBoundingClientRect().right<=n.parentElement.getBoundingClientRect().right),'Chameleon is inside the first wait scene');
     await page.screenshot({path:path.join(root,'output/mayhem-tests/mascot-wait-'+width+'.png')});
    }
   await page.evaluate(()=>window.__mayhemTest.inspectMaker());assert(await page.locator('[data-mm-select]').count()===6,'Six options');
    if(turn===1){
     await page.locator('[data-mm-select]').nth(0).click({force:true});await page.locator('[data-mm-select]').nth(1).click({force:true});await page.locator('[data-mm-select]').nth(0).click({force:true});assert(await page.locator('[data-mm-select][aria-pressed=true]').count()===1,'Tap deselects');await page.locator('[data-mm-select]').nth(2).click({force:true});
     assert(!await page.locator('[data-mm-confirm]').isDisabled(),'Replacement confirm');assert(await page.locator('[data-mm-confirm]').evaluate(e=>e.getBoundingClientRect().bottom<=document.getElementById('bottom-toolbar').getBoundingClientRect().top),'Maker confirmation clears tray');await page.screenshot({path:path.join(root,'output/mayhem-tests/maker-'+width+'.png')});await page.locator('[data-mm-confirm]').click();
    }else{const selected=await page.evaluate(async()=>{const m=await import('/anim/mayhem.mjs');return m.automaticMayhemSelection(window.__mayhemTest.state().mayhem);});await page.evaluate(({maker,selected})=>window.__mayhemTest.act(maker,'select',selected),{maker:state.maker,selected});}
   }
   await page.waitForFunction(()=>window.__mayhemTest.state().mayhem.stage==='preview');
   if(turn===1){await page.waitForTimeout(300);const fly=await page.evaluate(()=>{const names=document.getAnimations().map(a=>a.animationName),border=getComputedStyle(document.querySelector('.mm-prompt'));return {arrive:document.querySelector('.mm-content')?.hasAttribute('data-mm-arrive'),fly:names.includes('mm-q-fly'),shake:names.includes('mm-q-shake'),wide:document.documentElement.scrollWidth<=innerWidth,rim:parseFloat(border.borderTopWidth)>=4&&border.boxShadow!=='none'};});assert(fly.arrive&&fly.fly&&fly.shake,'The question flies in and shakes its box '+JSON.stringify(fly));assert(fly.wide,'The flying question never widens the page');assert(fly.rim,'The question box has its chunky rim');}
   await step();
   const q=await page.evaluate(()=>window.__mayhemTest.state().mayhem);
   if(turn===1){
    await page.evaluate(id=>window.__mayhemTest.as(id),q.order.find(id=>id!==q.maker));await page.waitForSelector('#mm-submit');assert(await page.evaluate(()=>!document.querySelector('.mm-content[data-mm-arrive]')),'The question does not fly in a second time');await page.locator('.dc-key[data-k="7"]').dispatchEvent('pointerdown',{button:0});assert(await page.locator('.mm-display').innerText()==='7','Touch-down types once');await page.waitForTimeout(100);
    const fits=await page.locator('#mm-submit').evaluate(e=>({bottom:e.getBoundingClientRect().bottom,limit:document.getElementById('bottom-toolbar').getBoundingClientRect().top,width:document.documentElement.scrollWidth,screen:innerWidth,key:document.querySelector('.mm-input-pad .dc-key').getBoundingClientRect().height}));assert(fits.bottom<=fits.limit+1,'Keypad/Lock fit '+JSON.stringify(fits));assert(fits.key>=40,'Comfortable key height');assert(fits.width<=fits.screen+1,'No sideways overflow');await page.screenshot({path:path.join(root,'output/mayhem-tests/question-'+width+'.png')});
   }
   {const guessers=q.order.filter(id=>id!==q.maker);for(const [i,id] of guessers.entries()){
     await page.evaluate(({id,answer})=>window.__mayhemTest.act(id,'guess',answer),{id,answer:q.q.answer});
     if(turn===1&&i===0){await page.evaluate(m=>window.__mayhemTest.as(m),q.maker);await page.waitForTimeout(500);const board=await page.evaluate(()=>({title:document.querySelector('.mm-wait-title')?.innerText||'',seats:document.querySelectorAll('.mm-seat').length,inSeats:document.querySelectorAll('.mm-seat[data-in=true]').length,count:document.querySelector('.mm-ready-count')?.innerText,fill:document.querySelector('.mm-ready-count')?.style.getPropertyValue('--mm-fill'),fit:(document.querySelector('.mm-wait')?.getBoundingClientRect().bottom??9999)<=document.getElementById('bottom-toolbar').getBoundingClientRect().top+1}));assert(/Your pair is in play/.test(board.title)&&board.seats===guessers.length&&board.inSeats===1&&board.count==='1 / '+guessers.length+' guesses in','Maker waiting board shows a seat per guesser and who locked in '+JSON.stringify(board));assert(board.fit,'Waiting board stays above the toolbar '+JSON.stringify(board));await page.screenshot({path:path.join(root,'output/mayhem-tests/waiting-'+width+'.png')});}
   }}
   await page.evaluate(()=>window.__mayhemTest.host());await page.evaluate(()=>window.__mayhemTest.elapse(1100));await page.evaluate(()=>window.__mayhemTest.next('question'));await page.waitForFunction(()=>window.__mayhemTest.state().mayhem.stage==='locked');assert(await page.locator('[data-mm-pick]').count()===0,'No Second Chance');await step();
   assert(await stage()==='animation','Animated comparison stage');
   if(turn===1){await page.waitForSelector('#mm-animation-stage[data-ready=true] canvas',{timeout:25000});if(width===360&&height===640){
     await page.evaluate(()=>{window.__mayhemCues=[];window.__mayhemBuffers=0;});
     for(let n=0;n<60;n++){await page.evaluate(()=>window.__mayhemTest.elapse(100));await page.waitForTimeout(20);}
     assert(await page.evaluate(()=>window.__mayhemCues.length)>0,'Live-scoped measuring cues reach sound router');assert(await page.evaluate(()=>window.__mayhemBuffers)>0,'Decoded reveal audio sources actually start');
    }
    await page.evaluate(()=>window.__mayhemTest.elapse(1500));await page.waitForTimeout(300);const first=await page.locator('#mm-animation-stage canvas').evaluate(c=>c.toDataURL());await page.evaluate(()=>window.__mayhemTest.elapse(1200));await page.waitForTimeout(250);assert(first!==await page.locator('#mm-animation-stage canvas').evaluate(c=>c.toDataURL()),'Comparison canvas moves');await page.screenshot({path:path.join(root,'output/mayhem-tests/animation-'+width+'.png')});}
   await step();assert(await stage()==='reveal','Answers follow animation');
   assert(await page.locator('[data-mm-answer]').first().evaluate(n=>n.classList.contains('mm-winning-answer')),'Winning answer is first');
   assert(await page.locator('.mm-winners .mm-winner-card').count()>=1&&await page.locator('.mm-points-notice').count()===1,'Winner shown big on top with the points notice');
   assert(await page.locator('.mm-pyramid .mm-mini.player-frame-host').count()===(await page.locator('[data-mm-answer]').count())-(await page.locator('.mm-winner-card').count()),'Every losing guess is a framed mini card in the pyramid');
   if(turn===1){await page.evaluate(()=>{window.__mayhemMedia=[];window.__mayhemTest.elapse(2100);});await page.waitForTimeout(260);assert(await page.evaluate(()=>window.__mayhemMedia.some(x=>x.includes('roundwin'))),'Answer winner gets audible celebration');}
   const before=await page.evaluate(()=>JSON.stringify(window.__mayhemTest.state().mayhem.scores));await page.evaluate(()=>window.__mayhemTest.repaint());assert(await page.evaluate(()=>JSON.stringify(window.__mayhemTest.state().mayhem.scores))===before,'No rescore');assert(await page.locator('[data-mm-next]').isDisabled(),'Five seconds to read before Continue');await step();assert(await stage()==='summary','Round summary');
   assert(await page.locator('.mm-rank-entry').count()===3,'Active leaderboard');
   if(turn===1){await page.evaluate(()=>{window.__mayhemMedia=[];});for(let i=0;i<5;i++){await page.evaluate(()=>window.__mayhemTest.elapse(250));await page.waitForTimeout(220);}assert(await page.evaluate(()=>window.__mayhemMedia.some(x=>x.includes('tally.mp3'))&&window.__mayhemMedia.some(x=>x.includes('tallyend.mp3'))),'Summary count and settle sounds play');}
   assert(await page.locator('.mm-summary-player.player-frame-host>.player-frame-art').count()===3,'Every leaderboard frame stays');await page.evaluate(()=>window.__mayhemTest.elapse(1300));await page.waitForTimeout(900);assert(await page.locator('[data-mm-score]').evaluateAll(ns=>ns.every(n=>n.textContent===n.dataset.mmScore)),'Score count-up completes');await page.screenshot({path:path.join(root,'output/mayhem-tests/summary-'+width+'.png')});await step();
  }
  await page.waitForFunction(()=>window.__mayhemTest.state().phase==='final');
  await page.waitForSelector('.pd-m-mayhem canvas[data-renderer=drawn]');
  await page.evaluate(()=>window.__mayhemTest.flush());await page.waitForTimeout(200);
  assert(await page.evaluate(()=>!!window.__mayhemTest.profile().modeStats.mayhem),'Mayhem stats saved');await page.evaluate(()=>window.__mayhemTest.item('banana'));await page.locator('[data-od-tab=measure]').click();assert(await page.locator('#od-panel').innerText().then(t=>t.includes('Measured')),'Measurement view');await page.locator('[data-od-tab=facts]').click();assert(await page.locator('.od-facts li').count()===3,'Fact collection view');assert(await page.locator('#item-popup').count()===1,'One popup');await page.locator('.od-close').click();
  await page.evaluate(()=>window.__mayhemTest.recap());await page.waitForSelector('.mm-fact');await page.waitForTimeout(300);const firstFact=await page.locator('.mm-fact').innerText(),unlocked=await page.evaluate(()=>JSON.stringify(window.__mayhemTest.profile().objectFacts));assert(!firstFact.includes('uncovered'),'No fact counter');await page.evaluate(()=>window.__mayhemTest.rotate());await page.waitForTimeout(350);assert(await page.locator('.mm-fact').innerText()!==firstFact,'Previous objects rotate after seven seconds');assert(await page.evaluate(()=>JSON.stringify(window.__mayhemTest.profile().objectFacts))===unlocked,'Recap does not uncover another fact');assert(await page.locator('.mm-player.player-frame-host>.player-frame-art').count()>=1,'Waiting Maker keeps equipped frame');await page.screenshot({path:path.join(root,'output/mayhem-tests/wait-'+width+'.png')});

  if(width===360&&height===640){
   await page.evaluate(()=>{window.__mayhemFail=true;window.__mayhemFailures=0;});await page.evaluate(()=>window.__mayhemTest.expire());await page.evaluate(()=>window.__mayhemTest.next());await page.waitForTimeout(700);assert(await page.evaluate(()=>window.__mayhemFailures)===1,'Connection retry backs off instead of flashing every tick');assert((await page.locator('.mm-error').innerText()).includes('Retrying'),'One stable inline connection message');await page.evaluate(()=>{window.__mayhemFail=false;window.__mayhemTest.elapse(2100);});await page.evaluate(()=>window.__mayhemTest.next());await page.waitForTimeout(150);assert(await page.locator('.mm-error').innerText()==='','Recovered connection clears message');
   await page.evaluate(()=>window.__mayhemTest.start(10));while(await stage()!=='summary')await step();await page.evaluate(()=>window.__mayhemTest.elapse(1300));await page.waitForTimeout(1600);assert(await page.locator('.mm-rank-entry').count()===10,'Ten active leaderboard rows');const last=page.locator('.mm-rank-entry').last();await last.scrollIntoViewIfNeeded();assert(await last.evaluate(e=>e.getBoundingClientRect().top<innerHeight),'Last leaderboard row scrolls into view');await page.screenshot({path:path.join(root,'output/mayhem-tests/ten-player-summary.png')});
  }

  await page.evaluate(()=>window.__mayhemTest.longQuestion());await page.waitForSelector('#mm-submit');await page.waitForTimeout(120);assert(await page.locator('#mm-submit').evaluate(e=>e.getBoundingClientRect().bottom<=document.getElementById('bottom-toolbar').getBoundingClientRect().top+1),'Longest multi-object question keeps keypad on screen');
  assert(await page.evaluate(()=>!document.querySelector('.mm-heading')&&!/Maker Mayhem/.test(document.querySelector('#mayhem-content').innerText)),'No Maker Mayhem banner on the party pages');
  assert(await page.evaluate(()=>{const c=document.querySelector('#mayhem-content .mm-content'),b=getComputedStyle(c).backgroundColor;return b==='rgba(0, 0, 0, 0)'||b==='transparent';}),'No solid box floats over the background');
  assert(await page.evaluate(()=>{const u=document.querySelector('.mm-unit-box'),k=document.querySelector('.mm-stack-box');return u&&k&&!u.contains(k)&&k.querySelectorAll('img').length===2&&u.querySelectorAll('img').length===1;}),'Double Stack: small object in its own box, stacked objects share one box');
  await page.evaluate(()=>window.__mayhemTest.stackReveal());await page.waitForSelector('#mm-animation-stage[data-ready=true] .mm-stack-intro');
  await page.evaluate(()=>window.__mayhemTest.elapse(400));await page.waitForTimeout(120);
  const introBoxes=()=>page.evaluate(()=>[...document.querySelectorAll('.mm-stack-intro .mm-stack-piece')].map(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,opacity:+getComputedStyle(e).opacity};}));
  let landing=await introBoxes();assert(landing.length===2,'Stack reveal drops both stacked objects');
  assert(await page.evaluate(()=>{const o=document.querySelector('.mm-stack-intro'),c=getComputedStyle(o).backgroundColor;return c==='rgba(0, 0, 0, 0)'||c==='transparent';}),'Stack drop plays over the real scene background, not a plain colour');
  assert(await page.evaluate(()=>(window.__mayhemCues||[]).includes('swipe')),'Each stacked object falls with a whoosh');
  await page.evaluate(()=>window.__mayhemTest.elapse(900));await page.waitForTimeout(120);landing=await introBoxes();
  assert(landing[0].opacity===1&&landing[0].height>landing[1].height,'Biggest stacked object lands first and is the biggest');
  await page.evaluate(()=>window.__mayhemTest.elapse(700));await page.waitForTimeout(120);landing=await introBoxes();
  assert(landing.every(b=>b.opacity===1)&&Math.abs(landing[1].bottom-landing[0].top)<8,'Second object lands on top of the first');
  await page.evaluate(()=>window.__mayhemTest.elapse(160));await page.waitForTimeout(100);
  assert(await page.evaluate(()=>!document.querySelector('.mm-stack-intro')&&!!document.querySelector('#mm-animation-stage canvas')),'After the landing the normal unit-stacking animation takes over');
  if(width===360&&height===640){
   await page.evaluate(async()=>{const {createMayhemChameleon}=await import('/anim/mayhem-chameleon.mjs');const c=document.createElement('canvas');c.id='mascot-review';c.width=350;c.height=410;c.style.cssText='position:fixed;left:0;top:0;width:350px;height:410px;z-index:99999;background:#fff4d9';document.body.append(c);window.__mascotReview=createMayhemChameleon();await window.__mascotReview(c,['#9fc959'],false);window.__mascotReview.react();});
   await page.waitForTimeout(850);await page.locator('#mascot-review').screenshot({path:path.join(root,'output/mayhem-tests/mascot-wink-detail.png')});await page.evaluate(()=>{window.__mascotReview.stop();document.getElementById('mascot-review').remove();});
  }
  assert(!errors.length,errors.join('\n'));console.log('PASS '+width+'×'+height+': Party entry, real seven-turn match, selection replacement, keypad touch-down/fit, 30s picks, 5s buffers, spinning wheel, real animation, leaderboard, finale, stats and tabbed Objects');await page.close();
 }
 }catch(e){console.error(e);if(lastPage)console.error(JSON.stringify(await lastPage.evaluate(()=>({state:window.__mayhemTest.state(),text:document.getElementById('mayhem-content').innerText,active:[...document.querySelectorAll('.screen.active')].map(e=>e.id),scroll:scrollY,boxes:[...document.querySelectorAll('#mayhem-content .mm-content,#mayhem-content .mm-content>*,[data-mm-select],#bottom-toolbar')].map(e=>({c:e.className,r:JSON.parse(JSON.stringify(e.getBoundingClientRect())),css:getComputedStyle(e).height}))})),null,2));process.exitCode=1;}finally{await browser?.close();server.close();}});
