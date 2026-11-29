const assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/">
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}
<style>body{margin:0}#home-screen{position:relative;height:100dvh;overflow:hidden}</style><div id="home-screen" class="active"></div>
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='snacks';window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/picnic-home-v2',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 assert.equal(await evaluate("document.querySelectorAll('.hs-moving-hit').length"),4);
 assert(await evaluate(`(()=>{const z=n=>Number(getComputedStyle(n).zIndex),main=[...document.querySelectorAll('.hs-layer')];return [...document.querySelectorAll('.hs-route')].every(r=>main.every(f=>z(r)<z(f)))&&main.every(f=>z(document.querySelector('.hs-picnic-basket'))>z(f))})()`),'visitors stay behind the big objects while the basket stays visible in front');
 await evaluate(`window.seek=time=>{for(const a of document.querySelector('.hs-stage').getAnimations({subtree:true})){a.pause();a.currentTime=time}};window.findTap=subject=>{const hit=document.querySelector('.hs-moving-hit[data-subject="'+subject+'"]');for(let t=2000;t<100000;t+=900){seek(t);const r=hit.getBoundingClientRect();let visible=true;for(let p=hit;p&&p.id!=='home-art';p=p.parentElement)if(Number(getComputedStyle(p).opacity)<.2)visible=false;if(visible&&[.1,.5,.9].some(x=>[.1,.5,.9].some(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)===hit)))return t}return null};true`);
 for(const [i,subject]of ['picnic-basket','picnic-butterfly','picnic-ant-0','picnic-ant-1'].entries()){
  assert(await evaluate(`findTap('${subject}')`)!==null,subject+' has a usable exposed tap target');
  const result=await evaluate(`(()=>{const h=document.querySelector('.hs-moving-hit[data-subject="${subject}"]'),owner=h.closest('.hs-crit')||h.closest('.hs-picnic-basket'),before=owner.getBoundingClientRect().left;h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));return{playing:!!h.closest('[data-reacting]'),buzzes:buzzes.length,before,after:owner.getBoundingClientRect().left}})()`);
  assert(result.playing);assert.equal(result.buzzes,i+1,'haptics work with sounds muted');assert.equal(result.before,result.after,'tap keeps travel position');
  if(subject==='picnic-basket'){
   await screenshot('closed-'+width+'.png');
   assert(await evaluate(`(()=>{const lid=document.querySelector('.hs-picnic-lid'),a=lid.getAnimations()[0];a.pause();let open=false;for(let t=0;t<3200;t+=20){a.currentTime=t;const m=new DOMMatrix(getComputedStyle(lid).transform);if(Math.abs(m.a-1)>.001||Math.abs(m.e)>.001||Math.abs(m.f)>.001)return false;if(t===1600)open=m.d<-.99}a.currentTime=1600;return open})()`),'lid opens continuously around a stationary rear edge');
   await screenshot('open-'+width+'.png');
  }
  if(subject==='picnic-butterfly')assert(await evaluate("[...document.querySelectorAll('.hs-flight-wing')].some(n=>n.getAnimations().some(a=>a.playbackRate>1))"),'butterfly wings speed up on tap');
  await evaluate(`document.querySelector('.hs-moving-hit[data-subject="${subject}"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true`);assert.equal(await evaluate('buzzes.length'),i+1,'no queued repeat reactions');
  await evaluate(`document.querySelector('.hs-moving-hit[data-subject="${subject}"]').parentElement.querySelector('.hs-moving-gesture').getAnimations()[0].finish();true`);await new Promise(r=>setTimeout(r,25));assert(await evaluate("!document.querySelector('[data-reacting]')"),'returns to idle');
 }
 assert(await evaluate("new DOMMatrix(getComputedStyle(document.querySelector('.hs-picnic-lid')).transform).d===.8"),'basket closes after reaction');
 await evaluate('seek(9000)');await screenshot('overview-'+width+'.png');
 await evaluate("document.querySelector('.hs-tap[data-subject=hero]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.querySelector('.hs-tap[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),6,'ice cream and strawberries retain haptics');
 await evaluate("localStorage.setItem('mg_vibrationEnabled','false');document.querySelector('.hs-moving-hit[data-subject=picnic-basket]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");assert.equal(await evaluate('buzzes.length'),6,'vibration preference respected');
 await evaluate("document.documentElement.dataset.motion='reduce'");await new Promise(r=>setTimeout(r,20));assert(await evaluate("!document.querySelector('[data-reacting]')"),'reduced motion cancels reactions');
 await evaluate("delete document.documentElement.dataset.motion;document.querySelector('.hs-moving-hit[data-subject=picnic-basket]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.getElementById('home-screen').classList.remove('active')");await new Promise(r=>setTimeout(r,20));assert(await evaluate("!document.querySelector('[data-reacting]')"),'leaving Home closes basket');
 await evaluate("document.documentElement.dataset.homeScene='toy-box';api.installHomeScene()");assert.equal(await evaluate("document.querySelectorAll('.hs-picnic-basket').length"),0,'switching scene removes basket');
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));console.log('PASS Picnic lid hinge, both ants, butterfly, haptics and lifecycle',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
