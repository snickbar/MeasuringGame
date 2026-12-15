const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};vm.runInNewContext(source.slice(source.indexOf('const dbStub='),source.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);const {dbStub,authStub,injected}=scope.parts;
const extra=String.raw`
const v23reactions=await import('/anim/monthly-reactions.mjs'),v23atlas=new Image();let v23serial=0;
v23atlas.src=v23reactions.monthlyDrawnArt(0).src;
window.v23={open:(value=7,variant=null,delay=-5000)=>{ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));monthlyScreenEl.classList.add('active');const q={unitId:'donut',targetId:'watermelon',answer:10,prompt:'How many donuts across is the height of a watermelon?'};mo={key:'2026-12',level:1,phase:'reveal',guesses:[value],questions:[q]};monthlyContentEl.innerHTML='<div id="mo-stage"></div><div id="v23-result"></div><button id="mo-skip">Skip</button>';monthlyShowGuess(mo,document.getElementById('v23-result'));const e=document.querySelector('[data-mascot-id=monthlyrefined]');if(variant){e.dataset.mascotVariant=variant;e.dataset.mascotKey='v23:'+variant+':'+(++v23serial)+':toss';e.dataset.mascotDelay=String(delay);}},info:()=>{const e=document.querySelector('[data-mascot-id=monthlyrefined]'),r=e.getBoundingClientRect();return{pose:Number(e.dataset.pose),variant:e.dataset.mascotVariant,canvas:!!e.querySelector('canvas'),w:r.width,h:r.height,bodies:document.querySelectorAll('.mo-squirrel .mp-sprite').length,acorns:document.querySelectorAll('.mo-acorn-pile .mo-acorn').length,animation:getComputedStyle(e).animationName};},summary:()=>{document.getElementById('v23-result').innerHTML=soloScoreMascotHtml(MONTHLY_SQUIRREL_ART,'pleased',{animate:false});},repaint:()=>{const run=mo;monthlyContentEl.innerHTML='<div id="mo-stage"></div><div id="v23-result"></div><button id="mo-skip">Skip</button>';monthlyShowGuess(run,document.getElementById('v23-result'));},question:()=>{ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));monthlyScreenEl.classList.add('active');mo={key:'2026-12',level:1,phase:'question',input:'',questions:[dailyQuestionFor({unitId:'ant',targetId:'door'})],guesses:[]};renderMonthly();}};
v23.reaction=variant=>v23reactions.MONTHLY_ROUND_FOLLOW_THROUGH[variant];
v23.acornTiming=()=>{
 const pic=document.querySelector('.mo-acorn-pile .mo-acorn:last-child');
 return Number.parseFloat(getComputedStyle(pic).animationDelay)*1000;
};
v23.sample=()=>{
 const e=document.querySelector('[data-mascot-id=monthlyrefined]');
 if(!e||!v23atlas.complete||!v23atlas.naturalWidth)return null;
 const pose=Number(e.dataset.pose),style=getComputedStyle(e),{count,rows}=v23reactions.monthlyDrawnArt(pose);
 const col=pose%count,row=Math.floor(pose/count),w=v23atlas.naturalWidth/count,h=v23atlas.naturalHeight/rows;
 if(!style.backgroundImage.includes(v23atlas.src)||style.backgroundSize!==count*100+'% '+rows*100+'%'
  ||Math.abs(parseFloat(style.backgroundPositionX)-col/(count-1)*100)>.01
  ||Math.abs(parseFloat(style.backgroundPositionY)-row/(rows-1)*100)>.01)throw Error('Incorrect squirrel cel placement '+pose);
 const b=document.createElement('canvas');b.width=w;b.height=h;
 const x=b.getContext('2d');x.drawImage(v23atlas,col*w,row*h,w,h,0,0,w,h);
 const pixels=x.getImageData(0,0,w,h).data,foot=[];
 let edge=0;
 for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){
  const alpha=pixels[(y*w+xx)*4+3];
  if(xx===0||xx===w-1||y===0||y===h-1)edge+=Number(alpha>48);
  if(y>=Math.round(h*.923))foot.push(Number(alpha>=96));
 }
 return {pose,edge,foot,frames:v23reactions.MONTHLY_DRAWN_IDLES[pose]};
};
`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:780,out:'output/monthly-variety-v23',limitMs:240000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<250&&!await evaluate('!!window.v23');i++)await wait(30);await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full';true");
 await evaluate("document.fonts.ready.then(()=>true)");
 const cases=[[7,'thumb',3],[7,'proud',30],[10,'hop',3],[10,'pump',34],[5,'scratch',73],[5,'shrug',38],[5,'think',42],[2,'droop',6],[2,'sheepish',46]];
 for(const [value,variant,pose]of cases){
  const settled=variant==='shrug'||variant==='think'?1840:2900;
  const release=value===10?1580:value===5?1540:2040;
  await evaluate('v23.open('+value+','+JSON.stringify(variant)+','+(-settled)+')');await wait(365);
  const info=await evaluate('v23.info()'),first=await evaluate('v23.sample()');
  assert(first,variant+' loads the drawn idle');assert.equal(info.pose,pose);assert.equal(info.bodies,1);
  assert.equal(info.acorns,1);assert.equal(await evaluate('v23.acornTiming()'),release);assert.equal(info.animation,'none');assert(!info.canvas);
  assert(Math.abs(info.w-info.h)<.1,'Sprite is square: '+JSON.stringify(info));
  assert.equal(first.edge,0,'Nothing touches the edge of the cel');
  const active=[first.frames[0],...await evaluate('v23.reaction('+JSON.stringify(variant)+')')];
  const seen=new Set([pose]);
  for(let i=0;i<28;i++){
   await wait(76);
   const s=await evaluate('v23.sample()');
   const current=await evaluate('v23.info()');
   assert(Math.abs(current.w-info.w)<.1&&Math.abs(current.h-info.h)<.1,variant+' does not resize between drawings: '+JSON.stringify([info,current]));
   assert([pose,...active].includes(s.pose),variant+' keeps the correct held emotion');
   assert.deepEqual(s.foot,first.foot,variant+' keeps both feet planted');
   assert.equal(s.edge,0);seen.add(s.pose);
  }
  assert(active.every(frame=>seen.has(frame)),variant+' plays its complete follow-through');
  if(width===390)await screenshot(variant+'.png');
 }
 await evaluate('v23.question()');await wait(120);
 const question=await evaluate('v23.sample()'),idleFrames=new Set();
 for(let i=0;i<26;i++){
  await wait(85);const cel=await evaluate('v23.sample()');idleFrames.add(cel.pose);
  assert.deepEqual(cel.foot,question.foot,'Question idle keeps feet fixed');
  assert.equal(cel.edge,0);
 }
 assert(idleFrames.has(50)&&idleFrames.has(49),'Question screen has a drawn gesture and blink');
 for(const [value,count]of [[7,2],[10,2],[5,3],[2,2]]){const picks=[];for(let i=0;i<12;i++){await evaluate('v23.open('+value+')');const chosen=(await evaluate('v23.info()')).variant;picks.push(chosen);await evaluate('v23.repaint()');assert.equal((await evaluate('v23.info()')).variant,chosen,'Redraw keeps the round gesture');}assert.equal(new Set(picks).size,count);for(let i=1;i<picks.length;i++)assert.notEqual(picks[i],picks[i-1]);}
 await evaluate("localStorage.setItem('mg_motion','reduce');document.documentElement.dataset.motion='reduce';v23.open(7,'proud',0)");await wait(150);const quiet=await evaluate('v23.info()');assert.equal(quiet.pose,30);assert(!quiet.canvas);assert.equal(quiet.acorns,1);await evaluate('v23.summary()');await wait(100);const final=await evaluate('v23.info()');assert.equal(final.variant,'');assert.equal(final.pose,1,'Summary retains held acorn pose');
 console.log('Monthly v23 '+width+'px: nine real-page reactions, fixed-size living idles/props, complete round variety, stable redraws, clean blinks and acorn-safe reduced motion/summary.');
}}).catch(e=>{console.error(e);process.exitCode=1});
