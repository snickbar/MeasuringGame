const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),old=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(old.slice(old.indexOf('const dbStub='),old.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
const {dbStub,authStub,injected}=scope.parts;
const extra=String.raw`
const {pickMascotReaction:v10Pick,configureMascot:v11Configure}=await import('/anim/mascot-poses.mjs');
window.__roosterV10={show:random=>{
 localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full';
 ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));dailyScreenEl.classList.add('active');
 const date='v10:'+random,selected=v10Pick('rooster','lose',date+':0',()=>random);
 daily={date,phase:'result',guesses:[20],questions:[{unitId:'banana',targetId:'wedding-dress',answer:12,prompt:'Review question'}],res:{i:0,acc:10,ok:false,ans:'12',label:'Way off',side:'',quip:'That guess laid an egg.'}};
 renderDaily();return selected;
},repaint:()=>{const el=document.querySelector('#daily-screen [data-mascot-id=rooster]');v11Configure(el,'rooster','lose',{key:el.dataset.mascotKey,delay:550,still:false});return el.style.backgroundImage;},watch:()=>{window.__roosterTrace=[];const el=document.querySelector('#daily-screen [data-mascot-id=rooster]');new MutationObserver(()=>__roosterTrace.push(Number(el.dataset.pose))).observe(el,{attributes:true,attributeFilter:['data-pose']});}};
`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:780,out:'output/rooster-v10',limitMs:90000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<250&&!await evaluate('!!window.__roosterV10');i++)await wait(30);
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none'");
 const selected=await evaluate(`__roosterV10.show(${width===360?0:width===390?.5:.99})`);
 await wait(2100);
 assert.equal(await evaluate("Number(document.querySelector('#daily-screen [data-mascot-id=rooster]').dataset.pose)"),selected);
 for(let i=0;i<100&&!await evaluate("!!document.querySelector('#daily-screen canvas.mp-pose-idle')");i++)await wait(30);
 const idleStart=await evaluate("document.querySelector('#daily-screen canvas.mp-pose-idle').toDataURL()");
 assert.equal(await evaluate('__roosterV10.repaint()'),'none','Reconfiguring the same pose cannot draw a frozen duplicate behind the moving head');
 await evaluate('__roosterV10.watch()');await wait(7100);
 assert.deepEqual(await evaluate('window.__roosterTrace'),[],'No late bridge flash, feather rewind, or face-cover twitch');
 assert.notEqual(await evaluate("document.querySelector('#daily-screen canvas.mp-pose-idle').toDataURL()"),idleStart,'The final pose keeps a local idle instead of freezing');
 const box=await evaluate("document.querySelector('#daily-screen [data-mascot-id=rooster]').getBoundingClientRect().toJSON()");
 assert(box.width>80&&box.left>=0&&box.right<=width+1,'Actual Daily rooster remains visible at its existing size');
 await screenshot('daily-settled-'+width+'.png');
 await evaluate("localStorage.setItem('mg_motion','reduce');document.documentElement.dataset.motion='reduce'");await wait(150);
 assert.equal(await evaluate("getComputedStyle(document.querySelector('#daily-screen [data-mascot-id=rooster]')).animationName"),'none');
 assert.equal(await evaluate("Number(document.querySelector('#daily-screen [data-mascot-id=rooster]').dataset.pose)"),selected);
 assert.equal(await evaluate("document.querySelectorAll('#daily-screen canvas.mp-pose-idle').length"),0,'Reduced motion restores the fixed source drawing');
 console.log('Daily '+width+'px: pose '+selected+' stays alive without bridge flashes, fits, and stops cleanly with reduced motion.');
}}).catch(e=>{console.error(e);process.exitCode=1});
