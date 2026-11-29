const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='sunflower';Math.random=()=>0;
const nativeSetTimeout=setTimeout;window.setTimeout=(fn,ms,...args)=>{if(ms===14000){const id=nativeSetTimeout(fn,600000,...args);window.startLadyIdle=()=>{clearTimeout(id);fn(...args)};return id}return nativeSetTimeout(fn,ms,...args)};
window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/garden-ladybug-v4',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 await evaluate(`for(const a of document.querySelector('#home-art').getAnimations({subtree:true})){a.pause();a.currentTime=0}
 window.ladyPair=document.querySelector('.hs-lady-wings');window.wingNodes=[...ladyPair.querySelectorAll('.hs-lady-wing')];
 window.wingAngles=()=>wingNodes.map(e=>{const m=new DOMMatrixReadOnly(getComputedStyle(e).transform);return Math.atan2(m.b,m.a)*180/Math.PI});
 window.restAngles=wingAngles();window.seekWings=t=>wingNodes.forEach(e=>e.getAnimations().forEach(a=>{a.pause();a.currentTime=t}));
 window.backCovered=()=>{const body=document.querySelector('.hs-garden-lady-body').getBoundingClientRect(),im=wingNodes[1],r=im.getBoundingClientRect(),c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);let count=0;for(let y=0;y<5;y++)for(let x=0;x<5;x++){const px=body.left+body.width*(.6+x*.07),py=body.top+body.height*(.2+y*.1),ix=Math.floor((px-r.left)/r.width*c.width),iy=Math.floor((py-r.top)/r.height*c.height);if(ix>=0&&iy>=0&&ix<c.width&&iy<c.height&&g.getImageData(ix,iy,1,1).data[3]>220)count++}return count>=20};true`);
 const geometry=await evaluate(`(()=>{const lower=document.querySelector('.hs-front>.hs-hop>.hs-part'),support=document.querySelector('.hs-garden-lady-support'),flyer=document.querySelector('.hs-garden-lady-top'),head=document.querySelector('.hs-lady-face-open');return{lower:lower.getBoundingClientRect().toJSON(),support:support.getBoundingClientRect().toJSON(),flyer:flyer.getBoundingClientRect().toJSON(),head:head.getBoundingClientRect().toJSON()}})()`);
 const face=()=>evaluate("['open','blink','wink'].map(n=>Number(getComputedStyle(document.querySelector('.hs-lady-face-'+n)).opacity))");
 assert.deepEqual(await face(),[1,0,0]);assert.equal(await evaluate('wingNodes.length'),2);assert(await evaluate('backCovered()'),'red covers rest over the abdomen');await screenshot('wings-down-'+width+'.png');
 await evaluate("for(const e of document.querySelectorAll('.hs-garden-lady-face'))for(const a of e.getAnimations())a.currentTime=6350;true");assert.deepEqual(await face(),[0,1,0]);
 await evaluate("for(const e of document.querySelectorAll('.hs-garden-lady-face'))for(const a of e.getAnimations())a.currentTime=0;true");
 const beforeIdle=await evaluate('buzzes.length');await evaluate('startLadyIdle();seekWings(1300);true');
 assert.equal(await evaluate('ladyPair.dataset.motion'),'idle');assert.equal(await evaluate('buzzes.length'),beforeIdle,'idle is silent and has no synthetic haptic');assert.deepEqual(await face(),[1,0,0]);
 assert.deepEqual(await evaluate("document.querySelector('.hs-garden-lady-top').getBoundingClientRect().toJSON()"),geometry.flyer,'gentle idle remains planted');
 const idleAngles=await evaluate('wingAngles()');assert(idleAngles[0]<-50&&idleAngles[1]<-20);await screenshot('gentle-idle-'+width+'.png');
 const before=await evaluate('buzzes.length'),point=await evaluate("(()=>{const r=document.querySelector('.hs-lady-face-open').getBoundingClientRect();return{x:r.left+r.width*.5,y:r.top+r.height*.72}})()");
 await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point},sessionId);await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point},sessionId);
 await evaluate('seekWings(0);true');const start=await evaluate('wingAngles()');for(let i=0;i<2;i++)assert(Math.abs(start[i]-idleAngles[i])<.01,'tap takes over the idle angle without a snap');
 assert.equal(await evaluate('buzzes.length'),before+1);assert.deepEqual(await face(),[0,0,1]);assert.equal(await evaluate('ladyPair.dataset.motion'),'tap');
 const peaks=[];
 for(const t of [288,450,612,774,936,1098,1260,1422]){
  await evaluate(`seekWings(${t});for(const a of document.querySelector('.hs-garden-lady-top').getAnimations()){a.pause();a.currentTime=${t}}true`);
  const state=await evaluate(`(()=>{const lower=document.querySelector('.hs-front>.hs-hop>.hs-part'),support=document.querySelector('.hs-garden-lady-support'),flyer=document.querySelector('.hs-garden-lady-top'),head=document.querySelector('.hs-lady-face-wink');return{lower:lower.getBoundingClientRect().toJSON(),support:support.getBoundingClientRect().toJSON(),flyer:flyer.getBoundingClientRect().toJSON(),head:head.getBoundingClientRect().toJSON(),angles:wingAngles(),continuous:wingNodes.every((e,i)=>{const m=new DOMMatrixReadOnly(getComputedStyle(e).transform);return e===ladyPair.querySelectorAll('.hs-lady-wing')[i]&&Math.abs(m.a*m.d-m.b*m.c-1)<.001&&getComputedStyle(e).opacity==='1'})}})()`);
  assert.deepEqual(state.lower,geometry.lower);assert.deepEqual(state.support,geometry.support);assert(state.flyer.top<geometry.flyer.top-2);assert(Math.abs(state.head.width-geometry.head.width)<.01&&Math.abs(state.head.height-geometry.head.height)<.01);assert(state.continuous,'same covers rotate without collapse or replacement');peaks.push(Math.abs(state.angles[0]));
  if(t===288||t===450)await screenshot('tap-flap-'+t+'-'+width+'.png');
 }
 assert(Math.max(...peaks)>Math.abs(idleAngles[0])+30,'tap flap is stronger than gentle idle');
 const motionBefore=await evaluate('wingNodes[0].getAnimations()[0].currentTime');await evaluate("document.querySelector('.hs-tap[data-subject=hero]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),before+1);assert.equal(await evaluate('wingNodes[0].getAnimations()[0].currentTime'),motionBefore,'repeated tap does not queue or restart');
 await evaluate("for(const a of document.querySelector('.hs-garden-lady-top').getAnimations()){a.pause();a.currentTime=1800}wingNodes.forEach(e=>e.getAnimations().forEach(a=>a.finish()));true");await new Promise(r=>setTimeout(r,40));
 const settled=await evaluate('wingAngles()');for(let i=0;i<2;i++)assert(Math.abs(settled[i]-(await evaluate('restAngles'))[i])<.01);assert(await evaluate('backCovered()'),'covers settle over the back again');assert(await evaluate('!ladyPair.dataset.motion'));await screenshot('settled-'+width+'.png');
 await evaluate("document.querySelector('#home-screen').classList.remove('active');true");await new Promise(r=>setTimeout(r,30));await evaluate('startLadyIdle();true');assert.equal(await evaluate('wingNodes[0].getAnimations().length'),0,'hidden Home cannot start idle');
 await evaluate("document.querySelector('#home-screen').classList.add('active');document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,30));await evaluate('startLadyIdle();true');
 const reduced=await evaluate('buzzes.length');await evaluate("document.querySelector('.hs-tap[data-subject=hero]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),reduced+1);assert.equal(await evaluate("document.querySelector('.hs-garden-lady-top').getAnimations({subtree:true}).length"),0);assert(await evaluate('backCovered()'));assert.equal(await evaluate("document.querySelectorAll('.hs-garden-snail').length"),0);
 console.log('PASS Garden wings-down rest/landing, quiet gentle idle, smooth tap takeover, stronger flap, wink, stable stack, haptics, no queues and reduced motion',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
