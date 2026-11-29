import {installMovingHomeTaps} from './home-moving-taps.mjs';
import {artCell} from './home-layer-art.mjs';

export function installSpace(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),first=stage.querySelector('.hs-layer'),added=[];
  const add=cls=>{const el=document.createElement('div');el.className=cls;stage.insertBefore(el,first);added.push(el);return el;};
  // Inpaint only the old planet's corner. The rest of the original plate,
  // including the upper starfield and Earth, remains the actual source image.
  const patch=extras.get('plate-space-v3.webp').cloneNode();patch.className='hs-space-planet-patch';patch.alt='';stage.insertBefore(patch,first);added.push(patch);
  const planet=add('hs-space-planet'),planetArt=extras.get('stories/space-ringed-planet-v3.webp').cloneNode();planetArt.alt='';planet.appendChild(planetArt);
  const pack=document.createElement('div');pack.className='hs-space-jetpack';
  pack.appendChild(artCell(extras.get('stories/space-jetpack-v3.webp'),[103,62,303,350],[0,0,303,350],{sw:303,sh:350},'hs-space-jetpack-art'));
  for(let i=0;i<2;i++){const flame=document.createElement('div');flame.className='hs-space-jet-flame';flame.style.cssText=`left:${39+i*30}%;--jet-delay:${i*.08}s`;const art=extras.get('top/space-fx0-0.webp').cloneNode();art.alt='';flame.appendChild(art);pack.appendChild(flame);}
  const hero=root.querySelector('.hs-front .hs-hop');hero.insertBefore(pack,hero.firstChild);added.push(pack);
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
