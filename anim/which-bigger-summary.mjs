import {REACTION_ART} from './which-bigger-art/assets.mjs';
const MOUSE_MISS_ART = new URL('./which-bigger-art/mouse-miss-reactions.webp',import.meta.url).href;
let preloaded;
export function preloadWbReactionArt() {
  if(typeof Image==='undefined')return Promise.resolve();
  const sources = Object.keys(REACTION_ART).map(id => `anim/which-bigger-art/${id}.webp`);
  return preloaded ||= Promise.all([...sources,MOUSE_MISS_ART].map(src=>{
    const img=new Image();img.src=src;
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
// Trumpet: music notes puffed out of the raised trunk, each drifting up and away to the right (not up over the question cards).
const NOTE_SVG=['<svg viewBox="0 0 24 30"><path d="M9 4v16.5a5 4 0 1 1-3-3.7V2l13 3.2v4.3L9 7z"/></svg>','<svg viewBox="0 0 30 30"><path d="M9 6v15a5 4 0 1 1-3-3.7V3l19-3v18a5 4 0 1 1-3-3.7V4.4L9 6.6z"/></svg>'];
const NOTE_COLORS=['#e8505b','#3a8fd9','#8a5cc9','#2fa36b','#f2a01c'];
const notes=()=>Array.from({length:8},(_,i)=>{const r=(k)=>dropRand(i+50,k);
  return `<i class="wb-note" style="--dx:${(18+r(1)*58).toFixed(1)}px;--up:${(14+r(2)*30).toFixed(1)}px;--sway:${(4+r(3)*6).toFixed(1)}px;--tilt:${(-25+r(4)*50).toFixed(0)}deg;--size:${(16+r(5)*8).toFixed(1)}px;--note-delay:${(i*.14+r(6)*.06).toFixed(3)}s;color:${NOTE_COLORS[i%NOTE_COLORS.length]}"><b>${NOTE_SVG[i%3===1?1:0]}</b></i>`;}).join('');
// Bubbles: soap bubbles of different sizes blown from the trunk; they drift up and to the right, wobble, and pop.
const bubbles=()=>Array.from({length:12},(_,i)=>{const r=(k)=>dropRand(i+90,k);
  return `<i class="wb-bubble" style="--dx:${(16+r(1)*62).toFixed(1)}px;--up:${(10+r(2)*34).toFixed(1)}px;--wob:${(3+r(3)*4).toFixed(1)}px;--size:${(10+r(4)*12).toFixed(1)}px;--bubble-delay:${(i*.13+r(5)*.08).toFixed(3)}s"><b></b></i>`;}).join('');
// Storm cloud: a little rain cloud over the mouse's head, raining on him while he slumps.
const CLOUD_SVG='<svg viewBox="0 0 64 36"><path d="M16 33h34a11 11 0 0 0 1-22 14 14 0 0 0-26-4 10 10 0 0 0-14 7 10 10 0 0 0 5 19z" fill="#8d9bb0" stroke="#4f5b6e" stroke-width="2.5" stroke-linejoin="round"/><path d="M19 14a8 8 0 0 1 9-5" fill="none" stroke="#c9d3e0" stroke-width="2.5" stroke-linecap="round"/></svg>';
const rain=()=>Array.from({length:9},(_,i)=>{const r=(k)=>dropRand(i+140,k);
  return `<i class="wb-rain" style="left:${(14+i*8.5+r(1)*4).toFixed(1)}%;--rain-delay:${(r(2)*.9).toFixed(2)}s;--rain-len:${(26+r(3)*16).toFixed(0)}px"></i>`;}).join('');
// Steaming mad: little white steam clouds shoot out of both sides of his head and swell as they fade.
const PUFF_SVG='<svg viewBox="0 0 28 20"><path d="M7 18a5 5 0 0 1-1-9.9A6 6 0 0 1 17 5a5 5 0 0 1 6 5.2A4 4 0 0 1 22 18z" fill="#fff" stroke="#9aa5b1" stroke-width="1.8" stroke-linejoin="round"/></svg>';
const steam=()=>Array.from({length:4},(_,i)=>{const r=(k)=>dropRand(i+170,k),left=i%2===0;
  return `<i class="wb-steam ${left?'l':'r'}" style="--sx:${((left?-1:1)*(10+r(1)*14)).toFixed(1)}px;--sy:${(-12-r(2)*14).toFixed(1)}px;--s:${(.8+r(3)*.6).toFixed(2)};--steam-delay:${(Math.floor(i/2)*.32+r(4)*.08).toFixed(2)}s">${PUFF_SVG}</i>`;}).join('');
const anger=`<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 9Q9 9 9 3M15 3Q15 9 21 9M3 15Q9 15 9 21M15 21Q15 15 21 15"/></g></svg>`;

// Both eye states share one registered canvas. Only the eye region swaps;
// the body never jumps between independently rendered poses.
function elephantBody() {
  const {width,height,bounds:[x,y,w,h]}=REACTION_ART['elephant-open'];
  const style=`width:${width/w*100}%;height:${height/h*100}%;left:${-x/w*100}%;top:${-y/h*100}%`;
  return `<span class="wb-art-piece wb-elephant-body" style="aspect-ratio:${w}/${h}"><img src="anim/which-bigger-art/elephant-open.webp" alt="" draggable="false" style="${style}"><img class="wb-closed-eyes" src="anim/which-bigger-art/elephant-closed.webp" alt="" draggable="false" style="${style}"></span>`;
}

// Sample the animated trunk at each particle's release. Keep the particles in
// stage coordinates so they can drift freely after leaving the trunk.
export function alignWbElephantEmissions(mascot) {
  const tip=mascot?.querySelector('.wb-trunk-tip');
  if(!tip)return;
  const trunk=tip.parentElement,body=trunk.parentElement;
  const animations=[body.getAnimations()[0],trunk.getAnimations()[0]].filter(Boolean);
  if(!animations.length)return;
  const times=animations.map(animation=>animation.currentTime);
  const isNote=mascot.classList.contains('wb-reaction-toot');
  const phase=isNote ? .12 : .10;
  const stage=mascot.getBoundingClientRect(),scale=stage.width/mascot.offsetWidth;
  if(!scale)return;
  try {
    for(const particle of mascot.querySelectorAll(isNote?'.wb-note':'.wb-bubble')){
      const timing=particle.getAnimations()[0]?.effect.getTiming();
      if(!timing)continue;
      const release=timing.delay+timing.duration*phase;
      for(const animation of animations)animation.currentTime=release;
      const point=tip.getBoundingClientRect();
      particle.style.setProperty('--origin-x',`${(point.x-stage.x)/scale}px`);
      particle.style.setProperty('--origin-y',`${(point.y-stage.y)/scale}px`);
    }
  } finally {
    animations.forEach((animation,i)=>{animation.currentTime=times[i];});
  }
}

export function wbMascotsHtml(correct, variant) {
  const pose = (correct ? ["spray", "toot", "bubbles"] : ["stomp", "steam", "rain"]).includes(variant) ? variant : (correct ? "spray" : "stomp");
  const alternateMouse=pose==='rain'||pose==='steam';
  const mouseArt=alternateMouse
    ? `<span class="wb-art-piece wb-mouse-acting"><img src="${MOUSE_MISS_ART}" alt="" draggable="false"></span><i class="wb-sigh"></i>`
    : `${piece('mouse-body','wb-mouse-body')}<span class="wb-foot-rig">${piece('mouse-foot')}</span><span class="wb-stomp-impact"></span>`;
  const animal=correct
    ? `<div class="wb-summary-elephant"><span class="wb-tail-rig">${piece('elephant-tail')}</span>${elephantBody()}<span class="wb-trunk-rig">${piece('elephant-trunk')}${pose==='spray'?`<span class="wb-water-source">${drops()}</span>`:'<i class="wb-trunk-tip"></i>'}</span></div>`
    : `<div class="wb-summary-mouse">${mouseArt}<span class="wb-angry-sign one">${anger}</span><span class="wb-angry-sign two">${anger}</span>${pose==='rain'?`<span class="wb-cloud">${CLOUD_SVG}${rain()}</span>`:''}${pose==='steam'?`<span class="wb-steam-src">${steam()}</span>`:''}</div>`;
  const loose=correct&&pose==='toot'?`<span class="wb-note-source">${notes()}</span>`:correct&&pose==='bubbles'?`<span class="wb-bubble-source">${bubbles()}</span>`:'';
  return `<div class="wb-result-mascot ${correct?'celebrate':'upset'} wb-reaction-${pose}" aria-hidden="true">${animal}${loose}</div>`;
}
