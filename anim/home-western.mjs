import {installMovingHomeTaps} from './home-moving-taps.mjs';

export function installWestern(root,home,onTap){
  const stage=root.querySelector('.hs-stage'),first=stage.querySelector('.hs-layer');
  const haze=document.createElement('div');haze.className='hs-western-haze';haze.setAttribute('aria-hidden','true');stage.insertBefore(haze,first);
  const dust=document.createElement('div');dust.className='hs-western-dust';dust.setAttribute('aria-hidden','true');
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 500 120');
  const shape=(tag,attrs)=>{const el=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attrs))el.setAttribute(key,String(value));svg.appendChild(el);return el;};
  shape('path',{d:'M8 93 Q20 69 65 76 Q69 40 115 49 Q140 11 191 40 Q225 21 252 52 Q291 24 319 55 Q360 38 379 71 Q435 56 477 86 Q500 95 482 104 Q249 120 8 103Z',fill:'#e9b27a','fill-opacity':'.5'});
  shape('path',{d:'M32 94 Q72 82 139 94 M183 78 Q234 62 288 78 M305 96 Q370 77 442 94',fill:'none',stroke:'#ffe0af','stroke-width':3,'stroke-linecap':'round','stroke-opacity':'.65'});
  for(let i=0;i<14;i++)shape('ellipse',{cx:18+i*34,cy:35+i%4*18,rx:1.8+i%3,ry:1.1+i%2,fill:i%2?'#c99065':'#f5d29d','fill-opacity':'.75'});
  dust.appendChild(svg);stage.insertBefore(dust,first);
  const stop=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-route[data-critter-index="0"]',subject:'western-tumbleweed',label:'Make the tumbleweed bounce',bounds:[97/1223,162/1286,1038/1223,978/1286],duration:1500,
      // Keep the dune route's existing spin untouched on both crossings.
      keyframes:[0,-9,-2,-5,0].map(y=>({transform:`translateY(${y}px)`,easing:'ease-in-out'}))},
    {selector:'.hs-route[data-critter-index="1"]',subject:'western-bird',label:'Make the desert bird flap and bob',bounds:[165/1536,13/1024,1292/1536,992/1024],speed:3,duration:1400},
    {selector:'.hs-route[data-critter-index="2"]',subject:'western-lizard',label:'Make the little lizard scamper',bounds:[39/779,17/336,708/779,305/336],speedSelector:'.hs-fxf',speed:1.8,duration:1300,
      keyframes:[0,-3,0,-2,0].map(y=>({transform:`translateY(${y}px)`,easing:'ease-in-out'}))},
  ]);
  return()=>{stop();haze.remove();dust.remove();};
}
