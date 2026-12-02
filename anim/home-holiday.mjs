import {watchActive} from './home-worlds-util.mjs';
import {installMovingHomeTaps} from './home-moving-taps.mjs';

// Seasonal details stay behind the two unchanged foreground subjects.
export function installHoliday(root,home,extras,onTap){
 const stage=root.querySelector('.hs-stage'),back=document.createElement('div');back.className='hs-holiday-seasons';
 const tree=document.createElement('div');tree.className='hs-holiday-tree';
 const body=document.createElement('div');body.className='hs-holiday-tree-body';
 const picture=extras.get('stories/holiday-autumn-tree-v1.webp').cloneNode();picture.alt='';body.appendChild(picture);
 for(let i=0;i<7;i++){
  const leaf=document.createElement('i');leaf.className='hs-holiday-leaf';leaf.style.cssText=`--leaf-x:${18+i%4*18}%;--leaf-y:${18+i%3*8}%;--leaf-drift:${(i%2?1:-1)*(12+i*4)}px;--leaf-delay:${i*.18}s;--leaf-color:${['#d96022','#f0ad26','#b9412a'][i%3]}`;body.appendChild(leaf);
 }
 tree.appendChild(body);back.appendChild(tree);
 const bank=extras.get('stories/holiday-tree-snowbank-v1.webp').cloneNode();bank.alt='';bank.className='hs-holiday-tree-snowbank';back.appendChild(bank);
 stage.insertBefore(back,stage.querySelector('.hs-layer'));
 const stopTaps=installMovingHomeTaps(root,home,onTap,[{selector:'.hs-holiday-tree',body:'.hs-holiday-tree-body',subject:'holiday-tree',label:'Shake autumn leaves from the tree',bounds:[0,0,1,1],origin:'50% 88%',duration:1700,keyframes:[0,-2,2,-1.6,1,0].map(a=>({transform:`rotate(${a}deg)`,easing:'ease-in-out'})),extraAnimations:[{selector:'.hs-holiday-leaf',keyframes:[{opacity:0,transform:'translate(0,0) rotate(0deg)'},{opacity:1,offset:.12},{opacity:.9,offset:.7},{opacity:0,transform:'translate(var(--leaf-drift),90px) rotate(170deg)'}],timing:{duration:1500,easing:'ease-out'}}]}]);
 let timer=0,disposed=false,bursts=[];
 const clear=()=>{clearTimeout(timer);bursts.forEach(({el,motions})=>{motions.forEach(a=>{a.onfinish=null;a.cancel();});el.remove();});bursts=[];};
 const schedule=first=>{clearTimeout(timer);timer=setTimeout(()=>{if(disposed||!gate.isActive())return;burst();schedule(false);},first?6000+Math.random()*5000:14000+Math.random()*12000);};
 function burst(){
  const bounds=stage.getBoundingClientRect(),title=home.querySelector('#home-title-img')?.getBoundingClientRect(),gift=root.querySelector('.nh-gift-stack')?.getBoundingClientRect();
  const size=Math.min(72,innerWidth*.18),clearance=size+10;
  // Keep the entire larger burst below the title and to the left of the gifts.
  const left=Math.min(bounds.left+bounds.width*(.35+Math.random()*.06),(gift?.left??innerWidth)-clearance);
  const top=Math.max(bounds.top+bounds.height*.32,(title?.bottom??bounds.top+bounds.height*.25)+clearance);
  const el=document.createElement('div');el.className='hs-holiday-firework';el.style.left=(Math.max(clearance,left)-bounds.left)+'px';el.style.top=(top-bounds.top)+'px';
  const color=['#ce3981','#bd7616','#8050c8'][Math.floor(Math.random()*3)],motions=[];
  for(let i=0;i<24;i++){
   const ray=document.createElement('i'),angle=i*Math.PI/12,radius=size*(i%2?.82:1),rotation=i*15;ray.style.backgroundColor=color;el.appendChild(ray);
   const pose=(fraction,fall=0)=>`translate(${Math.cos(angle)*radius*fraction}px,${Math.sin(angle)*radius*fraction+fall}px) rotate(${rotation}deg)`;
   motions.push(ray.animate([{opacity:0,transform:pose(0)},{opacity:1,offset:.12,transform:pose(.28)},{opacity:1,offset:.42,transform:pose(.84)},{opacity:.8,offset:.65,transform:pose(1,4)},{opacity:0,transform:pose(1.04,14)}],{duration:1900,easing:'ease-out'}));
  }
  back.insertBefore(el,tree);const entry={el,motions};bursts.push(entry);motions.at(-1).onfinish=()=>{el.remove();bursts=bursts.filter(b=>b!==entry);};
 }
 const gate=watchActive(home,root,active=>{if(active)schedule(true);else clear();});
 return()=>{disposed=true;gate.stop();clear();stopTaps();back.remove();};
}
