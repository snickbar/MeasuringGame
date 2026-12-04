const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),{runFixture}=require('../../scripts/browser-fixture.cjs');
const existing=fs.readFileSync(path.join(root,'scripts/verify-party-finale-browser.cjs'),'utf8'),scope={require,__dirname:path.join(root,'scripts'),console};
vm.runInNewContext(existing.slice(0,existing.indexOf('const server=http.createServer'))+';globalThis.testFixture={fixture,dbStub,authStub};',scope);
const {fixture,dbStub,authStub}=scope.testFixture;
const track=`;window.__podiumPlays=[];Audio.prototype.play=function(){if(this.src.includes('/podium-'))window.__podiumPlays.push({src:this.src,at:performance.now(),volume:this.volume});return Promise.resolve()};window.__enablePodiumAudio=()=>{localSoundEnabled=true;audioLifecycle.sync();};window.__mutePodiumAudio=()=>{localSoundEnabled=false;audioLifecycle.sync();};`;
const html=fixture.replace('\n</script><pre id="wb-test-result"',track+'\n</script><pre id="wb-test-result"');
runFixture({html,widths:[390],height:850,out:'output/ant-jump-flag-v2',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let n=0;n<250&&!await evaluate('window.__layoutReady?.()');n++)await new Promise(r=>setTimeout(r,30));
 for(const mode of ['party','quick','teamvteam']){
  await evaluate(`window.__enablePodiumAudio();localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full';window.__podiumPlays=[];window.__finalPreview('${mode}')`);
  // Advance real avatar animations through each contact, leaving the scheduler to observe them.
  for(const age of [0,140,680,950,1250]){
   await evaluate(`document.querySelectorAll('.pd-who').forEach(e=>e.getAnimations().forEach(a=>{a.currentTime=a.effect.getTiming().delay+${age}}))`);
   await new Promise(r=>setTimeout(r,45));
  }
  const plays=await evaluate('window.__podiumPlays');
  assert(plays.filter(p=>p.src.includes('podium-enter')).length>=2,mode+' entrances audible');
  assert(plays.some(p=>p.src.includes('podium-land')),mode+' landings audible');
  assert(plays.every(p=>p.volume>0&&p.volume<=.72));
  await evaluate("document.querySelector('.pd-skip').click()");
  const count=await evaluate('window.__podiumPlays.length');await new Promise(r=>setTimeout(r,180));
  assert.equal(await evaluate('window.__podiumPlays.length'),count,'Skip cancels cues');
  console.log(mode+': real podium entrance/landing routing and skip cancellation passed');
 }
 await evaluate("window.__finalPreview('party');window.__mutePodiumAudio();window.__podiumPlays=[]");
 await new Promise(r=>setTimeout(r,80));
 await evaluate('document.querySelectorAll(".pd-who").forEach(e=>e.getAnimations().forEach(a=>a.currentTime=a.effect.getTiming().delay+950))');
 await new Promise(r=>setTimeout(r,80));assert.equal(await evaluate('window.__podiumPlays.length'),0,'Mute applies');
 await evaluate("document.querySelector('.pd-skip').click();const ant=document.querySelector('.pd-m-ant');ant.querySelectorAll('img').forEach(i=>i.style.setProperty('opacity','0','important'));ant.style.transform='translateX(60%)';const s=ant.querySelector('.mp-sprite');s.removeAttribute('data-mascot-id');s.style.backgroundPosition='"+5/35*100+"% 0';document.querySelector('.pd-ant-party').style.opacity='1'");
 await screenshot('jump-flag-in-game-'+width+'.png');
 console.log('Ant jump frame visible with flag; muted podium stays silent');
 await evaluate("window.__enablePodiumAudio();document.documentElement.dataset.motion='reduce';localStorage.setItem('mg_motion','reduce');window.__podiumPlays=[];window.__finalPreview('party')");
 await new Promise(r=>setTimeout(r,180));assert.equal(await evaluate('window.__podiumPlays.length'),0,'Reduced motion has no entrance sounds');
}}).catch(e=>{console.error(e);process.exitCode=1});
