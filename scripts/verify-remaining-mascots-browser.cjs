const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),old=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(old.slice(old.indexOf('const dbStub='),old.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
const {dbStub,authStub,injected}=scope.parts;
const extra=String.raw`
let remainingSerial=0;
window.__remaining={
 reduce:value=>{localStorage.setItem('mg_motion',value?'reduce':'full');document.documentElement.dataset.motion=value?'reduce':'full';},
 open:(mode,scenario)=>{
  currentPlayerId='a';currentRoomCode='V5';isHost=false;leavingGame=false;
  const average=scenario==='win'?90:scenario==='soso'?60:20;
  currentPlayers={a:{name:'You',avatar:'av01',roundsCounted:1,accuracySum:average},b:{name:'Friend',avatar:'av02',roundsCounted:1,accuracySum:average}};
  currentSettings={...DEFAULT_SETTINGS(),mode:mode==='hlsurvival'?'teamworlds':mode,variant:mode==='hlsurvival'?'hl':null,showTutorial:false};
  const question=dailyQuestionFor({unitId:'ant',targetId:'door'});question.answer=10;
  const high=scenario==='under'?8:scenario==='wide'?50:12,low=scenario==='over'?15:8;
  roomState={phase:'summary',gameId:'v5-'+(++remainingSerial),round:1,settings:currentSettings,players:currentPlayers,currentQuestion:question,lastRoundAccuracy:average,hlLives:3,hlSyncStreak:0,hlBestSyncStreak:0,hlLast:{high,low,limit:2.5,passed:scenario==='safe',tooWide:scenario==='wide'},revealOrder:[{playerId:'a',name:'You',role:'high',guess:high,accuracyPercent:average},{playerId:'b',name:'Friend',role:'low',guess:low,accuracyPercent:average}]};
  ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));document.getElementById('hud').classList.add('active');
  applyPhase(roomState);renderTeamWorldsSummary(roomState);window.scrollTo(0,0);
 },
 watch:()=>{window.__remainingFrames=[];window.__remainingObserver?.disconnect();window.__remainingObserver=new MutationObserver(rows=>{for(const r of rows)if(r.target.matches('[data-mascot-id]'))__remainingFrames.push({id:r.target.dataset.mascotId,frame:Number(r.target.dataset.pose),at:performance.now()});});__remainingObserver.observe(document.getElementById('summary-list'),{subtree:true,attributes:true,attributeFilter:['data-pose']});},
 decode:async()=>{
  const result=[];
  for(const name of ['teamworlds','hlbird','hlshark']){
   const image=new Image();image.src='/icons/mascot-poses/'+name+'-motion-v5.webp';await image.decode();
   if(image.naturalWidth!==8192||image.naturalHeight!==256)throw Error('Wrong atlas canvas '+name);
   const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const context=canvas.getContext('2d',{willReadFrequently:true});
   for(let f=0;f<32;f++){
    context.clearRect(0,0,256,256);context.drawImage(image,f*256,0,256,256,0,0,256,256);
    const p=context.getImageData(0,0,256,256).data;let filled=0,edge=0,bow=0,left=0,right=0;
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){const n=(y*256+x)*4;if(p[n+3]<128)continue;filled++;if(x<2||x>=254||y<2||y>=254)edge++;if(y<135){if(x<128)left++;else right++;}if(x>128&&y<135&&p[n]>165&&p[n+2]>75&&p[n+1]<p[n]*.72)bow++;}
    if(filled<1500||edge)throw Error('Empty or clipped frame '+name+':'+f);
    if(name==='teamworlds'&&(bow<50||left<400||right<400))throw Error('Missing monkey/helmet/pink bow '+f);
    result.push({name,frame:f,filled,bow});
   }
  }
  return result;
 },
};`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:740,out:'output/remaining-mascots-v5',limitMs:180000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<250&&!await evaluate('!!window.__remaining');i++)await wait(30);
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';document.getElementById('ach-toast')?.remove();__remaining.reduce(false)");
 assert.equal((await evaluate('__remaining.decode()')).length,96,'All actual WebP cells decode, with clear margins and consistent monkey props');
 for(const [mode,scenario,moods]of [['teamworlds','win',['win']],['teamworlds','soso',['soso']],['teamworlds','lose',['lose']],['hlsurvival','safe',['win','win']],['hlsurvival','under',['lose','soso']],['hlsurvival','over',['soso','lose']],['hlsurvival','wide',['lose','lose']]]){
  await evaluate(`__remaining.open('${mode}','${scenario}');__remaining.watch()`);
  const boxes=await evaluate("[...document.querySelectorAll('#summary-list [data-mascot-id]')].map(e=>[e.offsetWidth,e.offsetHeight])");
  if(boxes.length!==moods.length||!boxes.every(([w,h])=>w>35&&h>35))await screenshot('slots-'+mode+'-'+scenario+'-'+width+'.png');
  assert(boxes.length===moods.length&&boxes.every(([w,h])=>w>35&&h>35),'Visible mascot slots '+mode+'/'+scenario+': '+JSON.stringify(boxes));
  assert.deepEqual(await evaluate("[...document.querySelectorAll('#summary-list [data-mascot-id]')].map(e=>e.dataset.mascotMood)"),moods,'Correct teammate reaction for '+scenario);
  await wait(mode==='hlsurvival'?3300:3000);
  const frames=await evaluate('window.__remainingFrames');
  for(const id of mode==='teamworlds'?['teamworlds']:['hlbird','hlshark'])assert(frames.some(r=>r.id===id&&r.frame>=7&&r.frame<31),'Drawn transition used for '+id);
  if(mode==='hlsurvival'&&scenario==='safe'){
   const movement=id=>{const rows=frames.filter(r=>r.id===id),first=rows.findIndex(r=>r.frame>=7&&r.frame<31),start=rows[first]?.at,end=rows.slice(first+1).find(r=>r.frame>0&&r.frame<7)?.at;return {start,duration:end-start,end};};
   const bird=movement('hlbird'),shark=movement('hlshark');
   assert(shark.start-bird.start>160,'Bird and shark start their actual drawn gestures separately');
   assert(shark.end-bird.end>200,'Shark completes its entrance after the bird');
  }
  assert.deepEqual(await evaluate("[...document.querySelectorAll('#summary-list [data-mascot-id]')].map(e=>[e.offsetWidth,e.offsetHeight])"),boxes,'Pose changes do not resize the layout');
  assert(await evaluate("[...document.querySelectorAll('#summary-list [data-mascot-id]')].every(e=>{const m=new DOMMatrix(getComputedStyle(e).transform);return Math.abs(Math.hypot(m.a,m.b)-1)<.001&&Math.abs(Math.hypot(m.c,m.d)-1)<.001&&(e.style.backgroundImage.includes('-motion-v5.webp')||!!e.querySelector('canvas.mp-pose-idle'))})"),'No runtime body zoom or old bank');
  if(mode==='hlsurvival'){
   assert.equal(await evaluate("document.querySelectorAll('#summary-list canvas.mp-pose-idle').length"),2,'Both settled mascots keep local animation');
   const before=await evaluate("[...document.querySelectorAll('#summary-list canvas.mp-pose-idle')].map(c=>c.toDataURL())");await wait(500);
   const after=await evaluate("[...document.querySelectorAll('#summary-list canvas.mp-pose-idle')].map(c=>c.toDataURL())");assert(after.every((v,i)=>v!==before[i]),'Both expressions stay alive while waiting');
  }
  else{const detail=await evaluate("[...document.querySelectorAll('#summary-list [data-mascot-id]')].map(e=>({...e.dataset}))");assert.equal(await evaluate("document.querySelectorAll('#summary-list canvas.mp-pose-idle').length"),1,'Monkey pair keeps a local idle: '+JSON.stringify(detail));const before=await evaluate("document.querySelector('#summary-list canvas.mp-pose-idle').toDataURL()");await wait(450);assert.notEqual(await evaluate("document.querySelector('#summary-list canvas.mp-pose-idle').toDataURL()"),before,'Monkey pair stays alive in its result pose');}
  assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'Phone width fits');
  if(width===390)await screenshot(mode+'-'+scenario+'.png');
 }
 await evaluate("__remaining.reduce(true);__remaining.open('hlsurvival','wide')");await wait(150);
 const held=await evaluate("[...document.querySelectorAll('#summary-list [data-mascot-id]')].map(e=>e.dataset.pose)");await wait(450);
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#summary-list [data-mascot-id]')].map(e=>e.dataset.pose)"),held,'Reduced motion holds sad outcomes');
 assert(held.every(f=>['5','6'].includes(f)));
 console.log('Remaining mascots v5 at '+width+'px: all 96 cells, both monkeys and bow, actual Team Worlds/High-Low summaries, role-correct moods, four-step transitions, stable layout and reduced motion passed');
}}).catch(e=>{console.error(e);process.exitCode=1});
