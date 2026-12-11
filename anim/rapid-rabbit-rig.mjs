// One generated head/body reused at immutable dimensions in every emotion.
// Only joints, expressions and whole-body translations change; never scale.
export const RABBIT_GEOMETRY={body:[68,215,104,130],head:[64,108,112,110],ear:[24,87],upper:[18,26],fore:[16,22],paw:[24,29],watch:[34,47]};
const FACES={calm:0,blink:1,worried:2,panic:3,surprise:4,cheer:5,wince:6};
const EARS={calm:[-12,12],blink:[-12,12],worried:[-32,35],panic:[-65,65],surprise:[-5,5],cheer:[-17,20],wince:[-50,54]};
const names=['body','head','ear-l','ear-r','upper','fore','palm','fist','watch','joint',...Array.from({length:8},(_,i)=>'eyes-'+i),...Array.from({length:8},(_,i)=>'mouth-'+i)];
let partsPromise;
export function preloadRabbitRig(){
 if(typeof Image==='undefined')return Promise.resolve(null);
 return partsPromise||=Promise.all(names.map(async n=>{const im=new Image();im.src=new URL(`../icons/rabbit/v9/${n}.webp`,import.meta.url).href;await im.decode();return [n,im];})).then(rows=>Object.fromEntries(rows)).catch(error=>{partsPromise=null;throw error;});
}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
export function rabbitRigPose(mode,t=0,still=false){
 const p={face:0,ears:[-12,12],l:[12,0,0],r:[-20,-95,0],y:0};
 if(mode==='intro'){
  const phase=t%5.3,w=phase<1?ease(phase/.3):phase<1.8?1:phase<2.2?1-ease((phase-1.8)/.4):0;
  p.l=[lerp(12,110,w),lerp(0,165,w),lerp(0,170,w)];p.ears[0]-=w*5*Math.sin(t*6);
  if(w>.9)p.l[2]+=Math.sin(t*9)*12;
 }
 if(mode==='cheer'){
  const phase=t%5.7,w=phase<.32?ease(phase/.32):phase<.72?1:1-ease((phase-.72)/.35);
  p.face=5;p.l=[lerp(12,122,w),lerp(0,170,w),lerp(0,170,w)];p.r=[lerp(-20,-110,w),lerp(-95,-170,w),lerp(0,-165,w)];
  p.y=phase<.16?ease(phase/.16)*3:phase<.4?lerp(3,-26,ease((phase-.16)/.24)):phase<.49?-26:phase<.82?lerp(-26,2,ease((phase-.49)/.33)):phase<1.05?lerp(2,0,ease((phase-.82)/.23)):0;
  p.ears=[-17+Math.sin(t*7)*w*7,20-Math.sin(t*7)*w*7];
  if(still){p.y=0;p.l=[110,165,170];p.r=[-90,-165,-160];}
 }
 if(mode==='offer'){
  const w=ease(t/.65);p.face=2;p.ears=[lerp(-12,-35,w),lerp(12,38,w)];p.l=[lerp(12,28,w),lerp(0,140,w),lerp(0,145,w)];
 }
 if(mode==='sad'){
  const w=ease(t/.7);p.face=2;p.ears=[lerp(-12,-54,w),lerp(12,56,w)];p.l=[8,0,0];p.r=[-12,-70,0];
  if(t>2.3)p.ears[0]+=Math.sin(t*1.6)*1.8;
 }
 if(!still&&t%4.9>4.68&&t%4.9<4.81)p.blink=true;
 return p;
}
export function drawRabbit(ctx,parts,p,{head=false}={}){
 const canvas=ctx.canvas;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();
 const logicalHeight=head?240:350,fit=Math.min(canvas.width/240,canvas.height/logicalHeight);
 ctx.translate((canvas.width-240*fit)/2,canvas.height-logicalHeight*fit);ctx.scale(fit,fit);
 ctx.translate(0,p.y-(head?20:0));
 const draw=(n,x,y,w,h)=>ctx.drawImage(parts[n],x,y,w,h);
 const point=(x,y,d,a)=>[x-Math.sin(a*Math.PI/180)*d,y+Math.cos(a*Math.PI/180)*d];
 const part=(n,x,y,w,h,a)=>{ctx.save();ctx.translate(x,y);ctx.rotate(a*Math.PI/180);draw(n,-w/2,-3,w,h+6);ctx.restore();};
 const limbs=[{x:89,y:236,a:p.l},{x:153,y:236,a:head?[-95,-145,0]:p.r}];
 for(const q of limbs)part('upper',q.x,q.y,18,26,q.a[0]);
 draw('body',...RABBIT_GEOMETRY.body);
 for(let i=0;i<2;i++){
  ctx.save();ctx.translate(i?140:103,122);ctx.rotate(p.ears[i]*Math.PI/180);draw(i?'ear-r':'ear-l',-12,-86,24,87);ctx.restore();
 }
 draw('head',...RABBIT_GEOMETRY.head);
 for(const [i,q]of limbs.entries()){
  const [ex,ey]=point(q.x,q.y,26,q.a[0]),[wx,wy]=point(ex,ey,22,q.a[1]);
  part('fore',ex,ey,16,22,q.a[1]);draw('joint',ex-8,ey-8,16,16);
  ctx.save();ctx.translate(wx,wy);ctx.rotate(q.a[2]*Math.PI/180);
  if(i===0)draw('palm',-12,-3,24,29);else draw('watch',-17,-4,34,47);ctx.restore();
 }
 // Expression features share the same untrimmed reference coordinate system.
 if(p.blink){
  ctx.save();ctx.beginPath();ctx.rect(0,0,240,149);ctx.clip();draw('eyes-'+p.face,70,113,97.5,97.5);ctx.restore();
  ctx.save();ctx.beginPath();ctx.rect(0,149,240,80);ctx.clip();draw('eyes-1',70,113,97.5,97.5);ctx.restore();
 }else draw('eyes-'+p.face,70,113,97.5,97.5);
 const mouth=parts['mouth-'+p.face],scale=Math.min(.55,18/mouth.height,37/mouth.width),w=mouth.width*scale,h=mouth.height*scale;
 draw('mouth-'+p.face,120-w/2,195,w,h);
 ctx.restore();
}
export function attachRabbitRig(el,{head=false,mode='intro',reduced=()=>false}={}){
 if(!el.ownerDocument?.createElement)return null;
 delete el.dataset.artFallback;
 const canvas=el.ownerDocument.createElement('canvas');canvas.width=240;canvas.height=head?240:350;canvas.className='rf-rabbit-canvas';canvas.setAttribute('aria-hidden','true');el.replaceChildren(canvas);
 const ctx=canvas.getContext('2d');let dead=false,raf=0,parts,fallback=false,started=performance.now(),target='calm',from=null,changed=-Infinity,last=-Infinity;
 const resize=()=>{const r=el.getBoundingClientRect();if(r.width&&r.height){const w=Math.round(r.width*2),h=Math.round(r.height*2);let changedSize=false;if(canvas.width!==w){canvas.width=w;changedSize=true;}if(canvas.height!==h){canvas.height=h;changedSize=true;}if(changedSize&&parts&&ctx)drawRabbit(ctx,parts,poseAt(performance.now()),{head});}};
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(el);resize();
 const fallbackArt=()=>{fallback=true;el.dataset.artFallback='true';const name=head?'head-'+target:'body-'+({intro:'wave-1',offer:'beg-2',cheer:'cheer-1',sad:'sad-2'}[mode]||'wave-1');el.innerHTML=`<img src="icons/rabbit/rabbit-${name}.webp" alt="" draggable="false">`;};
 const poseAt=at=>{
  if(!head)return rabbitRigPose(mode,(at-started)/1000,reduced());
  const face=FACES[target]??0,ears=EARS[target]||EARS.calm,p={...rabbitRigPose('intro',3,true),face,ears:[...ears]};
  const w=reduced()?1:ease((at-changed)/190);
  if(from&&w<1){p.ears=p.ears.map((v,i)=>lerp(from.ears[i],v,w));p.face=w<.5?from.face:face;p.blink=w>.2&&w<.7;}
  return p;
 };
 function tick(at){
  if(dead||!canvas.isConnected)return;
  if(parts&&at-last>=1000/30&&!el.ownerDocument.hidden&&canvas.getClientRects().length){last=at;drawRabbit(ctx,parts,poseAt(at),{head});canvas.dataset.face=String(poseAt(at).face);}
  if(!reduced()||changed>last)raf=requestAnimationFrame(tick);
 }
 preloadRabbitRig().then(value=>{if(dead||!value)return;if(!ctx){fallbackArt();return;}parts=value;started=performance.now();resize();tick(started);}).catch(()=>{if(!dead)fallbackArt();});
 return {set(next){from=poseAt(performance.now());target=next;changed=performance.now();if(fallback){fallbackArt();return;}if(parts&&reduced())drawRabbit(ctx,parts,poseAt(changed),{head});},destroy(){dead=true;cancelAnimationFrame(raf);resizeObserver.disconnect();}};
}
