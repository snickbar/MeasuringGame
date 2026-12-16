// Measuring-screen sounds: all go through one limiter (so many sounds landing together cannot clip into static), and taps a
// dropped frame hands over together play once instead of piling onto the same instant.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),fixture=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),context={};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='),fixture.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',context);
const api=`window.__mix={ready:()=>!!myProfile.stats?.gamesPlayed,run:(code)=>eval(code)};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',api+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,height:700,widths:[390],out:'output/reveal-audio-mix',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':context.parts.dbStub,'/__fake/auth.mjs':context.parts.authStub},check:async({evaluate})=>{
 for(let i=0;i<400&&!await evaluate('window.__mix?.ready()');i++)await wait(20);
 await evaluate(`document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));__mix.run('localSoundEnabled=true;animAudioInit()')`);
 for(let i=0;i<100&&!await evaluate(`__mix.run('!!(animAudio&&animAudio.bufs.tap&&animAudio.bufs["entry-hit-tap"])')`);i++)await wait(50);
 const r=JSON.parse(await evaluate(`__mix.run(\`(async()=>{const ctx=animAudio.ctx;await ctx.resume().catch(()=>{});
  const direct=[],made={n:0};const C=AudioNode.prototype.connect;AudioNode.prototype.connect=function(t,...a){if(t===ctx.destination&&this!==animAudio.out)direct.push(this.constructor.name);return C.call(this,t,...a)};
  const mk=ctx.createBufferSource.bind(ctx);ctx.createBufferSource=()=>{made.n++;return mk()};
  const limiter=animAudio.out instanceof DynamicsCompressorNode;
  for(let i=0;i<4;i++)playAnimCue({name:'tap',vol:.45,rate:1.4});const burst=made.n;
  await new Promise(r=>setTimeout(r,60));playAnimCue({name:'tap',vol:.45,rate:1.4});const next=made.n-burst;
  playAnimCue({name:'thud',vol:1});playAnimCue({name:'reveal',vol:.5});playAnimCue({name:'zoomback',vol:.3});rfTick('fast');
  playAnimCue({name:'entry',kind:'walk',dur:1,vol:.4,thick:30,dist:200,mm:300});
  AudioNode.prototype.connect=C;ctx.createBufferSource=mk;return JSON.stringify({limiter,burst,next,direct})})()\`)`));
 assert(r.limiter,'a limiter sits before the speaker');
 assert.equal(r.burst,1,'four taps due at the same instant play once');
 assert.equal(r.next,1,'the next tap a moment later plays normally');
 assert.deepEqual(r.direct,[],'no measuring sound skips the limiter: '+r.direct.join(','));
 console.log({pass:true});
}}).catch(e=>{console.error(e);process.exitCode=1});
