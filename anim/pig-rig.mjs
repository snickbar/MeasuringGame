// The original poker pig's proportions: one body, compact attached hooves and a single chip.
export const PIG_RIG_GEOMETRY=Object.freeze({size:256,left:Object.freeze([77,180]),right:Object.freeze([166,180]),arm:Object.freeze([27,34]),eyes:Object.freeze([Object.freeze([100,143,9,7]),Object.freeze([132,147,10,8])])});
const poseMemory=new Map(),names=['body','arm-left','arm-right','chip','faces','gold'];let artPromise;
export function preloadPigRig(){
 if(typeof Image==='undefined')return Promise.resolve(null);
 return artPromise??=Promise.all(names.map(async name=>{const im=new Image();im.src=new URL(`../icons/mascot-poses/pig-personality-v26/${name}.webp`,import.meta.url).href;await im.decode();return[name,im];})).then(Object.fromEntries).catch(error=>{artPromise=null;throw error;});
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},mix=(a,b,x)=>a+(b-a)*x;
const pulse=(t,start,span)=>t>=start&&t<start+span?Math.sin((t-start)/span*Math.PI)**2:0;
const lift=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
export function pigRigPose(mood,age=0,selected=0,{still=false,walk=false,dealer=false,finale=false}={}){
 let t=Math.max(0,age)/1000;if(still)t=3;
 const enter=ease(t/.7),idle=still?0:ease(t/1.3),p={l:-32,r:-9,face:0,held:1,flight:-1,chipLift:0,chipSpin:0,chipTilt:-.15,blink:0,tail:0,hop:0};
 if(mood==='idle'){
  // Lift, flip edge-on, catch and admire ONE chip, with a quiet pause before repeating.
  const beat=t%6.8,raise=lift(beat,.55,.95,1.8,2.3),u=(beat-1.03)/.85;
  p.l-=30*raise;p.r-=5*raise;
  if(u>=0&&u<=1){p.chipLift=Math.sin(u*Math.PI)*40;p.chipSpin=u*Math.PI*2;p.chipTilt+=Math.sin(u*Math.PI)*.3;}
 }else if(mood==='win'){
  p.face=1;
  if(selected===3&&!walk){
   const up=ease((t-.15)/.48),down=ease((t-.95)/.55);p.l=-32-70*up+45*down;p.r=-9-110*ease(t/.6)+12*pulse(t,1.15,.6);
   p.held=t<.66?1:0;p.flight=t>=.66&&t<1.48?(t-.66)/.82:-1;
   if(still){p.held=0;p.flight=-1;p.l=-57;p.r=-119;}
  }else{p.r=mix(-9,-150,enter);p.l=mix(-32,-38,enter);}
  if(!still){const pump=pulse(t%4.8,2.8,.8);p.r+=14*pump;p.l-=8*pump;}
 }else if(mood==='soso'){
  p.face=2;p.l=mix(-32,selected===2?-65:55,enter);p.r=mix(-9,selected===2?-145:-62,enter);
 }else if(mood==='lose'){
  p.face=3;p.l=mix(-32,-4,enter);p.r=mix(-9,selected===28?-145:8,enter);
 }
 // A final win is a continuing celebration, rather than one held round pose.
 if(mood==='win'&&finale){
  const beat=t%4.8,ready=ease(t/.35),cheer=pulse(beat,.12,.78)+pulse(beat,1.06,.78),wave=lift(beat,3.25,3.5,4.05,4.45),raise=lift(beat,1.95,2.1,3.05,3.35),flip=(beat-2.08)/.85;
  p.l=-32+ready*(110*cheer-28*raise);p.r=-9-ready*(135*cheer+wave*(95+22*Math.sin((beat-3.25)*15)));
  p.held=1;p.flight=-1;p.hop=-10*cheer;
  if(flip>=0&&flip<=1){p.chipLift=Math.sin(flip*Math.PI)*36;p.chipSpin=flip*Math.PI*2;}
  if(still){p.l=65;p.r=-130;p.hop=0;p.chipLift=0;p.chipSpin=0;}
 }
 if(walk){p.l=-32+(p.l+32)*.65;p.r=-9+(p.r+9)*.65;}
 if(dealer){p.r-=pulse(t%6.8,2.6,1.8)*115;}
 if(!still){p.l+=idle*Math.sin(t*1.15)*2;p.r+=idle*Math.sin(t*.93+.5)*2.1;p.tail=idle*Math.sin(t*1.4)*.035;const bt=(t+1.1)%4.7;p.blink=bt<.1?ease(bt/.1):bt<.17?1:bt<.3?1-ease((bt-.17)/.13):0;}
 return p;
}
const weights=face=>[0,1,2,3].map(i=>Number(i===face));
export function blendPigPose(a,b,w){
 // Arms ease from their actual previous location. An old sad face must NEVER
 // leak into a newly announced win, including on a rebuilt/rejoined screen.
 return {...b,l:mix(a.l,b.l,w),r:mix(a.r,b.r,w),hop:mix(a.hop||0,b.hop||0,w),faceWeights:weights(b.face)};
}
function hand(pivot,angle){const a=angle*Math.PI/180;return{x:pivot[0]-Math.sin(a)*20,y:pivot[1]+Math.cos(a)*20};}
function arm(ctx,art,pivot,angle){ctx.save();ctx.translate(...pivot);ctx.rotate(angle*Math.PI/180);ctx.drawImage(art,-13.5,-8,27,34);ctx.restore();}
function chip(ctx,art,x,y,turn=0,tilt=0,alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(Math.max(.13,Math.abs(Math.cos(turn))),1);ctx.drawImage(art,-12,-12,24,24);ctx.restore();}
// The hat floats up on its own (his arms are far too short), turns over to catch the stars, then drops back on.
function hatTrick(ctx,hat,up,turn,shake){
 ctx.save();ctx.translate(124+shake,98-52*up);ctx.rotate(Math.PI*turn);ctx.drawImage(hat,-124,-98,256,256);
 if(turn>.55){ctx.globalAlpha=Math.min(1,(turn-.55)/.25);ctx.beginPath();ctx.ellipse(0,23,35,8.5,.1,0,Math.PI*2);ctx.fillStyle='#120a14';ctx.fill();ctx.strokeStyle='#6d5a66';ctx.lineWidth=1.6;ctx.stroke();}
 ctx.restore();
}
export function drawPigRig(ctx,art,p){
 const size=PIG_RIG_GEOMETRY.size;ctx.clearRect(0,0,size,size);ctx.save();ctx.translate(0,p.hop||0);const off=p.hat||0;ctx.drawImage(off&&art.bald?art.bald:art.body,0,0,size,size); // Hat Trick lifts his hat off
 // A tiny tail wag reuses its native drawing and never moves/scales the torso.
 if(p.tail){ctx.save();ctx.beginPath();ctx.rect(174,164,34,39);ctx.clip();ctx.clearRect(174,164,34,39);ctx.translate(174,182);ctx.rotate(p.tail);ctx.drawImage(art.body,-174,-182,size,size);ctx.restore();}
 const ws=p.faceWeights||weights(p.face);for(let i=0;i<4;i++)if(ws[i]>0){ctx.save();ctx.beginPath();if(off){ctx.rect(96,126,19,9);ctx.rect(123,126,18,9);}else{ctx.rect(94,122,21,13);ctx.rect(123,123,22,12);}ctx.ellipse(123,178,21,18,0,0,Math.PI*2);ctx.clip();ctx.globalAlpha=ws[i];ctx.drawImage(art.faces,i*size,0,size,size,0,0,size,size);ctx.restore();}
 if(p.blink>0)for(const[x,y,rx,ry]of PIG_RIG_GEOMETRY.eyes){ctx.save();ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.clip();const g=ctx.createLinearGradient(0,y-ry,0,y+ry);g.addColorStop(0,'#fda1b6');g.addColorStop(1,'#f585a4');ctx.fillStyle=g;ctx.fillRect(x-rx,y-ry,rx*2,ry*2*p.blink+1);if(p.blink>.7){ctx.strokeStyle='#4b251d';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x-rx*.7,y+ry*.1);ctx.quadraticCurveTo(x,y+ry*.35,x+rx*.7,y+ry*.1);ctx.stroke();}ctx.restore();}
 ctx.drawImage(art.gold,0,0,size,size);
 const h=hand(PIG_RIG_GEOMETRY.left,p.l),cx=h.x+11,cy=h.y-11-(p.chipLift||0),air=(p.chipLift||0)>1;
 if(p.held>0&&!air)chip(ctx,art.chip,cx,cy,p.chipSpin||0,p.chipTilt||0,p.held);
 arm(ctx,art['arm-left'],PIG_RIG_GEOMETRY.left,p.l);arm(ctx,art['arm-right'],PIG_RIG_GEOMETRY.right,p.r);
 if(p.held>0&&air)chip(ctx,art.chip,cx,cy,p.chipSpin||0,p.chipTilt||0,p.held);
 if(p.flight>=0){const f=p.flight,launch=hand(PIG_RIG_GEOMETRY.left,-102),fade=1-ease((f-.84)/.16);chip(ctx,art.chip,launch.x+11-100*f,launch.y-11-82*Math.sin(f*Math.PI)+30*f,f*6,0,fade);}
 if(off&&art.hat)hatTrick(ctx,art.hat,off,p.hatTurn||0,p.hatShake||0);
 ctx.restore();
}
export function createPigRig(el){
 const doc=el.ownerDocument,canvas=doc.createElement('canvas');canvas.width=canvas.height=256;canvas.className='mp-pose-idle mp-pig-rig';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='display:block;width:100%;height:100%';
 const ctx=canvas.getContext('2d');let dead=false,art=null,current=null,from=null,signature='',changed=0,last=0,latest=null;
 const render=(mood,age,key,selected,still,variant)=>{
  if(dead)return;latest=[mood,age,key,selected,still,variant];const family=key.split(':').slice(0,2).join(':');if(!current&&poseMemory.has(family)){current=poseMemory.get(family);from=current;changed=performance.now();}const now=performance.now(),sig=[mood,key,variant].join(':');
  if(sig!==signature){from=current;signature=sig;changed=now;}
  if(last&&now-last>240&&!still){from=current;changed=now;}last=now;
  const target=pigRigPose(mood,age,selected,{still,walk:variant==='walk',dealer:variant==='dealer',finale:variant==='finale'}),w=still?1:ease((now-changed)/450);current=from&&w<1?blendPigPose(from,target,w):target;
  poseMemory.set(family,current);if(poseMemory.size>128)poseMemory.delete(poseMemory.keys().next().value);if(!art||!ctx)return;drawPigRig(ctx,art,current);Object.assign(canvas.dataset,{mood,face:String(current.face),left:String(current.l),right:String(current.r),held:String(current.held),flight:String(current.flight),blink:String(current.blink),chipLift:String(current.chipLift),chipSpin:String(current.chipSpin),hop:String(current.hop)});
 };
 preloadPigRig().then(value=>{if(dead||!el.isConnected||!value||!ctx)return;art=value;el.style.backgroundImage='none';el.append(canvas);el.dataset.familiarIdle='true';if(latest)render(...latest);}).catch(()=>{});
 return{paint:render,destroy(){dead=true;canvas.remove();delete el.dataset.familiarIdle;},get pose(){return current;}};
}
