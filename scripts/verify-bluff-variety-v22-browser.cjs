const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(source.slice(source.indexOf('const dbStub='),source.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
const {dbStub,authStub,injected}=scope.parts;
const previous=fs.readFileSync(path.join(__dirname,'verify-bluff-reveal-v21-browser.cjs'),'utf8'),v21={};
vm.runInNewContext(previous.slice(previous.indexOf('const extra=String.raw`'),previous.indexOf('\n`;')+3)+';globalThis.extra=extra;',v21);
const extra=String.raw`
const v22ui=await import('/anim/bluff-ui.mjs'),v22reactions=await import('/anim/bluff-reactions.mjs');
const v22idle=await import('/anim/familiar-pose-idle.mjs');
window.v22={draw:async(mood,variant,still=false)=>{if(!document.querySelector('.bl-summary'))await v21.open('soso',5);const after=document.querySelector('.bl-raccoon-outcome-after');after.innerHTML=v22ui.bluffRaccoonResultArt(mood,{variant,key:'v22:'+variant+':'+still,delay:-5000,still});},info:()=>{const el=document.querySelector('[data-mascot-id=bluffrefined]'),r=el.getBoundingClientRect(),c=el.querySelector('canvas'),bb=document.querySelector('.bl-raccoon-outcome').getBoundingClientRect();return{variant:el.dataset.mascotVariant,pose:Number(el.dataset.pose),canvas:!!c,width:r.width,height:r.height,hostWidth:bb.width,bodies:document.querySelectorAll('.bl-raccoon-outcome .mp-sprite').length,legacy:!!document.querySelector('.bl-raccoon-outcome-before'),animation:getComputedStyle(el).animationName};},rounds:()=>{const keys=[];for(let i=0;i<12;i++){roomState.gameId='v22-round-'+i;bluffUI.refresh();const e=document.querySelector('[data-mascot-id=bluffrefined]');keys.push(e.dataset.mascotVariant);roomState.players.p0.name='Updated'+i;bluffUI.refresh();if(e.dataset.mascotVariant!==document.querySelector('[data-mascot-id=bluffrefined]').dataset.mascotVariant)throw Error('Repaint changed gesture');}return keys;}};
v22.blinks=async()=>{const results=[];for(const pose of [15,19,23,27]){const el=document.createElement('span');el.style.cssText='position:fixed;top:3000px;width:256px;height:256px';document.body.append(el);const key='blink:'+pose,h=v22idle.createFamiliarIdle(el,'bluffrefined',pose,key,'');for(let i=0;i<100&&!el.querySelector('canvas');i++)await new Promise(r=>setTimeout(r,30));const c=el.querySelector('canvas');if(!c)throw Error('Missing blink canvas');const read=()=>{const b=document.createElement('canvas');b.width=b.height=256;const x=b.getContext('2d');x.drawImage(c,0,0);return x.getImageData(0,0,256,256).data;};h.paint(0);const before=read();let changed=0,maxBlink=0;for(let t=0;t<10000;t+=40){const amount=v22idle.familiarIdleMotion('bluffrefined',pose,t,key).blink;if(amount<.95)continue;maxBlink=Math.max(maxBlink,amount);h.paint(t);const after=read();for(let y=132;y<250;y++)for(let x=55;x<200;x++)for(let k=0;k<4;k++)if(before[(y*256+x)*4+k]!==after[(y*256+x)*4+k])changed++;}results.push({pose,changed,maxBlink});h.destroy();el.remove();}return results;};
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
  const info=await evaluate('v22.info()'),first=await evaluate('v21.sample()');
  assert(first,variant+' loads its living idle');assert.equal(info.pose,pose);assert.equal(info.bodies,1);assert(!info.legacy);assert.equal(info.animation,'none');
  size??=info.width;assert.equal(info.width,size,'All variants use the same display size');assert.equal(info.width,info.height);
  const heads=new Set([first.head]);
  for(let i=0;i<6;i++){await wait(180);const s=await evaluate('v21.sample()');assert.equal(s.w,first.w);assert.equal(s.h,first.h);assert.deepEqual(s.prop,first.prop,variant+' keeps notebook/hands/feet fixed');heads.add(s.head);}
  assert(heads.size>2,variant+' keeps moving after its gesture');
  if(width===390)await screenshot(variant+'.png');
  await evaluate('v22.draw('+JSON.stringify(mood)+','+JSON.stringify(variant)+')');await wait(100);assert.equal((await evaluate('v22.info()')).pose,pose,'Redraw holds the selected endpoint');
 }
 const picks=await evaluate('v22.rounds()');assert.equal(new Set(picks).size,3,'Real mixed-result rounds use all three gestures');for(let i=1;i<picks.length;i++)assert.notEqual(picks[i],picks[i-1]);
 if(width===390)for(const b of await evaluate('v22.blinks()')){assert(b.maxBlink>.95,'Each new gesture has a full blink');assert.equal(b.changed,0,'A decoded blink changes no prop, hand, torso or foot pixels: '+b.pose);}
 await evaluate("localStorage.setItem('mg_motion','reduce');document.documentElement.dataset.motion='reduce';v22.draw('lose','facepalm',true)");await wait(150);const quiet=await evaluate('v22.info()');assert.equal(quiet.pose,27);assert(!quiet.canvas);assert.equal(quiet.bodies,1);
 console.log('Bluff v22 '+width+'px: all seven full-page reactions, matching display sizes, living fixed-prop idles, redraw stability, real round variety and reduced motion.');
}}).catch(e=>{console.error(e);process.exitCode=1});
