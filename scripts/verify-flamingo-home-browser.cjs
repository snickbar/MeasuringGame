const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='birds-bugs';Math.random=()=>0;
const nativeSetTimeout=setTimeout;window.setTimeout=(fn,ms,...args)=>{if(ms===7000||ms===4500){const id=nativeSetTimeout(fn,600000,...args);window[ms===7000?'startLegSwap':'finishLegRest']=()=>{clearTimeout(id);fn(...args)};return id}return nativeSetTimeout(fn,ms,...args)};
window.flPoses=(await import('./anim/home-flamingo-art.mjs')).FLAMINGO_POSES;window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/flamingo-home-v5',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 assert.equal(await evaluate("document.querySelectorAll('.p-flamingo-pose').length"),5);
 assert.equal(await evaluate("document.querySelectorAll('.p-flamingo svg,.p-fixed-body,.p-standing-leg').length"),0);
 await evaluate(`window.flTime=performance.now();Object.defineProperty(performance,'now',{value:()=>flTime,configurable:true});window.pendingFrames=new Map();window.frameId=0;window.requestAnimationFrame=cb=>{pendingFrames.set(++frameId,cb);return frameId};window.cancelAnimationFrame=id=>pendingFrames.delete(id);window.advance=t=>{flTime=t;const frames=[...pendingFrames.values()];pendingFrames.clear();frames.forEach(fn=>fn(t))};window.flState=()=>document.querySelector('.p-flamingo').dataset.flPose;window.flGeometry=()=>{const p=flPoses[flState()],r=document.querySelector('.p-flamingo-'+flState()).getBoundingClientRect();return{legWidth:p.legWidth/p.size[0]*r.width,hip:r.top+p.hip/p.size[1]*r.height,sole:r.top+p.sole/p.size[1]*r.height,head:r.top+p.head/p.size[1]*r.height}};true`);
 for(const height of [640,740,840]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);await new Promise(r=>setTimeout(r,50));
  assert(await evaluate("[...document.querySelectorAll('#home-art img')].every(i=>i.complete&&i.naturalWidth>0)"));assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 }
 await screenshot('rest-'+width+'.png');const before=await evaluate('buzzes.length'),base=await evaluate('flTime'),rest=await evaluate('flGeometry()');
 await evaluate("document.querySelector('[data-w=flamingo]').click();true");assert.equal(await evaluate('buzzes.length'),before+1);
 const expected=['one','wing-mid','up','up','wing-mid','one','one'];let n=0;
 for(const t of [0,80,160,400,520,600,700]){
  await evaluate(`advance(${base}+${t});true`);assert.equal(await evaluate('flState()'),expected[n++]);
  assert.equal(await evaluate("[...document.querySelectorAll('.p-flamingo-pose')].filter(i=>getComputedStyle(i).opacity==='1').length"),1,'one complete bird only');
  const geometry=await evaluate('flGeometry()');assert(Math.abs(geometry.sole-rest.sole)<.1,'planted sole stays aligned');assert(Math.abs(geometry.legWidth-rest.legWidth)<.1,'standing leg keeps the same width');assert(Math.abs(geometry.hip-rest.hip)<.1,'standing leg keeps the same length');if(t===160)assert(geometry.head<rest.head-8,'head lifts visibly');
  if(t===80||t===160)await screenshot('wing-'+t+'-'+width+'.png');
  if(t===160){await evaluate("document.querySelector('[data-w=flamingo]').click();true");assert.equal(await evaluate('pendingFrames.size'),1,'tap does not queue');}
 }
 const legBase=await evaluate('flTime');await evaluate('startLegSwap();true');
 for(const [i,t]of [0,90,180].entries()){await evaluate(`advance(${legBase}+${t});true`);assert.equal(await evaluate('flState()'),['one','leg-mid','two'][i]);assert(Math.abs((await evaluate('flGeometry()')).sole-rest.sole)<.1);if(t===90)await screenshot('leg-middle-'+width+'.png');}
 await screenshot('two-legs-'+width+'.png');
 await evaluate("document.querySelector('[data-w=flamingo]').click();true");const foldBase=await evaluate('flTime');await evaluate(`for(const t of [0,90,180])advance(${foldBase}+t);true`);assert.equal(await evaluate('flState()'),'one');
 await evaluate("document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,30));assert.equal(await evaluate('flState()'),'one');assert.equal(await evaluate('pendingFrames.size'),0);
 const reducedBefore=await evaluate('buzzes.length');await evaluate("document.querySelector('[data-w=flamingo]').click();true");assert.equal(await evaluate('buzzes.length'),reducedBefore+1);assert.equal(await evaluate('pendingFrames.size'),0);
 await evaluate("localStorage.setItem('mg_vibrationEnabled','false');document.querySelector('[data-w=flamingo]').click();true");assert.equal(await evaluate('buzzes.length'),reducedBefore+1);
 console.log('PASS complete flamingo poses, phone fit, tap interruption, haptics and reduced motion',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
