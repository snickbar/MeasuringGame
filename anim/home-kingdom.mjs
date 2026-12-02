import {KINGDOM_DRAGON_BOX} from './home-kingdom-art.mjs';
import {watchActive} from './home-worlds-util.mjs';
export function decorateKingdomDragon({hop,img,W,H,extras}){
 img.hidden=true;img.style.display='none';const [x,y,w,h]=KINGDOM_DRAGON_BOX,body=document.createElement('div');body.className='hs-kingdom-dragon';body.style.cssText=`left:${x/W*100}%;top:${y/H*100}%;width:${w/W*100}%;height:${h/H*100}%`;
 body.dataset.frames=JSON.stringify(Array.from({length:8},(_,i)=>extras.get(`stories/kingdom-dragon-v1-${i}.webp`).src));body.style.backgroundImage=`url("${JSON.parse(body.dataset.frames)[0]}")`;hop.appendChild(body);return {body};
}
export function kingdomDragonStory(kind,from=0){
 const order=kind==='idle'?[0,1,1,0]:[from,...(from===0?[1]:[]),2,3,4,4,5,5,6,7,2,1,0];
 const offsets=kind==='idle'?[0,.35,.65,1]:from===0?[0,.06,.12,.18,.24,.36,.42,.56,.64,.73,.82,.9,1]:[0,.12,.18,.24,.36,.42,.56,.64,.73,.82,.9,1];
 return {duration:kind==='idle'?1800:2100,poses:order.map((frame,i)=>({frame,offset:offsets[i]}))};
}

export function installKingdom(root,home,onTap){
 const stage=root.querySelector('.hs-stage'),body=root.querySelector('.hs-kingdom-dragon'),files=JSON.parse(body.dataset.frames);
 const puffs=Array.from({length:3},(_,i)=>{const puff=document.createElement('i');puff.className='hs-dragon-huff';puff.style.cssText=`width:${8+i*2}%;height:${6.5+i*1.8}%`;body.appendChild(puff);return puff;});let puffMotions=[];
 // Keep the background unfiltered: whole-image SVG displacement can flicker in Android WebView.
 const NS='http://www.w3.org/2000/svg';
 const lights=document.createElementNS(NS,'svg');lights.classList.add('hs-kingdom-windows');lights.setAttribute('viewBox','0 0 853 1843');lights.setAttribute('preserveAspectRatio','none');
 const windows=[[230,829,35,51],[73,960,16,28],[405,958,14,24],[171,1047,15,28],[309,1047,15,28],[73,1082,17,42],[405,1080,15,43]];
 lights.innerHTML=windows.map(([x,y,w,h])=>`<g class="hs-castle-window" transform="translate(${x} ${y})"><path fill="#fff4ab" d="M0 ${h}V${w/2}Q${w/2} ${-w/2} ${w} ${w/2}V${h}Z"/><path d="M${w/2} 1V${h}M1 ${h*.62}H${w-1}" fill="none" stroke="#aa6a2a" stroke-width="2"/></g>`).join('');stage.insertBefore(lights,stage.querySelector('.hs-layer'));
 let dragonMotion=null,dragonTimer=0,dragonBusy=false,castleMotions=[],castleBusy=false,disposed=false;
 const stopDragon=()=>{clearTimeout(dragonTimer);dragonTimer=0;if(dragonMotion){dragonMotion.onfinish=null;dragonMotion.cancel();dragonMotion=null;}puffMotions.forEach(a=>a.cancel());puffMotions=[];dragonBusy=false;delete body.dataset.action;};
 const stopCastle=()=>{castleMotions.forEach(a=>{a.onfinish=null;a.cancel();});castleMotions=[];castleBusy=false;delete lights.dataset.lit;};
 const schedule=()=>{clearTimeout(dragonTimer);dragonTimer=setTimeout(()=>{if(!disposed&&gate.isActive())playDragon('idle');},14000+Math.random()*8000);};
 function playDragon(kind){
  const visible=getComputedStyle(body).backgroundImage,from=Math.max(0,files.findIndex(f=>visible.includes(f)));stopDragon();const story=kingdomDragonStory(kind,from);dragonBusy=kind==='tap';body.dataset.action=kind;
  dragonMotion=body.animate(story.poses.map(p=>({offset:p.offset,backgroundImage:`url("${files[p.frame]}")`,easing:'steps(1,end)'})),{duration:story.duration,fill:'both'});dragonMotion.onfinish=()=>{stopDragon();if(gate.isActive())schedule();};
  if(kind==='tap')puffMotions=puffs.map((puff,i)=>puff.animate([{opacity:0,transform:'translate(0,0) scale(.55)'},{offset:.43+i*.025,opacity:0,transform:'translate(0,0) scale(.55)'},{offset:.49+i*.025,opacity:.95,transform:'translate(4px,-3px) scale(.95)'},{offset:.68+i*.025,opacity:.65,transform:'translate(13px,-12px) scale(1)'},{offset:.82+i*.025,opacity:0,transform:'translate(24px,-24px) scale(1.4)'},{opacity:0}],{duration:story.duration,fill:'both'}));
 }
 const gate=watchActive(home,root,active=>{if(active)schedule();else{stopDragon();stopCastle();}});
 return {
  reactDragon(){if(dragonBusy||disposed)return true;onTap();if(gate.isActive())playDragon('tap');return true;},
  reactCastle(){if(castleBusy||disposed||document.hidden||!home.classList.contains('active'))return;onTap();if(!gate.isActive())return;castleBusy=true;lights.dataset.lit='true';castleMotions=[...lights.children].map((win,i)=>win.animate([{opacity:0},{opacity:.9,offset:.2},{opacity:.55,offset:.52},{opacity:1,offset:.72},{opacity:0}],{duration:1600,delay:i*100,fill:'both'}));castleMotions.at(-1).onfinish=stopCastle;},
  cleanup(){disposed=true;gate.stop();stopDragon();stopCastle();lights.remove();puffs.forEach(p=>p.remove());}
 };
}
