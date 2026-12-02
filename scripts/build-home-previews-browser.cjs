// Capture the real layered Home renderer, not a separately redrawn mockup.
// Convert the resulting PNGs losslessly to anim/home-art/home-thumbs/*.webp.
const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/">
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-cat-room','home-birds-bugs'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}
<style>body{margin:0}#home-screen{position:relative;height:100dvh;overflow:hidden}</style><div id="home-screen" class="active"></div>
<script type="module">localStorage.setItem('mg_soundEnabled','false');window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[854],height:1844,out:'output/home-preview-captures',check:async({evaluate,screenshot})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));
 const specs=[['holiday-mix',0],['dragon',0],['house',0],['games',0],['sunflower',24000],['ants',8000],['town',8000],['corgi',6500],['wheels',10500],['toy-box',0],['giraffe',10000],['underwater',11000],['snacks',9000],['penguin',10000],['make-believe',9000],['cactus',9000],['space',6500],['cat-room',0],['lighthouse',22000],['birds-bugs',0]],records=[];
 for(const [scene,time]of specs){
  if(process.env.HOME_PREVIEW_SCENE && !process.env.HOME_PREVIEW_SCENE.split(',').includes(scene))continue;
  await evaluate(`document.documentElement.dataset.homeScene='${scene}';api.installHomeScene()`);
  for(let i=0;i<200&&!await evaluate(`document.getElementById('home-art')?.dataset.scene==='${scene}'`);i++)await new Promise(r=>setTimeout(r,20));
  assert(await evaluate(`document.getElementById('home-art')?.dataset.scene==='${scene}'`));
  await evaluate(`for(const a of document.getElementById('home-art').getAnimations({subtree:true})){a.pause();a.currentTime=${time}};true`);
  if(scene==='wheels')await evaluate("for(const el of document.querySelectorAll('.hs-fx-engine,.hs-fx-exhaustLeft,.hs-fx-exhaustRight'))for(const a of el.getAnimations({subtree:true})){a.pause();a.currentTime=0};true");
  if(scene==='ants'){
   await evaluate(`window.previewFrames=new Map();window.previewFrameId=0;window.oldRAF=requestAnimationFrame;window.oldCancel=cancelAnimationFrame;window.requestAnimationFrame=cb=>{previewFrames.set(++previewFrameId,cb);return previewFrameId};window.cancelAnimationFrame=id=>previewFrames.delete(id);document.querySelector('.hs-tap[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));for(const t of [0,3450]){const batch=[...previewFrames.values()];previewFrames.clear();batch.forEach(cb=>cb(t))}true`);
  }
  const state=await evaluate(`(()=>{const root=document.getElementById('home-art');return{scene:root.dataset.scene,plate:root.querySelector('.hs-plate').getAttribute('src'),decoded:[...root.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0),overflow:document.documentElement.scrollWidth>innerWidth}})()`);
  assert(state.decoded&&!state.overflow);records.push({...state,time,file:scene+'.png'});await screenshot(scene+'.png');
  if(scene==='ants')await evaluate("document.getElementById('home-screen').classList.remove('active');true").then(()=>new Promise(r=>setTimeout(r,20))).then(()=>evaluate("window.requestAnimationFrame=oldRAF;window.cancelAnimationFrame=oldCancel;document.getElementById('home-screen').classList.add('active');true"));
 }
 fs.writeFileSync('output/home-preview-captures/manifest.json',JSON.stringify(records,null,2)+'\n');
 console.log('PASS captured '+records.length+' current layered Home scenes');
}}).catch(e=>{console.error(e);process.exitCode=1});
