import {installMovingHomeTaps} from './home-moving-taps.mjs';
import {artCell} from './home-layer-art.mjs';

export function decorateReefShells({hop,img,spec,extras}){
 hop.appendChild(artCell(img,[233,635,423,1118],[233,635,423,1118],spec,'hs-reef-shell-base'));
 img.hidden=true;img.style.display='none';
 const top=document.createElement('div');top.className='hs-hermit-top';top.style.cssText=`left:${215/spec.sw*100}%;top:${315/spec.sh*100}%;width:${460/spec.sw*100}%;height:${360/spec.sh*100}%`;
 const shell=document.createElement('div');shell.className='hs-hermit-shell-viewport';shell.style.setProperty('--hermit-aperture',`url("${extras.get('stories/hermit-aperture-v1.webp').src}")`);top.appendChild(shell);
 for(const [name,cls]of [['hermit-shell','hs-hermit-shell-back'],['hermit-crab','hs-hermit-peek'],['hermit-shell-front','hs-hermit-shell-front']]){
  const part=extras.get('stories/'+name+'-v1.webp').cloneNode();part.alt='';part.className=cls;
  if(name==='hermit-crab'){const track=document.createElement('div');track.className='hs-hermit-head-track';track.appendChild(part);shell.appendChild(track);}else shell.appendChild(part);
 }
 hop.appendChild(top);return {top};
}

export function installReef(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),routes=[],definitions=[];
  for(const [i,file,row,size,secs,delay,depth] of [
    [0,'clownfish',46,8,38,-3,'far'],
    [1,'clownfish',51,6.5,46,4,'far'],
    [2,'tropical-fish',59,14,32,-14,'near'],
  ]){
    const route=document.createElement('div');route.className='hs-route hs-bidirectional hs-reef-route hs-reef-'+depth;
    route.style.cssText=`--cs:${secs}s;--cd:${delay}s;--fish-row:${row}%;--fish-size:${size}%`;
    const track=document.createElement('div');track.className='hs-reef-track';
    const body=document.createElement('div');body.className='hs-reef-fish-body';
    const image=extras.get('../../items/'+file+'.webp').cloneNode();image.alt='';image.draggable=false;body.style.aspectRatio=image.naturalWidth+'/'+image.naturalHeight;body.appendChild(image);
    for(let j=0;j<3;j++){const bubble=document.createElement('i');bubble.className='hs-reef-fish-bubble hs-reef-bubble-'+j;body.appendChild(bubble);}
    track.appendChild(body);route.appendChild(track);stage.insertBefore(route,stage.querySelector('.hs-layer'));routes.push(route);
    route.dataset.reefFish=String(i);
    definitions.push({selector:'.hs-reef-route[data-reef-fish="'+i+'"]',body:'.hs-reef-fish-body',subject:'reef-fish-'+i,label:'Make the '+(file==='clownfish'?'clownfish':'yellow fish')+' dart and blow bubbles',bounds:[0,0,1,1],duration:1350,
      keyframes:[[0,0,0],[6,-3,-4],[12,2,3],[5,-2,-2],[0,0,0]].map(([x,y,a])=>({transform:`translate(${x}px,${y}px) rotate(${a}deg)`,easing:'ease-in-out'})),
      extraAnimations:[0,1,2].map(j=>({selector:'.hs-reef-bubble-'+j,keyframes:[{opacity:0,transform:'translate(0,0) scale(.5)'},{opacity:.9,offset:.2,transform:'translate(2px,-3px) scale(.8)'},{opacity:0,transform:`translate(${4+j*2}px,${-16-j*4}px) scale(1.2)`}],timing:{duration:900,delay:j*140,easing:'ease-out'}})),
    });
  }
  root.querySelectorAll('.hs-seaweed').forEach((weed,i)=>{
    const body=document.createElement('div');body.className='hs-reef-weed-body';while(weed.firstChild)body.appendChild(weed.firstChild);weed.appendChild(body);weed.dataset.reefWeed=String(i);
    definitions.push({selector:'.hs-seaweed[data-reef-weed="'+i+'"]',body:'.hs-reef-weed-body',subject:'reef-seaweed-'+i,label:'Swish the seaweed',bounds:[.12,0,.76,.68],origin:'50% 100%',duration:1800,keyframes:[0,-9,7,-5,3,0].map(a=>({transform:`rotate(${a}deg)`,easing:'ease-in-out'}))});
  });
  definitions.push(
    {selector:'.hs-route[data-critter-index="0"]',subject:'reef-goldfish',label:'Make the orange fish wiggle',bounds:[227/1536,112/1024,1079/1536,803/1024],duration:1300},
    {selector:'.hs-route[data-critter-index="1"]',subject:'reef-jellyfish',label:'Make the jellyfish pulse',bounds:[75/1024,157/1536,882/1024,1264/1536],origin:'50% 35%',duration:1500,keyframes:[[0,1,1],[-5,1.07,.94],[-10,.96,1.05],[-4,1.03,.98],[0,1,1]].map(([y,x,s])=>({transform:`translateY(${y}px) scale(${x},${s})`,easing:'ease-in-out'}))},
  );
  const stop=installMovingHomeTaps(root,home,onTap,definitions);
  return()=>{stop();routes.forEach(route=>route.remove());};
}
