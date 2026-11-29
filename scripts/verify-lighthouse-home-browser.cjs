const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='lighthouse';window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/lighthouse-coast-v2',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 await evaluate(`window.beamSnapshot=()=>{const g=document.querySelector('.hs-lighthouse-beam linearGradient'),dx=Number(g.getAttribute('x2'))-190.8,dy=Number(g.getAttribute('y2'))-548.3,z=dy/(.18+dy/1350);return{angle:Math.atan2(z/480,dx*(1-z/1350)/480),time:performance.now()}};true`);
 assert(await evaluate("document.querySelector('.hs-plate').src.endsWith('plate-lighthouse-v2.webp')"));
 assert.equal(await evaluate("document.querySelectorAll('.hs-route[data-critter-index=\"1\"]').length"),1,'one moving sailboat retained');
 assert(await evaluate("document.querySelector('.hs-route[data-critter-index=\"1\"] img').src.endsWith('critter-lighthouse-b.webp')"));
 assert(await evaluate("!!document.querySelector('.hs-lighthouse-beam')"),'continuous rotating lighthouse beam present');
 assert.equal(await evaluate("document.querySelectorAll('.hs-cup-top,.hs-fx-steam,.hs-fx-beamSweep').length"),0,'cups, steam and old flattened beam are gone');
 assert.equal(await evaluate("document.querySelectorAll('.hs-chest-stack').length"),1);
 assert.equal(await evaluate("document.querySelectorAll('.hs-chest-frame').length"),16);
 assert(await evaluate(`(()=>{const z=s=>Number(getComputedStyle(document.querySelector(s)).zIndex);return z('.hs-treasure-top')>z('.hs-chest-stack')&&z('.hs-chest-frame')>z('.hs-chest-fixed-body')})()`),'lid sits in front of fixed chest body and supporting stack');
 assert(await evaluate(`(()=>{const b=document.querySelector('.hs-chest-fixed-body').getBoundingClientRect(),lid=document.querySelector('.hs-chest-frame').getBoundingClientRect();return lid.bottom>b.top&&lid.bottom-b.top<4})()`),'small intentional overlap remains at lid lip');
 assert(await evaluate(`(()=>{const boat=document.querySelector('.hs-route[data-critter-index="1"] .hs-crit');return boat.style.getPropertyValue('--ct')==='64%'})()`),'sailboat sits slightly farther offshore');
 assert(await evaluate(`(()=>{const layers=[...document.querySelectorAll('.hs-layer')],bird=document.querySelector('.hs-route[data-critter-index="0"]');return layers.every(n=>Number(getComputedStyle(n).zIndex)>Number(getComputedStyle(bird).zIndex))})()`),'bird travels behind both big objects');
 assert(await evaluate(`(()=>{const art=document.querySelector('.hs-chest-stack').getBoundingClientRect(),hit=document.querySelector('.hs-tap[data-subject=prop]').getBoundingClientRect();return hit.left<=art.left+1&&hit.right>=art.right-1&&hit.bottom>=art.bottom-1})()`),'tap area covers the wider treasure stack');
 const beamBefore=await evaluate("document.querySelector('.hs-lighthouse-beam path').getAttribute('d')");await new Promise(r=>setTimeout(r,80));
 assert.notEqual(await evaluate("document.querySelector('.hs-lighthouse-beam path').getAttribute('d')"),beamBefore,'beam continuously changes direction');
 for(const height of [640,740,840]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);await new Promise(r=>setTimeout(r,70));
  for(const time of [20000,26000,32000]){
   await evaluate(`for(const a of document.querySelector('.hs-stage').getAnimations({subtree:true})){a.pause();a.currentTime=${time}};true`);
   assert(await evaluate("[...document.querySelectorAll('#home-art img')].every(i=>i.complete&&i.naturalWidth>0)"));
   assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
   if(height===840)await screenshot('coast-'+width+'-'+time+'.png');
  }
 }
 const velocity=(a,b)=>((b.angle-a.angle+Math.PI*2)%(Math.PI*2))/(b.time-a.time);
 const idleA=await evaluate('beamSnapshot()');await new Promise(r=>setTimeout(r,160));const idleB=await evaluate('beamSnapshot()'),idleSpeed=velocity(idleA,idleB);
 const before=await evaluate('buzzes.length');
 const tapPhase=await evaluate(`(()=>{const before=beamSnapshot();document.querySelector('.hs-tap[data-subject=hero]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));return{before,after:beamSnapshot()}})()`);
 assert.equal(tapPhase.before.angle,tapPhase.after.angle,'tap speeds up the existing phase without restarting it');
 assert.equal(await evaluate('buzzes.length'),before+1,'lighthouse keeps tap haptics');
 assert(await evaluate("document.querySelector('.hs-lighthouse-beam').hasAttribute('data-spinning')"));
 assert(await evaluate("document.querySelector('.hs-fx-lantern').getAnimations().length===0&&document.querySelector('.hs-lighthouse-beam').getAnimations().length===0"),'no leftover glow or flash animations fire on tap');
 await new Promise(r=>setTimeout(r,350));const fastA=await evaluate('beamSnapshot()');await new Promise(r=>setTimeout(r,160));const fastB=await evaluate('beamSnapshot()');
 assert(velocity(fastA,fastB)>idleSpeed*2.8,'tap visibly accelerates rotation');
 await evaluate("document.querySelector('.hs-tap[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");
 assert.equal(await evaluate('buzzes.length'),before+2,'treasure tap gives haptics');
 const bodyBefore=await evaluate("document.querySelector('.hs-chest-fixed-body').getBoundingClientRect().toJSON()");
 await new Promise(r=>setTimeout(r,650));assert.equal(await evaluate("document.querySelector('.hs-treasure-top').dataset.treasurePose"),'15');
 assert.deepEqual(await evaluate("document.querySelector('.hs-chest-fixed-body').getBoundingClientRect().toJSON()"),bodyBefore,'chest body stays completely still while lid opens');
 assert.equal(await evaluate("document.querySelectorAll('.hs-treasure-coins img').length"),8);await screenshot('treasure-open-'+width+'.png');
 await evaluate("document.querySelector('.hs-tap[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),before+2,'repeated taps do not queue');
 await new Promise(r=>setTimeout(r,2800));assert.equal(await evaluate("document.querySelector('.hs-treasure-top').dataset.treasurePose"),'0','chest closes and returns to rest');
 assert(await evaluate("!document.querySelector('.hs-lighthouse-beam').hasAttribute('data-spinning')"),'beam settles back to normal speed');
 assert(await evaluate("[...document.querySelectorAll('.hs-treasure-coins img')].every(i=>i.getAnimations().length===0)"),'coin animation finishes cleanly');
 await evaluate("document.querySelector('.hs-tap[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");
 await evaluate("document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,30));
 const stopped=await evaluate("document.querySelector('.hs-lighthouse-beam path').getAttribute('d')");await new Promise(r=>setTimeout(r,80));
 assert.equal(await evaluate("document.querySelector('.hs-lighthouse-beam path').getAttribute('d')"),stopped,'reduced motion freezes beam');
 assert.equal(await evaluate("document.querySelector('.hs-treasure-top').dataset.treasurePose"),'0');
 assert(await evaluate("[...document.querySelectorAll('.hs-treasure-coins img')].every(i=>i.getAnimations().length===0)"),'reduced motion cancels coins');
 await evaluate("document.querySelector('.hs-tap[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),before+4,'reduced motion retains haptic');
 await evaluate("document.querySelector('.hs-tap[data-subject=hero]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),before+5,'lighthouse haptic still works with reduced motion');
 assert(await evaluate("!document.querySelector('.hs-lighthouse-beam').hasAttribute('data-spinning')"));
 console.log('PASS lighthouse coast, moving sailboat, sweeping beam, phone fit and haptics',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
