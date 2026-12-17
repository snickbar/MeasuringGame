import {decorateKingdomDragon} from './home-kingdom.mjs';
import {addBackyardEyes} from './home-backyard.mjs';
import {decorateReefShells} from './home-reef.mjs';
import {decorateKitchenFridge} from './home-kitchen.mjs';
import {decorateToyCubes} from './home-cubes.mjs';
import {decorateBeachOysters,oysterOpening} from './home-beach-oysters.mjs';
import {decorateGardenLadybug} from './home-garden-ladybug.mjs';
import { HOME_LAYER_PLACEMENTS, assembleHomeProp, artCell } from './home-layer-art.mjs';
import { HOME_LAYER_SHEETS } from './home-layer-sheets.mjs';
import { decorateNewHomeProp, decorateNewHomeHero } from './home-new-scenes.mjs';
import { decorateLighthouseTreasure } from './home-lighthouse.mjs';
// Hand-authored motion sits beside the generated artwork recipes: rebuilding the
// WebP rigs must not overwrite timing, attachment points or tap behaviour.
export const HOME_MOTION = {
  ants:       { hero: "balance", prop: null,       taps: ["ant-wave", "melon-push"] },
  sunflower:  { hero: "balance", prop: "stem",     taps: ["ladybug-flutter", "flower-nod"] },
  games:      { hero: null,      prop: null,       taps: ["oyster-open", "board-rock"] },
  house:      { hero: null,      prop: null,       taps: ["can-fizz", "fridge-glint"] },
  snacks:     { hero: "balance", prop: null,       taps: ["berry-leaves", "cherry-bounce"] },
  town:       { hero: null,      prop: null,       taps: ["mail-open", "lamp-glow"] },
  corgi:      { hero: "breathSoft",prop: null,      taps: ["dog-perk", "kibble-tumble"] },
  wheels:     { hero: null,      prop: null,       taps: ["engine-start", "cone-balance"] },
  lighthouse: { hero: null,      prop: null,       taps: ["light-sweep", "treasure-open"] },
  underwater: { hero: "float",   prop: "current",  taps: ["turtle-paddle", "shell-rock"] },
  "toy-box":  { hero: null,      prop: null,       taps: ["robot-wave", "cube-turn"] },
  penguin:    { hero: "breathSoft",prop: null,      taps: ["penguin-wave", "ice-shimmer"] },
  cactus:     { hero: null,      prop: null,       taps: ["hat-tip", "cactus-bloom"] },
  giraffe:    { hero: "breathSoft",prop: null,      taps: ["giraffe-ears", "duck-flutter"] },
  dragon:     { hero: null,prop: null,    taps: ["dragon-wake", "coin-shimmer"] },
  space:      { hero: "orbit",   prop: "rocketFloat",taps: ["space-wave", "rocket-pulse"] },
  'make-believe': { hero:null,prop:null,taps:['unicorn-greet','spellbook-open'] },
  'holiday-mix': { hero:null,prop:null,taps:['snowman-greet','gift-surprise'] },
};
export const HOME_EXTRA_ART = Object.fromEntries(Object.entries(HOME_MOTION).map(([scene]) => {
  const p=HOME_LAYER_PLACEMENTS[scene], files=p?[HOME_LAYER_SHEETS[p.id].file]:[];
  if(scene==='sunflower')files.push(...['shed','watering-can','planter'].map(name=>`stories/garden-${name}-v1.webp`),'stories/garden-lady-body-v3.webp',...['far','near'].map(side=>`stories/garden-lady-cover-${side}-v4.webp`),...['open','blink','wink','support'].map(name=>`stories/garden-lady-${name}-v2.webp`));
  if(scene==='ants')files.push('stories/helper-ants.webp');
  if(scene==='lighthouse')files.push('stories/lighthouse-chests-v3.webp','stories/lighthouse-chest-body-v4.webp',...Array.from({length:16},(_,i)=>`stories/lighthouse-lid-v4-${i}.webp`),'../../icons/coin.webp');
  if(scene==='town')files.push('stories/mail-van.webp');
  if(scene==='toy-box')files.push('stories/toy-cubes-short-v2.webp','refined/robot-arm-parts.webp','../../items/beach-ball.webp');
  if(scene==='corgi')files.push('refined/kibble.webp','stories/park-dog-run.webp','../../items/frisbee.webp');
  if(scene==='house')files.push('refined/mouse-cheese-walk.webp','fridge-clean-v2.webp','fridge-magnets-v2.webp');
  if(scene==='house')files.push('idle/kitchen-clean.webp','idle/kitchen-utensils.webp','stories/kitchen-freezer-interior-v2.webp','stories/kitchen-lower-interior-v1.webp',...Array.from({length:3},(_,i)=>`stories/kitchen-foam-v1-${i}.webp`));
  if(scene==='wheels')files.push('stories/rider.webp','stories/launch-props.webp');
  if(scene==='toy-box')files.push('stories/jack.webp','stories/jack-lid-open-v2.webp');
  if(scene==='toy-box')files.push('stories/playroom-shelf.webp');
  if(scene==='giraffe')files.push('stories/safari-acacias-v2.webp');
  if(scene==='underwater')files.push('../../items/clownfish.webp','../../items/tropical-fish.webp',...['hermit-shell','hermit-shell-front','hermit-crab','hermit-aperture'].map(n=>'stories/'+n+'-v1.webp'));
  if(scene==='snacks')files.push('stories/picnic-open-basket-v3.webp','../../items/daisy.webp','../../items/tulip.webp');
  if(scene==='penguin')files.push('stories/polar-bear-walk-v2.webp','stories/arctic-complete-cube-v1.webp');
  if(scene==='space')files.push('plate-space-v3.webp','stories/space-ringed-planet-v3.webp','stories/space-fitted-jetpack-v4.webp','top/space-fx0-0.webp');
  if(scene==='make-believe')files.push('stories/rabbit.webp','critter-snacks-a.webp','../../items/daisy.webp');
  if(scene==='games')files.push('../../items/dolphin.webp','../../items/cruise-ship.webp','stories/beach-oyster-closed-v1.webp',...Array.from({length:8},(_,i)=>`stories/beach-oyster-drawn-v5-${i}.webp`));
  if(scene==='dragon')files.push('flying-dragon-parts-v2.webp',...Array.from({length:8},(_,i)=>`stories/kingdom-dragon-v1-${i}.webp`));
  if(scene==='make-believe')files.push('unicorn-tail-v3.webp','books-make-believe.webp','spellbook-textures-v2.webp','fairy-parts-v2.webp');
  if(scene==='holiday-mix')files.push('snowman-parts-v2.webp','gifts-holiday-mix.webp','gift-lid-v2.webp','gift-turkey-v2.webp','holiday-rainbow-v2.webp','stories/holiday-autumn-tree-v1.webp','stories/holiday-tree-snowbank-v1.webp');
  return [scene,files];
}));

