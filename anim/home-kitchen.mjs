import {artCell} from './home-layer-art.mjs';
import {HOME_ART} from './home-art-layout.mjs';
import {watchActive} from './home-worlds-util.mjs';

export function decorateKitchenFridge({hop,img,spec,extras}){
 img.hidden=true;img.style.display='none';
 const sheet=extras.get('fridge-clean-v2.webp'),clean=artCell(sheet,[210,85,641,1330],[216,87,635,1328],spec,'hs-fridge-clean');hop.appendChild(clean);
 // Use the exact source-to-scene mapping of the existing complete fridge.
 const scale=635/641,box={x:216,y:87+1328-1330*scale,w:635,h:480*scale};
 const upper=document.createElement('div');upper.className='hs-fridge-upper';upper.style.cssText=`left:${box.x/spec.sw*100}%;top:${box.y/spec.sh*100}%;width:${box.w/spec.sw*100}%;height:${box.h/spec.sh*100}%`;hop.appendChild(upper);
 const inside=extras.get('stories/kitchen-freezer-interior-v2.webp').cloneNode();inside.alt='';inside.className='hs-fridge-inside';upper.appendChild(inside);
 const door=document.createElement('div');door.className='hs-kitchen-door';upper.appendChild(door);
 door.appendChild(artCell(sheet,[210,85,641,480],[0,0,box.w,box.h],{sw:box.w,sh:box.h},'hs-fridge-door-front'));
 const lowerBox={x:box.x,y:box.y+480*scale,w:box.w,h:812*scale},lower=document.createElement('div');lower.className='hs-fridge-lower';lower.style.cssText=`left:${lowerBox.x/spec.sw*100}%;top:${lowerBox.y/spec.sh*100}%;width:${lowerBox.w/spec.sw*100}%;height:${lowerBox.h/spec.sh*100}%`;
 const lowerInside=extras.get('stories/kitchen-lower-interior-v1.webp').cloneNode();lowerInside.alt='';lowerInside.className='hs-fridge-inside';lower.appendChild(lowerInside);
 const lowerDoor=document.createElement('div');lowerDoor.className='hs-kitchen-lower-door';lowerDoor.appendChild(artCell(sheet,[210,565,641,812],[0,0,lowerBox.w,lowerBox.h],{sw:lowerBox.w,sh:lowerBox.h},'hs-fridge-lower-front'));lower.appendChild(lowerDoor);hop.appendChild(lower);
 const pieces=[
  {cell:[133,128,424,413],box:[396,212,100,100],dx:144,dy:88,turn:16},
  {cell:[743,161,366,366],box:[599,210,80,80],dx:-179,dy:5,turn:-14},
  {cell:[190,718,315,391],box:[528,306,68,80],dx:132,dy:-76,turn:18},
  {cell:[755,688,387,474],box:[644,302,90,116],dx:-199,dy:3,turn:-18},
 ];
 for(const [i,p]of pieces.entries()){
  const magnet=artCell(extras.get('fridge-magnets-v2.webp'),p.cell,[p.box[0]-box.x,p.box[1]-box.y,p.box[2],p.box[3]],{sw:box.w,sh:box.h},'hs-fridge-magnet');
  magnet.style.setProperty('--magnet-x',p.dx/spec.sw*100+'cqw');magnet.style.setProperty('--magnet-y',p.dy/spec.sw*100+'cqw');magnet.style.setProperty('--magnet-turn',p.turn+'deg');magnet.style.setProperty('--magnet-delay',i*.08+'s');door.appendChild(magnet);
 }
 return {magnets:true};
}

export function installKitchen(root,home,onTap){
 const stage=root.querySelector('.hs-stage'),entries=[],buttons=[];
 const reset=entry=>{entry.motion?.cancel();entry.motion=null;entry.idle?.forEach(a=>{a.currentTime=0;a.play();});entry.idle=[];};
 const gate=watchActive(home,root,active=>{if(!active)entries.forEach(reset);});
 const bind=(node,subject,label,rect,keys,duration,role,z)=>{
  const button=document.createElement('button');button.type='button';button.className='hs-moving-hit hs-kitchen-hit';button.dataset.subject=subject;button.setAttribute('aria-label',label);
  const [x,y,w,h]=rect;button.style.cssText=`left:${x/704*100}%;top:${y/1520*100}%;width:${w/704*100}%;height:${h/1520*100}%;z-index:${z}`;stage.appendChild(button);buttons.push(button);
  const entry={motion:null,idle:[]};entries.push(entry);
  const react=e=>{
   e.preventDefault();e.stopPropagation();if(entry.motion||document.hidden||!home.classList.contains('active'))return;
   onTap(role);if(!gate.isActive())return;
   const m=new DOMMatrixReadOnly(getComputedStyle(node).transform),angle=Math.atan2(m.b,m.a)*180/Math.PI;
   entry.idle=node.getAnimations().filter(a=>a.effect.getTiming().iterations===Infinity);entry.idle.forEach(a=>a.pause());
   entry.motion=node.animate(keys(angle),{duration,fill:'both'});entry.motion.onfinish=()=>reset(entry);
  };
  button.addEventListener('pointerdown',react);button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();});button.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')react(e);});
 };
 const spec=HOME_ART.house.hero2,scale=spec.w/100*704/spec.sw;
 bind(root.querySelector('.hs-kitchen-door'),'kitchen-fridge-handle','Peek inside the freezer',[spec.x/100*704+260*scale,spec.y/100*1520+400*scale,250*scale,135*scale],()=>[{transform:'rotateY(0deg)',easing:'ease-in-out'},{transform:'rotateY(38deg)',offset:.32,easing:'ease-in-out'},{transform:'rotateY(38deg)',offset:.64,easing:'ease-in-out'},{transform:'rotateY(0deg)'}],1750,1,6);
 bind(root.querySelector('.hs-kitchen-lower-door'),'kitchen-fridge-lower-handle','Open the lower refrigerator door',[spec.x/100*704+260*scale,spec.y/100*1520+610*scale,250*scale,135*scale],()=>[{transform:'rotateY(0deg)',easing:'ease-in-out'},{transform:'rotateY(42deg)',offset:.32,easing:'ease-in-out'},{transform:'rotateY(42deg)',offset:.68,easing:'ease-in-out'},{transform:'rotateY(0deg)'}],2100,1,6);
 root.querySelectorAll('.hs-utensil').forEach((node,i)=>bind(node,'kitchen-utensil-'+i,['Swing the whisk','Swing the spatula','Swing the ladle'][i],[[471,565,622][i]-24,510,48,185],from=>[{transform:`rotate(${from}deg)`,easing:'ease-out'},...[-18,12,-6,2,0].map(a=>({transform:`rotate(${i===1?-a:a}deg)`,easing:'ease-in-out'}))],1250,0,4));
 return()=>{gate.stop();entries.forEach(reset);buttons.forEach(b=>b.remove());};
}
