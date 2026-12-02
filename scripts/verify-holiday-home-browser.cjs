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
 assert(await evaluate("document.querySelector('.hs-plate').src.endsWith('/plate-holiday-seasons-v2.webp')"));
 assert(await evaluate("getComputedStyle(document.querySelector('.hs-plate')).filter==='none'"));
 assert.equal(await evaluate("document.querySelectorAll('.hs-holiday-leaf').length"),7);
 const rootCovered=()=>evaluate(`(()=>{
  const tree=document.querySelector('.hs-holiday-tree'),picture=tree.querySelector('img'),gesture=tree.querySelector('.hs-moving-gesture'),bank=document.querySelector('.hs-holiday-tree-snowbank');
  const pixels=im=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);return g.getImageData(0,0,c.width,c.height).data};
  const d=pixels(picture),sx=Math.floor(picture.naturalWidth*.45);let sy=0;for(let y=0;y<picture.naturalHeight;y++)if(d[(y*picture.naturalWidth+sx)*4+3]>200)sy=y;
  const r=tree.getBoundingClientRect(),style=getComputedStyle(gesture),origin=style.transformOrigin.split(' ').map(Number.parseFloat),point=new DOMPoint(sx/picture.naturalWidth*picture.clientWidth-origin[0],sy/picture.naturalHeight*picture.clientHeight-origin[1]).matrixTransform(new DOMMatrix(style.transform));
  const b=bank.getBoundingClientRect(),x=Math.floor((point.x+origin[0]+r.left-b.left)/b.width*bank.naturalWidth),y=Math.floor((point.y+origin[1]+r.top-b.top)/b.height*bank.naturalHeight);
  return x>=0&&y>=0&&x<bank.naturalWidth&&y<bank.naturalHeight&&pixels(bank)[(y*bank.naturalWidth+x)*4+3]>160;
 })()`);
 assert(await rootCovered(),'Visible trunk base is buried in opaque snow');
 const subjects=await evaluate("[...document.querySelectorAll('.nh-snowman,.nh-gift-stack')].map(e=>e.getBoundingClientRect().toJSON())");
 const tapPoint=await evaluate("(()=>{const e=document.querySelector('[data-subject=holiday-tree]'),r=e.getBoundingClientRect();for(let y=Math.max(0,r.top);y<Math.min(innerHeight,r.bottom);y+=8)for(let x=Math.max(0,r.left);x<Math.min(innerWidth,r.right);x+=8)if(document.elementFromPoint(x,y)===e)return{x,y};return null})()");assert(tapPoint,'The visible tree can actually be tapped');
 await screenshot('rest-'+width+'.png');
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[tapPoint]},sessionId);await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]},sessionId);
 const click=()=>evaluate("document.querySelector('[data-subject=holiday-tree]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");
 await click();assert.equal(await evaluate('buzzes.length'),1,'Repeated taps do not queue or restart');
 assert(await evaluate("document.querySelector('.hs-holiday-tree').dataset.reacting==='true'"));
 for(const time of [0,340,680,1020,1360,1699]){
  await evaluate(`{const motion=document.querySelector('.hs-holiday-tree .hs-moving-gesture').getAnimations()[0];motion.pause();motion.currentTime=${time};}true`);
  assert(await rootCovered(),'Trunk stays buried through the complete sway: '+time);
 }
 await evaluate("for(const a of document.querySelector('.hs-holiday-tree').getAnimations({subtree:true})){if(a.effect.getTiming().iterations===1){a.pause();a.currentTime=600}}holidayTimers.get(6000)();for(const a of document.querySelector('.hs-holiday-firework').getAnimations({subtree:true})){a.pause();a.currentTime=450}true");
 assert.equal(await evaluate("document.querySelectorAll('.hs-holiday-firework i').length"),24);
 assert(await rootCovered(),'Snowbank still covers the trunk during the tap sway');
 assert.deepEqual(await evaluate("[...document.querySelectorAll('.nh-snowman,.nh-gift-stack')].map(e=>e.getBoundingClientRect().toJSON())"),subjects,'Scenery never moves the main subjects');
 assert(await evaluate("(()=>{const title=document.querySelector('#home-title-img').getBoundingClientRect();return [...document.querySelectorAll('.hs-holiday-firework i')].every(e=>{const r=e.getBoundingClientRect();return r.top>title.bottom&&r.left>=0&&r.right<=innerWidth})})()"),'Fireworks stay below title and inside screen');
 assert(await evaluate("[...document.querySelectorAll('#home-art .hs-layer')].every(e=>Number(getComputedStyle(e).zIndex)>(parseFloat(getComputedStyle(document.querySelector('.hs-holiday-seasons')).zIndex)||0))"),'Seasonal details remain behind subjects');
 await screenshot('tree-fireworks-'+width+'.png');
 await evaluate("for(const a of document.querySelector('.hs-holiday-firework').getAnimations({subtree:true})){a.pause();a.currentTime=1000}true");
 const span=await evaluate("(()=>{const r=[...document.querySelectorAll('.hs-holiday-firework i')].map(e=>e.getBoundingClientRect());return Math.max(...r.map(e=>e.right))-Math.min(...r.map(e=>e.left))})()");assert(span>=width*.27,'Fireworks have a clearly visible expanded diameter');
 assert(await evaluate("(()=>{const title=document.querySelector('#home-title-img').getBoundingClientRect(),gift=document.querySelector('.nh-gift-stack').getBoundingClientRect();return [...document.querySelectorAll('.hs-holiday-firework i')].every(e=>{const r=e.getBoundingClientRect();return r.top>title.bottom&&r.right<gift.left})})()"),'Expanded fireworks stay clear of the title and gift stack');
 await screenshot('large-fireworks-'+width+'.png');
 await evaluate("document.querySelector('#home-screen').classList.remove('active');true");await new Promise(r=>setTimeout(r,20));
 assert.equal(await evaluate("document.querySelectorAll('.hs-holiday-firework').length"),0,'Leaving Home removes fireworks');
 assert(!await evaluate("document.querySelector('.hs-holiday-tree').dataset.reacting"));
 await evaluate("document.documentElement.dataset.motion='reduce';document.querySelector('#home-screen').classList.add('active');true");await new Promise(r=>setTimeout(r,20));await click();assert.equal(await evaluate('buzzes.length'),2,'Reduced motion keeps tap haptics');
 assert.equal(await evaluate("document.querySelector('.hs-holiday-tree').getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations===1).length"),0);
 await evaluate("document.documentElement.dataset.homeScene='games';api.installHomeScene()");assert.equal(await evaluate("document.querySelectorAll('.hs-holiday-seasons').length"),0,'Seasonal layers cleaned up');
 console.log('PASS Holiday seasonal scenery, actual tree touch/haptics, fireworks bounds, foreground anchors, reduced motion and cleanup',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
