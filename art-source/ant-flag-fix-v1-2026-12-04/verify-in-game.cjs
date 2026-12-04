const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),{runFixture}=require('../../scripts/browser-fixture.cjs');
const existing=fs.readFileSync(path.join(root,'scripts/verify-party-finale-browser.cjs'),'utf8');
const scope={require,__dirname:path.join(root,'scripts'),console};
vm.runInNewContext(existing.slice(0,existing.indexOf('const server=http.createServer'))+';globalThis.testFixture={fixture,dbStub,authStub};',scope);
const {fixture,dbStub,authStub}=scope.testFixture;
runFixture({html:fixture,widths:[390,412],height:850,out:'output/ant-flag-fix-v1',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let n=0;n<250&&!await evaluate('window.__layoutReady?.()');n++)await new Promise(r=>setTimeout(r,30));
 await evaluate("localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full';window.__finalPreview('party')");
 assert(await evaluate(`(async()=>{const ant=document.querySelector('.pd-m-ant');await Promise.all([...ant.querySelectorAll('img')].map(i=>i.decode()));const im=new Image();im.src='/icons/mascot-poses/ant-motion.webp';await im.decode();return im.width===9216&&im.height===256&&!!ant.querySelector('[data-mascot-id="ant"]')})()`));
 await evaluate(`(()=>{document.querySelectorAll('.pd-stage .pd-who').forEach(e=>e.getAnimations().forEach(a=>a.finish()));const ant=document.querySelector('.pd-m-ant');ant.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=a.effect.getTiming().delay+1500});const sprite=ant.querySelector('[data-mascot-id="ant"]');sprite.removeAttribute('data-mascot-id');sprite.style.backgroundPosition='${3/35*100}% 0';})()`);
 assert(await evaluate(`(()=>{const a=document.querySelector('.pd-m-ant'),r=a.getBoundingClientRect(),sprite=a.querySelector('.mp-sprite');return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&getComputedStyle(a.querySelector('.pd-ant-party')).opacity==='1'&&sprite.getBoundingClientRect().width>50})()`));
 await screenshot('in-game-party-'+width+'.png');
 console.log('Classic Party final results: repaired 36-frame ant atlas loads, one-flag celebration visible at '+width+'px');
}}).catch(e=>{console.error(e);process.exitCode=1});
