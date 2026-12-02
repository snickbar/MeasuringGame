const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='games';Math.random=()=>0;
const nativeSetTimeout=setTimeout;window.setTimeout=(fn,ms,...args)=>{if(ms===12000){const id=nativeSetTimeout(fn,600000,...args);window.peekOyster=()=>{clearTimeout(id);fn(...args)};return id}return nativeSetTimeout(fn,ms,...args)};
window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();await import('./anim/home-fx.mjs');window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/beach-visitors',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<250&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 const seek=async t=>evaluate('for(const a of document.querySelector("#home-art").getAnimations({subtree:true})){a.pause();a.currentTime='+t+'};true');
 await seek(11000);
 assert.equal(await evaluate('document.querySelectorAll(".hs-beach-grass").length'),2);
 assert.equal(await evaluate('document.querySelectorAll(".hs-beach-claw").length'),2);
 assert(await evaluate('getComputedStyle(document.querySelector(".hs-beach-crab-base")).clipPath.includes("evenodd")'));
 await screenshot('rest-'+width+'.png');
 for(const subject of ['beach-ship','beach-crab','beach-grass','beach-dolphin']){
  await seek(subject==='beach-crab'?14000:subject==='beach-ship'?0:11000);
  const before=await evaluate('buzzes.length');
  const point=await evaluate('(()=>{for(const e of document.querySelectorAll("[data-subject='+subject+']")){const r=e.getBoundingClientRect();for(let y=.2;y<.9;y+=.2)for(let x=.2;x<.9;x+=.2){const px=r.left+r.width*x,py=r.top+r.height*y;if(document.elementFromPoint(px,py)?.closest("[data-subject]")===e)return{x:px,y:py}}}return null})()');
  assert(point,subject+' has an exposed native tap target');
  await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point},sessionId);await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point},sessionId);
  assert.equal(await evaluate('buzzes.length'),before+1,subject+' feedback');
  await evaluate('document.querySelector("[data-subject='+subject+']").dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));true');
  assert.equal(await evaluate('buzzes.length'),before+1,subject+' ignores repeat taps during a reaction');
  await evaluate('for(const a of document.querySelector("#home-art").getAnimations({subtree:true})){if(a instanceof CSSAnimation)continue;a.pause();a.currentTime=550};true');
  await screenshot(subject+'-'+width+'.png');
  assert(await evaluate('document.querySelector("[data-subject='+subject+']").getBoundingClientRect().height>5'),subject+' retains a visible hit area');
  await evaluate('for(const a of document.querySelector("#home-art").getAnimations({subtree:true})){if(!(a instanceof CSSAnimation))a.finish()};true');
  await new Promise(r=>setTimeout(r,20));
 }
 await evaluate('document.querySelector("[data-subject=beach-dolphin]").dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));document.querySelector("#home-screen").classList.remove("active");true');await new Promise(r=>setTimeout(r,30));
 assert(await evaluate('!document.querySelector(".hs-story-dolphin").dataset.reacting'),'hidden home cancels dolphin');
 for(const height of [640,740,840]){await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'));}
 console.log('PASS Beach visitor reactions, haptics, cleanup and phone widths',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
