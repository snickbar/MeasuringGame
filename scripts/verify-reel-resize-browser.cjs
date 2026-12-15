// The question reels follow their picture's size: if the object picture is still small when a reel starts (the first question of
// a Daily, before its picture or board has settled) and then grows, the spinning window grows with it instead of staying small at the top.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),fixture=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),context={};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='),fixture.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',context);
const api=`window.__reel={ready:()=>!!myProfile.stats?.gamesPlayed,run:(code)=>eval(code)};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',api+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,height:740,widths:[390],out:'output/reel-resize',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':context.parts.dbStub,'/__fake/auth.mjs':context.parts.authStub},check:async({evaluate})=>{
 for(let i=0;i<400&&!await evaluate('window.__reel?.ready()');i++)await wait(20);await wait(300);
 await evaluate(`(()=>{const h=document.createElement('div');h.id='reel-test';h.style.cssText='position:fixed;left:0;top:200px;z-index:5000;display:flex;gap:10px';
  h.innerHTML='<div class="dc-pic" style="position:relative;width:170px;height:130px"><img src="objects/banana.webp" style="width:40px;height:30px"></div><div class="dc-pic" style="position:relative;width:170px;height:130px"><img src="objects/elephant.webp" style="width:40px;height:30px"></div>';
  document.body.append(h);__reel.run("qReduceMotion=false;startQuestionReel({prompt:'How many bananas long is an elephant?'},document.getElementById('reel-test'),'.dc-pic',false,[OBJECT_BY_ID.get('banana'),OBJECT_BY_ID.get('elephant')])")})()`);
 await wait(150);
 const before=await evaluate(`[...document.querySelectorAll('#reel-test .qp-win')].map(w=>[w.offsetWidth,w.offsetHeight])`);
 assert.equal(before.length,2,'both reels started');assert.deepEqual(before[0],[40,30],'the reel starts at the small picture size');
 await evaluate(`document.querySelectorAll('#reel-test img:not(.qp-reel img)').forEach(i=>{if(!i.closest('.qp-win')){i.style.width='160px';i.style.height='120px'}})`);
 await wait(150);
 const after=await evaluate(`[...document.querySelectorAll('#reel-test .qp-win')].map(w=>({win:[w.offsetWidth,w.offsetHeight],pic:[w.querySelector('img').offsetWidth,w.querySelector('img').offsetHeight],step:(()=>{const kf=w.firstChild.getAnimations()[0]?.effect.getKeyframes();return kf&&kf[1].transform})()}))`);
 after.forEach((a,i)=>{assert.deepEqual(a.win,[160,120],'reel '+i+' window grew with its picture');assert.deepEqual(a.pic,[160,120],'reel '+i+' pictures grew');assert.match(a.step,/-720px/,'reel '+i+' spins a full picture per step ('+a.step+')');});
 await evaluate(`__reel.run('stopQuestionReels()')`);await wait(50);
 assert.equal(await evaluate(`document.querySelectorAll('#reel-test .qp-win').length`),0,'stopping removes the windows');
 console.log({pass:true,before,after:after.map(a=>a.win)});
}}).catch(e=>{console.error(e);process.exitCode=1});
