// Capsules tab: no category slots; the "What's inside" card sits beside the machine, fits small phones, and its tab hides and shows it (remembered).
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),fixture=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),context={};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='),fixture.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',context);
const api=`window.__capsuleTest={ready:()=>!!myProfile.stats?.gamesPlayed,open:()=>{modeTutorialUI.close();openGachaScreen('capsules');renderGachaScreen();fitGachaScene()},close:()=>closeOverlay()};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',api+'\n</script>\n</body>');
const measure=`(()=>{const R=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return r.width&&r.height?{l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}:null};
 return {machine:R('.gacha-machine-img'),wrap:R('#gacha-scene-wrap'),card:R('#gacha-inside'),rows:[...document.querySelectorAll('#gi-rows .gi-row')].map(r=>{const q=r.getBoundingClientRect();return{b:q.bottom,r:q.right,left:r.querySelector('.gi-left').textContent,bar:r.querySelector('.gi-bar').getBoundingClientRect().height}}),
  show:R('#gi-show'),hide:R('#gi-hide'),pull:R('#gacha-pull-btn'),pity:R('#gacha-pity'),vh:innerHeight,vw:innerWidth,slots:document.querySelectorAll('.gacha-cat,#gacha-cat-row').length,
  pref:localStorage.getItem('mg_capsule_inside'),total:document.getElementById('gi-total').textContent}})()`;
runFixture({html,height:740,widths:[320,360,390,430],out:'output/capsule-inside',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':context.parts.dbStub,'/__fake/auth.mjs':context.parts.authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<400&&!await evaluate('window.__capsuleTest?.ready()');i++)await new Promise(r=>setTimeout(r,20));
 await new Promise(r=>setTimeout(r,250));await evaluate("try{localStorage.removeItem('mg_capsule_inside')}catch(e){};document.querySelectorAll('.toast,.ach-toast,#install-banner').forEach(e=>e.remove());__capsuleTest.open()");
 await new Promise(r=>setTimeout(r,400));
 const a=await evaluate(measure);
 assert.equal(a.slots,0,'no category slots are left');
 assert(a.card&&a.hide&&!a.show,'the card is open by default with its hide tab');
 assert.equal(a.rows.length,5,'one row per category');
 a.rows.forEach(r=>{assert(r.b<=a.card.b+1&&r.r<=a.card.r+1,'rows stay inside the card');assert(r.bar>=6,'each row has its bar');assert.match(r.left,/\d+ left|All collected/)});
 assert(a.wrap.r<=a.card.l+1,'the machine never runs under the card');
 assert(a.card.r<=a.vw&&a.hide.r<=a.vw+1,'the card and its tab stay on screen');
 const sh=await evaluate("(()=>{const b=document.getElementById('gacha-pull-btn');b.classList.add('has-free');const r=b.getBoundingClientRect(),q=b.querySelector('.gacha-pull-shine').getBoundingClientRect(),cs=getComputedStyle(b),bw=parseFloat(cs.borderLeftWidth);return {l:q.left-(r.left+bw),r:(r.right-bw)-q.right,t:q.top-(r.top+bw),b:(r.bottom-bw)-q.bottom,w:q.width}})()");
 assert(Math.max(Math.abs(sh.l),Math.abs(sh.r),Math.abs(sh.t),Math.abs(sh.b))<1&&sh.w>100,'the free pull shine covers the whole inside of the button '+JSON.stringify(sh));
 assert(a.pull.b<=a.vh&&(!a.pity||a.pity.b<=a.vh),'the pull button and meter stay on screen ('+a.pull.b+' / '+a.vh+')');
 await screenshot('open-'+width+'.png');
 await evaluate("document.getElementById('gi-hide').click()");await new Promise(r=>setTimeout(r,150));
 const b=await evaluate(measure);
 assert(!b.card&&b.show,'hidden: only the small tab is left');assert.equal(b.pref,'hidden');assert.match(b.total,/\d+left/);
 assert(b.machine.h>a.machine.h+10,'hiding the card makes the machine bigger ('+Math.round(a.machine.h)+' -> '+Math.round(b.machine.h)+')');
 assert(b.machine.r<=b.show.l+2,'the machine does not run under the tab');
 assert(b.pull.b<=b.vh,'pull button still on screen');
 await screenshot('hidden-'+width+'.png');
 await evaluate('__capsuleTest.close();__capsuleTest.open()');await new Promise(r=>setTimeout(r,200));
 assert(!(await evaluate(measure)).card,'hidden stays hidden when the tab is opened again');
 await evaluate("document.getElementById('gi-show').click()");await new Promise(r=>setTimeout(r,400));
 const c=await evaluate(measure);assert(c.card&&!c.show&&c.pref==='shown','the tab brings the card back');
 // A pull keeps the counts as they were until the capsule is fully revealed (the result card), so the category is not given away.
 if(width===390){
  const counts=()=>evaluate("[...document.querySelectorAll('#gi-rows .gi-left')].map(e=>e.textContent).join('|')");
  const start=await counts();await evaluate("document.getElementById('gacha-pull-btn').click()");
  const seen=new Set();let shown=false;
  for(let i=0;i<120&&!shown;i++){await new Promise(r=>setTimeout(r,50));shown=await evaluate("!!document.querySelector('.gacha-result-overlay.show')");if(!shown)seen.add(await counts());}
  assert(shown,'the pull reaches the result card');
  assert.deepEqual([...seen],[start],'counts do not change before the reveal');
  await new Promise(r=>setTimeout(r,100));const after=await counts();
  assert.notEqual(after,start,'one count goes down once it is revealed');
  const total=t=>t.split('|').reduce((n,x)=>n+(parseInt(x)||0),0);assert.equal(total(after),total(start)-1,'exactly one fewer');
  await evaluate("document.getElementById('gacha-result-close-btn')?.click()");
 }
 console.log({pass:true,width,machineOpen:Math.round(a.machine.h),machineHidden:Math.round(b.machine.h),pullBottom:Math.round(a.pull.b)});
}}).catch(e=>{console.error(e);process.exitCode=1});