// Convert a point on a prop's original canvas to reference-picture coordinates.
// Keeping effects in their owner's coordinate system prevents floating flowers,
// bubbles on foreheads and sparkles accidentally attached to a character.
export function propEffect(effect, spec, { x, y, w, h }) {
  const scale = spec.w / 100 * 704 / spec.sw;
  return { ...effect, ref: true, on: "hero2", x: spec.x / 100 * 704 + x * scale,
    y: spec.y / 100 * 1520 + y * scale, w: w * scale, h: h * scale };
}

export function homeRigMotion(scene, rig, art) {
  if (!rig) return null;
  const result = { ...rig, parts: rig.parts.map(p => ({ ...p })), patches: rig.patches.map(p => ({ ...p })), fx: (rig.fx || []).map(p => ({ ...p })) };
  if (scene === "ants") result.patches = []; // The original two-eye patch also redraws the painted wink.
  if (scene === "sunflower" || scene === "games") result.parts = []; // The same two complete covers now open from the resting back.
  if (scene === "house") result.fx = []; // Fizz belongs to the drinking-hole joint, not an offset splash sprite.
  if (scene === "wheels") result.fx = result.fx.map((f, i) => i === 0
    ? { ...f, anim: "engine", dur: 12, frameDur: .42 }
    : { ...f, anim: i === 1 ? "exhaustLeft" : "exhaustRight", dur: 12, frameDur: 1.15, delay: 0,
      x: i === 1 ? 235 : 255, y: 1570, w: 350, h: 270 });
  if (scene === "wheels") result.fx.push({ ...result.fx[1], delay: .6 }, { ...result.fx[2], delay: 1.1 });
  if (scene === "lighthouse") result.fx = result.fx.slice(2).map(f => ({ ...f, anim: 'lantern', dur: 6 }));
  if (scene === "underwater") result.fx = result.fx.map((f, i) => ({ ...f, x: 700, y: 590, anim: "mouthBubbles", dur: 8.4, delay: i * 3.2 }));
  if (scene === "penguin") result.fx = result.fx.map((f, i) => propEffect({ ...f, dur: 8.2 + i * 1.7 }, art.hero2,
    [{ x: 333, y: 397, w: 64, h: 65 }, { x: 477, y: 720, w: 57, h: 63 }, { x: 348, y: 1260, w: 58, h: 60 }][i]));
  if (scene === "cactus") result.fx = result.fx.map(f => propEffect({ ...f, anim: "bloom", dur: 11, delay: 0 }, art.hero2,
    { x: 349, y: 17, w: 170, h: 143 }));
  // The old glint frames contain another miniature coin. The solid cylinder
  // now supplies its own faces and edge instead of drawing a coin on a coin.
  if (scene === "dragon") {result.parts=[];result.patches=[];result.fx=[];} // Complete registered drawings own the head and stretch.
  if (scene === "giraffe") result.fx = []; // The isolated duck contains its own wing.
  if (scene === "space") result.fx = result.fx.map(f => ({ ...f, on: "hero2" }));
  return result;
}

