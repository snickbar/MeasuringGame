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
 tree.appendChild(body);back.appendChild(tree);stage.insertBefore(back,stage.querySelector('.hs-layer'));
 const stopTaps=installMovingHomeTaps(root,home,onTap,[{selector:'.hs-holiday-tree',body:'.hs-holiday-tree-body',subject:'holiday-tree',label:'Shake autumn leaves from the tree',bounds:[0,0,1,1],origin:'50% 96%',duration:1700,keyframes:[0,-2,2,-1.6,1,0].map(a=>({transform:`rotate(${a}deg)`,easing:'ease-in-out'})),extraAnimations:[{selector:'.hs-holiday-leaf',keyframes:[{opacity:0,transform:'translate(0,0) rotate(0deg)'},{opacity:1,offset:.12},{opacity:.9,offset:.7},{opacity:0,transform:'translate(var(--leaf-drift),90px) rotate(170deg)'}],timing:{duration:1500,easing:'ease-out'}}]}]);
 let timer=0,disposed=false,bursts=[];
 const clear=()=>{clearTimeout(timer);bursts.forEach(({el,motions})=>{motions.forEach(a=>{a.onfinish=null;a.cancel();});el.remove();});bursts=[];};
 const schedule=first=>{clearTimeout(timer);timer=setTimeout(()=>{if(disposed||!gate.isActive())return;burst();schedule(false);},first?6000+Math.random()*5000:14000+Math.random()*12000);};
 function burst(){
  const el=document.createElement('div');el.className='hs-holiday-firework';el.style.left=(33+Math.random()*16)+'%';el.style.top='32%';
  const color=['#e8649b','#d58b1c','#9974d8'][Math.floor(Math.random()*3)],motions=[];
  for(let i=0;i<16;i++){
   const ray=document.createElement('i'),angle=i*Math.PI/8,radius=24+(i%2)*9;ray.style.backgroundColor=color;el.appendChild(ray);
   motions.push(ray.animate([{opacity:0,transform:`translate(0,0) rotate(${i*22.5}deg)`},{opacity:1,offset:.12},{opacity:.8,offset:.55},{opacity:0,transform:`translate(${Math.cos(angle)*radius}px,${Math.sin(angle)*radius+9}px) rotate(${i*22.5}deg)`}],{duration:1500,easing:'ease-out'}));
  }
  back.appendChild(el);const entry={el,motions};bursts.push(entry);motions.at(-1).onfinish=()=>{el.remove();bursts=bursts.filter(b=>b!==entry);};
 }
 const gate=watchActive(home,root,active=>{if(active)schedule(true);else clear();});
 return()=>{disposed=true;gate.stop();clear();stopTaps();back.remove();};
}
