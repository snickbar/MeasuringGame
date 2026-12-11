// One fixed head/hat/monocle/torso/feet. Only the arms and small face overlays move.
export const PIG_RIG_GEOMETRY=Object.freeze({size:256,left:Object.freeze([85,169]),right:Object.freeze([174,169]),arm:Object.freeze([24,48]),eyes:Object.freeze([Object.freeze([106,149,9,10]),Object.freeze([139,148,9,10])])});
const poseMemory=new Map();
const names=['body','arm-left','arm-right','chips','faces','gold'];let artPromise;
export function preloadPigRig(){
 if(typeof Image==='undefined')return Promise.resolve(null);
 return artPromise??=Promise.all(names.map(async name=>{const im=new Image();im.src=new URL(`../icons/mascot-poses/pig-rig-v25/${name}.webp`,import.meta.url).href;await im.decode();return[name,im];})).then(Object.fromEntries).catch(error=>{artPromise=null;throw error;});
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},mix=(a,b,x)=>a+(b-a)*x;
const pulse=(t,start,span)=>t>=start&&t<start+span?Math.sin((t-start)/span*Math.PI)**2:0;
export function pigRigPose(mood,age=0,selected=0,{still=false,walk=false,dealer=false}={}){
 let t=Math.max(0,age)/1000;if(still)t=3;
 const enter=ease(t/.8),idle=still?0:ease(t/1.7),p={l:18,r:-18,face:0,held:1,flight:-1,blink:0};
 if(mood==='win'){
  p.face=1;
  if(selected===3&&!walk){
   const lift=ease((t-.15)/.48),lower=ease((t-.9)/.55);p.l=18+88*lift-78*lower;p.r=-18-65*pulse(t,.6,.8);
   p.held=t<.66?1:0;p.flight=t>=.66&&t<1.48?(t-.66)/.82:-1;
   if(still){p.held=0;p.flight=-1;p.l=28;p.r=-35;}
  }else{p.r=mix(-18,-132,enter);p.l=mix(18,35,enter);}
 }else if(mood==='soso'){
  p.face=2;p.l=mix(18,selected===2?36:70,enter);p.r=mix(-18,selected===2?-135:-72,enter);
 }else if(mood==='lose'){
  p.face=3;p.l=mix(18,24,enter);p.r=mix(-18,selected===28?-148:-25,enter);
 }
 if(walk){p.l=18+(p.l-18)*.55;p.r=-18+(p.r+18)*.55;}
 if(dealer){const salute=pulse(t%5.6,.6,1.8);p.r-=salute*112;}
 if(!still){p.l+=idle*Math.sin(t*1.15)*1.6;p.r+=idle*Math.sin(t*.93+.5)*1.7;const bt=(t+1.1)%4.7;p.blink=bt<.1?ease(bt/.1):bt<.17?1:bt<.3?1-ease((bt-.17)/.13):0;}
 return p;
}
const weights=face=>[0,1,2,3].map(i=>Number(i===face));
export function blendPigPose(a,b,w){return {...b,l:mix(a.l,b.l,w),r:mix(a.r,b.r,w),held:mix(a.held,b.held,w),faceWeights:(a.faceWeights||weights(a.face)).map((v,i)=>mix(v,(b.faceWeights||weights(b.face))[i],w))};}
function arm(ctx,art,pivot,angle){ctx.save();ctx.translate(...pivot);ctx.rotate(angle*Math.PI/180);ctx.drawImage(art,-12,-5,24,48);ctx.restore();const a=angle*Math.PI/180;return{x:pivot[0]-Math.sin(a)*36,y:pivot[1]+Math.cos(a)*36};}
export function drawPigRig(ctx,art,p){
 const size=PIG_RIG_GEOMETRY.size;ctx.clearRect(0,0,size,size);ctx.drawImage(art.body,0,0,size,size);
 const ws=p.faceWeights||weights(p.face);for(let i=0;i<4;i++)if(ws[i]>0){ctx.save();ctx.beginPath();ctx.rect(96,122,29,17);ctx.rect(132,124,27,14);ctx.ellipse(143,189.5,22,17.5,0,0,Math.PI*2);ctx.clip();ctx.globalAlpha=ws[i];ctx.drawImage(art.faces,i*size,0,size,size,0,0,size,size);ctx.restore();}
 // Eyes close inside fixed sockets. The original gold rim is restored above them.
 if(p.blink>0)for(const[x,y,rx,ry]of PIG_RIG_GEOMETRY.eyes){ctx.save();ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.clip();const g=ctx.createLinearGradient(0,y-ry,0,y+ry);g.addColorStop(0,'#ffb0c5');g.addColorStop(1,'#ed769a');ctx.fillStyle=g;ctx.fillRect(x-rx,y-ry,rx*2,ry*2*p.blink+1);if(p.blink>.7){ctx.strokeStyle='#4b251d';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-rx*.7,y+ry*.1);ctx.quadraticCurveTo(x,y+ry*.4,x+rx*.7,y+ry*.1);ctx.stroke();}ctx.restore();}
 ctx.drawImage(art.gold,0,0,size,size);
 const hand=arm(ctx,art['arm-left'],PIG_RIG_GEOMETRY.left,p.l);arm(ctx,art['arm-right'],PIG_RIG_GEOMETRY.right,p.r);
 if(p.held>0){ctx.save();ctx.globalAlpha=p.held;ctx.drawImage(art.chips,hand.x-12,hand.y-16,24,19.5);ctx.restore();}
 if(p.flight>=0){const f=p.flight;ctx.save();ctx.globalAlpha=f>.82?1-ease((f-.82)/.18):1;ctx.translate(50-f*24,151.5-55*Math.sin(f*Math.PI)+f*43);ctx.rotate(f*2.4);ctx.drawImage(art.chips,-12,-9,24,19.5);ctx.restore();}
}
export function createPigRig(el){
 const doc=el.ownerDocument,canvas=doc.createElement('canvas');canvas.width=canvas.height=256;canvas.className='mp-pose-idle mp-pig-rig';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='display:block;width:100%;height:100%';
 const ctx=canvas.getContext('2d');let dead=false,art=null,current=null,from=null,signature='',changed=0,last=0,latest=null;
 const render=(mood,age,key,selected,still,variant)=>{
  if(dead)return;latest=[mood,age,key,selected,still,variant];const family=key.split(':').slice(0,2).join(':');if(!current&&poseMemory.has(family)){current=poseMemory.get(family);from=current;changed=performance.now();}const now=performance.now(),sig=[mood,key,variant].join(':');
  if(sig!==signature){from=current;signature=sig;changed=now;}
  if(last&&now-last>240&&!still){from=current;changed=now;}last=now;
  const target=pigRigPose(mood,age,selected,{still,walk:variant==='walk',dealer:variant==='dealer'}),w=still?1:ease((now-changed)/600);current=from&&w<1?blendPigPose(from,target,w):target;
  poseMemory.set(family,current);if(poseMemory.size>128)poseMemory.delete(poseMemory.keys().next().value);if(!art||!ctx)return;drawPigRig(ctx,art,current);canvas.dataset.mood=mood;canvas.dataset.left=String(current.l);canvas.dataset.right=String(current.r);canvas.dataset.held=String(current.held);canvas.dataset.face=String(current.face);canvas.dataset.flight=String(current.flight);canvas.dataset.blink=String(current.blink);
 };
 preloadPigRig().then(value=>{if(dead||!el.isConnected||!value||!ctx)return;art=value;el.style.backgroundImage='none';el.append(canvas);el.dataset.familiarIdle='true';if(latest)render(...latest);}).catch(()=>{});
 return{paint:render,destroy(){dead=true;canvas.remove();delete el.dataset.familiarIdle;},get pose(){return current;}};
}
