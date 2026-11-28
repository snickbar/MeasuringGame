const assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/">
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}
<style>body{margin:0}#home-screen{position:relative;height:100dvh;overflow:hidden}</style><div id="home-screen" class="active"></div>
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='giraffe';window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/safari-home-v2',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 assert(await evaluate("document.querySelector('.hs-safari-trees img').src.endsWith('safari-acacias-v2.webp')"));
 assert.equal(await evaluate("document.querySelectorAll('.hs-moving-hit').length"),2);
 assert(await evaluate("Number(getComputedStyle(document.querySelector('.hs-safari-trees')).zIndex)<Number(getComputedStyle(document.querySelector('.hs-front')).zIndex)"),'trees stay behind giraffe and duck stack');
 await evaluate(`window.findVisibleTap=subject=>{const hit=document.querySelector('.hs-moving-hit[data-subject="'+subject+'"]'),all=document.querySelector('.hs-stage').getAnimations({subtree:true});for(let time=3000;time<90000;time+=700){for(const a of all){a.pause();a.currentTime=time}const r=hit.getBoundingClientRect();let opaque=true;for(let p=hit;p&&p.id!=='home-art';p=p.parentElement)if(Number(getComputedStyle(p).opacity)<.2)opaque=false;if(opaque&&r.width>0&&r.height>0&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===hit)return time}return null};true`);
 await screenshot('initial-'+width+'.png');
 for(const [i,subject]of ['safari-butterfly','safari-bird'].entries()){
  assert(await evaluate(`findVisibleTap('${subject}')`)!==null,subject+' has a usable visible tap target');
  const result=await evaluate(`(()=>{const h=document.querySelector('.hs-moving-hit[data-subject="${subject}"]'),route=h.closest('.hs-route'),before=route.getBoundingClientRect().left;h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));return{playing:route.dataset.reacting==='true',buzzes:buzzes.length,before,after:route.getBoundingClientRect().left,speed:[...route.querySelectorAll('.hs-flight-wing')].flatMap(n=>n.getAnimations().map(a=>a.playbackRate))}})()`);
  assert(result.playing);assert.equal(result.buzzes,i+1,'haptics work with sound muted');assert.equal(result.before,result.after,'tap keeps current route position');
  assert(result.speed.length>0&&result.speed.every(n=>n>1),'wings flap faster on tap');
  await evaluate(`document.querySelector('.hs-moving-hit[data-subject="${subject}"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true`);assert.equal(await evaluate('buzzes.length'),i+1,'no queued duplicate reaction');
  await evaluate(`document.querySelector('.hs-moving-hit[data-subject="${subject}"]').parentElement.querySelector('.hs-moving-gesture').getAnimations()[0].finish();true`);await new Promise(r=>setTimeout(r,30));
  assert(await evaluate(`!document.querySelector('[data-reacting]')`),'reaction returns to idle');
  assert(await evaluate(`Array.from(document.querySelector('.hs-moving-hit[data-subject="${subject}"]').closest('.hs-route').querySelectorAll('.hs-flight-wing')).every(n=>n.getAnimations().every(a=>a.playbackRate===1))`),'normal wing speed restored');
 }
 await evaluate("for(const a of document.querySelector('.hs-stage').getAnimations({subtree:true})){a.pause();a.currentTime=10000};true");
 await screenshot('after-'+width+'.png');await evaluate("document.querySelector('.hs-safari-trees').style.visibility='hidden'");await screenshot('before-'+width+'.png');await evaluate("document.querySelector('.hs-safari-trees').style.visibility=''");
 await evaluate("document.querySelector('.hs-tap[data-subject=hero]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.querySelector('.hs-tap[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),4,'main subjects keep haptic feedback');
 await evaluate("localStorage.setItem('mg_vibrationEnabled','false');document.querySelector('.hs-moving-hit[data-subject=safari-butterfly]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),4,'vibration setting respected');
 await evaluate("document.documentElement.dataset.motion='reduce'");await new Promise(r=>setTimeout(r,20));assert(await evaluate("!document.querySelector('[data-reacting]')"),'reduced motion cancels reactions');
 await evaluate("delete document.documentElement.dataset.motion;document.querySelector('.hs-moving-hit[data-subject=safari-butterfly]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.getElementById('home-screen').classList.remove('active')");await new Promise(r=>setTimeout(r,20));assert(await evaluate("!document.querySelector('[data-reacting]')"),'leaving Home cancels reactions');
 await evaluate("document.documentElement.dataset.homeScene='toy-box';api.installHomeScene()");assert.equal(await evaluate("document.querySelectorAll('.hs-safari-trees').length"),0,'switching scene removes Safari layer');
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));console.log('PASS Safari depth, two visitor tap reactions, faster wings, haptics, settings and cleanup',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
