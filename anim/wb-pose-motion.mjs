// Upright, registered drawings: fixed anatomy/feet; no runtime pose scaling.
export const WB_DRAWN_POSES=['','waiting','relaxed','proud','focused','nervous','breath'];
export const WB_DRAWN_COUNT=32;
export const WB_TRANSITION_FRAME_MS=65;
export const wbDrawnAtlas=animal=>new URL(`../icons/mascot-poses/wb-${animal}-choice-v3.webp`,import.meta.url).href;
const images=new Map();
export function wbDrawnImage(animal){
  if(!images.has(animal)){const image=new Image();image.src=wbDrawnAtlas(animal);images.set(animal,image);}
  return images.get(animal);
}
export const preloadWbPoseMotion=()=>Promise.all(['elephant','mouse'].map(a=>wbDrawnImage(a).decode().catch(()=>{})));
export function wbDrawnMarkup(animal){
  return `<span class="wb-mc-w wb-drawn-w" data-wb-animal="${animal}"><span class="wb-mc-b wb-drawn-rig ${animal}" data-art=""><span class="wb-drawn wb-mc-${animal[0]}" data-wb-frame="0" aria-hidden="true" style="background-image:url('${wbDrawnAtlas(animal)}');background-size:${WB_DRAWN_COUNT*100}% 100%"></span></span></span>`;
}
export const wbStaticFrame=pose=>Math.max(0,WB_DRAWN_POSES.indexOf(pose));
export const wbBridgeFrames=pose=>{const i=wbStaticFrame(pose);return i?Array.from({length:4},(_,n)=>7+(i-1)*4+n):[];};
function rootFrame(frame){
  if(frame<7)return {pose:frame,step:5};
  if(frame<31)return {pose:1+Math.floor((frame-7)/4),step:(frame-7)%4+1};
  return {pose:0,step:0};
}
export function wbTransitionFrames(fromFrame,toPose){
  const to=wbStaticFrame(toPose),from=rootFrame(fromFrame),out=[];
  if(from.pose===to){
    if(from.step<5)out.push(...wbBridgeFrames(toPose).slice(from.step));
    if(fromFrame!==to)out.push(to);
    return out;
  }
  if(from.pose){
    out.push(...wbBridgeFrames(WB_DRAWN_POSES[from.pose]).slice(0,from.step-1).reverse(),0);
  }
  // All gestures share the same upright skeleton, so reversing to the neutral
  // stance moves hands/expressions rather than crouching or resizing the body.
  if(!to){if(out.at(-1)!==0)out.push(0);}
  else out.push(...wbBridgeFrames(toPose),to);
  return out;
}
export function wbIdleFrames(pose,kind,waiting=true){
  const frame=wbStaticFrame(pose);
  if(!frame){
    if(!waiting||kind%2===0)return [31,0];
    const bridge=wbBridgeFrames('relaxed');
    return [...bridge,2,...[...bridge].reverse(),0];
  }
  // A small anticipation/settle in the existing gesture, never a whole-body
  // zoom or a different blink body's proportions. Neutral also gets a blink.
  const bridge=wbBridgeFrames(pose);
  return [bridge.at(-1),frame];
}
export function createWbPoseMotion({el,animal,screen,reduced=()=>false,waiting=()=>true,image=wbDrawnImage(animal),random=Math.random,setTimer=setTimeout,clearTimer=clearTimeout}={}){
  const doc=el.ownerDocument,rig=el.parentElement;
  let timer=0,epoch=0,frame=0,target='',ready=false,dead=false,wasActive=false,idle=0;
  const active=()=>el.isConnected&&screen.classList.contains('active')&&!doc.hidden&&!reduced();
  const cancel=()=>{epoch++;clearTimer(timer);timer=0;};
  function draw(next,activity='rest'){
    frame=next;el.dataset.wbFrame=String(next);el.dataset.wbActivity=activity;
    el.style.backgroundPosition=`${next/(WB_DRAWN_COUNT-1)*100}% 0`;
    rig.dataset.art=target;
  }
  function later(fn,ms){timer=setTimer(()=>{timer=0;if(!el.isConnected){destroy();return;}if(active())fn();},ms);}
  function scheduleIdle(){
    if(!active()||!ready)return;
    later(()=>play(wbIdleFrames(target,idle++,waiting()),'idle'),2700+random()*1300+(animal==='mouse'?550:0));
  }
  function play(frames,activity){
    cancel();const token=epoch;let i=0;
    if(!frames.length){draw(wbStaticFrame(target));scheduleIdle();return;}
    const step=()=>{
      if(dead||token!==epoch||!active())return;
      draw(frames[i++],activity);
      const hold=activity==='transition'?WB_TRANSITION_FRAME_MS:frame===31?110:frame<7?220:85;
      if(i<frames.length)later(step,hold);
      else later(()=>{draw(wbStaticFrame(target));scheduleIdle();},hold);
    };
    later(step,activity==='transition'?16:0);
  }
  function pose(next){
    if(dead)return;
    target=WB_DRAWN_POSES.includes(next)?next:'';
    if(!ready)return;
    if(!active()){cancel();draw(wbStaticFrame(target));return;}
    play(wbTransitionFrames(frame,target),'transition');
  }
  function sync(){
    if(dead)return;
    if(!el.isConnected){destroy();return;}
    const on=active();
    if(on===wasActive)return;
    wasActive=on;cancel();
    if(ready){draw(wbStaticFrame(target));if(on)scheduleIdle();}
  }
  function destroy(){if(dead)return;dead=true;cancel();observer.disconnect();doc.removeEventListener('visibilitychange',sync);}
  const observer=new MutationObserver(sync);
  observer.observe(screen,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-motion']});
  doc.addEventListener('visibilitychange',sync);
  image.decode().then(()=>{if(dead||!el.isConnected)return;ready=true;pose(target);sync();},()=>{
    if(dead)return;
    el.style.backgroundImage=`url('icons/mascot-${animal}-body.webp')`;el.style.backgroundSize='contain';el.style.backgroundRepeat='no-repeat';el.style.backgroundPosition='center bottom';
  });
  sync();return {pose,destroy,get frame(){return frame;}};
}
