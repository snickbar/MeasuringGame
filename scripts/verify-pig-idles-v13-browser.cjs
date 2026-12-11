const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),old=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(old.slice(old.indexOf('const dbStub='),old.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);const{dbStub,authStub,injected}=scope.parts;
const extra=String.raw`
const {pickMascotReaction:v13Pick}=await import('/anim/mascot-poses.mjs');let pigSerial=0;
window.__pigV13={reduce:v=>{localStorage.setItem('mg_motion',v?'reduce':'full');document.documentElement.dataset.motion=v?'reduce':'full';},open:(mood,finale=false)=>{
 ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));currentRoomCode='PIG';currentPlayerId='me';isHost=false;leavingGame=false;
 const ids=['me','friend'];currentPlayers={me:{name:'You',avatar:'av07',connected:true},friend:{name:'Friend',avatar:'av06',connected:true}};
 const now=nowMs(),q=dailyQuestionFor({unitId:'ant',targetId:'door'}),game=HS.hsNewGame(ids);let hs=HS.hsStartRound(game,{options:[12,18,q.answer,81],realIdx:2,now});hs=HS.hsBeginBetting(hs,{me:mood==='win'?2:0,friend:mood==='lose'?2:0},now);hs=HS.hsResolve(hs);hs.animEndsAt=now-1;
 const gameId='pig-v13-'+(++pigSerial),key=finale?gameId+':final':gameId+':'+hs.round+':'+mood,selected=v13Pick('pig',mood,key,()=>0);
 hsPigSeq.timers.forEach(clearTimeout);Object.assign(hsPigSeq,{key:gameId+':'+hs.round,mood:null,step:0,look:null,done:true,timers:[]});
 if(finale){hs.chips={me:200,friend:0};hs.round=HS.HS_MAX_ROUNDS;hs=HS.hsFinishRound(hs);}
 roomState={phase:'hs',gameId,settings:{...DEFAULT_SETTINGS(),mode:'highstakes'},players:currentPlayers,hs,hsQ:q,hsPicks:{me:mood==='win'?2:0,friend:mood==='lose'?2:0}};applyPhase(roomState);hsEnsureTicker(false);renderHighStakes(roomState);return{selected,key};
},redraw:()=>new Promise(resolve=>{renderHighStakes(roomState);requestAnimationFrame(()=>resolve(Number(document.querySelector('#hs-content [data-mascot-id=pig]').dataset.pose)));}),snapshot:()=>{const el=document.querySelector('#hs-content [data-mascot-id=pig]'),canvas=el?.querySelector('canvas.mp-pose-idle'),r=el?.getBoundingClientRect();return{frame:Number(el?.dataset.pose),canvas:!!canvas,image:canvas?.toDataURL(),width:r?.width,height:r?.height,key:el?.dataset.mascotKey};},banks:async()=>{
 const base=new Image(),eyes=new Image();base.src='/icons/mascot-poses/pig-motion-v4.webp';eyes.src='/icons/mascot-poses/pig-idle-eyes-v13.webp';await Promise.all([base.decode(),eyes.decode()]);if(eyes.width!==1280||eyes.height!==256)throw Error('Wrong blink bank');const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');for(const[i,f]of [0,1,2,5,25].entries()){ctx.clearRect(0,0,256,256);ctx.drawImage(base,f*256,0,256,256,0,0,256,256);const a=ctx.getImageData(0,0,256,256).data;ctx.clearRect(0,0,256,256);ctx.drawImage(eyes,i*256,0,256,256,0,0,256,256);const b=ctx.getImageData(0,0,256,256).data;for(let k=0;k<a.length;k+=4){const y=Math.floor(k/4/256),gold=a[k]>130&&a[k+1]>85&&a[k+2]<100&&a[k+1]>a[k+2]*1.3;if(a[k+3]>240&&(y>=180||gold)&&[0,1,2,3].some(j=>Math.abs(a[k+j]-b[k+j])>2))throw Error('Body/chips/gold monocle changed: '+JSON.stringify({frame:f,x:(k/4)%256,y,gold,a:[...a.slice(k,k+4)],b:[...b.slice(k,k+4)]}));}}return true;
}};
`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:780,out:'output/pig-idles-v13',limitMs:150000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<250&&!await evaluate('!!window.__pigV13');i++)await wait(30);
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';document.getElementById('ach-toast')?.remove();__pigV13.reduce(false)");assert(await evaluate('__pigV13.banks()'));
 const seen=new Set();for(const mood of ['win','win','soso','soso','lose']){
  const {selected}=await evaluate("__pigV13.open('"+mood+"')"),expected=selected===3?25:selected;seen.add(expected);await wait(2200);
  for(let n=0;n<100&&!await evaluate('__pigV13.snapshot().canvas');n++)await wait(25);
  const a=await evaluate('__pigV13.snapshot()');assert.equal(a.frame,expected);assert(a.canvas,'Actual table uses local idle');await wait(650);const b=await evaluate('__pigV13.snapshot()');assert.notEqual(a.image,b.image,'Pig remains alive after settling');assert.equal(b.width,a.width);assert.equal(b.height,a.height);
  assert.equal(await evaluate('__pigV13.redraw()'),expected,'First frame after redraw preserves the settled pose');await wait(80);assert.equal((await evaluate('__pigV13.snapshot()')).frame,expected);
  if(width===390)await screenshot('table-'+expected+'.png');
  if(expected===25){await evaluate('__pigV13.reduce(true)');await wait(100);const still=await evaluate('__pigV13.snapshot()');assert.equal(still.frame,25,'Reduced motion never restores chips');assert(still.canvas,'Reduced motion keeps the same fixed-body renderer');await wait(180);assert.equal((await evaluate('__pigV13.snapshot()')).image,still.image,'Reduced motion does not move or swap to another body');await evaluate('__pigV13.reduce(false)');}
 }
 assert.deepEqual([...seen].sort((a,b)=>a-b),[0,1,2,5,25]);
 const f1=await evaluate("__pigV13.open('win',true)");await wait(2300);assert((await evaluate('__pigV13.snapshot()')).canvas,'Finale also stays alive');if(width===390)await screenshot('finale.png');const f2=await evaluate("__pigV13.open('win',true)");assert.notEqual(f1.key,f2.key,'A new game gets a fresh finale animation');
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'Phone layout stays in view');
 console.log('V13 '+width+'px: five table idles, chip-safe redraw/reduced motion, stable dimensions, original monocle/body pixels, and fresh animated finales passed.');
}}).catch(e=>{console.error(e);process.exitCode=1});
