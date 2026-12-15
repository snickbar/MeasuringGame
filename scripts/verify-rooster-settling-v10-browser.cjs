const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),old=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(old.slice(old.indexOf('const dbStub='),old.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
const {dbStub,authStub,injected}=scope.parts;
const extra=String.raw`
const {pickMascotReaction:v10Pick}=await import('/anim/mascot-poses.mjs');
window.__roosterV10={show:(random,acc=10)=>{
 localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full';
 ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));dailyScreenEl.classList.add('active');
 const date='2026-12-'+String(12+Math.round(random*3)+Math.floor(acc/20)).padStart(2,'0'),mood=acc>=60?'win':acc>=40?'soso':'lose',selected=v10Pick('rooster',mood,date+':0',()=>random);
 daily={date,phase:'result',guesses:[20],questions:[{unitId:'banana',targetId:'wedding-dress',answer:12,prompt:'Review question'}],res:{i:0,acc,ok:acc>=60,ans:'12',label:'Way off',side:'',quip:'That guess laid an egg.'}};
 renderDaily();return selected;
},question:()=>{
 daily.phase='question';daily.guesses=[];daily.input='';renderDaily();
},finish:perfect=>{
 daily.phase='done';daily.justFinished=false;daily.replay=true;daily.guesses=perfect?[12]:[6];renderDaily();
},info:()=>{
 const el=document.querySelector('#daily-screen [data-mascot-id=rooster]'),style=getComputedStyle(el),r=el.getBoundingClientRect();
 return {pose:Number(el.dataset.pose),size:style.backgroundSize,src:style.backgroundImage,animation:style.animationName,variant:el.dataset.mascotVariant,canvas:!!el.querySelector('canvas'),w:r.width,h:r.height,x:r.x,right:r.right};
},watch:()=>{
 window.__roosterTrace=[];
 const el=document.querySelector('#daily-screen [data-mascot-id=rooster]');
 new MutationObserver(()=>__roosterTrace.push(Number(el.dataset.pose))).observe(el,{attributes:true,attributeFilter:['data-pose']});
}};

`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:780,out:'output/rooster-v10',limitMs:90000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<250&&!await evaluate('!!window.__roosterV10');i++)await wait(30);
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none'");
 const selected=await evaluate(`__roosterV10.show(${width===360?0:width===390?.5:.99})`);
 await evaluate('__roosterV10.watch()');
 await wait(2900);
 const first=await evaluate('__roosterV10.info()'),early=await evaluate('window.__roosterTrace');
 const gesture={8:78,9:29,10:81}[selected],rest=selected===10?82:selected;
 assert(early.includes(gesture),'Actual result reaches the drawn follow-through');
 assert.equal(early.includes(29),selected===9);
 await evaluate('__roosterV10.watch()');await wait(4100);
 const late=await evaluate('window.__roosterTrace');
 assert(!late.includes(gesture),'Main result action plays once');
 assert(late.length>0,'Result stays alive after the first action');
 assert(late.every(f=>f>=33||f===selected),'The result never replays an entrance or falling feather');
 const info=await evaluate('__roosterV10.info()');
 assert.equal(info.animation,'none');assert(!info.canvas);assert.equal(info.src,first.src);
 assert(info.src.includes('rooster-drawn-reactions.webp')&&info.size==='800% 1100%');
 assert(Math.abs(info.w-first.w)<.1&&Math.abs(info.h-first.h)<.1&&info.x>=0&&info.right<=width+1);
 await screenshot('daily-settled-'+width+'.png');
 await evaluate("localStorage.setItem('mg_motion','reduce');document.documentElement.dataset.motion='reduce'");await wait(150);
 assert.equal((await evaluate('__roosterV10.info()')).pose,rest);
 await evaluate('__roosterV10.question()');await wait(120);
 assert.equal((await evaluate('__roosterV10.info()')).pose,0);
 await evaluate("localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full';__roosterV10.watch()");await wait(2700);
 assert((await evaluate('window.__roosterTrace')).includes(61),'Question screen reaches the ground-peck pose');
 await evaluate('__roosterV10.finish(true)');await wait(450);
 const final=await evaluate('__roosterV10.info()');
 assert.equal(final.variant,'perfect-rest');assert.equal(final.pose,64,'Reopened Perfect Day starts on its grounded hold');
 if(width===390){
  for(const [acc,gestures] of [[92,[66,4]],[50,[71,6,7]]]){
   await evaluate(`__roosterV10.show(.2,${acc});__roosterV10.watch()`);
   await wait(2450);
   const trace=await evaluate('window.__roosterTrace');
   assert(gestures.some(frame=>trace.includes(frame)),'Actual Daily win and mixed results reach their drawn gestures');
   assert.equal((await evaluate('__roosterV10.info()')).src,first.src);
  }
 }
 console.log('Daily '+width+'px: drawn waiting, result and finale, consistent size, single feather drop and reduced motion.');

}}).catch(e=>{console.error(e);process.exitCode=1});
