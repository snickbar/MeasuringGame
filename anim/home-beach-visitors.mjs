import {installMovingHomeTaps} from './home-moving-taps.mjs';
import {watchActive} from './home-worlds-util.mjs';

// Reactions sit inside the travel layers, so a tap never restarts a crossing.
export function installBeachVisitors(root,home,onTap){
  const back=root.querySelector('.hs-story-background'),ship=root.querySelector('.hs-story-ship'),dolphin=root.querySelector('.hs-story-dolphin');
  if(!back||!ship||!dolphin)return()=>{};
  const add=(parent,cls)=>{const n=document.createElement('div');n.className=cls;parent.appendChild(n);return n;};
  const shipBody=add(ship,'hs-beach-ship-body'),shipImage=ship.querySelector('img');shipBody.style.aspectRatio=shipImage.naturalWidth+'/'+shipImage.naturalHeight;shipBody.appendChild(shipImage);
  for(let i=0;i<3;i++)add(shipBody,'hs-beach-steam').style.setProperty('--puff',i);
  const grass=[];
  for(const [x,y,flip] of [[5,66,1],[84,67,-1]]){
    const clump=add(back,'hs-beach-grass');clump.style.cssText=`left:${x}%;top:${y}%;width:11%;height:5%;`;
    const body=add(clump,'hs-beach-grass-body');body.style.animationDelay=flip<0?'-2s':'0s';
    body.innerHTML=`<svg viewBox="0 0 90 100" aria-hidden="true" style="transform:scaleX(${flip})"><g stroke="#4b692b" stroke-width="2" stroke-linejoin="round" fill="#83aa43"><path d="M40 98Q39 56 17 20Q49 46 49 98Z"/><path d="M43 98Q29 67 3 63Q32 61 49 91Q55 41 71 9Q63 65 54 98Z"/><path d="M47 98Q62 63 88 52Q72 75 59 98Z"/></g></svg>`;
    grass.push(clump);
  }
  const crab=root.querySelector('.hs-route[data-critter-index="1"] .hs-crit-img');
  // Cut the ORIGINAL claws out of the stationary body before articulating them.
  // Both cuts and pivots use the source canvas, including its clear margin.
  if(crab){
    let box=crab,source=crab.querySelector('img');
    if(crab.tagName==='IMG'){
      box=document.createElement('div');box.className=crab.className;box.style.cssText=crab.style.cssText;box.style.aspectRatio=crab.naturalWidth+'/'+crab.naturalHeight;
      crab.replaceWith(box);crab.className='';crab.removeAttribute('style');box.appendChild(crab);source=crab;
    }
    source.classList.add('hs-beach-crab-base');
    const parts=[['left','polygon(16% 10%,42% 10%,42% 44%,36% 60%,28% 61%,16% 48%)','34% 57%'],['right','polygon(65% 15%,90% 15%,91% 51%,78% 64%,68% 60%,65% 45%)','71% 58%']];
    const contours=parts.map(([,poly])=>poly.slice(8,-1).split(',').map(p=>p.trim()));
    // An even-odd path leaves two real holes; no frozen claws underneath.
    const hole=contours.map(points=>`0% 0%,${points.join(',')},${points[0]},0% 0%`).join(',');
    const old=source.style.clipPath;
    source.style.clipPath=old?old.slice(0,-1)+','+hole+')':`polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${hole})`;
    for(const [side,clip,origin] of parts){const limb=source.cloneNode();limb.className='hs-beach-claw hs-beach-claw-'+side;limb.style.cssText='';limb.style.clipPath=clip;limb.style.transformOrigin=origin;box.appendChild(limb);}
  }
  const disposeTaps=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-story-ship',body:'.hs-beach-ship-body',subject:'beach-ship',label:'Give the cruise ship a wave',bounds:[0,0,1,1],duration:1400,keyframes:[0,-3,1,-2,0].map(y=>({transform:`translateY(${y}px)`,easing:'ease-in-out'})),extraAnimations:[{selector:'.hs-beach-steam',keyframes:[{opacity:0,transform:'translate(0,0) scale(.3)'},{opacity:.85,offset:.2},{opacity:0,transform:'translate(-12px,-18px) scale(1.6)'}],timing:{duration:950,delay:120,iterations:1}}]},
    {selector:'.hs-route[data-critter-index="1"]',subject:'beach-crab',label:'Make the crab raise its claws and scuttle',bounds:[.17,.16,.72,.73],duration:1400,keyframes:[{transform:'translateX(0)'},{transform:'translateX(0)',offset:.35},{transform:'translateX(-12px)',offset:.65},{transform:'translateX(0)',easing:'ease-in-out'}],extraAnimations:['left','right'].map((side,i)=>({selector:'.hs-beach-claw-'+side,keyframes:[{transform:'rotate(0deg)'},{transform:`rotate(${i?24:-24}deg)`,offset:.3},{transform:`rotate(${i?18:-18}deg)`,offset:.7},{transform:'rotate(0deg)'}],timing:{duration:1300,easing:'ease-in-out'}}))},
    {selector:'.hs-beach-grass',body:'.hs-beach-grass-body',subject:'beach-grass',label:'Rustle the dune grass',bounds:[0,0,1,1],origin:'50% 100%',duration:1100,keyframes:[0,15,-10,7,-3,0].map(r=>({transform:`rotate(${r}deg)`,easing:'ease-in-out'}))}
  ]);
  const hit=document.createElement('button');hit.type='button';hit.className='hs-moving-hit hs-beach-dolphin-hit';hit.dataset.subject='beach-dolphin';hit.setAttribute('aria-label','Make the dolphin leap again');dolphin.appendChild(hit);
  let jump=null,idle=null,splashes=[];
  const reset=()=>{if(jump){jump.onfinish=null;jump.cancel();jump=null;}splashes.forEach(a=>a.cancel());splashes=[];if(idle){idle.currentTime=13504;idle.play();idle=null;}delete dolphin.dataset.reacting;};
  const gate=watchActive(home,root,active=>{if(!active)reset();});
  const react=e=>{
    e.preventDefault();e.stopPropagation();if(!home.classList.contains('active')||document.hidden||jump)return;
    onTap();if(!gate.isActive())return;
    splashes.forEach(a=>a.cancel());splashes=[];
    const style=getComputedStyle(dolphin),start=style.transform;idle=dolphin.getAnimations().find(a=>a.animationName==='hsDolphinLeap');idle?.pause();
    const sw=root.querySelector('.hs-stage').getBoundingClientRect().width;
    dolphin.dataset.reacting='true';
    jump=dolphin.animate([{transform:start,opacity:Number(style.opacity),offset:0},{transform:`translate(${sw*.07}px,-280%) rotate(-5deg)`,opacity:1,offset:.46,easing:'ease-in'},{transform:`translate(${sw*.14}px,70%) rotate(65deg)`,opacity:1,offset:.94},{transform:`translate(${sw*.14}px,80%) rotate(65deg)`,opacity:0}],{duration:1550,easing:'ease-out'});
    const splash=root.querySelector('.hs-splash-exit');
    splashes=[splash.animate([{opacity:0,scale:.4},{opacity:1,scale:1,offset:.2},{opacity:0,scale:2.4}],{duration:650,delay:1400,fill:'backwards'})];
    jump.onfinish=()=>{jump.onfinish=null;const landed=jump; jump=null;landed.cancel();if(idle){idle.currentTime=13504;idle.play();idle=null;}delete dolphin.dataset.reacting;};
  };
  const key=e=>{if(!e.repeat&&(e.key==='Enter'||e.key===' '))react(e);};
  const click=e=>{e.preventDefault();e.stopPropagation();};
  hit.addEventListener('pointerdown',react);hit.addEventListener('keydown',key);hit.addEventListener('click',click);
  return()=>{reset();gate.stop();disposeTaps();hit.remove();grass.forEach(n=>n.remove());};
}
