const assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/anim/mascot-poses.css"><link rel="stylesheet" href="/anim/quick-robot.css"><style>body{margin:0;background:#fff8ed;color:#402617;font:18px system-ui}#sprites{display:flex;flex-wrap:wrap;padding:10px;gap:8px}.sample{width:100px;height:100px;border:1px solid #d8c3a0;border-radius:15px}#hud{position:relative;height:250px}#card{position:absolute;top:160px;right:25px;width:150px;height:80px;border:2px solid #d8c3a0;border-radius:14px}</style><h3>Mascot reactions v4</h3><div id="sprites"></div><div id="hud"><div id="card">Player card</div></div><script type="module">
import {mascotMarkup,configureMascot,installMascotPoses,pickMascotReaction} from '/anim/mascot-poses.mjs';
import {createQuickRobot} from '/anim/quick-robot.mjs';
let reduce=false;
const rows=[['ant','win'],['cats','win'],['dogs','win'],['rooster','win'],['pig','win']];
for(const [id,mood]of rows){const p=document.createElement('div');p.className='sample';p.dataset.sample=id;pickMascotReaction(id,mood,'browser:'+id,()=>id==='ant'||id==='rooster'||id==='pig'?.99:0);p.innerHTML=mascotMarkup(id,mood,{key:'browser:'+id});document.getElementById('sprites').append(p);}
 installMascotPoses({reducedMotion:()=>reduce});
