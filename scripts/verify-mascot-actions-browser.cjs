const assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/anim/mascot-poses.css"><link rel="stylesheet" href="/anim/quick-robot.css"><style>body{margin:0;background:#fff8ed;color:#402617;font:18px system-ui}#sprites{display:flex;flex-wrap:wrap;padding:10px;gap:8px}.sample{width:100px;height:100px;border:1px solid #d8c3a0;border-radius:15px}#hud{position:relative;height:250px}#card{position:absolute;top:160px;right:25px;width:150px;height:80px;border:2px solid #d8c3a0;border-radius:14px}</style><h3>Mascot reactions v4</h3><div id="sprites"></div><div id="hud"><div id="card">Player card</div></div><script type="module">
import {mascotMarkup,configureMascot,installMascotPoses,pickMascotReaction} from '/anim/mascot-poses.mjs';
import {createQuickRobot} from '/anim/quick-robot.mjs';
import {createPartyAnt} from '/anim/party-ant.mjs';
let reduce=false;
const rows=[['ant','win'],['cats','win'],['dogs','win'],['rooster','win'],['pig','win']];
for(const [id,mood]of rows){const p=document.createElement('div');p.className='sample';p.dataset.sample=id;pickMascotReaction(id,mood,'browser:'+id,()=>id==='ant'||id==='rooster'||id==='pig'?.99:0);p.innerHTML=mascotMarkup(id,mood,{key:'browser:'+id});document.getElementById('sprites').append(p);}
 installMascotPoses({reducedMotion:()=>reduce});
