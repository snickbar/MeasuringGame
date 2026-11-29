import {installMovingHomeTaps} from './home-moving-taps.mjs';

// Only the newly painted accessory is exposed. Original skin, face, helmet,
// limbs and every lower alligator remain the original unmodified artwork.
function fittedJetpack(image,cls,parts){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),defs=document.createElementNS(ns,'defs');
  svg.setAttribute('viewBox','0 0 853 1843');svg.setAttribute('class',cls);svg.setAttribute('aria-hidden','true');svg.appendChild(defs);
  if(cls==='hs-space-jetpack-harness'){
    const protect=document.createElementNS(ns,'clipPath'),rect=document.createElementNS(ns,'rect');protect.id='space-fitted-below-collar';protect.setAttribute('clipPathUnits','userSpaceOnUse');
    rect.setAttribute('x','0');rect.setAttribute('y','348');rect.setAttribute('width','724');rect.setAttribute('height','1823');protect.appendChild(rect);defs.appendChild(protect);
  }
  for(const [name,shift,paths]of parts){
    const clip=document.createElementNS(ns,'clipPath');clip.id='space-fitted-'+name;clip.setAttribute('clipPathUnits','userSpaceOnUse');
    for(const d of paths){const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.setAttribute('clip-rule','evenodd');clip.appendChild(path);}defs.appendChild(clip);
    const group=document.createElementNS(ns,'g');group.setAttribute('transform',`translate(${168.81+shift} 34.35) scale(.76 .812)`);
    if(cls==='hs-space-jetpack-harness')group.setAttribute('clip-path','url(#space-fitted-below-collar)');
    const art=document.createElementNS(ns,'image');art.setAttribute('href',image.src);art.setAttribute('x','220');art.setAttribute('y','320');art.setAttribute('width','285');art.setAttribute('height','190');art.setAttribute('clip-path',`url(#${clip.id})`);group.appendChild(art);svg.appendChild(group);
  }
  return svg;
}

