// Measuring-screen sounds: all go through one limiter (so many sounds landing together cannot clip into static), and taps a
// dropped frame hands over together play once instead of piling onto the same instant.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),fixture=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),context={};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='),fixture.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',context);
const api=`window.__mix={ready:()=>!!myProfile.stats?.gamesPlayed,init:()=>{localSoundEnabled=true;animAudioInit();},buffers:()=>animAudio?.bufs,check:async()=>{
 const ctx=animAudio.ctx;await ctx.resume().catch(()=>{});
 const direct=[],made={n:0};const C=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(t,...a){if(t===ctx.destination)direct.push(this.constructor.name);return C.call(this,t,...a)};
 const mk=ctx.createBufferSource.bind(ctx);ctx.createBufferSource=()=>{made.n++;return mk()};
 const attenuated=animAudio.out instanceof GainNode&&animAudio.out.gain.value<.8;
 try{
  for(const name of ['tap','tick','tap','tick'])playAnimCue({name,vol:.45,rate:1.4});const burst=made.n;
  await new Promise(r=>setTimeout(r,75));
  playAnimCue({name:'tick',vol:.45,rate:1.4});const next=made.n-burst;
  for(let i=0;i<4;i++)playAnimCue({name:'swipe',vol:.5});const swipes=made.n-burst-next;
  playAnimCue({name:'thud',vol:1});playAnimCue({name:'reveal',vol:.5});playAnimCue({name:'zoomback',vol:.3});rfTick('fast');
  playAnimCue({name:'entry',kind:'walk',dur:1,vol:.4,thick:30,dist:200,mm:300});
  return {attenuated,burst,next,swipes,direct};
 }finally{AudioNode.prototype.connect=C;ctx.createBufferSource=mk;}
}};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',api+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,height:700,widths:[390],out:'output/reveal-audio-mix',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':context.parts.dbStub,'/__fake/auth.mjs':context.parts.authStub},check:async({evaluate})=>{
 for(let i=0;i<400&&!await evaluate('window.__mix?.ready()');i++)await wait(20);
 await evaluate(`document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));__mix.init()`);
 for(let i=0;i<100&&!await evaluate(`['tap','tick','swipe','entry-air'].every(name=>__mix.buffers()?.[name])`);i++)await wait(50);
 const r=await evaluate('__mix.check()');
 assert(r.attenuated,'The shared bus leaves headroom before limiting');
 assert.equal(r.burst,1,'An overlapping burst of taps and ticks plays once');
 assert.equal(r.next,1,'the next tap a moment later plays normally '+JSON.stringify(r));
 assert.equal(r.swipes,1,'Overlapping swipes play once');
 assert.deepEqual(r.direct,[],'no measuring sound skips the limiter: '+r.direct.join(','));
 const rendered=await evaluate(`(async()=>{
  const {createRevealOutput,playRevealSample}=await import('/anim/reveal-audio.mjs');
  const {entrySoundPlan,playEntrySound}=await import('/anim/entry-sound.mjs');
  const ctx=new OfflineAudioContext(1,48000*3,48000),out=createRevealOutput(ctx);
  const buffers=__mix.buffers();
  for(const [name,max] of [['tap',.07],['tick',.05],['swipe',.25],['entry-air',.19]]){
   const buf=buffers[name];if(!buf||buf.duration>max)throw Error('Clip is too long '+name);
   const wave=buf.getChannelData(0);if(Math.abs(wave[0])>.015||Math.abs(wave.at(-1))>.015)throw Error('Nonzero sample at clip edge '+name);
  }
  for(const [name,vol,rate] of [['tap',.65,1.4],['tick',.5,1.8],['swipe',.6,1.25]])playRevealSample(ctx,out,buffers[name],{name,vol,rate},n=>n);
  for(const kind of ['fly','flap','skitter'])playEntrySound(ctx,buffers,entrySoundPlan(kind,{thick:45,dist:700,mm:19000}),1,.5,n=>n,0,out);
  const wave=(await ctx.startRendering()).getChannelData(0);
  let peak=0,after=0;
  for(let i=0;i<wave.length;i++){
   peak=Math.max(peak,Math.abs(wave[i]));if(i>=48000*1.5)after=Math.max(after,Math.abs(wave[i]));
  }
  return {peak,after};
 })()`);
 assert(rendered.peak>.05&&rendered.peak<.89,'Overlapping entrances render audibly with headroom '+JSON.stringify(rendered));
 assert(rendered.after<.001,'Entrance mix fades to silence after the motion');
 console.log(rendered);
 console.log({pass:true});
}}).catch(e=>{console.error(e);process.exitCode=1});
