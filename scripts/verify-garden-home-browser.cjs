const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='sunflower';Math.random=()=>0;
const nativeSetTimeout=setTimeout;window.setTimeout=(fn,ms,...args)=>{if(ms===7000||ms===4500){const id=nativeSetTimeout(fn,600000,...args);window[ms===7000?'startLegSwap':'finishLegRest']=()=>{clearTimeout(id);fn(...args)};return id}return nativeSetTimeout(fn,ms,...args)};
window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/garden-home-v1',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 const q=s=>`document.querySelector(${JSON.stringify(s)})`;
 await evaluate("for(const a of document.querySelector('#home-art').getAnimations({subtree:true})){a.pause();a.currentTime=24000}true");
 for(const height of [640,740,840]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);await new Promise(r=>setTimeout(r,30));
  assert(await evaluate("[...document.querySelectorAll('#home-art img')].every(i=>i.complete&&i.naturalWidth>0)"));assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
  const boxes=await evaluate(`(()=>{const tiles=[...document.querySelectorAll('#home-btn-row .home-tile')].map(e=>e.getBoundingClientRect());return [...document.querySelectorAll('.hs-garden-water-hit')].map(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width*.7,r.y+r.height*.5);return{left:r.left,right:r.right,bottom:r.bottom,tile:tiles.at(-1).top,reachable:hit===e,subject:hit?.dataset.subject,cls:hit?.className}})})()`);
  for(const box of boxes){assert(box.left>=0&&box.right<=width);assert(box.bottom<box.tile,'tap does not cover a game tile');assert(box.reachable,'garden tap reachable '+JSON.stringify({width,height,...box}))}
 }
 assert.equal(await evaluate("document.querySelectorAll('.hs-garden-snail').length"),0);
 assert(await evaluate("Number(getComputedStyle(document.querySelector('.hs-garden-details')).zIndex)<Number(getComputedStyle(document.querySelector('.hs-front')).zIndex)"));
 await screenshot('garden-'+width+'.png');
 const before=await evaluate('buzzes.length');
 const point=await evaluate(`(()=>{const r=${q('.hs-garden-can .hs-moving-hit')}.getBoundingClientRect();return{x:r.x+r.width*.7,y:r.y+r.height*.5}})()`);
 await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point},sessionId);await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point},sessionId);
 assert.equal(await evaluate('buzzes.length'),before+1);assert.equal(await evaluate("document.querySelector('.hs-garden-details').dataset.watering"),'true');
 await evaluate("for(const a of document.querySelector('.hs-garden-details').getAnimations({subtree:true})){if(a.playState==='running'){a.pause();a.currentTime=750}}true");
 const count=await evaluate("document.querySelector('.hs-garden-can .hs-garden-body').getAnimations().length");
 await evaluate("document.querySelector('.hs-garden-can .hs-moving-hit').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),before+1);assert.equal(await evaluate("document.querySelector('.hs-garden-can .hs-garden-body').getAnimations().length"),count,'no queued pour');
 assert(await evaluate("[...document.querySelectorAll('.hs-garden-water i')].some(e=>Number(getComputedStyle(e).opacity)>0)"),'water is visible during pour');
 await screenshot('watering-'+width+'.png');
 await evaluate("document.querySelector('.hs-garden-can .hs-garden-body').getAnimations()[0].finish();true");await new Promise(r=>setTimeout(r,20));assert(await evaluate("!document.querySelector('.hs-garden-details').dataset.watering"));
 for(const subject of ['garden-bee','garden-butterfly']){
  const initial=await evaluate('buzzes.length');await evaluate(`document.querySelector('[data-subject="${subject}"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true`);assert.equal(await evaluate('buzzes.length'),initial+1);
  assert(await evaluate(`document.querySelector('[data-subject="${subject}"]').closest('.hs-route').dataset.reacting==='true'`));
 }
 assert(await evaluate("[...document.querySelectorAll('.hs-route[data-critter-index=\"0\"] .hs-fxf')].some(e=>e.getAnimations().some(a=>a.playbackRate>1))"),'bee wings speed up');
 await evaluate("document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,30));
 assert(await evaluate("!document.querySelector('[data-reacting]')"));assert.equal(await evaluate("document.querySelector('.hs-garden-can .hs-garden-body').getAnimations().length"),0);
 const reduced=await evaluate('buzzes.length');await evaluate("document.querySelector('.hs-garden-planter .hs-moving-hit').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),reduced+1);assert(await evaluate("!document.querySelector('.hs-garden-details').dataset.watering"));
 await evaluate("document.documentElement.dataset.motion='full';true");await new Promise(r=>setTimeout(r,30));await evaluate("document.querySelector('.hs-garden-can .hs-moving-hit').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.querySelector('#home-screen').classList.remove('active');true");await new Promise(r=>setTimeout(r,30));assert(await evaluate("!document.querySelector('.hs-garden-details').dataset.watering"));
 await evaluate("document.querySelector('#home-screen').classList.add('active');document.documentElement.dataset.homeScene='ants';api.installHomeScene()");
 for(let i=0;i<200&&!await evaluate("document.querySelector('#home-art')?.dataset.scene==='ants'");i++)await new Promise(r=>setTimeout(r,20));assert.equal(await evaluate("document.querySelectorAll('.hs-garden-details').length"),0);
 console.log('PASS Garden phone fit, physical taps, layering, water, wing reactions, no queues, haptics, reduced motion and cleanup',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
