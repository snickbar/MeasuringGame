// Only the two missing reaction choices need more art. Existing banks stay intact.
export const EXTRA_MASCOT_REACTIONS={pig:{pose:28,bridge:[26,27],blink:29,rect:[80,110,90,57]},worlds:{pose:20,bridge:[18,19],blink:21,rect:[101,149,52,43]}};
export function extraMascotFrame(id,frame){const start=id==='pig'?26:id==='worlds'?18:-1,count=id==='worlds'?5:4;return start>=0&&frame>=start&&frame<start+count?{src:new URL(`../icons/mascot-poses/${id}-variants-v24.webp`,import.meta.url).href,frame:frame-start,count}:null;}
export function extraMascotIdle(id,frame){const r=EXTRA_MASCOT_REACTIONS[id];if(r?.pose===frame)return r;return id==='worlds'&&frame===17?{pose:17,blink:22,rect:[101,149,52,43]}:null;}
export function extraMascotTimeline(id,pose,age,still=false){
 const r=EXTRA_MASCOT_REACTIONS[id];if(!r||r.pose!==pose)return null;
 if(still)return pose;if(age<0)return id==='pig'?1:0;
 if(id==='worlds')return age<650?0:age<770?16:age<1400?17:age<1540?18:age<1680?19:20;
 return age<350?1:age<490?26:age<650?27:28;
}
let ready=new Map();
export function preloadExtraMascot(id){if(typeof Image==='undefined'||!EXTRA_MASCOT_REACTIONS[id])return;return ready.get(id)||(()=>{const im=new Image();im.src=extraMascotFrame(id,EXTRA_MASCOT_REACTIONS[id].pose).src;const p=im.decode().catch(()=>ready.delete(id));ready.set(id,p);return p;})();}
