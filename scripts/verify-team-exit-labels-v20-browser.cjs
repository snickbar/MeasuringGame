const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),old=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};vm.runInNewContext(old.slice(old.indexOf('const dbStub='),old.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);const{dbStub,authStub,injected}=scope.parts;
const layout=fs.readFileSync(path.join(__dirname,'verify-play-layout-browser.cjs'),'utf8'),ls={process};vm.runInNewContext(layout.slice(layout.indexOf('const injected=String.raw`'),layout.indexOf('\n`;')+3)+';globalThis.extra=injected;',ls);
const extra=String.raw`
const v20pixels=c=>{const b=document.createElement('canvas');b.width=c.width;b.height=c.height;b.getContext('2d').drawImage(c,0,0);return b.getContext('2d').getImageData(0,0,b.width,b.height).data;};
window.v20={open:async(mode='teamworlds',board='letterboard')=>{stopAnimation();animScene=null;animSceneKey=null;await __layoutAudit(mode==='party'?'party:'+board:mode);qWaitExited='';if(mode==='teamworlds'||mode==='highlow'){const q={unitId:'cobra',targetId:'komodo-dragon',answer:3,prompt:'How many cobras tall is the length of a Komodo dragon?'};roomState.currentQuestion=q;roomState.board=board;renderTeamWorldsQuestionStats(q);}await new Promise(r=>setTimeout(r,400));document.querySelector('#numpad [data-val="3"]').click();document.getElementById('submit-guess-btn').click();},labels:()=>[...document.querySelectorAll('#tw-question-pics .dc-pic>span,#q-preview .qp>span')].filter(e=>e.getClientRects().length).map(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return{text:e.textContent,font:s.fontFamily,weight:s.fontWeight,align:s.textAlign,offset:(r.left+r.right-p.left-p.right)/2};}),leave:phase=>{const e=document.querySelector('.qw-mascot>.mp-sprite,.qw-mascot>img,.qw-mascot>.qw-robot-pointing'),before=e.getBoundingClientRect(),style=getComputedStyle(e),cel=e.matches('.qw-robot-pointing')&&[style.backgroundImage,style.backgroundSize,style.backgroundPosition],canvas=e.querySelector('canvas'),pixels=canvas&&v20pixels(canvas);roomState={...roomState,phase,animEndsAt:Date.now()+60000,answersEndsAt:Date.now()+60000};applyPhase(roomState);const host=document.querySelector('[data-wait-mascot-exit]'),copy=host?.querySelector('.mp-sprite,img,.qw-robot-pointing'),after=copy?.getBoundingClientRect();if(cel&&copy){const paint=getComputedStyle(copy);if(cel.join('|')!==[paint.backgroundImage,paint.backgroundSize,paint.backgroundPosition].join('|'))throw Error('The slide must keep the exact illustrated robot cel');}let lost=0;if(pixels&&copy){const p=v20pixels(copy.querySelector('canvas'));for(let i=0;i<p.length;i+=4)if(pixels[i+3]>240&&[0,1,2,3].some(j=>Math.abs(p[i+j]-pixels[i+j])>2))lost++;}if(host){v20.slide=host.getAnimations()[0];v20.slide.pause();v20.slide.currentTime=0;}return{before:{w:before.width,h:before.height,top:before.top},after:after&&{w:after.width,h:after.height,top:after.top},lost};}};
v20.captionMode=async mode=>{stopAnimation();animScene=null;animSceneKey=null;await __layoutAudit(mode);stopQuestionReels();await document.fonts.ready;return [...document.querySelectorAll('.dc-pic>span,#q-preview .qp>span,.bl-objects figcaption')].filter(e=>e.getClientRects().length).map(e=>{const range=document.createRange();range.selectNodeContents(e);const r=range.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),s=getComputedStyle(e);return{text:e.textContent,font:s.fontFamily,weight:s.fontWeight,align:s.textAlign,offset:(r.left+r.right-p.left-p.right)/2};});};
v20.watchWaitingAnt=async()=>{
 const ant=document.querySelector('.qw-mascot > [data-mascot-id=ant]');
 if(!ant)throw Error('Classic Party waiting ant is missing');
 const start=performance.now(),poses=new Set(),fields=['x','y','width','height'];
 let flutterStart;
 return new Promise((resolve,reject)=>{
  function sample(now){
   const canvas=ant.querySelector('.mp-ant-idle');
   if(canvas){
    const art=canvas.getBoundingClientRect(),box=ant.getBoundingClientRect(),pose=Number(ant.dataset.pose);
    if(!box.width||fields.some(field=>Math.abs(art[field]-box[field])>.5)){
     reject(Error('Waiting ant pose '+pose+' escaped its sprite: '+JSON.stringify({art,box})));return;
    }
    poses.add(pose);
    if(pose===34){
     flutterStart??=now;
     if(poses.has(31)&&now-flutterStart>=300){
      const exit=v20.leave('answers'),exitArt=document.querySelector('[data-wait-mascot-exit] .mp-ant-idle')?.getBoundingClientRect();
      if(!exitArt||fields.some(field=>Math.abs(exitArt[field]-art[field])>.5)){
       reject(Error('Ant idle artwork changed size or position at the start of its exit'));return;
      }
      resolve(exit);return;
     }
    }else flutterStart=undefined;
   }
   if(now-start>7500){reject(Error('Did not see both waiting ant gestures: '+[...poses]));return;}
   requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
 });
};
v20.watchPointingRobot=async()=>{
 const sprite=document.querySelector('.qw-robot-pointing');if(!sprite)throw Error('Missing pointing robot');
 const width=sprite.offsetWidth,height=sprite.offsetHeight;
 const seen=new Set();
 for(let i=0;i<120;i++){
  await new Promise(r=>setTimeout(r,35));
  if(sprite.offsetWidth!==width||sprite.offsetHeight!==height)throw Error('Pointing robot resized');
  if(sprite.dataset.pose)seen.add(sprite.dataset.pose);
  if(seen.size===6)return [...seen].sort();
 }
 return [...seen].sort();
};
`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');html=html.replace('\n</script>\n</body>',injected+ls.extra+extra+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));runFixture({html,widths:process.env.V20_BEFORE?[390]:[360,390,412],height:780,out:'output/team-exit-labels-v20',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let n=0;n<250&&!await evaluate('!!window.v20');n++)await wait(30);await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';true");
 await evaluate("v20.open('party','tv')");await wait(1100);
 const antExit=await evaluate('v20.watchWaitingAnt()');
 assert(antExit.after,'The waiting ant still slides out during its pennant flutter');
 assert(Math.abs(antExit.before.w-antExit.after.w)<.5&&Math.abs(antExit.before.h-antExit.after.h)<.5,'Ant slide-out preserves its size');
 assert.equal(antExit.lost,0,'Ant slide-out preserves the current idle art');
 await evaluate('v20.slide.finish();true');
 await evaluate("v20.open('quick','paper')");
 assert.deepEqual(await evaluate('v20.watchPointingRobot()'),['0','1','2','3','4','5'],'Locked-in robot plays all six full-body drawings at the same size');
 await screenshot('quick-robot-pointing-'+width+'.png');
 for(const [mode,board,phase]of [['teamworlds','letterboard','animation'],['teamworlds','paper','animation'],['party','paper','answers'],['teamvteam','paper','animation'],['quick','paper','answers']]){await evaluate('v20.open('+JSON.stringify(mode)+','+JSON.stringify(board)+')');await wait(1600);const labels=await evaluate('v20.labels()');if(process.env.V20_BEFORE)console.log('Before labels: '+JSON.stringify(labels));else for(const s of labels){assert.equal(s.align,'center','Names centered: '+JSON.stringify(s));assert.match(s.font,/Fredoka/);assert.equal(s.weight,'600','Same caption weight');assert(Math.abs(s.offset)<1,'Caption spans card centre');}await screenshot('waiting-'+mode+'-'+board+'-'+width+'.png');const r=await evaluate('v20.leave('+JSON.stringify(phase)+')');console.log(JSON.stringify({mode,board,phase,width,...r}));assert(r.after,'An exit copy exists through the real phase change');assert(Math.abs(r.before.w-r.after.w)<.5&&Math.abs(r.before.h-r.after.h)<.5,'Real phase change preserves mascot size');assert(Math.abs(r.before.top-r.after.top)<.5,'Exit starts at the original position');assert.equal(r.lost,0);for(let i=0;i<3;i++){await evaluate("v20.slide.currentTime="+((i+1)*140));const size=await evaluate("(()=>{const r=document.querySelector('[data-wait-mascot-exit]>.mp-sprite,[data-wait-mascot-exit]>img,[data-wait-mascot-exit]>.qw-robot-pointing').getBoundingClientRect();return{w:r.width,h:r.height}})()");assert(Math.abs(size.w-r.before.w)<.5&&Math.abs(size.h-r.before.h)<.5,'Size stays normal throughout slide-out');if(i===0)await screenshot('exit-'+mode+'-'+board+'-'+width+'.png');}await evaluate("v20.slide.finish();true");await wait(30);assert(!await evaluate("!!document.querySelector('[data-wait-mascot-exit]')"));}
 for(const mode of ['worlds','daily','monthly','survival','bluff']){const labels=await evaluate('v20.captionMode('+JSON.stringify(mode)+')');assert(labels.length>=2,'Object captions are present in '+mode);for(const s of labels){assert.equal(s.align,'center',mode);assert.match(s.font,/Fredoka/);assert.equal(s.weight,'600',mode);assert(Math.abs(s.offset)<2,'Actual text centred in '+mode+': '+JSON.stringify(s));}}
 console.log('V20 '+width+'px: actual phase changes preserve mascot size/pixels; object captions centred in matching Fredoka weight.');
}}).catch(e=>{console.error(e);process.exitCode=1});