const polygon = points => points.map(([x, y]) => `${x}% ${y}%`).join(", ");
function sheen(parent, img, cls = "") {
  const shine = document.createElement("div"); shine.className = "hs-sheen " + cls;
  shine.style.setProperty("--sprite", `url("${img.src}")`); parent.appendChild(shine);
}

export function decorateHomeProps(scene, { hop, img, spec, extras }) {
  if(scene==='underwater')return decorateReefShells({hop,img,spec,extras});
  if(scene==='toy-box')return decorateToyCubes({hop,img,spec,extras});
  if(scene==='lighthouse')return decorateLighthouseTreasure({hop,img,spec,extras});
  const added=decorateNewHomeProp(scene,{hop,img,extras});if(added)return added;
  if(scene==='house')return decorateKitchenFridge({hop,img,spec,extras});
  const layers=assembleHomeProp(scene,{hop,img,spec,extras},HOME_LAYER_SHEETS);
  if(layers){
    if(scene==='snacks'){const drip=document.createElement('i');drip.className='hs-ice-drip';hop.appendChild(drip);}
    return layers;
  }
  if (scene === "town") {
    const halo = document.createElement("i"); halo.className = "hs-lamp-halo"; hop.insertBefore(halo, img);
    for(const points of [ [[35.3,15.3],[54.3,14.8],[52.2,27.3],[40.7,27.2]], [[56.5,15.3],[64.7,16.1],[59.7,27.5],[54.9,27.1]] ]){
      const pane=document.createElement('i');pane.className='hs-lamp-pane';pane.style.clipPath=`polygon(${polygon(points)})`;hop.appendChild(pane);
    }
  }
  if (["games", "house", "space"].includes(scene)) sheen(hop, img);
  if (scene === "space") {
    img.style.clipPath = "polygon(evenodd, 0 0,100% 0,100% 100%,0 100%,0 0,39% 84%,62% 84%,62% 100%,39% 100%,39% 84%,0 0)";
    hop.querySelector(".hs-sheen").style.clipPath = img.style.clipPath;
  }
  return {};
}

export function decorateHomePart(scene, img, q, extras) {
  if(scene==='house'&&q.anim==='tabJiggle'){
    const tab=document.createElement('div');tab.className=img.className+' hs-can-tab';tab.style.cssText=img.style.cssText;
    img.className='hs-can-tab-picture';img.removeAttribute('style');tab.appendChild(img);
    const mouth=document.createElement('div');mouth.className='hs-can-mouth';mouth.style.cssText='left:35%;top:36%';tab.appendChild(mouth);
    const foam=document.createElement('div');foam.className='hs-can-foam';mouth.appendChild(foam);
    for(let i=0;i<3;i++){const pose=extras.get(`stories/kitchen-foam-v1-${i}.webp`).cloneNode();pose.alt='';pose.className='hs-soda-foam-pose hs-soda-foam-'+i;foam.appendChild(pose);}
    for(let i=0;i<12;i++){
      const bubble=document.createElement('i');bubble.className='hs-soda-bubble';bubble.style.setProperty('--bi',i);bubble.style.setProperty('--bubble-dx',((i%7-3)*140)+'%');bubble.style.setProperty('--bubble-rise',-(850+i%4*180)+'%');mouth.appendChild(bubble);
    }
    return tab;
  }

  if (scene === "toy-box" && q.anim === "armIdle") {
    const arm = document.createElement("div"); arm.className = img.className; arm.style.cssText = img.style.cssText;
    // Complete generated parts, aligned by the centres of their round sockets.
    // Never slice through the assembled arm: those cuts expose triangular gaps.
    const sheet=extras.get('refined/robot-arm-parts.webp'),spec={sw:q.w,sh:q.h};
    const shoulder=[q.w*.35,q.h*.08],elbow=[q.w*.7,q.h*.47];
    const dx=elbow[0]-shoulder[0],dy=elbow[1]-shoulder[1],scale=Math.hypot(dx,dy)/(607-118);
    const upper=artCell(sheet,[272,64,415,646],[shoulder[0]-215*scale,shoulder[1]-54*scale,415*scale,646*scale],spec,'hs-arm-upper');
    upper.style.transformOrigin=`${215/415*100}% ${54/646*100}%`;upper.style.transform=`rotate(${Math.atan2(dy,dx)*180/Math.PI-90}deg)`;
    const forearm=document.createElement('div');forearm.className='hs-forearm';
    const closed=artCell(sheet,[875,64,309,650],[elbow[0]-143*.55,elbow[1]-96*.55,309*.55,650*.55],spec,'hs-arm-closed');
    const open=artCell(sheet,[1392,64,405,674],[elbow[0]-147*.55,elbow[1]-96*.55,405*.55,674*.55],spec,'hs-arm-open');
    forearm.append(closed,open);arm.append(upper,forearm);return arm;
  }

  return img;
}

