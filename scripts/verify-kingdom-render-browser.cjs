const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const {Jimp}=require('jimp');
async function checkPictures(width,regions){
 const base=await Jimp.read(`output/kingdom-render-stability/baseline-${width}.png`);
 for(const name of fs.readdirSync('output/kingdom-render-stability').filter(n=>n.startsWith(`tap-${width}-`)&&n.endsWith('.png'))){
  const shot=await Jimp.read('output/kingdom-render-stability/'+name);
  for(const r of regions){
   let changed=0,total=0;
   for(let y=Math.ceil(r.top);y<Math.floor(r.bottom);y++)for(let x=Math.ceil(r.left);x<Math.floor(r.right);x++){
    const i=(y*base.bitmap.width+x)*4;
    if([0,1,2].some(c=>Math.abs(base.bitmap.data[i+c]-shot.bitmap.data[i+c])>8))changed++;
    total++;
   }
   // Allow sparse background sparkles behind transparent artwork, never missing pictures.
   assert(changed/total<.01,`${name}: title/button artwork changed in ${changed}/${total} pixels`);
  }
 }
}
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='dragon';Math.random=()=>0;
const nativeSetTimeout=setTimeout;window.setTimeout=(fn,ms,...args)=>{if(ms===12000){const id=nativeSetTimeout(fn,600000,...args);window.peekOyster=()=>{clearTimeout(id);fn(...args)};return id}return nativeSetTimeout(fn,ms,...args)};
window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();await import('./anim/home-fx.mjs');window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/kingdom-render-stability',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 await evaluate("for(const a of document.getAnimations()){a.pause();a.currentTime=0}true");
 const regions=await evaluate("[...document.querySelectorAll('#home-title-img,.home-tile .ht-ic')].map(e=>e.getBoundingClientRect().toJSON())");assert.equal(regions.length,4);assert(regions.every(r=>r.width>0&&r.height>0));await screenshot('baseline-'+width+'.png');
 await evaluate("for(const subject of ['castle','hero','prop'])document.querySelector('[data-subject='+subject+']').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");
 for(const t of [0,70,150,300,600,900,1400,1800,2100]){
  await evaluate(`for(const a of document.querySelector('#home-art').getAnimations({subtree:true})){if(a.effect.getTiming().iterations===1){a.pause();a.currentTime=${t}}}true`);
  assert(await evaluate("[...document.querySelectorAll('#home-art .hs-plate,.hs-castle-window')].every(e=>getComputedStyle(e).filter==='none')"));
  assert.deepEqual(await evaluate("[...document.querySelectorAll('#home-title-img,.home-tile .ht-ic')].map(e=>e.getBoundingClientRect().toJSON())"),regions);await screenshot('tap-'+width+'-'+t+'.png');
 }
 await checkPictures(width,regions);console.log('PASS rendered Kingdom title and button pixels remain visible through simultaneous taps',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
