const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='space';window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[320,390,430,653],height:840,out:'output/space-home-v2',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 assert(await evaluate("document.querySelector('.hs-plate').src.endsWith('plate-space.webp')"),'original starfield retained');
 assert(await evaluate("document.querySelector('.hs-space-planet-patch').src.endsWith('plate-space-v3.webp')"),'only the old planet corner receives the cleaned background');
 assert.equal(await evaluate("document.querySelectorAll('.hs-space-jetpack').length"),1,'only the top alligator gets a jetpack');
 assert.equal(await evaluate("document.querySelectorAll('.hs-space-jet-flame').length"),2);
 assert(await evaluate("document.querySelector('.hs-front img[src$=\"space-base.webp\"]')!==null"),'original alligator artwork remains in use');
 assert(await evaluate("document.querySelector('.hs-space-jetpack-harness image').href.baseVal.endsWith('space-fitted-jetpack-v4.webp')"),'fitted harness replaces the separate tank prop');
 assert(await evaluate(`(()=>{const z=n=>parseFloat(getComputedStyle(n).zIndex)||0;return [...document.querySelectorAll('.hs-layer')].every(hero=>[...document.querySelectorAll('.hs-route,.hs-space-hole,.hs-space-nebula,.hs-space-meteor')].every(bg=>z(bg)<z(hero)))})()`),'all additions stay behind main subjects');
 await evaluate(`window.seek=t=>{for(const a of document.querySelector('.hs-stage').getAnimations({subtree:true})){a.pause();a.currentTime=t}};true`);
 for(const height of width===653?[1280]:[640,740,840]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);await new Promise(r=>setTimeout(r,80));await evaluate('seek(6500)');
  const fit=await evaluate(`(()=>{const h=document.querySelector('.hs-moving-hit[data-subject=space-black-hole]'),r=h.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,visible:document.elementFromPoint(r.left+r.width*.45,r.top+r.height*.5)===h}})()`);
  assert(fit.left>=0&&fit.right<=width&&fit.top>=0&&fit.bottom<height&&fit.width>=40,'black hole stays on screen '+JSON.stringify(fit));assert(fit.visible,'black hole center stays tappable '+width+'x'+height);
  assert(fit.left+fit.width/2<width*.25,'black hole is restored to its original left-side area');
  const planet=await evaluate(`(()=>{const r=document.querySelector('.hs-space-planet').getBoundingClientRect(),button=document.querySelector('#home-btn-row .home-tile:last-child').getBoundingClientRect();return{left:r.left,right:r.right,center:r.left+r.width/2,cy:r.top+r.height/2,bottom:r.bottom,buttonTop:button.top}})()`);
  assert(planet.left>=0&&planet.right<=width&&planet.center>width*.8&&planet.cy>height*.6,'smiling planet moves into the circled lower-right area');
  assert(planet.bottom<=planet.buttonTop-15,'entire planet clears Join Game');
  assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));await screenshot('home-'+width+'x'+height+'.png');
 }
 // Compare actual rendered pixels with the accessory hidden. The head/helmet,
 // collar and lower stack must remain unchanged, not merely look similar.
 await evaluate("for(const a of document.getAnimations())a.pause();document.querySelector('.hs-front').style.animation='none';document.querySelector('.hs-front').style.transform='none';true");
 const dressed=await call('Page.captureScreenshot',{format:'png'},sessionId);
 await evaluate("document.querySelector('.hs-space-jetpack').style.visibility='hidden';document.querySelector('.hs-space-jetpack-harness').style.visibility='hidden';true");
 const original=await call('Page.captureScreenshot',{format:'png'},sessionId);
 const unchanged=await evaluate(`(async()=>{const read=async data=>{const im=new Image();im.src='data:image/png;base64,'+data;await im.decode();const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0);return ctx};const a=await read(${JSON.stringify(dressed.data)}),b=await read(${JSON.stringify(original.data)}),r=document.querySelector('.hs-front img[src$="space-base.webp"]').getBoundingClientRect(),sx=r.width/412,sy=r.height/1792;return [[0,0,350,245],[100,250,140,28],[0,558,412,1230]].map(([x,y,w,h])=>{x=Math.max(0,Math.ceil(r.left+x*sx));y=Math.max(0,Math.ceil(r.top+y*sy));w=Math.min(Math.floor(w*sx),innerWidth-x);h=Math.min(Math.floor(h*sy),innerHeight-y);if(w<=0||h<=0)return false;const one=a.getImageData(x,y,w,h).data,two=b.getImageData(x,y,w,h).data;return {x,y,w,h,diff:one.reduce((sum,n,i)=>sum+(n!==two[i]?1:0),0),max:one.reduce((peak,n,i)=>Math.max(peak,Math.abs(n-two[i])),0)}})})()`);
 assert(unchanged.every(r=>r.diff===0),'original face, helmet, collar and lower alligators retain identical rendered pixels');
 await evaluate("document.querySelector('.hs-space-jetpack').style.visibility='';document.querySelector('.hs-space-jetpack-harness').style.visibility='';document.querySelector('.hs-front').style.animation='';document.querySelector('.hs-front').style.transform='';true");
 await evaluate('seek(0)');const dim=await evaluate("Number(getComputedStyle(document.querySelector('.hs-space-nebula')).opacity)");await evaluate('seek(13000)');assert(await evaluate("Number(getComputedStyle(document.querySelector('.hs-space-nebula')).opacity)")>dim+.4,'nebula visibly brightens');
 await evaluate('seek(1800)');assert(await evaluate("Number(getComputedStyle(document.querySelector('.hs-space-meteor')).opacity)>.8"),'shooting star appears');await screenshot('shooting-star-'+width+'.png');
 await evaluate('seek(7000)');assert.equal(await evaluate("Number(getComputedStyle(document.querySelector('.hs-space-meteor')).opacity)"),0,'shooting star clears between passes');
 let count=0;
 for(const subject of ['space-black-hole','space-ufo','space-satellite']){
  assert(await evaluate(`(()=>{const h=document.querySelector('.hs-moving-hit[data-subject="${subject}"]');for(let t=1000;t<100000;t+=500){seek(t);const r=h.getBoundingClientRect();if([.1,.5,.9].some(x=>[.1,.5,.9].some(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)===h)))return true}return false})()`),subject+' is exposed for taps');
  await evaluate(`document.querySelector('.hs-moving-hit[data-subject="${subject}"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true`);assert.equal(await evaluate('buzzes.length'),++count,'haptics work while muted');assert(await evaluate("!!document.querySelector('[data-reacting]')"));
  if(subject==='space-black-hole'){
   assert.equal(await evaluate("document.querySelectorAll('.hs-space-gravity').length"),6);
   await evaluate("for(const n of document.querySelectorAll('.hs-space-gravity,.hs-space-hole-swirl'))for(const a of n.getAnimations()){a.pause();a.currentTime=1300};true");
   assert(await evaluate("[...document.querySelectorAll('.hs-space-gravity')].every(n=>n.getAnimations().length===1&&Number(getComputedStyle(n).opacity)<.2)"),'nearby sparkles are pulled in');await screenshot('gravity-'+width+'.png');
  }
  await evaluate("document.querySelector('[data-reacting] .hs-moving-gesture').getAnimations()[0].finish();true");await new Promise(r=>setTimeout(r,20));assert(await evaluate("!document.querySelector('[data-reacting]')"));
 }
 await evaluate("document.querySelector('.hs-tap[data-subject=hero]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));for(const n of document.querySelectorAll('.hs-space-jet-flame'))for(const a of n.getAnimations()){a.pause();a.currentTime=400};true");
 assert.equal(await evaluate('buzzes.length'),++count,'top alligator tap retains haptics');
 assert(await evaluate("[...document.querySelectorAll('.hs-space-jet-flame')].every(n=>Number(getComputedStyle(n).opacity)>.8)"),'both jetpack nozzles puff when alligator is tapped');
 await screenshot('jetpack-'+width+'.png');
 await evaluate("localStorage.setItem('mg_vibrationEnabled','false');document.querySelector('.hs-moving-hit[data-subject=space-black-hole]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,20));assert.equal(await evaluate('buzzes.length'),count);
 assert(await evaluate("!document.querySelector('[data-reacting]')&&getComputedStyle(document.querySelector('.hs-space-meteor')).display==='none'"),'reduced motion stops reactions and shooting stars');
 await evaluate("delete document.documentElement.dataset.motion;document.querySelector('.hs-moving-hit[data-subject=space-black-hole]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.getElementById('home-screen').classList.remove('active');true");await new Promise(r=>setTimeout(r,20));assert(await evaluate("!document.querySelector('[data-reacting]')&&document.getElementById('home-art').classList.contains('hs-paused')"),'leaving Home pauses the scene');
 await evaluate("document.documentElement.dataset.homeScene='penguin';api.installHomeScene()");for(let i=0;i<200&&!await evaluate("document.getElementById('home-art')?.dataset.scene==='penguin'");i++)await new Promise(r=>setTimeout(r,20));assert.equal(await evaluate("document.querySelectorAll('.hs-space-nebula,.hs-space-hole,.hs-space-meteor').length"),0,'scene switch cleans up additions');
 console.log('PASS Space atmosphere, gravity tap, visitors, phone layouts, haptics and cleanup',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
