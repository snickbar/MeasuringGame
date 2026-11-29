const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='cactus';window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[360,390,430,653],height:840,out:'output/western-home-v2',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 assert(await evaluate("document.querySelector('.hs-plate').src.endsWith('plate-cactus.webp')"),'original scenery retained');
 assert(await evaluate(`(()=>{const z=n=>parseFloat(getComputedStyle(n).zIndex)||0;return [...document.querySelectorAll('.hs-layer')].every(hero=>[...document.querySelectorAll('.hs-route,.hs-western-haze')].every(bg=>z(bg)<z(hero))&&z(document.querySelector('.hs-western-dust'))>z(hero))})()`),'haze and visitors stay behind subjects, translucent gust passes in front');
 await evaluate(`window.seek=t=>{for(const a of document.querySelector('.hs-stage').getAnimations({subtree:true})){a.pause();a.currentTime=t}};true`);
 for(const height of width===653?[1280]:[640,740,840]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);await new Promise(r=>setTimeout(r,60));
  await evaluate('seek(9000)');assert(await evaluate("Number(getComputedStyle(document.querySelector('.hs-western-dust')).opacity)>.6"),'gust visible mid-crossing');
  assert(await evaluate("[...document.querySelectorAll('.hs-western-dust,.hs-western-haze')].every(n=>getComputedStyle(n).pointerEvents==='none')"),'atmosphere cannot block play buttons');
  assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
  await screenshot('home-'+width+'x'+height+'.png');
 }
 await evaluate('seek(18000)');assert.equal(await evaluate("Number(getComputedStyle(document.querySelector('.hs-western-dust')).opacity)"),0,'gust clears and leaves a calm interval');
 let count=0;
 for(const subject of ['western-tumbleweed','western-bird','western-lizard']){
  assert(await evaluate(`(()=>{const h=document.querySelector('.hs-moving-hit[data-subject="${subject}"]');for(let t=1000;t<100000;t+=500){seek(t);const r=h.getBoundingClientRect();if([.1,.5,.9].some(x=>[.1,.5,.9].some(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)===h)))return true}return false})()`),subject+' has an exposed tap target');
  const before=await evaluate(`document.querySelector('.hs-moving-hit[data-subject="${subject}"]').closest('.hs-route').querySelector('.hs-crit').getBoundingClientRect().left`);
  await evaluate(`document.querySelector('.hs-moving-hit[data-subject="${subject}"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true`);
  assert.equal(await evaluate('buzzes.length'),++count,'tap haptics work while muted');assert(await evaluate("!!document.querySelector('[data-reacting]')"));
  assert.equal(await evaluate(`document.querySelector('.hs-moving-hit[data-subject="${subject}"]').closest('.hs-route').querySelector('.hs-crit').getBoundingClientRect().left`),before,'reaction does not reset route');
  if(subject==='western-tumbleweed')assert(await evaluate("document.querySelector('[data-reacting] .hs-moving-gesture').getAnimations()[0].effect.getKeyframes().every(k=>!k.transform.includes('rotate'))"),'tap never adds a competing spin');
  if(subject==='western-bird')assert(await evaluate("[...document.querySelectorAll('.hs-flight-wing')].every(n=>n.getAnimations()[0].playbackRate===3)"),'bird briefly flaps faster');
  if(subject==='western-lizard')assert(await evaluate("[...document.querySelectorAll('.hs-route[data-critter-index=\"2\"] .hs-fxf')].every(n=>n.getAnimations()[0].playbackRate===1.8)"),'lizard briefly steps faster');
  await evaluate("document.querySelector('[data-reacting] .hs-moving-gesture').getAnimations()[0].finish();true");await new Promise(r=>setTimeout(r,20));assert(await evaluate("!document.querySelector('[data-reacting]')"));
 }
 await evaluate("localStorage.setItem('mg_vibrationEnabled','false');document.querySelector('.hs-moving-hit[data-subject=western-bird]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,20));
 assert.equal(await evaluate('buzzes.length'),count);assert(await evaluate("!document.querySelector('[data-reacting]')&&getComputedStyle(document.querySelector('.hs-western-dust')).display==='none'"),'reduced motion cancels reactions and dust');
 await evaluate("delete document.documentElement.dataset.motion;document.querySelector('.hs-moving-hit[data-subject=western-bird]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.getElementById('home-screen').classList.remove('active');true");await new Promise(r=>setTimeout(r,20));assert(await evaluate("!document.querySelector('[data-reacting]')"),'leaving Home cancels gestures');
 await evaluate("document.documentElement.dataset.homeScene='penguin';api.installHomeScene()");
 for(let i=0;i<200&&!await evaluate("document.getElementById('home-art')?.dataset.scene==='penguin'");i++)await new Promise(r=>setTimeout(r,20));
 assert.equal(await evaluate("document.querySelectorAll('.hs-western-haze,.hs-western-dust').length"),0,'scene switch cleans up atmosphere');
 console.log('PASS Western atmosphere, depth, phone layouts, moving taps, haptics and cleanup',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