export function installSpace(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),first=stage.querySelector('.hs-layer'),added=[];
  const add=cls=>{const el=document.createElement('div');el.className=cls;stage.insertBefore(el,first);added.push(el);return el;};
  // Inpaint only the old planet's corner. The rest of the original plate,
  // including the upper starfield and Earth, remains the actual source image.
  const patch=extras.get('plate-space-v3.webp').cloneNode();patch.className='hs-space-planet-patch';patch.alt='';stage.insertBefore(patch,first);added.push(patch);
  const planet=add('hs-space-planet'),planetArt=extras.get('stories/space-ringed-planet-v3.webp').cloneNode();planetArt.alt='';planet.appendChild(planetArt);
  const pack=document.createElement('div');pack.className='hs-space-jetpack';
  const fitted=extras.get('stories/space-fitted-jetpack-v4.webp');
  pack.appendChild(fittedJetpack(fitted,'hs-space-jetpack-case',[
    ['case',0,['M419 327 L439 327 Q477 333 487 376 L489 432 L478 462 Q486 482 476 496 Q455 506 428 500 Q411 496 418 474 L425 453 Q441 405 427 364Z']],
  ]));
  for(let i=0;i<2;i++){const flame=document.createElement('div');flame.className='hs-space-jet-flame';flame.style.cssText=`left:${59+i*2.4}%;--jet-delay:${i*.08}s`;const art=extras.get('top/space-fx0-0.webp').cloneNode();art.alt='';flame.appendChild(art);pack.appendChild(flame);}
  const hero=root.querySelector('.hs-front .hs-hop');hero.insertBefore(pack,hero.firstChild);added.push(pack);
  const harness=fittedJetpack(fitted,'hs-space-jetpack-harness',[
    ['left-strap',12,['M251 346 L281 348 L266 381 L259 411 L258 425 L231 425 L232 405 L239 378 L246 357Z']],
    ['harness',0,[
      'M226 414 L268 416 L273 411 L299 411 L307 418 L345 418 L353 422 L355 443 L346 448 L308 447 L303 452 L273 450 L267 446 L231 444 L225 441 L222 433 L223 423Z',
      'M346 382 C358 353 382 334 402 337 C430 342 440 388 436 421 L435 474 C426 484 390 482 364 468 L345 451 L344 432 L349 411Z M370 392 C379 369 395 351 408 358 C421 372 429 411 417 447 C401 454 380 449 369 438 L368 416Z',
    ]],
  ]);
  hero.insertBefore(harness,hero.querySelector('.hs-waveRest'));added.push(harness);
  add('hs-space-nebula').setAttribute('aria-hidden','true');
  const meteor=add('hs-space-meteor');meteor.setAttribute('aria-hidden','true');meteor.appendChild(document.createElement('i'));
  const hole=add('hs-space-hole'),body=document.createElement('div');body.className='hs-space-hole-body';hole.appendChild(body);
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 200 200');svg.setAttribute('aria-hidden','true');
  const shape=(tag,attrs,parent=svg)=>{const el=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attrs))el.setAttribute(key,String(value));parent.appendChild(el);return el;};
  shape('ellipse',{cx:100,cy:100,rx:85,ry:32,fill:'#d894e9','fill-opacity':'.15',stroke:'#dcb1f7','stroke-width':5});
  shape('ellipse',{cx:100,cy:100,rx:72,ry:23,fill:'none',stroke:'#ffc76d','stroke-width':7});
  shape('circle',{cx:100,cy:96,r:37,fill:'#100c2b',stroke:'#8f78d8','stroke-width':5});
  const swirl=shape('g',{'class':'hs-space-hole-swirl'});
  shape('path',{d:'M78 76 Q107 56 124 83 M125 109 Q106 131 78 115',fill:'none',stroke:'#bba4fa','stroke-width':4,'stroke-linecap':'round'},swirl);
  shape('path',{d:'M23 107 Q100 146 177 107',fill:'none',stroke:'#ffda8d','stroke-width':6,'stroke-linecap':'round'});
  body.appendChild(svg);
  for(let i=0;i<6;i++){
    const [x,y]=[[10,20],[80,12],[96,50],[78,86],[8,76],[-4,45]][i],spark=document.createElement('i');
    spark.className='hs-space-gravity';spark.textContent='✦';spark.style.cssText=`left:${x}%;top:${y}%;--pull-x:calc(var(--hole-size)*${(50-x)/100});--pull-y:calc(var(--hole-size)*${(50-y)/100});color:${['#ffe6ab','#d0b6ff','#a5f4ff'][i%3]}`;body.appendChild(spark);
  }
  const place=()=>{
    const scene=stage.getBoundingClientRect(),visible=home.getBoundingClientRect();
    hole.style.left=(visible.left-scene.left+12)+'px';
    hole.style.setProperty('--hole-size',hole.getBoundingClientRect().width+'px');
    const width=scene.width*.28,height=width*512/768;
    planet.style.width=width+'px';planet.style.left=(visible.right-scene.left-width-8)+'px';
    const tile=home.querySelector('#home-btn-row .home-tile:last-child');
    const center=Math.min(visible.top+visible.height*.735,tile?tile.getBoundingClientRect().top-height/2-16:visible.bottom-height/2-16);
    planet.style.top=(center-scene.top-height/2)+'px';
  };
  place();const sizing=new ResizeObserver(place);sizing.observe(home);sizing.observe(stage);const buttons=home.querySelector('#home-btn-row');if(buttons)sizing.observe(buttons);
  const stop=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-space-hole',body:'.hs-space-hole-body',subject:'space-black-hole',label:'Make the black hole swirl and pull in sparkles',bounds:[0,0,1,1],duration:2200,
      keyframes:[0,-2,0].map(y=>({transform:`translateY(${y}px)`,easing:'ease-in-out'})),
      extraAnimations:[
        {selector:'.hs-space-hole-swirl',keyframes:[{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],timing:{duration:2200,easing:'ease-in-out'}},
        {selector:'.hs-space-gravity',keyframes:[{opacity:.85,transform:'translate(0,0) scale(1)'},{offset:.65,opacity:0,transform:'translate(var(--pull-x),var(--pull-y)) scale(.1)'},{offset:.82,opacity:0,transform:'translate(0,0) scale(.1)'},{opacity:.85,transform:'translate(0,0) scale(1)'}],timing:{duration:2200,easing:'ease-in-out'}},
      ]},
    {selector:'.hs-route[data-critter-index="0"]',subject:'space-ufo',label:'Make the little UFO bank and bob',bounds:[76/1377,152/1142,1225/1377,852/1142],duration:1400,keyframes:[0,-7,6,-3,0].map(deg=>({transform:`rotate(${deg}deg)`,easing:'ease-in-out'}))},
    {selector:'.hs-route[data-critter-index="1"]',subject:'space-satellite',label:'Make the satellite rock and bob',bounds:[50/1536,191/1024,1439/1536,708/1024],duration:1500,keyframes:[0,8,-6,3,0].map(deg=>({transform:`rotate(${deg}deg)`,easing:'ease-in-out'}))},
  ]);
  return()=>{sizing.disconnect();stop();added.forEach(el=>el.remove());};
}
