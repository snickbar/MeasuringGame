// Actual Home modules and assets, without Firebase or profile writes.
const fs=require('fs'),assert=require('assert/strict'),path=require('path'),http=require('http'),os=require('os'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..');
const app=fs.readFileSync(path.join(root,'index.html'),'utf8');
const sounds=app.slice(app.indexOf('  const SFX_FILES = {'),app.indexOf('  // Brightness feedback'));
const popListener=app.match(/  document\.addEventListener\('home-particle-pop',[\s\S]*?\n  \}\);/)[0];
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="anim/fonts/fredoka.css"><link rel="stylesheet" href="anim/home-fx.css"><link rel="stylesheet" href="anim/home-motion.css"><link rel="stylesheet" href="anim/home-new-scenes.css"><style>body{margin:0;background:#eaf5fc}#home-screen{position:relative;height:100dvh;overflow:hidden}#test-button{position:absolute;left:20px;bottom:20px;width:140px;height:60px;z-index:10}.hs-tap{pointer-events:auto}</style><div id="home-screen" class="active"><button id="test-button">Play</button></div><script type="module">
window.starts=0;const AC=window.AudioContext;window.AudioContext=class extends AC{createOscillator(){const o=super.createOscillator(),start=o.start.bind(o);o.start=(...args)=>{starts++;start(...args)};return o;}};
const originalPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){if(this.src.includes('/particle-pop.flac'))starts++;return originalPlay.apply(this,args)};
let localSoundEnabled=true;const homeScreen=document.getElementById('home-screen'),audioLifecycle={canPlay:()=>!document.hidden,guard:fn=>fn};
${sounds}
${popListener}
const scene=await import('./anim/home-scene.mjs'),fx=await import('./anim/home-fx.mjs');window.api={...scene,...fx};window.ready=true;
</script>`.replace('<style>','<link rel="stylesheet" href="anim/home-idle.css"><link rel="stylesheet" href="anim/home-stories.css"><link rel="stylesheet" href="anim/home-cat-room.css"><link rel="stylesheet" href="anim/home-jungle.css"><style>');
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/test'){res.setHeader('Content-Type','text/html');res.end(html);return;}const p=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!p.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}try{res.setHeader('Content-Type',({'.css':'text/css','.mjs':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.wav':'audio/wav','.flac':'audio/flac','.mp3':'audio/mpeg'})[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p));}catch{res.writeHead(404);res.end();}});
server.listen(0,'127.0.0.1',()=>{
 const chrome=spawn(require('./chrome-path.cjs').path,[...require('./chrome-path.cjs').args,'--headless=new','--disable-gpu','--autoplay-policy=no-user-gesture-required','--no-first-run','--remote-debugging-port=0','--user-data-dir='+path.join(os.tmpdir(),'home-particle-'+process.pid),'about:blank'],{windowsHide:true});let stderr='',started=false,socket;
 const timeout=setTimeout(()=>{chrome.kill();server.close();process.exitCode=1;},120000);
 chrome.stderr.on('data',async chunk=>{stderr+=chunk;const m=stderr.match(/DevTools listening on (ws:\/\/\S+)/);if(started||!m)return;started=true;
 try{socket=new WebSocket(m[1]);await new Promise((yes,no)=>{socket.onopen=yes;socket.onerror=no});let serial=0;const pending=new Map(),errors=[];
 socket.onmessage=e=>{const r=JSON.parse(e.data);if(r.id){const p=pending.get(r.id);pending.delete(r.id);r.error?p.no(Error(r.error.message)):p.yes(r.result)}else if(r.method==='Runtime.exceptionThrown')errors.push(r.params.exceptionDetails.exception?.description||r.params.exceptionDetails.text);};
 const call=(method,params={},sessionId)=>new Promise((yes,no)=>{const id=++serial;pending.set(id,{yes,no});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});
 const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});await call('Runtime.enable',{},sessionId);await call('Emulation.setDeviceMetricsOverride',{width:390,height:780,deviceScaleFactor:1,mobile:true},sessionId);
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
 await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/test'},sessionId);for(let i=0;i<150;i++){if(await evaluate('window.ready'))break;await new Promise(r=>setTimeout(r,30));}
 if(!await evaluate('window.ready'))throw Error('Home fixture failed: '+errors.join(' | '));
 const {HOME_PARTICLES}=await import('../anim/home-particle-recipes.mjs');
 const catalog=app.slice(app.indexOf('const HOME_SCREENS = ['),app.indexOf('];',app.indexOf('const HOME_SCREENS = [')));
 assert.deepEqual(Object.keys(HOME_PARTICLES).sort(),[...catalog.matchAll(/id: "([^"]+)"/g)].map(m=>m[1]).sort(),'Every selectable Home has an explicit particle recipe');
 for(const [scene,recipe]of Object.entries(HOME_PARTICLES)){
  const kinds=recipe.map(r=>r[0]);
  if(scene!=='holiday-mix')assert(!kinds.some(k=>['confetti','heart'].includes(k)),'Celebration particles belong to Holiday Mixup: '+scene);
  assert(!kinds.some(k=>['paper','sugar','ash','music'].includes(k)),'No unrelated litter, candy, soot or floating notes: '+scene);
  if(scene!=='underwater')assert(!kinds.includes('bubble'),'Air bubbles belong underwater: '+scene);
  if(['house','bedroom','wheels'].includes(scene))assert(recipe.every(r=>r[2]?.area&&r[2]?.local),'Steam, fizz and embers need a bounded source: '+scene);
 }
 for(const scene of Object.keys(HOME_PARTICLES)){
  const result=await evaluate(`(async()=>{const assert=(v,m)=>{if(!v)throw Error(m)},scene=${JSON.stringify(scene)};document.documentElement.dataset.homeScene=scene;await api.installHomeScene();api.installHomeFx();await new Promise(r=>setTimeout(r,30));const art=document.getElementById('home-art');assert(art?.dataset.scene===scene,'Scene assembled: '+scene);await Promise.all([...art.querySelectorAll('img')].map(im=>im.decode()));assert([...art.querySelectorAll('img')].every(im=>im.naturalWidth),'Art decoded');assert(document.querySelectorAll('#home-fx').length===1,'One particle layer');const bad=[...art.querySelectorAll('.hs-flutter .hs-crit-img')].some(el=>getComputedStyle(el).animationName==='hsFlapB');assert(!bad,'No whole-body squeeze');
  for(const el of art.querySelectorAll('.hs-flight'))assert(el.querySelector('.hs-flight-body')&&el.querySelectorAll('.hs-flight-wing').length,'Independent wings and body');
  const expected={retro:0,gadgets:0,bedroom:0,wild:0,'birds-bugs':0,ants:2,sunflower:2,games:2,house:1,snacks:2,town:2,corgi:2,'cat-room':0,jungle:0,wheels:2,lighthouse:2,underwater:2,'toy-box':2,penguin:1,cactus:3,giraffe:2,dragon:2,space:2,'make-believe':1,'holiday-mix':1};
  const routes=[...art.querySelectorAll('.hs-route[data-critter-index]')];assert(routes.length===expected[scene],'Every expected background creature is still present: '+scene);
  if(scene==='cat-room'){
   const motes=[...document.querySelectorAll('#home-fx .hf-mote')];assert(motes.length===6,'Six dust motes on a phone');
   for(const mote of motes){
    const animation=mote.getAnimations()[0],{delay,duration}=animation.effect.getTiming();
    animation.pause();animation.currentTime=delay+duration*1.25;
    const start=mote.getBoundingClientRect();
    const opacity=Number(getComputedStyle(mote).opacity);
    assert(opacity>=.65,'Gold motes are visible on the pale wall ('+opacity+', phase '+animation.effect.getComputedTiming().progress+')');
    animation.currentTime=delay+duration*1.75;
    const end=mote.getBoundingClientRect();
    assert(end.x>start.x&&end.y<start.y&&end.top>innerHeight*.3&&end.bottom<innerHeight*.51,'Motes drift inside the window light');
    animation.play();
   }
  }
  if(scene==='jungle'){
   const leaves=[...document.querySelectorAll('#home-fx .hf-petal')];
   assert(leaves.length===5&&leaves.every(leaf=>parseInt(leaf.style.getPropertyValue('--dr'),10)!==0),'Five green leaves drift diagonally on a phone');
   const owl=art.querySelector('.j-owl'),eyes=art.querySelector('.j-owl-eyes');
   const owlAnimations=[owl,eyes].map(el=>el.getAnimations()[0]);
   const cycle=owlAnimations[0].effect.getTiming().duration;
   assert(owlAnimations[1].effect.getTiming().duration===cycle,'The owl and its eyes share a cycle');
   owlAnimations.forEach(animation=>animation.pause());
   for(const [phase,bodyVisible,eyesVisible] of [[.04,0,0],[.14,1,0],[.24,0,0],[.64,0,.9],[1.04,0,0],[1.14,1,0]]){
    owlAnimations.forEach(animation=>{animation.currentTime=phase*cycle;});
    assert(Number(getComputedStyle(owl).opacity)===bodyVisible&&Number(getComputedStyle(eyes).opacity)===eyesVisible,'The owl pops up on its own and its eyes glow halfway through the hidden interval');
   }
   owlAnimations.forEach(animation=>animation.play());
   const sloth=art.querySelector('.j-sloth'),arm=sloth.querySelector('.j-sloth-arm');
   sloth.querySelector('button').click();
   const motion=arm.getAnimations()[0],duration=motion.effect.getTiming().duration;
   motion.pause();
   let last=0;
   for(let t=0;t<duration;t+=16){
    motion.currentTime=t;
    const style=getComputedStyle(arm),m=new DOMMatrix(style.transform),angle=Math.atan2(m.b,m.a);
    assert(style.clipPath==='none'&&style.opacity==='1'&&Math.abs(angle-last)<.05,'The complete arm moves continuously through the wave');
    assert(Math.abs(Math.hypot(m.a,m.b)-1)<.001&&Math.abs(Math.hypot(m.c,m.d)-1)<.001,'The arm keeps its size while it rotates');
    last=angle;
   }
   const [raise,dip,wave]=[.28,.46,.63].map(phase=>{
    motion.currentTime=phase*duration;
    const m=new DOMMatrix(getComputedStyle(arm).transform);
    return Math.atan2(m.b,m.a);
   });
   assert(raise<-.25&&wave<-.25&&dip>-.15&&Math.abs(last)<.01,'The arm rises, waves, and settles back into its original grip');
   motion.finish();
   const eyelids=sloth.querySelector('.j-sloth-blink'),blink=eyelids.getAnimations()[0],timing=blink.effect.getTiming();
   blink.pause();
   for(const [phase,opacity] of [[.46,'0'],[.48,'1'],[.51,'0']]){
    blink.currentTime=timing.delay+timing.duration*phase;
    assert(getComputedStyle(eyelids).opacity===opacity,'The sloth briefly closes both eyes during idle');
   }
   blink.play();
   await new Promise(r=>setTimeout(r,35));
   assert(!sloth.hasAttribute('data-waving'),'Wave releases its tap lock');
  }
  for(const route of routes){const moving=route.querySelector('.hs-crit'),sprite=route.querySelector('.hs-crit-img'),anims=route.getAnimations({subtree:true}),seconds=parseFloat(route.style.getPropertyValue('--cs')),delay=parseFloat(route.style.getPropertyValue('--cd'));let visible=false;anims.forEach(a=>a.pause());for(let k=1;k<40;k++){anims.forEach(a=>a.currentTime=(delay+seconds*k/40)*1000);const r=sprite.getBoundingClientRect();if(Number(getComputedStyle(moving).opacity)>.5&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight){visible=true;break;}}assert(visible,'Creature crosses the visible stage: '+scene+' '+route.dataset.critterIndex);anims.forEach(a=>{a.currentTime=0;a.play()});}
  if(scene==='corgi'){const leaf=art.querySelector('.hs-fall'),a=leaf.getAnimations()[0],duration=a.effect.getTiming().duration,delay=a.effect.getTiming().delay;a.pause();for(const fraction of [.5,.65,.8,.9]){a.currentTime=delay+duration*fraction;assert(Number(getComputedStyle(leaf).opacity)>.99,'Large leaf does not fade midway');}a.currentTime=delay+duration*.99;assert(leaf.querySelector('.hs-crit-img').getBoundingClientRect().top>innerHeight,'Leaf exits below screen before fading');a.play();}
  if(scene==='cactus'){const dust=document.querySelector('#home-fx .hf-sand'),a=dust.getAnimations()[0],originalDelay=a.effect.getTiming().delay;a.pause();a.effect.updateTiming({delay:0});a.currentTime=a.effect.getTiming().duration*.2;const first=dust.getBoundingClientRect();a.currentTime=a.effect.getTiming().duration*.7;const last=dust.getBoundingClientRect();assert(last.x-first.x>innerWidth*.4&&Math.abs(last.y-first.y)<20,'Desert dust flies sideways: '+JSON.stringify({first:first.toJSON(),last:last.toJSON(),timing:a.effect.getTiming(),time:a.currentTime}));a.effect.updateTiming({delay:originalDelay});a.play();}
  if(scene==='house'){
   const magnets=[...art.querySelectorAll('.hs-fridge-magnet')],door=art.querySelector('.hs-fridge-clean');assert(magnets.length===4&&door,'Clean fridge and four separate magnets');
   art.querySelector('[data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
   const bounds=door.getBoundingClientRect(),before=magnets.map(m=>m.getBoundingClientRect());
   for(const magnet of magnets){const a=magnet.getAnimations()[0];assert(a,'Magnet has its own tap animation');a.pause();a.currentTime=1100;}
   magnets.forEach((m,i)=>{const r=m.getBoundingClientRect();assert(Math.hypot(r.x-before[i].x,r.y-before[i].y)>3,'Each magnet slides visibly');assert(r.left>=bounds.left&&r.right<=bounds.right&&r.top>=bounds.top&&r.bottom<=bounds.top+bounds.height*.34,'Magnets stay attached to the upper door');});
   const still=door.getBoundingClientRect();assert(still.x===bounds.x&&still.y===bounds.y,'The fridge stays stationary');
   document.getElementById('home-screen').classList.remove('active');await new Promise(r=>setTimeout(r,10));document.getElementById('home-screen').classList.add('active');await new Promise(r=>setTimeout(r,10));
  }
  if(['ants','sunflower'].includes(scene))assert(document.querySelector('#home-fx .hf-puff'),'White falling dandelion puffs');
  if(['dragon','make-believe'].includes(scene)){
   const mist=[...document.querySelectorAll('#home-fx .hf-mist')];assert(mist.length>=4,'Enough staggered wisps for continuous mist');
   assert(mist.some(el=>{const r=el.getBoundingClientRect();return Number(getComputedStyle(el).opacity)>=.5&&r.width>=300&&r.left<innerWidth-60&&r.right>60}),'Broad visible mist is on screen immediately, not after a long wait');
   const a=mist[0].getAnimations()[0],timing=a.effect.getTiming();a.pause();a.effect.updateTiming({delay:0});a.currentTime=timing.duration*.3;const first=mist[0].getBoundingClientRect();a.currentTime=timing.duration*.6;const last=mist[0].getBoundingClientRect();assert(last.x-first.x>innerWidth*.3&&Math.abs(last.y-first.y)<20,'Misty wisps drift sideways');a.effect.updateTiming({delay:timing.delay});a.play();
  }
  if(scene==='dragon'){const dragon=art.querySelector('[data-critter-index="1"] .hs-crit');assert(parseFloat(dragon.style.getPropertyValue('--ct'))<40&&parseFloat(dragon.style.getPropertyValue('--cd'))<=3,'Dragon crosses open sky without a long initial wait');assert(dragon.querySelector('.hs-detailed-dragon .hs-dragon-body')&&dragon.querySelectorAll('.hs-detailed-dragon .hs-flight-wing').length===2,'Detailed intact body and two complete separate wings');assert(!dragon.querySelector('.hs-dragon-body').style.clipPath&&!dragon.querySelector('.hs-dragon-body').style.mask,'Face, scale spots and tail are never clipped away');}
  for(const flight of art.querySelectorAll('.hs-flight')){
   const wing=flight.querySelector('.hs-flight-wing'),body=flight.querySelector('.hs-flight-body'),a=wing.getAnimations()[0];a.pause();a.currentTime=0;const rest=getComputedStyle(wing).transform,steady=getComputedStyle(body).transform;a.currentTime=flight.classList.contains('hs-flight-bug')?160:a.effect.getTiming().duration*.09;assert(getComputedStyle(wing).transform!==rest,'Wing pose changes independently');assert(getComputedStyle(body).transform===steady,'Body stays steady');if(!flight.classList.contains('hs-flight-bug')&&!flight.classList.contains('hs-detailed-dragon'))assert(flight.querySelectorAll('.hs-flight-joint').length===flight.querySelectorAll('.hs-flight-wing').length,'Each hinged wing has an overlapping attached shoulder');if(flight.classList.contains('hs-flight-bird')){a.currentTime=4200;assert(getComputedStyle(wing).transform===rest,'Bird glides between flap bursts');}a.play();
  }
  for(const bird of art.querySelectorAll('.hs-bird-framed')){const frames=[...bird.querySelectorAll('.hs-fxf')],anims=frames.map(f=>f.getAnimations()[0]);for(const a of anims)a.pause();for(let t=0;t<8400;t+=42){anims.forEach(a=>a.currentTime=t);assert(frames.filter(f=>Number(getComputedStyle(f).opacity)>.5).length===1,'One bird pose at every point; no flashing away');}for(const a of anims)a.play();}
  const particles=[...document.querySelectorAll('#home-fx>.hf')];
  assert(particles.length<=20,'Ambient density stays modest on phones: '+scene);
  for(const p of particles){
   const style=getComputedStyle(p);assert(style.animationName!=='none'&&style.pointerEvents==='none','Particles animate without blocking taps: '+scene);
   if(p.classList.contains('hf-local')){
    assert(['house','bedroom','wheels'].includes(scene),'Local vapour has a source');
    const a=p.getAnimations()[0],t=a.effect.getTiming();a.pause();a.currentTime=t.delay+t.duration*1.25;const first=p.getBoundingClientRect();a.currentTime=t.delay+t.duration*1.8;const last=p.getBoundingClientRect();assert(last.y<first.y&&first.y-last.y<70&&Math.abs(last.x-first.x)<60,'Fizz, embers and vapour drift locally instead of crossing the screen');a.play();
   }
   if(p.classList.contains('hf-coastal'))assert(['games','lighthouse'].includes(scene)&&parseFloat(p.style.getPropertyValue('--y'))>=52&&parseFloat(p.style.getPropertyValue('--y'))<=72&&style.animationName==='hfBeachSpray','Spray stays by the coast');
  }
  document.documentElement.dataset.motion='reduce';assert(getComputedStyle(document.getElementById('home-fx')).display==='none','Every Home hides particles in reduced motion: '+scene);document.documentElement.dataset.motion='full';
  const home=document.getElementById('home-screen');home.classList.remove('active');await new Promise(r=>setTimeout(r,10));assert(document.getElementById('home-fx').classList.contains('hf-paused'),'Particles pause when leaving Home: '+scene);home.classList.add('active');await new Promise(r=>setTimeout(r,10));
  return {scene,particles:particles.length,wingRigs:art.querySelectorAll('.hs-flight').length};})()`);
  console.log(result);
  if(['dragon','make-believe','house'].includes(scene)){
   await evaluate(`for(const route of document.querySelectorAll('#home-art .hs-route[data-critter-index]'))for(const a of route.getAnimations({subtree:true})){a.pause();a.currentTime=(parseFloat(route.style.getPropertyValue('--cd'))+parseFloat(route.style.getPropertyValue('--cs'))*(route.dataset.critterIndex==='1'?.14:.25))*1000;}true`);
   if(scene==='house')await evaluate(`document.querySelector('#home-art [data-subject=prop]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));for(const m of document.querySelectorAll('.hs-fridge-magnet')){const a=m.getAnimations()[0];a.pause();a.currentTime=1100;}true`);
   fs.mkdirSync(path.join(root,'output','home-polish'),{recursive:true});const shot=await call('Page.captureScreenshot',{format:'png'},sessionId);fs.writeFileSync(path.join(root,'output','home-polish',scene==='dragon'?'dragon-flight.png':scene==='house'?'fridge-magnets.png':'make-believe-mist.png'),Buffer.from(shot.data,'base64'));
  }
 }
 await evaluate(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),assert=(v,m)=>{if(!v)throw Error(m)};document.documentElement.dataset.homeScene='penguin';await api.installHomeScene();for(let n=0;n<100&&document.getElementById('home-art')?.dataset.scene!=='penguin';n++)await wait(20);api.installHomeFx();const home=document.getElementById('home-screen'),art=document.getElementById('home-art'),hero=art.querySelector('[data-subject=hero]'),prop=art.querySelector('[data-subject=prop]'),tap=el=>el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
 tap(hero);await wait(70);const reaction=art.dataset.reaction,first=art.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations===1);assert(first.length>0,'Hero reaction started');const before=starts;tap(hero);assert(starts===before&&art.dataset.reaction===reaction,'Repeated same-object tap is ignored');const times=first.map(a=>a.currentTime);tap(prop);assert(starts===before+1&&art.dataset.reaction.split(' ').length===2,'Both objects react together');assert(first.every((a,i)=>a.playState!=='idle'&&a.currentTime>=times[i]),'Second object does not restart the first');tap(prop);assert(starts===before+1,'Prop repeat ignored');await wait(2300);assert(!art.dataset.reaction,'Both reactions finish without queued replay');tap(hero);assert(!!art.dataset.reaction,'Hero can be tapped after finishing (its sound is a file, so only the reaction is counted)');home.classList.remove('active');await wait(30);assert(!art.dataset.reaction&&art.classList.contains('hs-paused'),'Leaving Home clears both locks');home.classList.add('active');await wait(20);
 const layer=document.getElementById('home-fx');layer.querySelectorAll('.hf').forEach(el=>el.style.opacity='0');const particle=layer.querySelector('.hf');particle.style.cssText='left:100px;top:200px;width:20px;height:20px;opacity:1;animation:none;';const beforePop=starts;home.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,clientX:110,clientY:210}));assert(particle.dataset.popped&&layer.querySelector('.hf-pop'),'Particle pops at touch');assert(starts===beforePop+1,'Pop has one bloop');home.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,clientX:110,clientY:210}));assert(starts===beforePop+1,'Popped particle cannot double-trigger');await wait(700);assert(!particle.isConnected&&!layer.querySelector('.hf-pop'),'Pop cleanup and replacement');
 const button=document.getElementById('test-button'),r=button.getBoundingClientRect(),p=layer.querySelector('.hf');p.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:30px;height:30px;opacity:1;animation:none;';let presses=0;button.addEventListener('pointerdown',()=>presses++);button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,clientX:r.left+15,clientY:r.top+15}));assert(presses===1&&!p.dataset.popped,'Particle never steals a button tap');
 localStorage.setItem('mg_soundEnabled','false');const muted=starts;api.particleBloop();assert(starts===muted,'Mute respected');localStorage.removeItem('mg_soundEnabled');document.documentElement.dataset.motion='reduce';assert(getComputedStyle(layer).display==='none','Reduced motion hides particles');document.documentElement.dataset.motion='full';})()`);
 // Save a full-size rig gallery using the actual browser-assembled wing layers.
 await evaluate(`(async()=>{const {HOME_ART}=await import('/anim/home-art-layout.mjs'),{makeHomeFlight,makeDetailedHomeDragon}=await import('/anim/home-flight.mjs');const gallery=document.createElement('div');gallery.id='wing-gallery';gallery.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);background:#fff7e7;width:1000px;gap:12px;padding:12px';for(const [scene,a]of Object.entries(HOME_ART))for(let i=0;i<a.critters.length;i++){const c=a.critters[i],im=new Image();im.src='/anim/home-art/'+c.file;await im.decode();let rig;if(scene==='dragon'&&i===1){const sheet=new Image();sheet.src='/anim/home-art/flying-dragon-parts-v2.webp';await sheet.decode();rig=makeDetailedHomeDragon(new Map([['flying-dragon-parts-v2.webp',sheet]]));}else rig=makeHomeFlight(scene,i,im,c);if(!rig)continue;const card=document.createElement('div');card.style.cssText='position:relative;width:230px;height:210px;text-align:center';card.textContent=scene+' '+i;rig.style.cssText+=';position:relative;width:220px';rig.querySelectorAll(':scope > img').forEach(el=>{el.style.cssText+=';position:absolute;inset:0;width:100%;height:auto'});card.appendChild(rig);gallery.appendChild(card);}const host=document.createElement('div');host.id='home-art';host.style.cssText='position:relative;overflow:visible';host.appendChild(gallery);document.body.replaceChildren(host);for(const el of host.querySelectorAll('.hs-flight-wing')){const a=el.getAnimations()[0];a.pause();a.currentTime=a.effect.getTiming().duration*.09;}})()`);
 await call('Emulation.setDeviceMetricsOverride',{width:1040,height:800,deviceScaleFactor:1,mobile:false},sessionId);await new Promise(r=>setTimeout(r,150));fs.mkdirSync(path.join(root,'output','home-polish'),{recursive:true});const shot=await call('Page.captureScreenshot',{format:'png'},sessionId);fs.writeFileSync(path.join(root,'output','home-polish','wing-rigs.png'),Buffer.from(shot.data,'base64'));
 if(errors.length)throw Error(errors.join('\n'));console.log('PASS: all Home scenes, window motes, jungle leaves, independent wings, concurrent reactions without queues, particle pops, reliable buttons, mute, cleanup and reduced motion.');
 }catch(e){console.error(e);process.exitCode=1;}finally{clearTimeout(timeout);socket?.close();chrome.kill();server.close();}
 });
});
