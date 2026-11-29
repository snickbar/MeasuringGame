const assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/">
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}
<style>body{margin:0}#home-screen{position:relative;height:100dvh;overflow:hidden}</style><div id="home-screen" class="active"></div>
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='make-believe';window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/unicorn-home-v2',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 assert(await evaluate("document.querySelector('.hs-plate').src.endsWith('plate-make-believe.webp')"),'original scenery retained');
 assert.equal(await evaluate("document.querySelectorAll('.hs-unicorn-flower').length"),2);
 assert.equal(await evaluate("document.querySelectorAll('.hs-unicorn-butterfly .hs-flight-wing').length"),2);
 assert(await evaluate(`(()=>{const z=n=>parseFloat(getComputedStyle(n).zIndex)||0;return [...document.querySelectorAll('.hs-layer')].every(hero=>[...document.querySelectorAll('.hs-route')].every(bg=>z(bg)<z(hero)))})()`),'moving visitors remain behind the subjects');
 await evaluate(`window.seek=t=>{for(const a of document.querySelector('.hs-stage').getAnimations({subtree:true})){a.pause();a.currentTime=t}};seek(9000);true`);
 assert(await evaluate("Number(getComputedStyle(document.querySelector('.hs-unicorn-rainbow')).opacity)>.4"),'rainbow gently appears');
 assert(await evaluate("document.querySelector('.nh-book-camera>.nh-book-magic')!==null"),'sparkles originate from the book itself');
 assert(await evaluate("[...document.querySelectorAll('.nh-book-magic i')].some(n=>Number(getComputedStyle(n).opacity)>.6)"),'idle book opening emits bright sparkles');
 const rabbit=await evaluate(`(()=>{const diameters=[68,66,68,68];return [...document.querySelectorAll('.hs-rabbit-frame')].map((frame,i)=>({eye:frame.getBoundingClientRect().width/614*diameters[i],feet:frame.getBoundingClientRect().bottom-frame.getBoundingClientRect().height/530*10}))})()`);
 assert(Math.max(...rabbit.map(p=>p.eye))-Math.min(...rabbit.map(p=>p.eye))<.1,'bunny eye/head scale stays constant across drawn jump poses');
 assert(Math.max(...rabbit.map(p=>p.feet))-Math.min(...rabbit.map(p=>p.feet))<.3,'bunny feet retain the landing baseline');
 assert(await evaluate(`(()=>{const frames=[...document.querySelectorAll('.hs-rabbit-frame')],rest=document.querySelector('.hs-rabbit-rest'),art=n=>n.querySelector('img').style.cssText,box=n=>[n.style.left,n.style.top,n.style.width,n.style.height].join();return art(frames[0])===art(frames[3])&&art(rest)===art(frames[0])&&box(rest)===box(frames[0])})()`),'landing, pause and ready-to-jump use identical art and placement');
 await evaluate("document.querySelector('.hs-tap[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));for(const el of document.querySelectorAll('.nh-cover-hinge,.nh-book-magic i,.nh-book-glow'))for(const a of el.getAnimations()){a.pause();a.currentTime=1300};true");
 assert(await evaluate("document.querySelector('#home-art').dataset.reaction.includes('spellbook-open')"));
 assert(await evaluate("Number(getComputedStyle(document.querySelector('.nh-book-glow')).opacity)>.7&&[...document.querySelectorAll('.nh-book-magic i')].some(n=>Number(getComputedStyle(n).opacity)>.5)"),'tap opening emits sparkles and page glow');
 await screenshot('open-book-'+width+'.png');
 await evaluate('buzzes.length=0');
 await screenshot('overview-'+width+'.png');
 const subjects=['unicorn-butterfly','unicorn-fairy','unicorn-flower'];let count=0;
 for(const subject of subjects){
  const hits=await evaluate(`document.querySelectorAll('.hs-moving-hit[data-subject="${subject}"]').length`);
  for(let i=0;i<hits;i++){
   assert(await evaluate(`(()=>{const hit=document.querySelectorAll('.hs-moving-hit[data-subject="${subject}"]')[${i}];for(let t=5000;t<80000;t+=500){seek(t);const r=hit.getBoundingClientRect();if([.15,.5,.85].some(x=>[.15,.5,.85].some(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)===hit)))return true}return false})()`),subject+' has an exposed tap area');
   await evaluate(`document.querySelectorAll('.hs-moving-hit[data-subject="${subject}"]')[${i}].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true`);
   assert.equal(await evaluate('buzzes.length'),++count,'tap haptics work with sound muted');
   assert(await evaluate("!!document.querySelector('[data-reacting]')"));
   if(subject==='unicorn-butterfly')assert(await evaluate("[...document.querySelectorAll('.hs-unicorn-butterfly .hs-flight-wing')].every(n=>n.getAnimations()[0].playbackRate===4)"),'only wings flap faster');
   if(subject==='unicorn-fairy')assert(await evaluate("[...document.querySelectorAll('.nh-fairy-wing')].every(n=>n.getAnimations()[0].playbackRate===3)"),'fairy flaps faster when tapped');
   if(subject==='unicorn-flower')assert.equal(await evaluate("document.querySelectorAll('.hs-unicorn-flower[data-reacting] .hs-unicorn-pollen').length"),5,'flowers release sparkle particles');
   await evaluate("for(const el of document.querySelectorAll('[data-reacting] .hs-moving-gesture'))el.getAnimations()[0].finish();true");await new Promise(r=>setTimeout(r,30));
   assert(await evaluate("!document.querySelector('[data-reacting]')"),'returns to idle');
  }
 }
 await evaluate("localStorage.setItem('mg_vibrationEnabled','false');document.querySelector('.hs-moving-hit[data-subject=unicorn-butterfly]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,30));
 assert.equal(await evaluate('buzzes.length'),count);assert(await evaluate("!document.querySelector('[data-reacting]')"),'motion preference cancels reactions');
 assert.equal(await evaluate("document.querySelector('.hs-unicorn-rainbow').getAnimations().length"),0);
 await evaluate("delete document.documentElement.dataset.motion;document.documentElement.dataset.homeScene='penguin';api.installHomeScene()");
 for(let i=0;i<200&&!await evaluate("document.getElementById('home-art')?.dataset.scene==='penguin'");i++)await new Promise(r=>setTimeout(r,20));
 assert.equal(await evaluate("document.querySelectorAll('.hs-unicorn-flower,.hs-unicorn-rainbow,.hs-unicorn-butterfly').length"),0,'scene switch removes additions');
 assert.equal(await evaluate("document.querySelectorAll('.hs-route[data-critter-index=\"1\"]').length"),0,'Arctic seal removed');
 console.log('PASS Unicorn depth, wing animation, fairy/flower taps, haptics, preferences and cleanup',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
