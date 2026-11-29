import {watchActive} from './home-worlds-util.mjs';

// The top visitor is independent of the stationary stack. Its complete head
// expressions share one box. The plain abdomen carries no painted-in wings;
// the same visible pair hinges above it throughout the reaction.
export function decorateGardenLadybug({hop,img,base,W,H,extras}){
  const place=(node,x,y,w,h)=>{node.style.cssText=`left:${x/W*100}%;top:${y/H*100}%;width:${w/W*100}%;height:${h/H*100}%`;return node;};
  const art=(name,cls,x,y,w,h,parent)=>{
    const image=extras.get(`stories/garden-lady-${name}-${name.startsWith('cover-')?'v4':name==='body'?'v3':'v2'}.webp`).cloneNode();image.alt='';image.draggable=false;image.className=cls;place(image,x,y,w,h);parent.appendChild(image);return image;
  };
  // Keep the lower original artwork untouched. A complete support bug fills
  // the overlap that used to be hidden behind the painted-in top character.
  img.style.clipPath=`inset(${410/1642*100}% 0 0 0)`;
  art('support','hs-garden-lady-support',base.x,base.y+252,base.w,185,hop);
  const flyer=document.createElement('div');flyer.className='hs-garden-lady-top';hop.appendChild(flyer);
  art('body','hs-garden-lady-body',base.x+42,base.y+139,256,146,flyer);
  const wings=document.createElement('div');wings.className='hs-lady-wings';flyer.appendChild(wings);
  // Both panels share the shoulder joint and lie over the abdomen at rest.
  const joint={x:base.x+134,y:base.y+169};
  art('cover-far','hs-lady-wing hs-lady-left',joint.x-7,joint.y-24.4,175,122,wings);
  art('cover-near','hs-lady-wing hs-lady-right',joint.x-7.2,joint.y-26,180,130,wings);
  for(const expression of ['open','blink','wink'])art(expression,`hs-garden-lady-face hs-lady-face-${expression}`,base.x,base.y,188,245,flyer);
  return {flyer};
}

export const GARDEN_WING_REST={far:-5,near:0};
export function gardenWingFrames(kind,from){
  const idle=kind==='idle';
  const offsets=idle?[0,.26,.43,.60,.76,1]:[0,.16,.25,.34,.43,.52,.61,.70,.79,1];
  const far=idle?[from.far,-95,-80,-105,-85,-5]:[from.far,-145,-120,-155,-120,-155,-120,-155,-120,-5];
  const near=idle?[from.near,-48,-35,-55,-38,0]:[from.near,-75,-48,-82,-48,-82,-48,-82,-48,0];
  const frames=angles=>angles.map((angle,i)=>({offset:offsets[i],transform:`rotate(${angle}deg)`,easing:'ease-in-out'}));
  return {far:frames(far),near:frames(near),duration:idle?2600:1800};
}

// No animation runs during the long rests. A tap can take over a gentle idle
// motion from its exact current angles, without snapping the panels shut first.
export function installGardenLadybug(root,home){
  const pair=root.querySelector('.hs-lady-wings'),far=pair.querySelector('.hs-lady-left'),near=pair.querySelector('.hs-lady-right');
  let motions=[],timer=0,tapFlag=false,disposed=false;
  const cancel=()=>{clearTimeout(timer);timer=0;for(const a of motions){a.onfinish=null;a.cancel();}motions=[];};
  const closed=()=>{far.style.transform=`rotate(${GARDEN_WING_REST.far}deg)`;near.style.transform=`rotate(${GARDEN_WING_REST.near}deg)`;delete pair.dataset.motion;};
  const angle=el=>{const m=new DOMMatrixReadOnly(getComputedStyle(el).transform);return Math.atan2(m.b,m.a)*180/Math.PI;};
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(()=>{timer=0;if(!disposed&&gate.isActive())play('idle');},14000+Math.random()*8000);};
  function play(kind){
    const from={far:angle(far),near:angle(near)};cancel();
    const story=gardenWingFrames(kind,from);pair.dataset.motion=kind;
    motions=[far.animate(story.far,{duration:story.duration,fill:'both'}),near.animate(story.near,{duration:story.duration,fill:'both'})];
    const first=motions[0];first.onfinish=()=>{if(disposed||motions[0]!==first)return;closed();cancel();if(gate.isActive())schedule();};
  }
  closed();
  const gate=watchActive(home,root,active=>{if(active)schedule();else{cancel();closed();}});
  const sync=()=>{
    const tapped=(root.dataset.reaction||'').split(' ').includes('ladybug-flutter');
    if(tapped&&!tapFlag&&!disposed&&gate.isActive())play('tap');tapFlag=tapped;
  };
  const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:['data-reaction']});
  return()=>{disposed=true;observer.disconnect();gate.stop();cancel();closed();};
}