const robot=createQuickRobot({hud:document.getElementById('hud'),cardFor:()=>document.getElementById('card'),reduceMotion:()=>reduce});
window.audit={robot,reduce:v=>reduce=v,interrupt:()=>{const el=document.querySelector('[data-mascot-id=ant]');configureMascot(el,'ant','lose',{key:'interrupt'});},checkAntIdle:async()=>{
 const el=document.querySelector('[data-mascot-id=ant]'),wait=ms=>new Promise(r=>setTimeout(r,ms));
 configureMascot(el,'ant','idle',{key:'verify fixed flag'});
 const atlas=new Image();atlas.src='/icons/mascot-poses/ant-motion-v4.webp';await atlas.decode();
 const base=document.createElement('canvas');base.width=base.height=256;const ctx=base.getContext('2d');ctx.drawImage(atlas,0,0,256,256,0,0,256,256);
 const a=ctx.getImageData(0,0,256,256).data,seen=new Set();
 for(let i=0;i<90;i++){
  await wait(42);
  const pose=Number(el.dataset.pose),art=el.querySelector('canvas');
  if(!art)continue;
  if(el.style.backgroundImage!=='none')throw Error('Undrawn ant still visible behind idle art');
  const b=art.getContext('2d').getImageData(0,0,256,256).data;
  let changed=0;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const k=4*(y*256+x);
   if(![0,1,2,3].some(c=>a[k+c]!==b[k+c]))continue;
   changed++;
   const inside=pose===31?x>=90&&x<156&&y>=94&&y<124:x>=175&&x<213&&y>=84&&y<127;
   if(!inside)throw Error('Ant idle moved a registered body or grip pixel at '+x+','+y);
  }
  if(changed>18)seen.add(pose);
 }
 return [...seen].sort();
},checkAntCheer:async()=>{
 const el=document.querySelector('[data-mascot-id=ant]'),wait=ms=>new Promise(r=>setTimeout(r,ms));
 configureMascot(el,'ant','win',{key:'flag up'});
 const atlas=new Image();atlas.src='/icons/mascot-poses/ant-motion-v4.webp';await atlas.decode();
 const base=document.createElement('canvas');base.width=base.height=256;
 const ctx=base.getContext('2d');ctx.drawImage(atlas,256,0,256,256,0,0,256,256);
 const a=ctx.getImageData(0,0,256,256).data;
 const box=el.getBoundingClientRect();
 let waved=false,sparkled=false,blinked=false;
 for(let i=0;i<57;i++){
  await wait(42);
  const art=el.querySelector('.mp-ant-idle');
  const pose=Number(el.dataset.pose);
  if(![35,36].includes(pose)||!art)continue;
  const bounds=art.getBoundingClientRect();
  if(['x','y','width','height'].some(field=>Math.abs(bounds[field]-box[field])>.5))throw Error('Flag wave shifted the mascot art');
  const b=art.getContext('2d').getImageData(0,0,256,256).data;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const k=4*(y*256+x);
   if(![0,1,2,3].some(c=>a[k+c]!==b[k+c]))continue;
   if(pose===36){
    if(x<88||x>=152||y<87||y>=124||a[k+3]!==b[k+3])throw Error('Victory blink changed the raised body or flag at '+x+','+y);
    blinked=true;
   }else if(x>=174&&x<214&&y>=57&&y<109)waved=true;
   else if(x>195&&x<246&&y>36&&y<112)sparkled=true;
   else throw Error('Celebration changed a registered pixel at '+x+','+y);
  }
 }
 return {waved,sparkled,blinked};
},decode:async()=>{
 const all=[];
 for(const [src,n,w,h,cols=n]of [['/icons/mascot-poses/ant-motion-v4.webp',32,256,256],['/anim/mode-mascots/classic-ant-step-one.webp',1,256,256],['/anim/mode-mascots/classic-ant-step-two.webp',1,256,256],['/anim/mode-mascots/quick-robot-expressions.webp',100,144,153,10],['/icons/mascot-poses/pig-motion-v4.webp',26,256,256]]){
  const img=new Image();img.src=src;await img.decode();if(img.naturalWidth!==w*cols||img.naturalHeight!==h*Math.ceil(n/cols))throw Error('Wrong atlas canvas');
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});
  for(let i=0;i<n;i++){ctx.clearRect(0,0,w,h);ctx.drawImage(img,(i%cols)*w,Math.floor(i/cols)*h,w,h,0,0,w,h);const p=ctx.getImageData(0,0,w,h).data;let flag=0,opaque=0,edge=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;if(p[k+3]<128)continue;opaque++;if(x===0||y===0||x===w-1||y===h-1)edge++;if(p[k+2]>p[k]+20&&p[k+2]>p[k+1]*1.3&&p[k]>40)flag++;}if(opaque<1000||edge)throw Error('Empty or clipped frame '+src+':'+i);if(src.includes('ant-')&&flag<35)throw Error('Flag missing in frame '+i);all.push({src,frame:i,flag});}
 }
 return all;
},watch:()=>{window.traceObserver?.disconnect();window.trace=[];const sp=document.querySelector('.qr-sprite'),el=document.querySelector('.qr-robot');const observer=new MutationObserver(()=>trace.push({at:performance.now(),reaction:el.dataset.reaction,pose:Number(sp.dataset.pose)}));observer.observe(el,{subtree:true,attributes:true,attributeFilter:['data-reaction','data-pose']});window.traceObserver=observer;return true;}};
</script>`;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[360,390,412],height:740,out:'output/mascot-actions-v4',limitMs:120000,check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<150&&!await evaluate('!!window.audit');i++)await wait(30);
 const frames=await evaluate('audit.decode()');assert.equal(frames.length,160,'Every active atlas cell and both ant march poses decode');
 await evaluate("audit.robot.stand('idle-check')");
 const waitingArt=await evaluate("document.querySelector('.qr-sprite').style.backgroundImage");
 const before=await evaluate("Number(document.querySelector('[data-mascot-id=ant]').dataset.pose)");
 await evaluate('audit.interrupt()');await wait(85);
 const interrupted=await evaluate("Number(document.querySelector('[data-mascot-id=ant]').dataset.pose)");
 assert(Number.isInteger(before)&&Number.isInteger(interrupted));
 if(width===390){
  assert.deepEqual(await evaluate('audit.checkAntIdle()'),[31,34],'Idle moves only the eyelids or cloth, with a fixed grip and body');
  assert.deepEqual(await evaluate('audit.checkAntCheer()'),{waved:true,sparkled:true,blinked:true},'Ant waves and sparkles, then blinks in the raised pose');
 }
 await evaluate("audit.robot.stand('queue');audit.watch();audit.robot.sync('queue',[{accuracyPercent:10},{accuracyPercent:50},{accuracyPercent:90}],1)");
 await wait(550);await evaluate("audit.robot.sync('queue',[{accuracyPercent:10},{accuracyPercent:50},{accuracyPercent:90}],2)");
 await wait(180);await evaluate("audit.robot.sync('queue',[{accuracyPercent:10},{accuracyPercent:50},{accuracyPercent:90}],3)");
 await wait(4800);
 const trace=await evaluate('window.trace'),reactions=[...new Set(trace.map(t=>t.reaction).filter(t=>!t.includes('idle')))];
 assert(reactions[0].startsWith('lose-'));assert(reactions.at(-1).startsWith('win-'));
 assert.equal(reactions.at(-1),'win-dance','Winning paper always gets the robot dance');
 assert.equal(await evaluate("document.querySelector('.qr-sprite').style.backgroundImage"),waitingArt,'Idle and outcomes use the identical registered body bank');
 const dance=trace.filter(t=>t.reaction==='win-dance').map(t=>t.pose);
 for(let f=32;f<60;f++)assert(dance.includes(f),'Dance locks and return step '+f+' actually play');
 assert(!reactions.some(r=>r.startsWith('soso-')),'Latest pending answer supersedes obsolete queued one');
 const first=trace.filter(t=>t.reaction===reactions[0]);assert(first.some(t=>t.pose===65),'Big miss shows the visor malfunction');assert.equal(first.at(-1).pose,22,'First reaction lands before handing off');
 const held=await evaluate("Number(document.querySelector('.qr-sprite').dataset.pose)");
 assert([59,60,61,62,63,74,95,99].includes(held),'The dance settles into a live victory cheer');
 assert(dance.includes(60),'The proud pose blinks');
 const r=await evaluate("document.querySelector('.qr-robot').getBoundingClientRect().toJSON()");assert(r.x>=0&&r.right<=width,'Robot stays in view');
 assert(r.width>=125,'Enlarged robot stays readable above the card');
 await screenshot('reactions-'+width+'.png');
 if(width===390){
  await evaluate("audit.robot.hide();audit.robot.stand('summary-miss');audit.watch();audit.robot.finish('summary-miss',[{playerId:'me',accuracyPercent:6},{playerId:'bot',accuracyPercent:99,isClosest:true}],'me')");
  await wait(1850);
  const miss=await evaluate('window.trace');
  assert(miss.some(t=>t.reaction==='lose-slump'&&t.pose===65),'A fast summary still shows the human player’s miss');
  assert(!miss.some(t=>t.reaction==='win-dance'),'A bot win does not override the local result');
  await evaluate("audit.robot.hide();audit.robot.stand('idle-interrupt')");
  let lifted=false;for(let i=0;i<500;i++){if(await evaluate("document.querySelector('.qr-sprite').dataset.pose==='5'")){lifted=true;break;}await wait(20);}
  assert(lifted,'Reach the quiet idle arm lift');
  await evaluate("audit.watch();audit.robot.react('idle-interrupt',50)");await wait(750);
  const entered=(await evaluate('window.trace')).filter(t=>!t.reaction.includes('idle'));
  assert.equal(entered[0].pose,5,'An interrupted idle lift keeps its current drawing rather than snapping to rest');
  assert(entered.some(t=>t.pose===4),'Arms lower through the connecting idle pose');
  assert(entered.findIndex(t=>t.pose===4)<entered.findIndex(t=>t.pose===0),'Lower arms before returning to neutral');
  const mid=await evaluate(`(async()=>{
    const seen=[];
    for(const key of ['middle-a','middle-b']){
      audit.robot.hide();audit.robot.stand(key);audit.watch();audit.robot.react(key,50);
      await new Promise(r=>setTimeout(r,3000));seen.push([...new Set(window.trace.map(t=>t.pose))]);
    }
    return seen;
  })()`);
  assert(mid.some(frames=>frames.includes(81)&&frames.includes(83)),'One middle answer plays the two-handed size gesture');
  assert(mid.some(frames=>frames.includes(88)&&frames.includes(91)),'Another middle answer calculates and resolves');
 }
 await evaluate("audit.reduce(true);audit.robot.hide();audit.robot.react('still',10)");await wait(450);
 const still=await evaluate("document.querySelector('.qr-sprite').dataset.pose");assert([22,27].includes(Number(still)));await wait(250);assert.equal(await evaluate("document.querySelector('.qr-sprite').dataset.pose"),still,'Reduced motion holds outcome');
 await evaluate('audit.robot.hide()');
 console.log('Mascot actions at '+width+'px: all 160 cells visible, flag in every ant pose, robot malfunction, full dance and proud blink, queued gestures, fitting placement and reduced motion passed');
}}).catch(e=>{console.error(e);process.exitCode=1});
