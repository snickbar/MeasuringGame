const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>
${['home-fx','home-motion','home-new-scenes','home-idle','home-stories'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${home}
<script type="module">localStorage.setItem('mg_soundEnabled','false');document.documentElement.dataset.homeScene='make-believe';window.api=await import('./anim/home-scene.mjs');await api.installHomeScene();window.ready=true;</script>`;
runFixture({html,widths:[360,390,430,653],height:840,out:'output/unicorn-controls',check:async({width,evaluate,screenshot,call,sessionId})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 for(const height of width===653?[1280]:[640,740,840]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true},sessionId);await new Promise(r=>setTimeout(r,100));
  await evaluate("for(const a of document.querySelector('.hs-stage').getAnimations({subtree:true})){a.pause();a.currentTime=0};true");
  const fit=await evaluate(`[...document.querySelectorAll('.hs-unicorn-flower')].map((flower,i)=>{const b=flower.getBoundingClientRect(),tiles=document.querySelectorAll('#home-btn-row .home-tile'),row=tiles[i?tiles.length-1:0].getBoundingClientRect(),hit=flower.querySelector('.hs-moving-hit'),r=hit.getBoundingClientRect();return{gap:row.top-(b.top+b.height*.62),left:b.left,right:b.right,visible:[.1,.5,.9].some(x=>[.1,.5,.9].some(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)===hit)),height:b.height}})`);
  assert.equal(fit.length,2,'both flowers are present');
  for(const flower of fit){assert(flower.gap>=8,'flower bloom clears Home controls '+width+'x'+height+JSON.stringify(flower));assert(flower.visible,'flower has an exposed tap target '+width+'x'+height);assert(flower.left>=0&&flower.right<=width);assert(flower.right-flower.left>=32,'flowers are large enough to notice');}
  await screenshot('home-'+width+'x'+height+'.png');console.log('PASS Unicorn flowers clear real Home controls',width,height);
 }
}}).catch(e=>{console.error(e);process.exitCode=1});
