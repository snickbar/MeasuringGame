import {highLowPose, highLowStill, highLowTake} from './high-low-reactions.mjs';
import {drawBottleWater,drawPlume,drawSurfaceResponse} from './high-low-water-effects.mjs';

const art = {
  bird:[new URL('./high-low-art/bird-acting-1.webp',import.meta.url),new URL('./high-low-art/bird-acting-2.webp',import.meta.url),new URL('./high-low-art/bird-water-acting.webp',import.meta.url)],
  shark:[new URL('./high-low-art/shark-acting-1.webp',import.meta.url),new URL('./high-low-art/shark-acting-2.webp',import.meta.url),new URL('./high-low-art/shark-water-acting.webp',import.meta.url)],
};
let preload;
export function preloadHighLowActors() {
  return preload ??= Promise.all(Object.values(art).flat().map(async url=>{
    const img=new Image();img.src=url.href;
    try{await img.decode();return true;}catch{return false;}
  })).then(results=>{
    const ready=results.every(Boolean);
    if(!ready)preload=null;
    return ready;
  });
}

function paint(el,id,pose,spot) {
  const {frame,bank,x,y,turn}=pose;
  const water=bank==='water',artIndex=water?2:Math.floor(frame/24);
  const tile=water?frame:frame%24,columns=water?4:8,rows=water?1:3;
  const direction=spot==='reveal'&&id==='shark'?1:-1;
  const size=water?1:(spot==='reveal'?(id==='bird'?1.10:1.07):1)/.9;
  if(el.dataset.bank!==bank||Number(el.dataset.pose)!==frame){
    el.style.backgroundImage=`url("${art[id][artIndex].href}")`;
    el.style.backgroundSize=`${columns*100}% ${rows*100}%`;
    el.style.backgroundPosition=`${tile%columns/(columns-1)*100}% ${rows===1?0:Math.floor(tile/columns)/(rows-1)*100}%`;
    el.dataset.bank=bank;el.dataset.pose=frame;
    el.style.scale=String(size);
  }
  const weight=spot==='summary'?.64:1;
  el.style.translate=`${x*weight}px ${y*weight}px`;
  el.style.rotate=`${direction*turn}deg`;
  return {x:direction*x*weight,y:y*weight};
}

// Only the illustration moves. Its containing card or guess anchor stays put.
export function highLowActor(el,id,mood,{key,spot,wet=false,settled=false}) {
  const take=highLowTake(id,mood,key);
  el.dataset.reaction=mood;el.dataset.take=take;
  return {paint(time,still=false){
    const pose=still?highLowStill(id,mood,wet):highLowPose(id,mood,take,time,key,spot,wet,settled);
    return {...paint(el,id,pose,spot),fx:pose.fx};
  }};
}

export function mountHighLowResult(stage,{key,scenario,fresh,entries,layout,reducedMotion,paused}) {
  const actors=entries.map(({el,id,mood,wet})=>{
    const art=el.querySelector('.oc-art'),sprite=document.createElement('span');
    sprite.className='hl-acting-sprite';sprite.setAttribute('aria-hidden','true');
    el.insertBefore(sprite,el.querySelector('.oc-badge'));
    art.dataset.hlActing='true';
    return {id,art,sprite,actor:highLowActor(sprite,id,mood,{key,spot:'reveal',wet,settled:!fresh})};
  });
  const canvas=document.createElement('canvas');canvas.className='hl-result-water';canvas.setAttribute('aria-hidden','true');stage.append(canvas);
  const ctx=canvas.getContext('2d');
  let frame=0,age=0,last=0,hadEffects=false;
  function paint(now){
    if(!stage.isConnected)return;
    const active=!paused()&&!document.hidden&&stage.getClientRects().length;
    const still=reducedMotion();
    if(last&&active&&!still)age+=Math.min(now-last,65);
    last=now;
    const effects=active&&!still&&fresh&&!!ctx;
    const {w,h,bx,sx,by,sy,birdSize,sharkSize}=layout();
    if(effects){
      const ratio=Math.min(devicePixelRatio||1,2),width=Math.ceil(w*ratio),height=Math.ceil(h*ratio);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    }else if(hadEffects&&still){ctx.clearRect(0,0,w,h);}
    if(active||still)hadEffects=effects;
    const bounds={x:0,y:0,w,h};
    if(effects)drawBottleWater(ctx,bounds,scenario,age);
    for(const {id,actor} of actors){
      const {x,y,fx}=actor.paint(age,still);
      if(!effects||!fx)continue;
      const slot=id==='bird'?{x:bx,y:by,w:birdSize,h:birdSize}:{x:sx,y:sy,w:sharkSize,h:sharkSize};
      drawSurfaceResponse(ctx,bounds,slot,fx);
      drawPlume(ctx,fx,slot.x+slot.w/2+x,slot.y+slot.h/2+y,slot.w,id);
    }
    frame=requestAnimationFrame(paint);
  }
  paint(performance.now());
  return ()=>{
    cancelAnimationFrame(frame);canvas.remove();
    for(const {art,sprite} of actors){sprite.remove();delete art.dataset.hlActing;}
  };
}

export function mountHighLowSummary(summary,key,{reducedMotion,paused,visible}) {
  const slots=[...summary.querySelectorAll('[data-hl-actor]')];
  const actors=slots.map(el=>highLowActor(el,el.dataset.hlActor,el.dataset.hlMood,{key,spot:'summary'}));
  let stopped=false,raf=0,age=0,last=0;
  const reduced=()=>reducedMotion()||matchMedia('(prefers-reduced-motion: reduce)').matches;
  function requestNext() {
    if(!stopped&&!raf&&!document.hidden&&visible())raf=requestAnimationFrame(tick);
  }
  function tick(now){
    raf=0;
    if(stopped||!summary.isConnected)return;
    if(document.hidden||!visible()){last=0;return;}
    const still=reduced();
    if(last&&!paused()&&!still)age+=Math.min(now-last,65);
    last=now;
    actors.forEach(actor=>actor.paint(age,still));
    requestNext();
  }
  const observer=new MutationObserver(()=>{last=0;requestNext();});
  const visibilityChanged=()=>{last=0;requestNext();};
  preloadHighLowActors().then(ready=>{
    if(!ready||stopped||!summary.isConnected)return;
    actors.forEach(actor=>actor.paint(0,reduced()));
    summary.dataset.hlActors='ready';
    const view=summary.closest('#summary-view'),hud=summary.closest('#hud');
    for(const node of [view,hud])if(node)observer.observe(node,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',visibilityChanged);
    requestNext();
  });
  return ()=>{
    stopped=true;cancelAnimationFrame(raf);observer.disconnect();
    document.removeEventListener('visibilitychange',visibilityChanged);
  };
}
