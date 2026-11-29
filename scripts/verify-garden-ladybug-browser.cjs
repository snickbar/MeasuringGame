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
runFixture({html,widths:[320,390,430],height:840,out:'output/garden-ladybug-v2',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 await evaluate("for(const a of document.querySelector('#home-art').getAnimations({subtree:true})){a.pause();a.currentTime=0}true");
 const geometry=await evaluate(`(()=>{const lower=document.querySelector('.hs-front>.hs-hop>.hs-part'),support=document.querySelector('.hs-garden-lady-support'),flyer=document.querySelector('.hs-garden-lady-top'),head=document.querySelector('.hs-lady-face-open');return{lower:lower.getBoundingClientRect().toJSON(),support:support.getBoundingClientRect().toJSON(),flyer:flyer.getBoundingClientRect().toJSON(),head:head.getBoundingClientRect().toJSON()}})()`);
 const face=()=>evaluate("['open','blink','wink'].map(n=>Number(getComputedStyle(document.querySelector('.hs-lady-face-'+n)).opacity))");
 assert.deepEqual(await face(),[1,0,0]);assert.equal(await evaluate("getComputedStyle(document.querySelector('.hs-lady-wings')).opacity"),'0');
 await screenshot('eyes-open-'+width+'.png');
 await evaluate("for(const a of document.querySelectorAll('.hs-garden-lady-face'))for(const animation of a.getAnimations())animation.currentTime=6350;true");assert.deepEqual(await face(),[0,1,0]);await screenshot('blink-'+width+'.png');
 await evaluate("for(const a of document.querySelectorAll('.hs-garden-lady-face'))for(const animation of a.getAnimations())animation.currentTime=0;true");
 const before=await evaluate('buzzes.length');
 const point=await evaluate("(()=>{const r=document.querySelector('.hs-lady-face-open').getBoundingClientRect();return{x:r.left+r.width*.5,y:r.top+r.height*.72}})()");
 await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point},sessionId);await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point},sessionId);
 assert.equal(await evaluate('buzzes.length'),before+1);assert.deepEqual(await face(),[0,0,1]);
 const poses=[];
 for(const t of [216,396,576,756,936,1116,1296,1476]){
  await evaluate(`for(const a of document.querySelector('.hs-garden-lady-top').getAnimations({subtree:true})){if(a.effect.getComputedTiming().iterations===1){a.pause();a.currentTime=${t}}}true`);
  const state=await evaluate(`(()=>{const lower=document.querySelector('.hs-front>.hs-hop>.hs-part'),support=document.querySelector('.hs-garden-lady-support'),flyer=document.querySelector('.hs-garden-lady-top'),head=document.querySelector('.hs-lady-face-wink'),wing=document.querySelector('.hs-lady-left');return{lower:lower.getBoundingClientRect().toJSON(),support:support.getBoundingClientRect().toJSON(),flyer:flyer.getBoundingClientRect().toJSON(),head:head.getBoundingClientRect().toJSON(),wing:getComputedStyle(wing).transform,opacity:Number(getComputedStyle(document.querySelector('.hs-lady-wings')).opacity)}})()`);
  assert.deepEqual(state.lower,geometry.lower,'lower original stack never lifts');assert.deepEqual(state.support,geometry.support,'support bug stays planted');assert(state.flyer.top<geometry.flyer.top-2,'only top ladybug lifts');assert(Math.abs(state.head.width-geometry.head.width)<.01&&Math.abs(state.head.height-geometry.head.height)<.01,'head does not change size');assert(state.opacity>.95);poses.push(state.wing);
  if(t===216||t===396)await screenshot('flap-'+t+'-'+width+'.png');
 }
 assert.notEqual(poses[0],poses[1],'wings make a broad opening and closing stroke');assert.equal(poses[0],poses[2],'same flap repeats at steady amplitude');
 const time=await evaluate("document.querySelector('.hs-garden-lady-top').getAnimations()[0].currentTime");await evaluate("document.querySelector('.hs-tap[data-subject=hero]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),before+1,'active reaction does not queue another tap');assert.equal(await evaluate("document.querySelector('.hs-garden-lady-top').getAnimations()[0].currentTime"),time);
 await evaluate("document.querySelector('#home-screen').classList.remove('active');true");await new Promise(r=>setTimeout(r,30));assert(await evaluate("!document.querySelector('#home-art').dataset.reaction"));assert.deepEqual(await face(),[1,0,0]);
 await evaluate("document.querySelector('#home-screen').classList.add('active');document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,30));
 const reduced=await evaluate('buzzes.length');await evaluate("document.querySelector('.hs-tap[data-subject=hero]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),reduced+1);assert.equal(await evaluate("document.querySelector('.hs-garden-lady-top').getAnimations({subtree:true}).length"),0,'reduced motion has no lift or flaps');
 assert.equal(await evaluate("document.querySelectorAll('.hs-garden-snail').length"),0);console.log('PASS Garden open eyes, blink, wink, four broad flaps, stable support, top-only lift, haptics, no queues and reduced motion',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
