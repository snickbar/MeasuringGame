// Real choice screen, isolated profile: animation, lock button and phone layout.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),old=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(old.slice(old.indexOf('const dbStub='),old.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
const {dbStub,authStub,injected}=scope.parts;
const extra=String.raw`
window.__wbMotion={
 open:()=>{wbStop();ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));wbScreenEl.classList.add('active');wb=wbNewRun();renderWhichBigger();},
 pose:pose=>{for(const e of document.querySelectorAll('#wb-mascots .wb-drawn'))wbMascotMoves.get(e.closest('.wb-mc-w')).pose(pose);},
 ready:()=>Promise.all([...wbPoseImages.values()].map(i=>i.decode())),
 reduce:value=>{localStorage.setItem('mg_motion',value?'reduce':'full');document.documentElement.dataset.motion=value?'reduce':'full';},
};`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:process.env.WB_DEBUG?[390]:[360,390,412],height:740,out:'output/wb-pose-motion-v2',limitMs:180000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let n=0;n<250&&!await evaluate('!!window.__wbMotion');n++)await pause(30);
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';document.getElementById('ach-toast')?.remove();__wbMotion.reduce(false);__wbMotion.open()");
 await evaluate('__wbMotion.ready()');await pause(800);
 if(process.env.WB_DEBUG){console.log(await evaluate("[...document.querySelectorAll('#wb-content,#wb-mascots,#wb-mascots span,.wb-play-scroll,.wb-diff,.wb-play-footer,#wb-lock')].map(e=>({name:e.id||e.className,rect:e.getBoundingClientRect().toJSON(),display:getComputedStyle(e).display,align:getComputedStyle(e).alignItems,position:getComputedStyle(e).position,hidden:e.hidden,scale:e.style.getPropertyValue('--wbm')}))"));await screenshot('debug.png');return;}
 assert(await evaluate("!document.getElementById('wb-mascots').hidden"),'Mascots visible at '+width);
 assert(await evaluate("[...document.querySelectorAll('#wb-mascots .wb-drawn-rig')].every(e=>e.getBoundingClientRect().height>65&&getComputedStyle(e).display==='block')"),'Breathing rig has a real body box');
 assert(await evaluate("(()=>{const r=[...document.querySelectorAll('#wb-mascots .wb-drawn')].map(e=>e.getBoundingClientRect());return Math.abs(r[0].bottom-r[1].bottom)<2&&r.every(x=>x.top>document.querySelector('.wb-diff').getBoundingClientRect().bottom-8)})()"),'Feet share a baseline, drawings clear difficulty stamp');
 assert(await evaluate("document.querySelector('#wb-lock').getBoundingClientRect().bottom<=innerHeight"),'Lock button fits');
 await evaluate("__wbMotion.pose('');window.__frames=[];window.__watch=new MutationObserver(rs=>{for(const r of rs)if(r.target.matches('.wb-drawn'))__frames.push([r.target.closest('[data-wb-animal]').dataset.wbAnimal,Number(r.target.dataset.wbFrame)])});__watch.observe(document.getElementById('wb-mascots'),{subtree:true,attributes:true,attributeFilter:['data-wb-frame']})");await pause(700);
 await evaluate("window.__frames=[];window.__boxes=[...document.querySelectorAll('#wb-mascots .wb-mc-w')].map(e=>[e.offsetWidth,e.offsetHeight]);__wbMotion.pose('focused')");await pause(500);
 for(const animal of ['elephant','mouse']){
  const frames=await evaluate(`__frames.filter(x=>x[0]==='${animal}').map(x=>x[1])`);
  assert(frames.includes(13)&&frames.includes(14)&&frames.includes(4),'Two drawn steps into '+animal+' focus: '+frames);
 }
 assert(await evaluate("JSON.stringify(__boxes)===JSON.stringify([...document.querySelectorAll('#wb-mascots .wb-mc-w')].map(e=>[e.offsetWidth,e.offsetHeight]))"),'No layout jump between drawings');
 if(width===390)await screenshot('choice-focus.png');
 // Real card handler starts the pose transition and enables Lock it in.
 await evaluate("document.querySelector('.wb-card').click()");await pause(800);
 assert(await evaluate("!document.getElementById('wb-lock').disabled&&!!document.getElementById('wb-mascots').dataset.pick"));
 await evaluate("delete document.getElementById('wb-mascots').dataset.pick;__wbMotion.pose('')");await pause(700);
 await evaluate('window.__frames=[]');await pause(11000);
 for(const animal of ['elephant','mouse'])assert(await evaluate(`__frames.some(x=>x[0]==='${animal}'&&x[1]===19)&&!__frames.some(x=>x[0]==='${animal}'&&x[1]>=26)`),animal+' blinks without swapping to a differently proportioned idle drawing');
 assert(await evaluate("[...document.querySelectorAll('#wb-mascots .wb-drawn-rig')].every(e=>{const m=new DOMMatrix(getComputedStyle(e).transform);return Math.abs(Math.hypot(m.a,m.b)-1)<.0001&&Math.abs(Math.hypot(m.c,m.d)-1)<.0001})"),'Idle sway has no scale component');
 if(width===390)await screenshot('choice-idle.png');
 await evaluate("__wbMotion.reduce(true);__wbMotion.pose('proud')");await pause(100);
 const held=await evaluate("[...document.querySelectorAll('#wb-mascots .wb-drawn')].map(e=>e.dataset.wbFrame)");await pause(500);
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#wb-mascots .wb-drawn')].map(e=>e.dataset.wbFrame)"),held);
 assert(await evaluate("[...document.querySelectorAll('#wb-mascots .wb-drawn-rig')].every(e=>getComputedStyle(e).animationName==='none')"),'Reduced motion stops breathing');
 await evaluate("__wbMotion.reduce(false);document.getElementById('wb-screen').classList.remove('active');window.__frames=[]");await pause(700);
 assert.equal(await evaluate('__frames.length'),0,'No hidden-screen animation');
 await evaluate("window.__watch.disconnect();document.getElementById('wb-content').replaceChildren()");
 console.log(`Choice mascots ${width}px: real choice/lock, drawn steps, stable feet/layout, idle without resizing, reduced motion and navigation passed`);
}}).catch(e=>{console.error(e);process.exitCode=1});