const robot=createQuickRobot({hud:document.getElementById('hud'),cardFor:()=>document.getElementById('card'),reduceMotion:()=>reduce});
window.audit={robot,reduce:v=>reduce=v,interrupt:()=>{const el=document.querySelector('[data-mascot-id=ant]');configureMascot(el,'ant','lose',{key:'interrupt'});},checkAntIdle:async()=>{
 const el=document.querySelector('[data-mascot-id=ant]'),wait=ms=>new Promise(r=>setTimeout(r,ms));
 configureMascot(el,'ant','idle',{key:'verify fixed flag'});
 const box=el.getBoundingClientRect(),seen=new Set();
 for(let i=0;i<90;i++){
  await wait(42);
  const pose=Number(el.dataset.pose);
  if(pose<55||pose>60)continue;
  if(!el.style.backgroundImage.includes('classic-ant-animation.webp'))throw Error('Idle failed to use the full-body drawing');
  const bounds=el.getBoundingClientRect();
  if(['x','y','width','height'].some(field=>Math.abs(bounds[field]-box[field])>.5))throw Error('Drawn idle shifted the sprite box');
  seen.add(pose);
 }
 return [...seen].sort();
},checkAntCheer:async()=>{
 const el=document.querySelector('[data-mascot-id=ant]'),wait=ms=>new Promise(r=>setTimeout(r,ms));
 configureMascot(el,'ant','win',{key:'flag up'});
 const box=el.getBoundingClientRect();
 const poses=new Set();
 let cheering=false;
 for(let i=0;i<83;i++){
  await wait(42);
  const pose=Number(el.dataset.pose);
  if(pose===37)cheering=true;
  if(!cheering||pose<37)continue;
  const bounds=el.getBoundingClientRect();
  if(['x','y','width','height'].some(field=>Math.abs(bounds[field]-box[field])>.5))throw Error('Drawn cheer shifted the sprite box');
  const strip='classic-ant-animation.webp';
  if(!el.style.backgroundImage.includes(strip))throw Error('Drawn pose selected the wrong strip');
  poses.add(pose);
 }
 return [...poses];
},checkAntResult:async mood=>{
 const el=document.querySelector('[data-mascot-id=ant]');
 configureMascot(el,'ant',mood,{key:'drawn-ant-'+mood});
 const poses=[];
 const first=mood==='soso'?43:47;
 const bridge=mood==='soso'?51:52;
 for(let i=0;i<90;i++){
  await new Promise(r=>setTimeout(r,40));
  const pose=Number(el.dataset.pose);
  if((pose===bridge||pose>=first&&pose<first+4)&&poses.at(-1)!==pose)poses.push(pose);
 }
 return poses;
},checkAntReveal:async()=>{
 const hud=document.getElementById('hud'),card=document.getElementById('card');
 const ant=createPartyAnt({hud,cardFor:()=>card});
 const key='consecutive papers',order=Array.from({length:6},(_,i)=>({playerId:'p'+i}));
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 ant.stand(key);
 const sprite=hud.querySelector('.pa-ant .mp-sprite');
 const image=sprite.style.backgroundImage,seen=[];
 const observer=new MutationObserver(changes=>{
   for(const change of changes){
     seen.push(change.oldValue?.split(';').find(value=>value.trim().startsWith('background-image:')));
   }
 });
 observer.observe(sprite,{attributes:true,attributeOldValue:true,attributeFilter:['style']});
 try {
   ant.sync(key,order,3);
   await wait(670);
   const firstKey=sprite.dataset.mascotKey;
   ant.sync(key,order,4);
   await wait(420);
   const secondKey=sprite.dataset.mascotKey;
   ant.sync(key,order,5);
   await wait(420);
   const nearKey=sprite.dataset.mascotKey;
   ant.sync(key,order,6);
   await wait(1850);
   if(!image.includes('classic-ant-animation.webp')||new Set(seen).size!==1||!seen[0]?.includes('classic-ant-animation.webp'))throw Error('Ant flickered between sprite sources');
   if(firstKey!==secondKey||secondKey!==nearKey||ant.reaction!=='win'||sprite.dataset.mascotMood!=='win')throw Error('Repeated near misses restarted an active gesture or skipped the win');
   return true;
 } finally {observer.disconnect();ant.hide();hud.querySelector('.pa-ant').remove();}
},decode:async()=>{
 const all=[];
 for(const [src,n,w,h,cols=n]of [['/anim/mode-mascots/classic-ant-animation.webp',30,256,256,8],['/anim/mode-mascots/quick-robot-expressions.webp',100,144,153,10],['/anim/mode-mascots/quick-robot-drawn-dance.webp',5,240,255],['/anim/mode-mascots/quick-robot-drawn-reactions.webp',12,240,255],['/anim/mode-mascots/quick-robot-drawn-idles.webp',10,240,255],['/anim/mode-mascots/quick-robot-drawn-pointing.webp',6,352,420],['/icons/mascot-poses/pig-motion-v4.webp',26,256,256]]){
  const img=new Image();img.src=src;await img.decode();if(img.naturalWidth!==w*cols||img.naturalHeight!==h*Math.ceil(n/cols))throw Error('Wrong atlas canvas');
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});
  for(let i=0;i<n;i++){ctx.clearRect(0,0,w,h);ctx.drawImage(img,(i%cols)*w,Math.floor(i/cols)*h,w,h,0,0,w,h);const p=ctx.getImageData(0,0,w,h).data;let flag=0,flagLeft=0,opaque=0,edge=0,sole=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;if(p[k+3]<128)continue;opaque++;sole=Math.max(sole,y);if(x===0||y===0||x===w-1||y===h-1)edge++;if(p[k+2]>p[k]+20&&p[k+2]>p[k+1]*1.3&&p[k]>40){flag++;if(x<w*.63)flagLeft++;}}if(opaque<1000||edge)throw Error('Empty or clipped frame '+src+':'+i);if(src.includes('ant-')&&flag<35)throw Error('Flag missing in frame '+i);if(src.includes('classic-ant-animation')&&i>=20&&(flagLeft>4||sole<242||sole>248))throw Error('Flag switched sides or feet drifted in ant cel '+i);all.push({src,frame:i,flag});}
 }
 return all;
},watch:()=>{window.traceObserver?.disconnect();window.trace=[];const sp=document.querySelector('.qr-sprite'),el=document.querySelector('.qr-robot');const observer=new MutationObserver(()=>trace.push({at:performance.now(),reaction:el.dataset.reaction,pose:Number(sp.dataset.pose)}));observer.observe(el,{subtree:true,attributes:true,attributeFilter:['data-reaction','data-pose']});window.traceObserver=observer;return true;}};
</script>`;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:740,out:'output/mascot-actions-v4',limitMs:120000,check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<150&&!await evaluate('!!window.audit');i++)await wait(30);
 const frames=await evaluate('audit.decode()');assert.equal(frames.length,189,'Every active atlas cell and both ant march poses decode');
 await evaluate("audit.robot.stand('idle-check')");
 const waitingArt=await evaluate("document.querySelector('.qr-sprite').style.backgroundImage");
 const before=await evaluate("Number(document.querySelector('[data-mascot-id=ant]').dataset.pose)");
 await evaluate('audit.interrupt()');await wait(85);
 const interrupted=await evaluate("Number(document.querySelector('[data-mascot-id=ant]').dataset.pose)");
 assert(Number.isInteger(before)&&Number.isInteger(interrupted));
 if(width===390){
  assert.deepEqual(await evaluate('audit.checkAntIdle()'),[55,56,57,58,59,60],'Waiting animation shows all six drawings');
  assert.deepEqual(await evaluate('audit.checkAntCheer()'),[37,53,38,54,39,40,61,62,63,64],'Ant lands and follows up with all four flag flourish drawings');
  for(const [mood,action,hold,blink,nod,bridge] of [['soso',43,44,45,46,51],['lose',47,48,49,50,52]]){
   const frames=await evaluate("audit.checkAntResult("+JSON.stringify(mood)+")");
   assert.equal(frames.filter(f=>f===action).length,1,'The ant gesture plays once');
   assert.deepEqual(frames.slice(0,5),[hold,bridge,action,bridge,hold],'Ant plays both drawn transitions');
   assert.deepEqual(new Set(frames.slice(4)),new Set([hold,blink,nod]),'Ant idle stays in the same expression');
  }
  assert(await evaluate('audit.checkAntReveal()'),'Rapid reveals keep one live sprite and finish with the winner reaction');
 }
 await evaluate("audit.robot.stand('queue');audit.watch();audit.robot.sync('queue',[{accuracyPercent:10},{accuracyPercent:50},{accuracyPercent:90}],1)");
 await wait(550);await evaluate("audit.robot.sync('queue',[{accuracyPercent:10},{accuracyPercent:50},{accuracyPercent:90}],2)");
 await wait(180);await evaluate("audit.robot.sync('queue',[{accuracyPercent:10},{accuracyPercent:50},{accuracyPercent:90}],3)");
 await wait(5400);
 const trace=await evaluate('window.trace'),reactions=[...new Set(trace.map(t=>t.reaction).filter(t=>!t.includes('idle')))];
 assert(reactions[0].startsWith('lose-'));assert(reactions.at(-1).startsWith('win-'));
 assert.equal(reactions.at(-1),'win-dance','Winning paper always gets the robot dance');
 assert(waitingArt.includes('quick-robot-drawn-idles.webp'));
 const dance=trace.filter(t=>t.reaction==='win-dance').map(t=>t.pose);
 for(const f of [100,101,102,103,104,115,116])assert(dance.includes(f),'Drawn dance pose '+f+' actually plays');
 assert(!reactions.some(r=>r.startsWith('soso-')),'Latest pending answer supersedes obsolete queued one');
 const first=trace.filter(t=>t.reaction===reactions[0]);assert(first.some(t=>t.pose===109),'Big miss shows the drawn chin dip');assert.equal(first.at(-1).pose,110,'First reaction settles before handing off');
 const held=await evaluate("Number(document.querySelector('.qr-sprite').dataset.pose)");
 assert([103,104,123,124,125,126].includes(held),'The dance settles into a live victory cheer');
 assert(dance.includes(104),'The proud pose blinks');
 assert(dance.join(',').includes('123,124,125,126,103'),'The win hold plays the entire drawn fist pump');
 const r=await evaluate("document.querySelector('.qr-robot').getBoundingClientRect().toJSON()");assert(r.x>=0&&r.right<=width,'Robot stays in view');
 assert(r.width>=125,'Enlarged robot stays readable above the card');
 await screenshot('reactions-'+width+'.png');
 if(width===390){
  await evaluate("audit.robot.hide();audit.robot.stand('summary-miss');audit.watch();audit.robot.finish('summary-miss',[{playerId:'me',accuracyPercent:6},{playerId:'bot',accuracyPercent:99,isClosest:true}],'me')");
  await wait(1850);
  const miss=await evaluate('window.trace');
  assert(miss.some(t=>t.reaction==='lose-slump'&&t.pose===109),'A fast summary still shows the human player’s miss');
  assert(!miss.some(t=>t.reaction==='win-dance'),'A bot win does not override the local result');
  await evaluate("audit.robot.hide();audit.robot.stand('idle-interrupt')");
  await wait(660);
  await evaluate("audit.watch();audit.robot.react('idle-interrupt',50)");await wait(750);
  const entered=(await evaluate('window.trace')).filter(t=>!t.reaction.includes('idle'));
  assert([117,118,119,120,121,122].includes(entered[0].pose),'An interrupted idle keeps its current drawing');
  assert(entered.findIndex(t=>t.pose===117)<entered.findIndex(t=>t.pose===106),'Return to the new neutral before reacting');
  const mid=await evaluate(`(async()=>{
    const seen=[];
    for(const [key,accuracy] of [['middle',50],['miss',10]]){
      audit.robot.hide();audit.robot.stand(key);audit.watch();audit.robot.react(key,accuracy);
      await new Promise(r=>setTimeout(r,4400));seen.push(window.trace.map(t=>t.pose).filter(f=>f>=105&&f<117));
    }
    return seen;
  })()`);
  for(const [i,action,hold,blink,nod,bridge] of [[0,105,106,107,108,113],[1,109,110,111,112,114]]){
   const frames=mid[i].filter((f,j,all)=>j===0||f!==all[j-1]);
   assert.equal(frames.filter(f=>f===action).length,1,'Robot gesture plays once');
   assert.deepEqual(frames.slice(0,5),[hold,bridge,action,bridge,hold],'Robot plays both drawn transitions');
   assert.deepEqual(new Set(frames.slice(4)),new Set([hold,blink,nod]),'Robot idle stays in the same expression');
  }
 }
 await evaluate("audit.reduce(true);audit.robot.hide();audit.robot.react('still',10)");await wait(450);
 const still=await evaluate("document.querySelector('.qr-sprite').dataset.pose");assert.equal(Number(still),110);await wait(250);assert.equal(await evaluate("document.querySelector('.qr-sprite').dataset.pose"),still,'Reduced motion holds outcome');
 await evaluate('audit.robot.hide()');
 console.log('Mascot actions at '+width+'px: registered drawings, continuous flag, one-shot reactions and matched idles passed');
}}).catch(e=>{console.error(e);process.exitCode=1});
