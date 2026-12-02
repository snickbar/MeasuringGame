const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='holiday-mix';Math.random=()=>0;
window.holidayTimers=new Map();const nativeSetTimeout=setTimeout;window.setTimeout=(fn,ms,...args)=>{if(ms===6000||ms===14000){const id=nativeSetTimeout(fn,600000,...args);holidayTimers.set(ms,()=>{clearTimeout(id);fn(...args)});return id}if(ms===12000){const id=nativeSetTimeout(fn,600000,...args);window.peekOyster=()=>{clearTimeout(id);fn(...args)};return id}return nativeSetTimeout(fn,ms,...args)};
window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();await import('./anim/home-fx.mjs');window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/holiday-home-v1',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 await evaluate("for(const a of document.getAnimations()){a.pause();a.currentTime=0}true");
 assert(await evaluate("[...document.querySelectorAll('#home-art img')].every(i=>i.complete&&i.naturalWidth>0)"));
 assert(await evaluate("document.querySelector('.hs-plate').src.endsWith('/plate-holiday-seasons-v1.webp')"));
 assert(await evaluate("getComputedStyle(document.querySelector('.hs-plate')).filter==='none'"));
 assert.equal(await evaluate("document.querySelectorAll('.hs-holiday-leaf').length"),7);
 const subjects=await evaluate("[...document.querySelectorAll('.nh-snowman,.nh-gift-stack')].map(e=>e.getBoundingClientRect().toJSON())");
 const tapPoint=await evaluate("(()=>{const e=document.querySelector('[data-subject=holiday-tree]'),r=e.getBoundingClientRect();for(let y=Math.max(0,r.top);y<Math.min(innerHeight,r.bottom);y+=8)for(let x=Math.max(0,r.left);x<Math.min(innerWidth,r.right);x+=8)if(document.elementFromPoint(x,y)===e)return{x,y};return null})()");assert(tapPoint,'The visible tree can actually be tapped');
 await screenshot('rest-'+width+'.png');
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[tapPoint]},sessionId);await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]},sessionId);
 const click=()=>evaluate("document.querySelector('[data-subject=holiday-tree]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");
 await click();assert.equal(await evaluate('buzzes.length'),1,'Repeated taps do not queue or restart');
 assert(await evaluate("document.querySelector('.hs-holiday-tree').dataset.reacting==='true'"));
 await evaluate("for(const a of document.querySelector('.hs-holiday-tree').getAnimations({subtree:true})){if(a.effect.getTiming().iterations===1){a.pause();a.currentTime=600}}holidayTimers.get(6000)();for(const a of document.querySelector('.hs-holiday-firework').getAnimations({subtree:true})){a.pause();a.currentTime=450}true");
 assert.equal(await evaluate("document.querySelectorAll('.hs-holiday-firework i').length"),16);
 assert.deepEqual(await evaluate("[...document.querySelectorAll('.nh-snowman,.nh-gift-stack')].map(e=>e.getBoundingClientRect().toJSON())"),subjects,'Scenery never moves the main subjects');
 assert(await evaluate("(()=>{const title=document.querySelector('#home-title-img').getBoundingClientRect();return [...document.querySelectorAll('.hs-holiday-firework i')].every(e=>{const r=e.getBoundingClientRect();return r.top>title.bottom&&r.left>=0&&r.right<=innerWidth})})()"),'Fireworks stay below title and inside screen');
 assert(await evaluate("[...document.querySelectorAll('#home-art .hs-layer')].every(e=>Number(getComputedStyle(e).zIndex)>(parseFloat(getComputedStyle(document.querySelector('.hs-holiday-seasons')).zIndex)||0))"),'Seasonal details remain behind subjects');
 await screenshot('tree-fireworks-'+width+'.png');
 await evaluate("document.querySelector('#home-screen').classList.remove('active');true");await new Promise(r=>setTimeout(r,20));
 assert.equal(await evaluate("document.querySelectorAll('.hs-holiday-firework').length"),0,'Leaving Home removes fireworks');
 assert(!await evaluate("document.querySelector('.hs-holiday-tree').dataset.reacting"));
 await evaluate("document.documentElement.dataset.motion='reduce';document.querySelector('#home-screen').classList.add('active');true");await new Promise(r=>setTimeout(r,20));await click();assert.equal(await evaluate('buzzes.length'),2,'Reduced motion keeps tap haptics');
 assert.equal(await evaluate("document.querySelector('.hs-holiday-tree').getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations===1).length"),0);
 await evaluate("document.documentElement.dataset.homeScene='games';api.installHomeScene()");assert.equal(await evaluate("document.querySelectorAll('.hs-holiday-seasons').length"),0,'Seasonal layers cleaned up');
 console.log('PASS Holiday seasonal scenery, actual tree touch/haptics, fireworks bounds, foreground anchors, reduced motion and cleanup',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
