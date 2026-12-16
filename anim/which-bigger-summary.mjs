import {REACTION_ART} from './which-bigger-art/assets.mjs';
let preloaded;
export function preloadWbReactionArt() {
  if(typeof Image==='undefined')return Promise.resolve();
  return preloaded ||= Promise.all(Object.keys(REACTION_ART).map(id=>{
    const img=new Image();img.src=`anim/which-bigger-art/${id}.webp`;
    return img.decode().catch(()=>{});
  }));
}

// Each generated piece keeps its full original alpha canvas. This window only
// aligns the artwork's transparent margins; no neighboring animal is cropped.
function piece(id, cls='') {
  const {width,height,bounds:[x,y,w,h]}=REACTION_ART[id];
  return `<span class="wb-art-piece ${cls}" style="aspect-ratio:${w}/${h}"><img src="anim/which-bigger-art/${id}.webp" alt="" draggable="false" style="width:${width/w*100}%;height:${height/h*100}%;left:${-x/w*100}%;top:${-y/h*100}%"></span>`;
}
// A spray of separate droplets: each leaves the trunk at its own moment, size, speed and arc, so they spread out instead of
// moving as one. A few are fine mist that drift and fade early; most arc up and fall, some only a little, some a long way down.
// Each drop is two layers: the outer one carries it sideways at a steady speed, the inner one rises and falls (a real arc).
const dropRand=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
const drops=()=>Array.from({length:44},(_,i)=>{
  const r=(k)=>dropRand(i,k), mist=i%7===3, speed=['fast','mid','slow'][Math.floor(r(1)*3)];
  const dx=(-30+r(2)*105)*(mist?.5:1), up=(mist?6:14)+r(3)*(mist?10:34), far=r(4)<.5;
  const fall=mist?8+r(5)*16:far?85+r(5)*75:20+r(5)*40, size=mist?1.6+r(6)*1.4:2.6+r(6)*4.2;
  return `<i class="wb-water-drop ${speed}${mist?' mist':''}" style="--dx:${dx.toFixed(1)}px;--up:${up.toFixed(1)}px;--fall:${fall.toFixed(1)}px;--drop-size:${size.toFixed(1)}px;--drop-tilt:${(-40+r(7)*80).toFixed(0)}deg;--drop-delay:${(r(8)*.55).toFixed(3)}s"><b></b></i>`;
}).join('');
const anger=`<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 9Q9 9 9 3M15 3Q15 9 21 9M3 15Q9 15 9 21M15 21Q15 15 21 15"/></g></svg>`;

// Both eye states share one registered canvas. Only the eye region swaps;
// the body never jumps between independently rendered poses.
function elephantBody() {
  const {width,height,bounds:[x,y,w,h]}=REACTION_ART['elephant-open'];
  const style=`width:${width/w*100}%;height:${height/h*100}%;left:${-x/w*100}%;top:${-y/h*100}%`;
  return `<span class="wb-art-piece wb-elephant-body" style="aspect-ratio:${w}/${h}"><img src="anim/which-bigger-art/elephant-open.webp" alt="" draggable="false" style="${style}"><img class="wb-closed-eyes" src="anim/which-bigger-art/elephant-closed.webp" alt="" draggable="false" style="${style}"></span>`;
}
export function wbMascotsHtml(correct, variant) {
  const pose = (correct ? ["spray", "bow", "bounce"] : ["stomp", "shake", "hop"]).includes(variant) ? variant : (correct ? "spray" : "stomp");
  const animal=correct
    ? `<div class="wb-summary-elephant"><span class="wb-tail-rig">${piece('elephant-tail')}</span>${elephantBody()}<span class="wb-trunk-rig">${piece('elephant-trunk')}<span class="wb-water-source">${drops()}</span></span></div>`
    : `<div class="wb-summary-mouse">${piece('mouse-body','wb-mouse-body')}<span class="wb-foot-rig">${piece('mouse-foot')}</span><span class="wb-stomp-impact"></span><span class="wb-angry-sign one">${anger}</span><span class="wb-angry-sign two">${anger}</span></div>`;
  return `<div class="wb-result-mascot ${correct?'celebrate':'upset'} wb-reaction-${pose}" aria-hidden="true">${animal}</div>`;
}
