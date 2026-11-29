const fs=require('fs'),assert=require('assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8'),styles=[...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const home=source.slice(source.indexOf('<div id="home-screen"'),source.indexOf('<div id="gacha-screen"')),toolbar=source.slice(source.indexOf('<div id="app-toolbar">'),source.indexOf('<div id="toolbar-menu"'));
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><style>${styles}</style>${['home-fx','home-motion','home-new-scenes','home-idle','home-stories','home-birds-bugs','coin-pouch'].map(n=>'<link rel="stylesheet" href="anim/'+n+'.css">').join('')}${toolbar}${home}<script type="module">localStorage.setItem('mg_soundEnabled','false');window.api=await import('./anim/home-scene.mjs');window.fx=await import('./anim/home-fx.mjs');window.ready=true;</script>`;
runFixture({html,widths:[390],height:840,out:'output/home-particle-review',check:async({evaluate,screenshot})=>{
 for(let i=0;i<200&&!await evaluate('window.ready');i++)await new Promise(r=>setTimeout(r,20));assert(await evaluate('window.ready'));
 const {HOME_PARTICLES}=await import('../anim/home-particle-recipes.mjs'),records=[];
 for(const scene of Object.keys(HOME_PARTICLES)){
  await evaluate(`document.documentElement.dataset.homeScene=${JSON.stringify(scene)};api.installHomeScene()`);await evaluate('fx.installHomeFx();true');
  for(let i=0;i<150&&!await evaluate(`document.querySelector('#home-art')?.dataset.scene===${JSON.stringify(scene)}`);i++)await new Promise(r=>setTimeout(r,20));
  await evaluate(`for(const a of document.querySelector('#home-art').getAnimations({subtree:true})){a.pause();a.currentTime=1200}for(const a of document.querySelector('#home-fx').getAnimations({subtree:true})){a.pause();const t=a.effect.getTiming();a.currentTime=t.delay+t.duration*1.5}true`);
  const record=await evaluate(`(()=>({scene:document.querySelector('#home-art').dataset.scene,particles:[...document.querySelectorAll('#home-fx>.hf')].map(e=>({kind:e.dataset.kind,animation:getComputedStyle(e).animationName,opacity:getComputedStyle(e).opacity,x:parseFloat(e.style.getPropertyValue('--x')),y:parseFloat(e.style.getPropertyValue('--y'))})),routes:document.querySelectorAll('#home-art .hs-route[data-critter-index]').length}))()`);
  assert.equal(record.scene,scene);records.push(record);await screenshot(scene+'.png');console.log(scene,record.routes,record.particles.length);
 }
 fs.writeFileSync('output/home-particle-review/manifest.json',JSON.stringify(records,null,2));
}}).catch(e=>{console.error(e);process.exitCode=1});
