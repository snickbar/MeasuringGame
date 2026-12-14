const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(source.slice(source.indexOf('const dbStub='),source.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
const {dbStub,authStub,injected}=scope.parts;
const previous=fs.readFileSync(path.join(__dirname,'verify-bluff-reveal-v21-browser.cjs'),'utf8'),v21={};
vm.runInNewContext(previous.slice(previous.indexOf('const extra=String.raw`'),previous.indexOf('\n`;')+3)+';globalThis.extra=extra;',v21);
const extra=String.raw`
const v22ui=await import('/anim/bluff-ui.mjs'),v22reactions=await import('/anim/bluff-reactions.mjs');
window.v22Reaction=variant=>Object.values(v22reactions.BLUFF_REACTIONS).flat().find(r=>r.name===variant);
window.v22={draw:async(mood,variant,still=false)=>{if(!document.querySelector('.bl-summary'))await v21.open('soso',5);const after=document.querySelector('.bl-raccoon-outcome-after');after.innerHTML=v22ui.bluffRaccoonResultArt(mood,{variant,key:'v22:'+variant+':'+still,delay:-500,still});},info:()=>{const el=document.querySelector('[data-mascot-id=bluffrefined]'),r=el.getBoundingClientRect(),c=el.querySelector('canvas'),bb=document.querySelector('.bl-raccoon-outcome').getBoundingClientRect();return{variant:el.dataset.mascotVariant,pose:Number(el.dataset.pose),canvas:!!c,width:r.width,height:r.height,hostWidth:bb.width,bodies:document.querySelectorAll('.bl-raccoon-outcome .mp-sprite').length,legacy:!!document.querySelector('.bl-raccoon-outcome-before'),animation:getComputedStyle(el).animationName};},rounds:()=>{const keys=[];for(let i=0;i<12;i++){roomState.gameId='v22-round-'+i;bluffUI.refresh();const e=document.querySelector('[data-mascot-id=bluffrefined]');keys.push(e.dataset.mascotVariant);roomState.players.p0.name='Updated'+i;bluffUI.refresh();if(e.dataset.mascotVariant!==document.querySelector('[data-mascot-id=bluffrefined]').dataset.mascotVariant)throw Error('Repaint changed gesture');}return keys;}};

`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('\n</script>\n</body>',injected+v21.extra+extra+'\n</script>\n</body>');const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:740,out:'output/bluff-variety-v22',limitMs:240000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<250&&!await evaluate('!!window.v22');i++)await wait(30);
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full';v21.open()");await wait(250);
 const variants=[['win','grin',1],['win','fist',23],['soso','shrug',2],['soso','scratch',15],['soso','study',19],['lose','caught',3],['lose','facepalm',27]];
 let size;
 for(const [mood,variant,pose]of variants){
  await evaluate('v22.draw('+JSON.stringify(mood)+','+JSON.stringify(variant)+')');
  for(let i=0;i<60&&!await evaluate('v21.sample()!==null');i++)await wait(50);
  await wait(100);
  const info=await evaluate('v22.info()'),first=await evaluate('v21.sample()');
  assert(first,variant+' loads its living idle');assert.equal(info.pose,pose);assert.equal(info.bodies,1);assert(!info.legacy);assert.equal(info.animation,'none');
  size??=info.width;assert.equal(info.width,size,'All variants use the same display size');assert.equal(info.width,info.height);
  const valid=await evaluate('v22Reaction('+JSON.stringify(variant)+')');
  const poses=new Set([first.pose]);
  for(let i=0;i<34;i++){
   await wait(69);
   const s=await evaluate('v21.sample()');
   assert.equal(s.w,first.w);assert.equal(s.h,first.h);assert.equal(s.src,first.src);assert(!s.canvas);
   assert([valid.pose,valid.blink,valid.idle,valid.between].includes(s.pose),variant+' holds its expression the entire time');
   poses.add(s.pose);
  }
  assert(poses.has(valid.idle)&&poses.has(valid.blink),variant+' plays a drawn follow-through and blink');
  if(width===390)await screenshot(variant+'.png');
  await evaluate('v22.draw('+JSON.stringify(mood)+','+JSON.stringify(variant)+')');
  assert.equal((await evaluate('v22.info()')).variant,variant,'Redraw preserves the selected gesture');
 }
 const picks=await evaluate('v22.rounds()');assert.equal(new Set(picks).size,3,'Real mixed-result rounds use all three gestures');for(let i=1;i<picks.length;i++)assert.notEqual(picks[i],picks[i-1]);
 await evaluate("localStorage.setItem('mg_motion','reduce');document.documentElement.dataset.motion='reduce';v22.draw('lose','facepalm',true)");await wait(150);const quiet=await evaluate('v22.info()');assert.equal(quiet.pose,27);assert(!quiet.canvas);assert.equal(quiet.bodies,1);
 console.log('Bluff v22 '+width+'px: all seven full-page reactions, matching display sizes, living fixed-prop idles, redraw stability, real round variety and reduced motion.');
}}).catch(e=>{console.error(e);process.exitCode=1});
