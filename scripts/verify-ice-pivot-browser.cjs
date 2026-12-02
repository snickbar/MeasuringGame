const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}
<script type="module">window.buzzes=[];Object.defineProperty(navigator,'vibrate',{value:n=>{buzzes.push(n);return true},configurable:true});localStorage.setItem('mg_soundEnabled','false');localStorage.setItem('mg_vibrationEnabled','true');document.documentElement.dataset.homeScene='penguin';Math.random=()=>0;
const nativeSetTimeout=setTimeout;window.setTimeout=(fn,ms,...args)=>{if(ms===12000){const id=nativeSetTimeout(fn,600000,...args);window.peekOyster=()=>{clearTimeout(id);fn(...args)};return id}return nativeSetTimeout(fn,ms,...args)};
window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();await import('./anim/home-fx.mjs');window.ready=true;
</script>`;
runFixture({html,widths:[320,390,430],height:840,out:'output/ice-bottom-pivot',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 await evaluate("for(const a of document.getAnimations()){a.pause();a.currentTime=0}true");
 const uv=await evaluate(`(()=>{const im=document.querySelector('.hs-ice-top .hs-cell-image'),w=im.naturalWidth/(parseFloat(im.style.width)/100),h=im.naturalHeight/(parseFloat(im.style.height)/100),x=-parseFloat(im.style.left)/100*w,y=-parseFloat(im.style.top)/100*h,c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);const g=c.getContext('2d');g.drawImage(im,x,y,w,h,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height).data;let row=c.height-1,xx=[];for(;row>=0;row--){for(let i=0;i<c.width;i++)if(d[(row*c.width+i)*4+3]>180)xx.push(i);if(xx.length)break;}return{u:xx.reduce((a,b)=>a+b,0)/xx.length/c.width,v:row/c.height}})()`);
 assert(uv.v>.9,'Contact is at the drawn cube bottom');
 const {root:doc}=await call('DOM.getDocument',{},sessionId),{nodeId}=await call('DOM.querySelector',{nodeId:doc.nodeId,selector:'.hs-ice-top .hs-isolated-top'},sessionId);
 const point=async()=>{const {model}=await call('DOM.getBoxModel',{nodeId},sessionId),q=model.content;return{x:q[0]+uv.u*(q[2]-q[0])+uv.v*(q[6]-q[0]),y:q[1]+uv.u*(q[3]-q[1])+uv.v*(q[7]-q[1])}};
 const rest=await point();await screenshot('rest-'+width+'.png');
 const base=await evaluate("document.querySelector('.hs-ice-whole-stack').getBoundingClientRect().toJSON()");assert(rest.y>=base.top&&rest.y<base.top+12,'Bottom tip touches the top surface of the stack');
 await evaluate("document.querySelector('[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true");
 for(const time of [0,160,324,500,756,1000,1170,1476,1790]){
  await evaluate(`for(const a of document.querySelector('.hs-ice-top').getAnimations()){a.pause();a.currentTime=${time}}true`);
  const p=await point();assert(Math.hypot(p.x-rest.x,p.y-rest.y)<.3,'Visible bottom contact stays fixed during teeter at '+time);
  if([324,756].includes(time))await screenshot('teeter-'+width+'-'+time+'.png');
 }
 assert.equal(await evaluate('buzzes.length'),1,'Tap retains haptic feedback');
 console.log('PASS ice cube pivots around its opaque bottom contact through the complete reaction',width);
}}).catch(e=>{console.error(e);process.exitCode=1});
