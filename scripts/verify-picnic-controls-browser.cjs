const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${home}
<script type="module">localStorage.setItem('mg_soundEnabled','false');document.documentElement.dataset.homeScene='snacks';window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[360,390,430,653],height:840,out:'output/picnic-controls',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 for(const height of width===653?[1280]:[640,740,840]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);await new Promise(r=>setTimeout(r,100));
  await evaluate("for(const a of document.querySelector('.hs-stage').getAnimations({subtree:true})){a.pause();a.currentTime=0};true");
  const fit=await evaluate(`(()=>{const b=document.querySelector('.hs-picnic-basket').getBoundingClientRect(),row=document.querySelector('#home-btn-row').getBoundingClientRect(),hit=document.querySelector('.hs-moving-hit[data-subject=picnic-basket]'),r=hit.getBoundingClientRect();return{gap:row.top-b.bottom,left:b.left,right:b.right,visible:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)===hit)),height:b.height}})()`);
  assert(fit.gap>=11.5,'basket clears the real play tiles at '+width+'x'+height);assert(fit.visible,'basket remains tappable above the real controls');assert(fit.left>=0&&fit.right<=width&&fit.height>40);
  await screenshot('closed-'+width+'x'+height+'.png');
  await evaluate("document.querySelector('.hs-moving-hit[data-subject=picnic-basket]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.querySelector('.hs-picnic-lid').getAnimations()[0].pause();document.querySelector('.hs-picnic-lid').getAnimations()[0].currentTime=1600;true");await screenshot('open-'+width+'x'+height+'.png');
  await evaluate("document.querySelector('.hs-picnic-basket .hs-moving-gesture').getAnimations()[0].finish();true");await new Promise(r=>setTimeout(r,20));
  console.log('PASS picnic basket clears real Home controls',width,height,fit.gap);
 }
}}).catch(e=>{console.error(e);process.exitCode=1});
