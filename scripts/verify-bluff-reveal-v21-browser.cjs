const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(source.slice(source.indexOf('const dbStub='),source.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
const {dbStub,authStub,injected}=scope.parts;
const extra=String.raw`
window.v21={open:async(mood='soso',n=5)=>{const B=await import('/anim/bluff.mjs'),ids=Array.from({length:n},(_,i)=>'p'+i),q={unitId:'donut',targetId:'watermelon',answer:10,prompt:'How many donuts across is the height of a watermelon?'};let s=B.dealBluff(B.newBluff(ids,1,()=>.99),q,nowMs());s={...s,maker:ids[0],stage:'vote',claim:s.options.find(o=>o.kind==='low'),votes:{}};ids.slice(1).forEach((id,i)=>s.votes[id]=mood==='win'?'high':mood==='lose'?'low':i%2?'high':'low');s=B.revealBluff(s,nowMs());s.endsAt=nowMs()+120000;currentPlayerId=ids[0];currentRoomCode='V21';isHost=false;leavingGame=false;currentPlayers=Object.fromEntries(ids.map((id,i)=>[id,{name:['You','Friend','Guest'][i%3]+i,avatar:'av0'+(i%8+1),joinedAt:i+1}]));roomState={phase:'bluff',gameId:'v21-'+mood+'-'+n,settings:{mode:'bluff'},players:currentPlayers,bluff:s};ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));document.getElementById('bluff-screen').classList.add('active');document.getElementById('bottom-toolbar').classList.add('active');bluffUI.refresh();},inspect:()=>{const el=document.querySelector('[data-mascot-id=bluffrefined]'),before=document.querySelector('.bl-raccoon-outcome-before'),after=document.querySelector('.bl-raccoon-outcome-after'),r=e=>e?.getBoundingClientRect().toJSON();return{pose:el?.dataset.pose,idle:el?.dataset.familiarIdle,canvas:!!el?.querySelector('canvas'),still:el?.dataset.mascotStill,paused:roomState.paused,scale:r(el),beforeOpacity:before&&getComputedStyle(before).opacity,afterOpacity:after&&getComputedStyle(after).opacity,scroll:scrollY,maker:r(document.querySelector('.bl-maker-result')),toolbar:r(document.getElementById('bottom-toolbar')),dock:r(document.querySelector('.bl-dock')),laugh:!document.querySelector('.bl-maker-laugh')?.hidden,ancestors:(()=>{const a=[];for(let e=el;e;e=e.parentElement){const s=getComputedStyle(e);if(s.overflowY!=='visible')a.push({id:e.id,cls:e.className,overflow:s.overflowY,client:e.clientHeight,scroll:e.scrollHeight});}return a;})()};}};
const v21GameArt=await import('/anim/bluff-reactions.mjs');
const v21Atlas=new Image();
v21Atlas.src=v21GameArt.bluffDrawnArt(0).src;
v21.sample=()=>{
 const el=document.querySelector('[data-mascot-id=bluffrefined]');
 if(!el||!v21Atlas.complete||!v21Atlas.naturalWidth)return null;
 const style=getComputedStyle(el),pose=Number(el.dataset.pose),{count,rows}=v21GameArt.bluffDrawnArt(pose);
 const r=el.getBoundingClientRect();
 const expectedX=(pose%count)/(count-1)*100,expectedY=Math.floor(pose/count)/(rows-1)*100;
 if(!style.backgroundImage.includes(v21Atlas.src)
  ||Math.abs(parseFloat(style.backgroundPositionX)-expectedX)>.01
  ||Math.abs(parseFloat(style.backgroundPositionY)-expectedY)>.01
  ||style.backgroundSize!==count*100+'% '+rows*100+'%')throw Error('Incorrect raccoon atlas placement for cel '+pose);
 return {pose,w:r.width,h:r.height,src:style.backgroundImage,canvas:!!el.querySelector('canvas')};
};
`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:process.env.V21_SMALL?[360]:[360,390,412],height:process.env.V21_SMALL?640:740,out:'output/bluff-reveal-v21',limitMs:180000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<250&&!await evaluate('!!window.v21');i++)await wait(30);
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full';v21.open('soso',"+(process.env.V21_SMALL?10:5)+")");
 await wait(300);const initial=await evaluate('v21.inspect()');assert.equal(initial.beforeOpacity,null,'No duplicate raccoon at scale entrance');assert(initial.scale.width>100,'Animated raccoon is larger');assert.equal(initial.pose,'0','One neutral sprite waits for the answer');await screenshot('initial-'+width+(process.env.V21_SMALL?'-small':'')+'.png');
 for(let i=0;i<90&&!await evaluate('v21.sample()!==null&&v21.sample().pose>0&&v21.sample().pose!==30');i++)await wait(100);
 const first=await evaluate('v21.sample()');assert(first&&first.pose>0&&first.pose!==30,'Real results page reaches the selected reaction');
 const poses=new Set([first.pose]);
 for(let i=0;i<42;i++){
  await wait(105);
  const p=await evaluate('v21.sample()');
  assert(p&&!p.canvas,'Only the illustrated cel is rendered');
  assert.equal(p.w,first.w);assert.equal(p.h,first.h);assert.equal(p.src,first.src);
  assert(p.pose!==0&&p.pose!==30,'No jump to neutral while the result idles');
  poses.add(p.pose);
 }
 assert([...poses].some(p=>p>=31),'Held gesture has a drawn follow-through');
 for(let i=0;i<80&&!await evaluate('v21.inspect().laugh');i++)await wait(100);
 const laugh=await evaluate('v21.inspect()');assert(laugh.laugh,'The laugh is played');assert(laugh.maker.bottom<=Math.min(laugh.dock.top,laugh.toolbar.top)+1,'Whole points/laugh row visible above controls');await screenshot('laugh-'+width+(process.env.V21_SMALL?'-small':'')+'.png');
 await wait(650);const held=await evaluate('v21.inspect()');assert(held.maker.bottom<=held.dock.top+1,'Fit checks during the count-up preserve scrolling');
 if(width===390){for(const mood of ['win','lose']){await evaluate('v21.open('+JSON.stringify(mood)+')');for(let i=0;i<85&&!await evaluate('v21.sample()?.pose>=31');i++)await wait(70);assert(await evaluate('v21.sample()?.pose>=31'),'All outcome moods keep a living idle');assert.equal((await evaluate('v21.inspect()')).beforeOpacity,null);}await evaluate("localStorage.setItem('mg_motion','reduce');document.documentElement.dataset.motion='reduce';v21.open('soso',3)");await wait(150);const quiet=await evaluate('v21.inspect()');assert.equal(quiet.still,'true');assert(!quiet.canvas,'Reduced motion holds one clean result pose');assert.equal(quiet.beforeOpacity,null);}
 console.log('V21 '+width+'px'+(process.env.V21_SMALL?' small/dense':'')+': one larger raccoon, living fixed-size idle, visible laugh/points and stable result scrolling.');
}}).catch(e=>{console.error(e);process.exitCode=1});
