const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='dragon';Math.random=()=>0;
const nativeSetTimeout=setTimeout;window.setTimeout=(fn,ms,...args)=>{if(ms===12000){const id=nativeSetTimeout(fn,600000,...args);window.peekOyster=()=>{clearTimeout(id);fn(...args)};return id}return nativeSetTimeout(fn,ms,...args)};
window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();await import('./anim/home-fx.mjs');window.ready=true;
</script>`;
const seek=evaluate=>evaluate("for(const a of document.querySelector('#home-art').getAnimations({subtree:true})){if(a.effect.getTiming().iterations===1){a.pause();a.currentTime=900}}true");
async function verifyCrabAperture(width,rect,maskPNG){
 const {Jimp}=require('jimp'),folder='output/home-refinements-verified/';
 const [before,after,mask]=await Promise.all([Jimp.read(folder+'underwater-rest-'+width+'.png'),Jimp.read(folder+'underwater-peek-'+width+'.png'),Jimp.read(Buffer.from(maskPNG,'base64'))]);
 let changed=0,outside=0;
 for(let y=Math.max(0,Math.floor(rect.top));y<Math.min(after.bitmap.height,Math.ceil(rect.bottom));y++)for(let x=Math.max(0,Math.floor(rect.left));x<Math.min(width,Math.ceil(rect.right));x++){
  const k=(y*width+x)*4;if(![0,1,2].some(c=>Math.abs(before.bitmap.data[k+c]-after.bitmap.data[k+c])>12))continue;
  // Layer promotion can resample the unchanged cyan outline by a pixel. Test
  // actual orange crab pixels, which must never leak outside the aperture.
  const [r,g,b]=after.bitmap.data.slice(k,k+3);if(!(r>140&&r-g>45&&g-b>35&&r-before.bitmap.data[k]>25))continue;changed++;
  let allowed=false;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const mx=Math.floor((x+dx-rect.left)/rect.width*mask.bitmap.width),my=Math.floor((y+dy-rect.top)/rect.height*mask.bitmap.height);if(mx>=0&&my>=0&&mx<mask.bitmap.width&&my<mask.bitmap.height&&mask.bitmap.data[(my*mask.bitmap.width+mx)*4+3]>8)allowed=true;}
  if(!allowed)outside++;
 }
 assert(changed>8,'Crab face is visible through the opening');assert.equal(outside,0,'Every newly revealed crab-colored pixel stays inside the physical shell aperture');
}
runFixture({html,widths:[320,390,430],height:840,out:'output/home-refinements-verified',check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 const load=async scene=>{await evaluate(`document.documentElement.dataset.motion='full';document.documentElement.dataset.homeScene='${scene}';api.installHomeScene()`);await evaluate("for(const a of document.getAnimations()){a.pause();a.currentTime=0}true");assert(await evaluate("[...document.querySelectorAll('#home-art img')].every(i=>i.complete&&i.naturalWidth>0)"),scene+' art loads');};
 const tap=subject=>evaluate(`document.querySelector('[data-subject=${subject}]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true`);
 await load('corgi');assert(await evaluate("parseFloat(document.querySelector('.hs-front').style.width)>53.006&&parseFloat(document.querySelector('.hs-front').style.width)<=53.006*1.25+.001"),'Dog grows uniformly within available phone space');
 assert(await evaluate("!document.querySelector('.hs-kibble-well').closest('.hs-art-cell')&&getComputedStyle(document.querySelector('.hs-kibble-pile')).clipPath==='none'"),'Flying and resting food have no upper crop');
 await screenshot('corgi-rest-'+width+'.png');await tap('prop');await seek(evaluate);assert(await evaluate("[...document.querySelectorAll('.hs-kibble-piece')].some(e=>new DOMMatrix(getComputedStyle(e).transform).f<0)"),'Kibble pops above its source');await screenshot('corgi-kibble-'+width+'.png');
 await load('underwater');assert(await evaluate("document.querySelectorAll('.hs-hermit-top').length===1&&document.querySelectorAll('.hs-reef-shell-base').length===1"));await screenshot('underwater-rest-'+width+'.png');await tap('prop');await seek(evaluate);assert(await evaluate("new DOMMatrix(getComputedStyle(document.querySelector('.hs-hermit-peek')).transform).e<0"),'Crab peeks from the fixed shell');await screenshot('underwater-peek-'+width+'.png');await verifyCrabAperture(width,await evaluate("document.querySelector('.hs-hermit-head-track').getBoundingClientRect().toJSON()"),await evaluate("(async()=>{const im=new Image;im.src='anim/home-art/stories/hermit-aperture-v1.webp';await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);return c.toDataURL().split(',')[1]})()"));
 await load('penguin');assert.equal(await evaluate("document.querySelectorAll('.hs-ice-upright').length"),7,'Seven complete upright cube sprites');assert(await evaluate("[...document.querySelectorAll('.hs-ice-upright')].every(e=>!e.closest('.hs-art-cell'))"),'Cube corners have no source-cell crop');await screenshot('penguin-'+width+'.png');
 await load('house');const start=await evaluate('buzzes.length');await tap('kitchen-fridge-lower-handle');await tap('kitchen-fridge-lower-handle');assert.equal(await evaluate('buzzes.length'),start+1,'Lower door ignores repeated taps');await seek(evaluate);assert(await evaluate("Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.hs-kitchen-lower-door')).transform).m13)>.3"));await tap('kitchen-fridge-handle');await seek(evaluate);assert.equal(await evaluate("document.querySelectorAll('.hs-fridge-inside').length"),2);await screenshot('fridge-doors-'+width+'.png');
 await load('dragon');await tap('hero');await evaluate("for(const a of document.querySelector('#home-art').getAnimations({subtree:true})){if(a.effect.getTiming().iterations===1){a.pause();a.currentTime=1100}}true");assert(await evaluate("[...document.querySelectorAll('.hs-dragon-huff')].some(e=>Number(getComputedStyle(e).opacity)>.1)"),'Raised head releases small smoke puffs');assert(await evaluate("[...document.querySelectorAll('.hs-plate')].every(e=>getComputedStyle(e).filter==='none')"));await screenshot('dragon-smoke-'+width+'.png');
 await load('make-believe');await tap('hero');await seek(evaluate);assert(await evaluate("getComputedStyle(document.querySelector('.nh-unicorn-pose')).animationName==='nhUnicornGreetLean'"));await screenshot('unicorn-'+width+'.png');
 await load('snacks');assert.equal(await evaluate("document.querySelectorAll('.hs-picnic-flap,.hs-picnic-lid').length"),0);assert.equal(await evaluate("document.querySelectorAll('.hs-picnic-flower').length"),2);await tap('picnic-flower-0');await seek(evaluate);await screenshot('picnic-flowers-'+width+'.png');
 await load('space');assert(await evaluate("getComputedStyle(document.querySelector('#home-fx .hf-shoot')).backgroundImage.indexOf('rgb(255, 255, 255)')<getComputedStyle(document.querySelector('#home-fx .hf-shoot')).backgroundImage.indexOf('rgba(255, 255, 255, 0)')"),'Bright head leads the left-moving star');
 for(const [scene,count]of [['ants',5],['giraffe',4],['lighthouse',5]]){
  await load(scene);
  // Home defers the painted bird layer until idle (two-second timeout).
  for(let n=0;n<100&&!await evaluate("!!document.querySelector('.hs-painted-birds')");n++)await new Promise(r=>setTimeout(r,25));
  assert.equal(await evaluate("document.querySelectorAll('.hs-painted-bird').length"),count);
  assert.equal(await evaluate("document.querySelectorAll('.hs-painted-sky-patch').length"),count);
  await screenshot(scene+'-birds-'+width+'.png');
 }
 await evaluate("document.documentElement.dataset.motion='reduce';true");await new Promise(r=>setTimeout(r,20));assert.equal(await evaluate("document.querySelector('.hs-painted-bird').getAnimations().length"),0,'Distant birds honor reduced motion');
 await load('town');assert.equal(await evaluate("document.querySelectorAll('.hs-painted-birds,.hs-dragon-huff,.hs-hermit-top').length"),0,'Scene details clean up on exit');
 console.log('PASS Home refinement proportions, kibble, crab, doors, smoke, unicorn, basket, stars, birds and cleanup',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