export function decorateHomeHero(scene, { hop, img, base, W, H, extras }) {
  if(scene==='ants')addBackyardEyes(hop,W,H);
  if(scene==='dragon')return decorateKingdomDragon({hop,img,W,H,extras});
  if(scene==='games')return decorateBeachOysters({hop,img,W,H,extras});
  if(scene==='sunflower')return decorateGardenLadybug({hop,img,base,W,H,extras});
  const added=decorateNewHomeHero(scene,{hop,img,extras});if(added)return added;
  if (scene === "town") {
    const seam = (242 - base.y) / base.h * 100;
    const closed = img.cloneNode(); closed.classList.add("hs-mail-closed"); closed.style.clipPath = `inset(0 0 ${100-seam}% 0)`;
    img.style.clipPath = `inset(${seam}% 0 0 0)`; hop.appendChild(closed);
  }
  if (scene === "toy-box") {
    const head = document.createElement("div"); head.className = "hs-detail hs-robot-head"; head.style.transformOrigin = "50% 38%";
    const seam = (714 - base.y) / base.h * 100, face = img.cloneNode(); face.className = "hs-part";
    face.style.clipPath = `inset(0 0 ${100-seam}% 0)`; head.appendChild(face);
    img.style.clipPath = `inset(${seam}% 0 0 0)`; hop.appendChild(head); return { head };
  }
  if (scene === "space") {
    const visor = document.createElement("div"); visor.className = "hs-visor-glint";
    visor.style.cssText = `left:${318/W*100}%;top:${72/H*100}%;width:${227/W*100}%;height:${198/H*100}%`;
    hop.appendChild(visor);
  }
  return {};
}

export function installHomeInteractions(root, home, scene, sound, stopSound = () => {}, customReact = () => false) {
  const feedback=new Map();
  const refresh=()=>{const tokens=[...feedback.keys()].map(role=>HOME_MOTION[scene].taps[role]);if(tokens.length)root.dataset.reaction=tokens.join(' ');else delete root.dataset.reaction;};
  const reset = () => { for(const timer of feedback.values())clearTimeout(timer);feedback.clear();refresh(); };
  function react(role) {
    if (![0,1].includes(role)||feedback.has(role)||document.hidden || !root.isConnected || !home.classList.contains("active")) return;
    if(customReact(role)){return;}
    const signature=el=>{const s=getComputedStyle(el);return [s.animationName,s.animationDuration,s.animationIterationCount].join('|');};
    const previous=new Map([...root.querySelectorAll('*')].map(el=>[el,signature(el)]));
    feedback.set(role,null);void root.offsetWidth;refresh();
    // A tap shortens an idle gesture to one cycle. Explicitly seek that cycle
    // to its start; changing CSS duration alone would keep the old idle time.
    const gestures = [...root.querySelectorAll("*")].filter(el => {
      const style = getComputedStyle(el);
      return previous.get(el)!==signature(el)&&style.animationName !== "none" && style.animationIterationCount.split(",").some(n => n.trim() === "1");
    }).map(el => [el, el.style.cssText]);
    // A finished CSS animation is omitted by getAnimations(). Removing its
    // animation-name for one style calculation also restarts that late case.
    for (const [el] of gestures) el.style.setProperty("animation-name", "none", "important");
    void root.offsetWidth;
    for (const [el, inline] of gestures) el.style.cssText = inline;
    sound(scene, role);
    // Unlock this object after its own last delayed animation ends. Other objects keep playing.
    const end=Math.max(scene==='games'&&role===0?oysterOpening('tap').duration:300,...gestures.flatMap(([el])=>el.getAnimations().map(a=>a.effect.getComputedTiming().endTime).filter(Number.isFinite)));
    feedback.set(role,setTimeout(()=>{feedback.delete(role);refresh();},end+40));
  }
  const sync = () => { const active = !document.hidden && home.classList.contains("active"); root.classList.toggle("hs-paused", !active); if (!active) { reset(); stopSound(); } };
  const observer = new MutationObserver(sync); observer.observe(home, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", sync);
  const cleanup = () => { reset(); stopSound(); observer.disconnect(); document.removeEventListener("visibilitychange", sync); };
  sync();
  return { react, cleanup };
}
