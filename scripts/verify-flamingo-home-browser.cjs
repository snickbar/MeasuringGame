const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='birds-bugs';Math.random=()=>0;
const nativeSetTimeout=setTimeout;window.setTimeout=(fn,ms,...args)=>{if(ms===7000||ms===4500){const id=nativeSetTimeout(fn,600000,...args);window[ms===7000?'startLegSwap':'finishLegRest']=()=>{clearTimeout(id);fn(...args)};return id}return nativeSetTimeout(fn,ms,...args)};
window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/flamingo-home-v3',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 assert.equal(await evaluate("document.querySelectorAll('.p-wing-frame').length"),14);assert.equal(await evaluate("document.querySelectorAll('.p-leg-frame').length"),8);
 await evaluate(`window.flTime=performance.now();Object.defineProperty(performance,'now',{value:()=>flTime,configurable:true});window.pendingFrames=new Map();window.frameId=0;window.requestAnimationFrame=cb=>{pendingFrames.set(++frameId,cb);return frameId};window.cancelAnimationFrame=id=>pendingFrames.delete(id);window.advance=t=>{flTime=t;const frames=[...pendingFrames.values()];pendingFrames.clear();frames.forEach(fn=>fn(t))};window.flState=()=>{const el=document.querySelector('.p-flamingo');return{mode:el.dataset.flMode,frame:Number(el.dataset.flFrame)}};true`);
 for(const height of [640,740,840]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);await new Promise(r=>setTimeout(r,50));
  assert(await evaluate("[...document.querySelectorAll('#home-art img')].every(i=>i.complete&&i.naturalWidth>0)"));
  assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
  if(height===840)await screenshot('rest-'+width+'.png');
 }
 const before=await evaluate('buzzes.length');
 const opening=await evaluate(`(()=>{const base=flTime,seen=[],feet=[];document.querySelector('[data-w=flamingo]').click();for(let i=0;i<14;i++){advance(base+i*40+5);seen.push(flState());feet.push(document.querySelector('.p-standing-leg').getBoundingClientRect().toJSON())}return{base,seen,feet}})()`);
 assert.equal(await evaluate('buzzes.length'),before+1,'flamingo tap retains haptic');
 assert.deepEqual(opening.seen,Array.from({length:14},(_,i)=>({mode:'wings',frame:i})),'all drawn wing poses play in order');await screenshot('wings-open-'+width+'.png');
 for(const foot of opening.feet)assert.deepEqual(foot,opening.feet[0],'planted leg and foot stay anchored throughout the reaction');
 await evaluate("document.querySelector('[data-w=flamingo]').click();true");assert.equal(await evaluate('pendingFrames.size'),1,'repeated tap does not queue another sequence');
 await evaluate(`advance(${opening.base+2320});true`);assert.deepEqual(await evaluate('flState()'),{mode:'legs',frame:0});
 const body=await evaluate("document.querySelector('.p-fixed-body').getBoundingClientRect().toJSON()");
 const legBase=await evaluate('flTime');
 const stance=await evaluate(`(()=>{startLegSwap();const seen=[];for(let i=0;i<8;i++){advance(${legBase}+i*65+5);seen.push(flState())}return seen})()`);
 assert.deepEqual(stance,Array.from({length:8},(_,i)=>({mode:'legs',frame:i})),'idle stance change includes all in-betweens');
 assert.deepEqual(await evaluate("document.querySelector('.p-fixed-body').getBoundingClientRect().toJSON()"),body,'upper body never moves or changes scale during leg change');await screenshot('two-legs-'+width+'.png');
 await evaluate("document.querySelector('[data-w=flamingo]').click();true");const foldBase=await evaluate('flTime');
 await evaluate(`for(let i=0;i<8;i++)advance(${foldBase}+i*65+5);true`);assert.deepEqual(await evaluate('flState()'),{mode:'wings',frame:0},'a wing tap first smoothly folds the free leg');
 await evaluate("document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,30));assert.deepEqual(await evaluate('flState()'),{mode:'legs',frame:0});assert.equal(await evaluate('pendingFrames.size'),0,'reduced motion cancels pose playback');
 const reducedBefore=await evaluate('buzzes.length');await evaluate("document.querySelector('[data-w=flamingo]').click();true");assert.equal(await evaluate('buzzes.length'),reducedBefore+1,'reduced motion keeps tap haptic');assert.equal(await evaluate('pendingFrames.size'),0);
 await evaluate("localStorage.setItem('mg_vibrationEnabled','false');document.querySelector('[data-w=flamingo]').click();true");assert.equal(await evaluate('buzzes.length'),reducedBefore+1);
 console.log('PASS flamingo wing/leg in-betweens, fixed body, tap interruption, phone fit, haptics and reduced motion',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
