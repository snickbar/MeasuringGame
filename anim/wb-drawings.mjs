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
