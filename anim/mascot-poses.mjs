// Hand-drawn poses from the approved mascot expansion. No wallet/gameplay writes.
import {refinedMascotFrame} from './refined-mascot-timing.mjs';
import {ANT_DRAWN_FIRST, ANT_DRAWN_COUNT, ANT_REACTION_FIRST, ANT_REACTION_COUNT, antBeat, antFrame, antReturn, familiarActionFrame, familiarReturn, timelineFrame} from './mascot-action-timing.mjs';
import {ANT_BLINK, ANT_FLUTTER, ANT_VICTORY_FLUTTER, createAntIdleArt} from './ant-flag-idle.mjs';
import {mascotBreathStyle} from './mascot-natural-timing.mjs';
import {refinedBaseCount,refinedEyeFrame,preloadRefinedEyes} from './refined-mascot-art.mjs';
import {createFamiliarIdle,hasFamiliarIdle} from './familiar-pose-idle.mjs';
import {createPigRig,preloadPigRig} from './pig-rig.mjs';
import {bluffExtraFrame} from './bluff-reactions.mjs';
import {extraMascotFrame,extraMascotTimeline,preloadExtraMascot} from './extra-mascot-reactions.mjs';
import {monthlyExtraFrame,monthlySettledAt} from './monthly-reactions.mjs';
import {REMAINING_MASCOTS,REMAINING_FRAME_COUNT,remainingMascotFrame,remainingReturn,highLowSettledAt,remainingSettledAt} from './remaining-mascot-timing.mjs';
export const MASCOT_POSES = {
  bluffrefined:{count:30,idle:[0],win:[1],soso:[2],lose:[3]}, // original bank, eyes and optional v22 gestures
  monthlyrefined:{count:49,idle:[0],pleased:[3],deflated:[6],puzzled:[7],cheer:[8],win:[8],soso:[7],lose:[6]},
  ant: {count:7,idle:[0],win:[1,2],soso:[3,4],lose:[5,6]},
  cats:{count:12,idle:[0,1,2],win:[3,4,5],soso:[6,7,8],lose:[9,10,11]},
  dogs:{count:12,idle:[0,1,2],win:[3,4,5],soso:[6,7,8],lose:[9,10,11]},
  rooster:{count:11,idle:[0,1,2],win:[3,4],soso:[5,6,7],lose:[8,9,10]},
  squirrel:{count:11,idle:[0,1,2],win:[3,4,5],soso:[6,7],lose:[8,9,10]},
  raccoon:{count:12,idle:[0,1,2],win:[3,4,5],soso:[6,7,8],lose:[9,10,11]},
  survival:{count:13,idle:[0,1,2,3,4],win:[5,6,7],soso:[8,9],lose:[10,11,12]},
  bigger:{count:8,idle:[0,1],win:[2,3,4],soso:[0,1],lose:[5,6,7]},
  worlds:{count:6,idle:[0,1],win:[2,3],soso:[4,1],lose:[5,20]},
  teamworlds:{count:7,idle:[0],win:[1,2],soso:[3,4],lose:[5,6]},
  hlbird:{count:7,idle:[0],win:[1,2],soso:[3,4],lose:[5,6]},
  hlshark:{count:7,idle:[0],win:[1,2],soso:[3,4],lose:[5,6]},
  pig:{count:6,idle:[1,2],win:[0,3],soso:[1,2],lose:[5,28]}, // drawing 4 (upside-down slip) is not used
};
// Legacy banks have two drawn connecting frames per target; the registered
// v4/v5 banks have explicit frame counts and four connecting drawings.
// Older Survival/Which Is Bigger rigs are intentionally outside this atlas.
const MOTION_MASCOTS = new Set(['ant','cats','dogs','rooster','squirrel','raccoon','worlds','teamworlds','pig','hlbird','hlshark']);
const stripCount = id => refinedBaseCount(id)??(REMAINING_MASCOTS.has(id)?REMAINING_FRAME_COUNT:id==='ant'?32:id==='pig'?26:MASCOT_POSES[id].count * (MOTION_MASCOTS.has(id) ? 3 : 1));
const asset = id => new URL(`../icons/mascot-poses/${id}${REMAINING_MASCOTS.has(id)?'-motion-v5':['ant','pig'].includes(id)?'-motion-v4':MOTION_MASCOTS.has(id)?'-motion':''}.webp`, import.meta.url).href;
const antSteps = ['one','two'].map(step=>new URL(`./mode-mascots/classic-ant-step-${step}.webp`,import.meta.url).href);
const antDrawn = new URL('./mode-mascots/classic-ant-drawn-cheer.webp',import.meta.url).href;
const antReactions = new URL('./mode-mascots/classic-ant-drawn-reactions.webp',import.meta.url).href;
function spriteFrame(id,frame){if(id==='ant'&&antSteps[frame-32])return {src:antSteps[frame-32],frame:0,count:1};if(id==='ant'){if(frame>=ANT_REACTION_FIRST&&frame<ANT_REACTION_FIRST+ANT_REACTION_COUNT)return {src:antReactions,frame:frame-ANT_REACTION_FIRST,count:ANT_REACTION_COUNT};if(frame===ANT_VICTORY_FLUTTER)frame=40;if(frame>=ANT_DRAWN_FIRST&&frame<ANT_DRAWN_FIRST+ANT_DRAWN_COUNT)return {src:antDrawn,frame:frame-ANT_DRAWN_FIRST,count:ANT_DRAWN_COUNT};if(frame===ANT_BLINK||frame===ANT_FLUTTER)frame=0;}const added=extraMascotFrame(id,frame);if(added)return added;const extra=id==='bluffrefined'?bluffExtraFrame(frame):id==='monthlyrefined'?monthlyExtraFrame(frame):null;if(extra)return extra;const eye=refinedEyeFrame(id,frame);return eye?.src?eye:{src:asset(id),frame:eye?.fallback??frame,count:stripCount(id)};}
function paintSprite(el,id,frame){const art=spriteFrame(id,frame);el.style.backgroundImage=el.dataset.familiarIdle==='true'?'none':`url("${art.src}")`;el.style.backgroundSize=`${art.count*100}% 100%`;el.style.backgroundPosition=`${art.count>1?art.frame/(art.count-1)*100:0}% 0`;el.dataset.pose=String(frame);}
let podiumArtReady;
export function preloadPodiumMascots(){
  if(typeof Image==='undefined')return Promise.resolve();
  return podiumArtReady ||= Promise.all([
    ...['ant','cats','dogs','bluffrefined','monthlyrefined'].map(asset),
    ...antSteps,
    antDrawn,
    antReactions,
  ].map(src=>{const image=new Image();image.src=src;return image.decode().catch(()=>{});}));
}
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reactionChoices=new Map(),lastChoices=new Map(),reactionBags=new Map();
export function pickMascotReaction(id,mood,key='',random=Math.random){
  const spec=MASCOT_POSES[id];if(!spec)throw Error('Unknown mascot '+id);
  const signature=id+':'+mood+':'+key;
  if(reactionChoices.has(signature))return reactionChoices.get(signature);
  const pool=mood==='idle'&&MOTION_MASCOTS.has(id)&&spec.idle.length>1?spec.idle.slice(1):spec[mood]||spec.idle,bagKey=id+':'+mood,last=lastChoices.get(bagKey);
  let bag=reactionBags.get(bagKey);if(!bag?.length){bag=[...new Set(pool)];reactionBags.set(bagKey,bag);}
  const fresh=bag.filter(pose=>pose!==last),options=fresh.length?fresh:bag;
  const choice=options[Math.min(options.length-1,Math.floor(random()*options.length))];bag.splice(bag.indexOf(choice),1);
  reactionChoices.set(signature,choice);lastChoices.set(id+':'+mood,choice);
  if(reactionChoices.size>1000)reactionChoices.delete(reactionChoices.keys().next().value);
  return choice;
}
export const mascotMood = accuracy => accuracy>=60?'win':accuracy>=40?'soso':'lose';
export function mascotFrame(id,mood,age,key='',still=false,variant='') {
  const spec=MASCOT_POSES[id];if(!spec)throw Error('Unknown mascot '+id);
  const refined=refinedMascotFrame(id,mood,age,key,still,variant);
  if(refined!==null)return refined;
  const selected=pickMascotReaction(id,mood,key);
  const extra=extraMascotTimeline(id,selected,age,still);if(extra!==null)return extra;
  if(id==='ant')return antFrame(selected,mood,age,still,key,variant);
  const remaining=remainingMascotFrame(id,selected,mood,age,still,key);
  if(remaining!==null)return remaining;
  // The fox's balloon never deflates and refills: a lost round shows his worried face with the balloon still full (frame 16, then a half sag, frame 17, that stays).
  const sad=id==='worlds'&&selected===5?17:null;
  if(still)return id==='pig'&&selected===3?25:mood==='idle'?spec.idle[0]:sad??selected;
  const familiar=familiarActionFrame(id,spec,selected,mood,age,key);
  if(familiar!==null)return familiar;
  if(MOTION_MASCOTS.has(id)) {
    if(age<0)return spec.idle[0];
    const rest=spec.idle[0],a=spec.count+selected*2,b=a+1;
    if(sad!==null)return age<650?rest:age<770?16:sad; // worried, then the balloon sags halfway and stays there
    // The squirrel throws his nut once; after that his hands stay empty (no nut popping back in) until the next answer.
    // He leaves through his two empty-handed "so-so" in-between drawings (frames 24, 23) instead of cutting to the tail hug, so the nut never pops back.
    if(id==='squirrel'&&(selected===3||selected===5)&&age>=2190)return age<2310?spec.count+6*2+1:age<2430?spec.count+6*2:spec.idle[2];
    // One selected gesture per answer, with a quiet beat between repetitions.
    // The return path uses the same drawings in reverse, avoiding a snap to rest.
    const beat=age%3600;
    if(beat<650)return rest;
    if(beat<770)return a;
    if(beat<890)return b;
    if(beat<2190)return selected;
    if(beat<2310)return b;
    if(beat<2430)return a;
    return rest;
  }
  const beat=Math.max(0,age)%4200;
  if(mood==='idle')return beat<2300?spec.idle[0]:beat<3300?selected:spec.idle[0];
  // Repeat this answer's chosen gesture; another answer gets a fresh random choice.
  return beat<450?spec.idle[0]:beat<2900?selected:beat<3300?spec.idle[0]:selected;
}
export function configureMascot(el,id,mood='idle',{key='',delay=0,still=false,variant=''}={}) {
  const spec=MASCOT_POSES[id];if(!spec)throw Error('Unknown mascot '+id);
  const same=el.dataset.mascotId===id;
  el.classList.add('mp-sprite');el.dataset.mascotId=id;el.dataset.mascotMood=mood;el.dataset.mascotKey=key;
  el.dataset.mascotVariant=variant;
  el.dataset.mascotDelay=String(delay);el.dataset.mascotStill=String(still);
  el.style.backgroundImage=`url("${asset(id)}")`;
  el.style.backgroundSize=`${stripCount(id)*100}% 100%`;
  for(const setting of mascotBreathStyle(id,key).split(';').filter(Boolean)){const [name,value]=setting.split(':');el.style.setProperty(name,value);}
  paintSprite(el,id,id==='pig'?(mood==='win'?0:mood==='lose'?5:1):!same||still?mascotFrame(id,mood,0,key,still,variant):Number(el.dataset.pose)||0);
}
export function mascotMarkup(id,mood='idle',{key='',delay=0,still=false,cls='',variant=''}={}) {
  const spec=MASCOT_POSES[id];if(!spec)throw Error('Unknown mascot '+id);
  if(mood==='lose')void preloadExtraMascot(id);
  const frame=id==='pig'?(mood==='win'?0:mood==='lose'?5:1):mascotFrame(id,mood,0,key,still,variant);
  const art=spriteFrame(id,frame);
  return `<span class="mp-sprite ${esc(cls)}" data-mascot-id="${id}" data-mascot-mood="${esc(mood)}" data-mascot-key="${esc(key)}" data-mascot-variant="${esc(variant)}" data-mascot-delay="${delay}" data-mascot-still="${still}" data-pose="${frame}" aria-hidden="true" style="${mascotBreathStyle(id,key)}background-image:url('${art.src}');background-size:${art.count*100}% 100%;background-position:${art.count>1?art.frame/(art.count-1)*100:0}% 0"></span>`;
}
export function installMascotPoses({root=document,reducedMotion=()=>false,paused=()=>false}={}) {
  void preloadPodiumMascots();void preloadPigRig().catch(()=>{});
  const doc=root.ownerDocument||root,states=new Map(),starts=new Map();let timer=0;
  void preloadRefinedEyes().then(()=>{for(const state of states.values())if(refinedBaseCount(state.id))state.frame=-1;});
  const scan=()=>{let changed=false;
    const live=new Set(root.querySelectorAll('[data-mascot-id]'));
    for(const el of states.keys())if(!live.has(el)){states.get(el).idle?.destroy();states.get(el).pig?.destroy();states.delete(el);changed=true;}
    for(const el of live){const signature=[el.dataset.mascotId,el.dataset.mascotMood,el.dataset.mascotKey,el.dataset.mascotVariant||''].join(':');if(states.get(el)?.signature===signature)continue;
      if(!starts.has(signature)||el.dataset.mascotId==='ant'&&el.dataset.mascotVariant==='podium'){starts.set(signature,performance.now()+(el.dataset.mascotId==='bluffrefined'?Number(el.dataset.mascotDelay||0):0));if(starts.size>300)starts.delete(starts.keys().next().value);}
      const previous=states.get(el),id=el.dataset.mascotId;
      changed=true;
      const returning=previous?.id!==id?[]:id==='ant'?antReturn(previous.frame):REMAINING_MASCOTS.has(id)?remainingReturn(previous.frame):familiarReturn(id,MASCOT_POSES[id],previous.frame);
      previous?.idle?.destroy();if(previous?.pig&&id!=='pig')previous.pig.destroy();
      states.set(el,{signature,id,start:starts.get(signature)+(returning.length*65),frame:previous?.idle||previous?.pig?-1:previous?.frame??-1,returning,returnStart:performance.now(),idle:null,pig:id==='pig'?(previous?.pig||createPigRig(el)):null});
    }
    // Paint new/rebuilt sprites in this mutation microtask, before the browser
    // can expose the markup's initial pose (or reappear with old poker chips).
    if(states.size&&(changed||!timer)){clearTimeout(timer);timer=0;tick();}
  };
  function tick(){timer=0;const now=performance.now();for(const [el,state]of states){if(!el.isConnected){state.idle?.destroy();state.pig?.destroy();states.delete(el);continue;}if(!el.getClientRects().length)continue;
    const id=el.dataset.mascotId,spec=MASCOT_POSES[id];if(!spec)continue;
    const still=reducedMotion()||el.dataset.mascotStill==='true';
    if((doc.hidden||paused())&&!still)continue;
    const returning=!still&&state.returning.length&&now-state.returnStart<state.returning.length*65;
    const age=now-state.start-(id==='bluffrefined'?0:Number(el.dataset.mascotDelay||0));
    const mood=el.dataset.mascotMood,key=el.dataset.mascotKey,variant=el.dataset.mascotVariant;
    const ant=!returning&&id==='ant'?antBeat(pickMascotReaction(id,mood,key),mood,age,still,key,variant):null;
    const frame=returning?timelineFrame(state.returning.map(f=>[f,65]),now-state.returnStart):ant?.frame??mascotFrame(id,mood,age,key,still,variant);
    if(id==='pig'){state.frame=frame;el.dataset.pose=String(frame);state.pig.paint(el.dataset.mascotMood,age,el.dataset.mascotKey,pickMascotReaction(id,el.dataset.mascotMood,el.dataset.mascotKey),still,el.dataset.mascotVariant);continue;}
    if(frame!==state.frame){state.idle?.destroy();state.idle=null;paintSprite(el,id,frame);state.frame=frame;}
    if(ant&&(frame===ANT_BLINK||frame===ANT_FLUTTER||frame===ANT_VICTORY_FLUTTER)){
      const victory=frame===ANT_VICTORY_FLUTTER;
      state.idle??=createAntIdleArt(el,victory?antDrawn:asset(id),victory);
      state.idle.paint(frame,ant.flutter);
      continue;
    }
    const highLow=id==='hlbird'||id==='hlshark',pig=id==='pig',team=id==='teamworlds',bluff=id==='bluffrefined',monthly=id==='monthlyrefined',fox=id==='worlds'&&mood==='lose';
    const idleAt=monthly?monthlySettledAt(el.dataset.mascotVariant):pig?1400:team&&mood==='idle'?0:team&&hasFamiliarIdle(id,frame)?remainingSettledAt(frame,mood):highLow&&mood!=='idle'&&hasFamiliarIdle(id,frame)?highLowSettledAt(id,frame,mood,el.dataset.mascotKey):1800;
    if(!still&&!returning&&(bluff||monthly||fox||team||((highLow||pig)?mood!=='idle':mood==='lose'))&&age>=idleAt&&hasFamiliarIdle(id,frame)){
      state.idle??=createFamiliarIdle(el,id,frame,el.dataset.mascotKey,asset(id));state.idle.paint(age-idleAt);
    }else if(state.idle){state.idle.destroy();state.idle=null;paintSprite(el,id,frame);}
  }if(states.size)timer=setTimeout(tick,40);}
  const observer=new MutationObserver(scan);observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['data-mascot-id','data-mascot-mood','data-mascot-key','data-mascot-still','data-mascot-variant']});scan();
  return {refresh:scan,destroy(){clearTimeout(timer);observer.disconnect();for(const state of states.values()){state.idle?.destroy();state.pig?.destroy();}states.clear();starts.clear();}};
}
