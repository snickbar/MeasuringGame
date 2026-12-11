const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),old=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(old.slice(old.indexOf('const dbStub='),old.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
const {dbStub,authStub,injected}=scope.parts;
const extra=String.raw`
const refineBluff=await import('/anim/bluff-ui.mjs');
const refineReactions=await import('/anim/bluff-reactions.mjs');
const refineMonthly=await import('/anim/monthly-reactions.mjs');
window.__refine={
 monthlyPose:()=>{const el=document.querySelector('[data-mascot-id=monthlyrefined]');return refineMonthly.monthlyReaction(el.dataset.mascotMood,el.dataset.mascotVariant)?.pose??({pleased:3,cheer:3,deflated:6,puzzled:7}[el.dataset.mascotMood]);},
 bluffPose:()=>{const el=document.querySelector('[data-mascot-id=bluffrefined]');return refineReactions.bluffReaction(el.dataset.mascotMood,el.dataset.mascotVariant).pose;},
 reduce:v=>{localStorage.setItem('mg_motion',v?'reduce':'full');document.documentElement.dataset.motion=v?'reduce':'full';},
 monthly:value=>{ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));monthlyScreenEl.classList.add('active');const q={unitId:'donut',targetId:'watermelon',answer:10,prompt:'Review question'};mo={key:'2026-12',level:1,phase:'reveal',guesses:[value],questions:[q]};monthlyContentEl.innerHTML='<div id="mo-stage"></div><div id="refine-result"></div><button id="mo-skip">Skip</button>';monthlyShowGuess(mo,document.getElementById('refine-result'));},
 bluff:async(mood,delay=0)=>{ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));document.getElementById('bluff-screen').classList.add('active');const el=document.getElementById('bluff-content');el.innerHTML='<div class="dc-card" style="margin-top:100px"><div class="bl-raccoon-outcome"><span class="bl-raccoon-outcome-after">'+refineBluff.bluffRaccoonResultArt(mood,{key:'refine:'+mood,delay,still:false})+'</span></div></div>';},
 robot:()=>{ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));document.getElementById('hud').classList.add('active');const host=document.createElement('div');host.id='refine-robot';host.style.cssText='position:fixed;inset:80px 0 0;background:#fff8ee;z-index:999';const c=document.createElement('div');c.style.cssText='position:absolute;top:220px;left:80px;width:190px;height:100px;border:2px solid #b99a6b;border-radius:16px';host.append(c);document.body.append(host);window.__refineRobot=createQuickRobot({hud:host,cardFor:()=>c,reduceMotion:prefersReducedMotion});__refineRobot.stand('refine-idle');},
 gameBluff:async mood=>{const api=await import('/anim/bluff.mjs'),q=dailyQuestionFor({unitId:'donut',targetId:'watermelon'});const ids=['a','b','c'];let s=api.dealBluff(api.newBluff(ids,1,()=>.99),q,nowMs());s={...s,stage:'vote',claim:s.options.find(o=>o.kind==='low'),votes:{}};const voters=ids.filter(id=>id!==s.maker);voters.forEach((id,i)=>s.votes[id]=mood==='win'?'high':mood==='lose'?'low':i?'high':'low');s=api.revealBluff(s,nowMs());currentPlayerId='a';currentRoomCode='REFINE';isHost=false;leavingGame=false;currentPlayers=Object.fromEntries(ids.map((id,i)=>[id,{name:['Player','Friend','Guest'][i],avatar:'av0'+(i+1),joinedAt:i+1}]));roomState={phase:'bluff',gameId:'refine-live-'+mood,settings:{mode:'bluff'},players:currentPlayers,bluff:s};ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));document.getElementById('bluff-screen').classList.add('active');bluffUI.refresh();},
};`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:740,out:'output/mascot-refinement-v2',limitMs:240000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let n=0;n<250&&!await evaluate('!!window.__refine');n++)await wait(30);
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';__refine.reduce(false)");
 for(const [value,mood,end]of [[7,'pleased',3],[2,'deflated',6],[5,'puzzled',7],[10,'cheer',3]]){
  await evaluate(`__refine.monthly(${value})`);await wait(450);
  assert(await evaluate("document.querySelectorAll('.mo-squirrel .mp-sprite').length===1&&!document.querySelector('.mo-squirrel .solo-score-ready')"),'One registered squirrel body');
  const box=await evaluate("document.querySelector('.mo-squirrel').getBoundingClientRect().toJSON()");
  assert(box.width>=100&&box.right<=width+1,'Squirrel panel fits');
  await wait(2100);
  assert.equal(await evaluate("Number(document.querySelector('[data-mascot-id=monthlyrefined]').dataset.pose)"),await evaluate('__refine.monthlyPose()'),mood+' reaches its chosen end');
  assert(await evaluate("getComputedStyle(document.querySelector('.mo-squirrel .mp-sprite')).scale==='none'"),'No idle enlargement');
  if(width===390)await screenshot('monthly-'+mood+'.png');
  await wait(550);assert.equal(await evaluate("Number(document.querySelector('[data-mascot-id=monthlyrefined]').dataset.pose)"),await evaluate('__refine.monthlyPose()'),'Facial idle preserves the released acorn state');
  assert(await evaluate("!!document.querySelector('[data-mascot-id=monthlyrefined] canvas.mp-pose-idle')"),'Real Monthly results keep their settled pose alive');
 }
 for(const [mood,end]of [['win',1],['soso',2],['lose',3]]){
  await evaluate(`__refine.bluff('${mood}')`);await wait(650);
  assert.equal(await evaluate("Number(document.querySelector('[data-mascot-id=bluffrefined]').dataset.pose)"),await evaluate('__refine.bluffPose()'));
  assert(await evaluate("document.querySelectorAll('.bl-raccoon-outcome .mp-sprite').length===1&&!document.querySelector('.bl-raccoon-result-sheet')"));
  if(width===390)await screenshot('bluff-'+mood+'.png');
  await evaluate(`__refine.bluff('${mood}',-2000)`);await wait(80);
  assert.equal(await evaluate("Number(document.querySelector('[data-mascot-id=bluffrefined]').dataset.pose)"),await evaluate('__refine.bluffPose()'),'Re-render does not restart outcome');
 }
 await evaluate('__refine.reduce(true);__refine.monthly(7)');await wait(100);
 assert.equal(await evaluate("Number(document.querySelector('[data-mascot-id=monthlyrefined]').dataset.pose)"),await evaluate('__refine.monthlyPose()'),'Reduced motion holds empty-handed outcome');
 assert(await evaluate("getComputedStyle(document.querySelector('.mp-sprite[data-mascot-id=monthlyrefined]')).animationName==='none'"));
 if(width===390){
  await evaluate('__refine.reduce(false);__refine.robot()');await wait(1500);
  assert.equal(await evaluate("Number(document.querySelector('#refine-robot .qr-sprite').style.getPropertyValue('--n'))"),64);
  await evaluate("window.__robotFrames=[];window.__robotObserver=new MutationObserver(()=>__robotFrames.push(document.querySelector('#refine-robot .qr-sprite').style.backgroundPosition));__robotObserver.observe(document.querySelector('#refine-robot .qr-sprite'),{attributes:true,attributeFilter:['style']})");
  await wait(14500);assert((await evaluate('new Set(__robotFrames).size'))>=4,'Robot plays connecting idle drawings');await screenshot('robot-idle.png');
  await evaluate('__robotObserver.disconnect();__refineRobot.hide();document.getElementById("refine-robot").remove()');
  for(const [mood,end]of [['win',1],['soso',2],['lose',3]]){
   await evaluate(`__refine.gameBluff('${mood}')`);await wait(4500);
   assert.equal(await evaluate("Number(document.querySelector('#bluff-content [data-mascot-id=bluffrefined]').dataset.pose)"),await evaluate('__refine.bluffPose()'),'Actual Bluff reveal reaches '+mood+' with a matching living pose');
   await screenshot('bluff-game-'+mood+'.png');
  }
 }
 console.log(`Refined mascots ${width}px: real Monthly result, acorn timing, Bluff outcomes/re-renders, stable idle and reduced motion passed`);
}}).catch(e=>{console.error(e);process.exitCode=1});
