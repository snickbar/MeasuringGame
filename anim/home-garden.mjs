import {installMovingHomeTaps} from './home-moving-taps.mjs';
import {watchActive} from './home-worlds-util.mjs';

// Keep the approved foreground artwork and its positions. New scenery and the
// visitor share a background layer, so they cannot cover the sunflower/stack.
export function installGarden(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),added=[];
  const layer=document.createElement('div');layer.className='hs-garden-details';
  stage.insertBefore(layer,stage.querySelector('.hs-layer'));added.push(layer);
  const make=(name,cls,box)=>{
    const node=document.createElement('div');node.className=cls;
    if(box){const [x,y,w,h]=box;node.style.cssText=`left:${x/704*100}%;top:${y/1520*100}%;width:${w/704*100}%;height:${h/1520*100}%`;}
    const art=extras.get(`stories/garden-${name}-v1.webp`).cloneNode();art.alt='';art.draggable=false;
    const body=document.createElement('div');body.className='hs-garden-body';body.style.aspectRatio=art.naturalWidth+'/'+art.naturalHeight;body.appendChild(art);node.appendChild(body);layer.appendChild(node);return node;
  };
  make('shed','hs-garden-shed',[280,785,180,127]);
  const can=make('watering-can','hs-garden-can',[535,1160,90,72]);
  const planter=make('planter','hs-garden-planter',[624,1158,73,74]);
  const snail=make('snail','hs-garden-snail');
  const water=document.createElement('div');water.className='hs-garden-water';layer.appendChild(water);
  const tools=document.createElement('div');tools.className='hs-garden-tools';layer.appendChild(tools);tools.append(can,planter,water);
  const drops=Array.from({length:15},(_,i)=>{
    const drop=document.createElement('i');drop.style.cssText=`--water-x:${16+i%3*8}px;--water-y:${16+i%4*5}px`;water.appendChild(drop);return drop;
  });
  let watering=[],busy=false;
  const reset=()=>{watering.forEach(a=>{a.onfinish=null;a.cancel();});watering=[];busy=false;delete layer.dataset.watering;};
  const gate=watchActive(home,root,active=>{if(!active)reset();});
  const bindings=[];
  for(const [node,label]of [[can,'Water the garden flowers'],[planter,'Sprinkle the garden flowers']]){
    const hit=document.createElement('button');hit.type='button';hit.className='hs-moving-hit hs-garden-water-hit';hit.setAttribute('aria-label',label);hit.dataset.subject='garden-water';node.appendChild(hit);
    const react=e=>{
      e.preventDefault();e.stopPropagation();
      if(!root.isConnected||document.hidden||!home.classList.contains('active')||busy)return;
      onTap();if(!gate.isActive())return;
      busy=true;layer.dataset.watering='true';
      const tilt=can.firstElementChild.animate([
        {transform:'translate(0,0) rotate(0)'},
        {transform:'translate(-8%,-35%) rotate(23deg)',offset:.22},
        {transform:'translate(-8%,-35%) rotate(23deg)',offset:.72},
        {transform:'translate(0,0) rotate(0)'}
      ],{duration:1800,easing:'ease-in-out'});
      watering.push(tilt);
      drops.forEach((drop,i)=>watering.push(drop.animate([
        {opacity:0,transform:'translate(0,0) scale(.5)'},
        {opacity:.9,transform:'translate(3px,3px) scale(1)',offset:.15},
        {opacity:.8,transform:'translate(var(--water-x),var(--water-y)) scale(.8)',offset:.8},
        {opacity:0,transform:'translate(var(--water-x),var(--water-y)) scale(.3)'}
      ],{duration:420,delay:380+i*52,easing:'ease-in',fill:'none'})));
      tilt.onfinish=reset;
    };
    const key=e=>{if(!e.repeat&&(e.key==='Enter'||e.key===' '))react(e);};
    const click=e=>{e.preventDefault();e.stopPropagation();};
    hit.addEventListener('pointerdown',react);hit.addEventListener('keydown',key);hit.addEventListener('click',click);
    bindings.push(()=>{hit.removeEventListener('pointerdown',react);hit.removeEventListener('keydown',key);hit.removeEventListener('click',click);});
  }
  // On short phones keep the small interactive props above the right-hand game
  // tile. Move their water source with them so the spray stays at the spout.
  let lift=0,shift=0;
  const buttons=home.querySelector('#home-btn-row');
  const fitTools=()=>{
    const tile=buttons?.querySelector('.home-tile:last-child');if(!tile)return;
    const boxes=[...tools.querySelectorAll('.hs-garden-water-hit')].map(el=>el.getBoundingClientRect());
    const bottom=Math.max(...boxes.map(r=>r.bottom))-lift,right=Math.max(...boxes.map(r=>r.right))-shift;
    const room=tile.getBoundingClientRect().top-8-bottom;
    // A tall, narrow cover crop leaves extra foreground below the subjects;
    // use that room rather than tucking the can behind the ladybugs' feet.
    lift=stage.getBoundingClientRect().width>home.clientWidth*1.05?room:Math.min(0,room);
    shift=Math.min(0,home.getBoundingClientRect().right-8-right);
    tools.style.transform=`translate(${shift}px,${lift}px)`;
  };
  fitTools();const sizing=new ResizeObserver(fitTools);sizing.observe(home);sizing.observe(stage);if(buttons)sizing.observe(buttons);
  const stopMoving=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-route[data-critter-index="0"]',subject:'garden-bee',label:'Make the bee flutter and bob',bounds:[.19,.1172,.6285,.7734],bug:true,speedSelector:'.hs-fxf',speed:2.5},
    {selector:'.hs-route[data-critter-index="1"]',subject:'garden-butterfly',label:'Make the butterfly flutter and bob',bounds:[106/1374,104/1145,1223/1374,962/1145],bug:true},
    {selector:'.hs-garden-snail',body:'.hs-garden-body',subject:'garden-snail',label:'Give the little snail a gentle wiggle',bounds:[0,0,1,1],origin:'50% 100%',duration:1100,
      keyframes:[0,-3,2,-1,0].map(deg=>({transform:`rotate(${deg}deg)`,easing:'ease-in-out'}))},
  ]);
  return()=>{reset();gate.stop();sizing.disconnect();bindings.forEach(stop=>stop());stopMoving();added.forEach(node=>node.remove());};
}
