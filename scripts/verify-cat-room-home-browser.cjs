const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-cat-room','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='cat-room';window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[320,390,430,653],height:840,out:'output/cat-room-home-v2',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 for(const height of width===653?[1280]:[640,740,840]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);await new Promise(r=>setTimeout(r,100));
  const fit=await evaluate(`(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}};return{cat:rect('.cr-luna'),bowls:rect('.cr-bowls'),stage:rect('.hs-stage'),couch:rect('.cr-couch'),cage:rect('.cr-parrot'),hamster:rect('.cr-hamster'),decoded:[...document.querySelectorAll('#home-art img')].every(i=>i.complete&&i.naturalWidth>0)}})()`);
  assert(fit.decoded);assert(Math.abs(fit.cat.h-fit.bowls.h)<1,'cat matches unchanged bowls height '+JSON.stringify(fit));
  assert(Math.abs(fit.couch.x-(fit.stage.x+fit.stage.w*.42))<1,'couch keeps original horizontal position');
  assert(Math.abs(fit.couch.b-(fit.stage.b-fit.stage.h*.38))<1,'couch keeps original vertical position');
  assert(Math.abs(fit.couch.w-fit.stage.w*.45)<1,'couch keeps original size');
  assert(fit.cage.b<fit.cat.y+8,'cage clears taller cat');
  assert(fit.cage.x>=0&&fit.cage.x+fit.cage.w<=width,'cage stays on screen');
  for(const pet of ['parrot','hamster','luna','fish']){
   const hit=await evaluate(`(()=>{const el=document.querySelector('[data-pet="${pet}"]'),r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)===el})()`);
   assert(hit,pet+' remains tappable '+width+'x'+height);
  }
  assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));await screenshot('home-'+width+'x'+height+'.png');
 }
 const before=await evaluate('buzzes.length');
 const walk=await evaluate(`(()=>{const cat=document.querySelector('.cr-bobtail'),old=cat.dataset.state;cat.dataset.state='walking';const frames=[...cat.querySelectorAll('.cr-walk-frame')];const order=[];for(let i=0;i<8;i++){for(const frame of frames){const a=frame.getAnimations()[0];a.pause();a.currentTime=i*100+35}order.push(frames.map((f,j)=>Number(getComputedStyle(f).opacity)>.5?j:-1).filter(j=>j>=0))}cat.dataset.state=old;return{order,sizes:frames.map(f=>[f.naturalWidth,f.naturalHeight])}})()`);
 assert.deepEqual(walk.order,Array.from({length:8},(_,i)=>[i]),'all eight drawn walking poses play in order, one at a time');
 assert(walk.sizes.every(([w,h])=>w===245&&h===245),'all walk frames retain the same canvas and ground anchor');
 await evaluate("document.querySelector('[data-pet=parrot]').click();true");
 assert.equal(await evaluate('buzzes.length'),before+1);assert(await evaluate("document.querySelector('.cr-parrot').hasAttribute('data-tapped')"));
 await new Promise(r=>setTimeout(r,320));assert.notEqual(await evaluate("document.querySelector('.cr-parrot').dataset.pose"),'0');await screenshot('parrot-flap-'+width+'.png');
 await evaluate("document.querySelector('[data-pet=parrot]').click();true");assert.equal(await evaluate('buzzes.length'),before+1,'repeated tap does not queue reactions');
 await evaluate("document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,50));
 assert.equal(await evaluate("document.querySelector('.cr-parrot').dataset.pose"),'0');assert(await evaluate("!document.querySelector('.cr-parrot').hasAttribute('data-tapped')"));
 await evaluate("document.querySelector('[data-pet=parrot]').click();true");assert.equal(await evaluate('buzzes.length'),before+2,'haptic remains available with reduced motion');
 await evaluate("localStorage.setItem('mg_vibrationEnabled','false');document.querySelector('[data-pet=parrot]').click();true");assert.equal(await evaluate('buzzes.length'),before+2);
 console.log('PASS Cat Room hanging cage, original couch, matching heights, tap access, parrot frames and motion/haptic preferences',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
