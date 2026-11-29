import {makeHomeFlight} from './home-flight.mjs';
import {HOME_ART} from './home-art-layout.mjs';
import {installMovingHomeTaps} from './home-moving-taps.mjs';

export function installUnicorn(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),first=stage.querySelector('.hs-layer'),added=[];
  const add=el=>{stage.insertBefore(el,first);added.push(el);return el;};
  const rainbow=add(document.createElement('div'));rainbow.className='hs-unicorn-rainbow';
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 600 240');svg.setAttribute('aria-hidden','true');
  ['#f5a8b9','#ffd39e','#fff0a8','#b7e4bb','#b2ddf4','#ceb9ed'].forEach((color,i)=>{
    const path=document.createElementNS(ns,'path'),inset=24+i*11;
    path.setAttribute('d',`M${inset} 230 Q300 ${-174+i*22} ${600-inset} 230`);
    path.setAttribute('stroke',color);path.setAttribute('stroke-width','12');path.setAttribute('fill','none');svg.appendChild(path);
  });rainbow.appendChild(svg);
  const route=add(document.createElement('div'));route.className='hs-route hs-bidirectional hs-unicorn-butterfly';route.style.cssText='--cs:32s;--cd:-5s';
  const spec=HOME_ART.snacks.critters[0],track=document.createElement('div');track.className='hs-crit hs-flutter';
  track.style.cssText=`--ct:36%;--cw:${10/(spec.ab.width/spec.w)}%;--cs:32s;--cd:-5s;--cb:${(spec.ab.y+spec.ab.height)/spec.h*100}%;--cx:${(spec.ab.x+spec.ab.width/2)/spec.w*100}%;--cy:${(spec.ab.y+spec.ab.height/2)/spec.h*100}%`;
  const sprite=extras.get('critter-snacks-a.webp').cloneNode();sprite.alt='';
  const wings=makeHomeFlight('snacks',0,sprite,spec);wings.classList.add('hs-crit-img');wings.style.setProperty('--flip','-1');track.appendChild(wings);route.appendChild(track);
  for(let i=0;i<2;i++){
    const flower=add(document.createElement('div'));flower.className='hs-unicorn-flower';flower.dataset.flower=String(i);
    const body=document.createElement('div');body.className='hs-unicorn-flower-body';
    const art=extras.get('../../items/daisy.webp').cloneNode();art.alt='';body.style.aspectRatio=art.naturalWidth+'/'+art.naturalHeight;body.appendChild(art);
    for(let j=0;j<5;j++){const spark=document.createElement('i');spark.className='hs-unicorn-pollen';spark.textContent='✦';spark.style.cssText=`left:${15+j*16}%;top:${12+j%2*15}%;--pollen-x:${(j-2)*12}px;--pollen-y:${-25-j%3*9}px`;body.appendChild(spark);}
    flower.appendChild(body);
  }
  const flowers=[...stage.querySelectorAll('.hs-unicorn-flower')],buttons=home.querySelector('#home-btn-row');
  const placeFlowers=()=>{
    if(!buttons)return;
    const scene=stage.getBoundingClientRect(),tiles=[...buttons.querySelectorAll('.home-tile')],visible=home.getBoundingClientRect();
    flowers.forEach((flower,i)=>{
      // The middle tile is taller. Each flower grows down to its own side
      // tile, rather than being lifted into the tail/books by the middle one.
      const tile=tiles[i?tiles.length-1:0]||buttons;
      // The lower stem may tuck behind the tile; the entire flower head stays
      // above it. This puts the blooms on the grass below the tail and books.
      const floor=Math.min(scene.height*.88,tile.getBoundingClientRect().top-scene.top+flower.getBoundingClientRect().height*.34-10);
      flower.style.bottom=(scene.height-floor)+'px';
      flower.style.left=(i?visible.right-scene.left-flower.getBoundingClientRect().width-12:visible.left-scene.left+12)+'px';
    });
  };
  placeFlowers();const sizing=new ResizeObserver(placeFlowers);sizing.observe(home);sizing.observe(stage);if(buttons)sizing.observe(buttons);
  const stop=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-unicorn-butterfly',subject:'unicorn-butterfly',label:'Make the butterfly flutter and bob',bounds:[96/1374,73/1145,1232/1374,1020/1145],bug:true},
    {selector:'.hs-route[data-critter-index="0"]',subject:'unicorn-fairy',label:'Make the fairy flutter',bounds:[.2,.15,.65,.75],speedSelector:'.nh-fairy-wing',speed:3},
    {selector:'.hs-unicorn-flower',body:'.hs-unicorn-flower-body',subject:'unicorn-flower',label:'Make the magic flower sway',bounds:[0,0,1,1],origin:'50% 100%',duration:1700,
      keyframes:[0,-12,10,-7,4,0].map(deg=>({transform:`rotate(${deg}deg)`,easing:'ease-in-out'})),
      extraAnimations:[{selector:'.hs-unicorn-pollen',keyframes:[{opacity:0,transform:'translate(0,0) scale(.2)'},{offset:.25,opacity:1,transform:'translate(0,-4px) scale(1)'},{opacity:0,transform:'translate(var(--pollen-x),var(--pollen-y)) scale(.3)'}],timing:{duration:1700,easing:'ease-out'}}]},
  ]);
  return()=>{sizing.disconnect();stop();added.forEach(el=>el.remove());};
}
