import {KINGDOM_DRAGON_BOX} from './home-kingdom-art.mjs';
import {watchActive} from './home-worlds-util.mjs';
let serial=0;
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
 const stage=root.querySelector('.hs-stage'),body=root.querySelector('.hs-kingdom-dragon'),files=JSON.parse(body.dataset.frames),id='kingdom-flags-'+(++serial);
 const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.classList.add('hs-kingdom-filters');svg.setAttribute('aria-hidden','true');
 const map=`<svg xmlns="${NS}" width="853" height="1843"><defs><linearGradient id="wave"><stop stop-color="rgb(128,128,128)"/><stop offset=".22" stop-color="rgb(128,64,128)"/><stop offset=".5" stop-color="rgb(128,192,128)"/><stop offset=".77" stop-color="rgb(128,64,128)"/><stop offset="1" stop-color="rgb(128,128,128)"/></linearGradient></defs><rect width="853" height="1843" fill="rgb(128,128,128)"/><rect x="84" y="750" width="62" height="51" fill="url(#wave)"/><rect x="414" y="750" width="62" height="51" fill="url(#wave)"/></svg>`;
 svg.innerHTML=`<defs><filter id="${id}" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB"><feImage href="data:image/svg+xml,${encodeURIComponent(map)}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="ripple"/><feDisplacementMap in="SourceGraphic" in2="ripple" scale="0" xChannelSelector="R" yChannelSelector="G"><animate attributeName="scale" values="0;.006;.002;.005;0" dur="5.2s" repeatCount="indefinite"/><animate class="hs-flag-tap-motion" attributeName="scale" values="0;.012;.002;.009;0" dur="2.2s" begin="indefinite" additive="sum" fill="remove"/></feDisplacementMap></filter></defs>`;root.appendChild(svg);
 const plateImages=[...stage.querySelectorAll('.hs-plate')];plateImages.forEach(im=>im.style.filter=`url("${location.href.split('#')[0]}#${id}")`);
 const lights=document.createElementNS(NS,'svg');lights.classList.add('hs-kingdom-windows');lights.setAttribute('viewBox','0 0 853 1843');lights.setAttribute('preserveAspectRatio','none');
 const windows=[[230,829,35,51],[73,960,16,28],[405,958,14,24],[171,1047,15,28],[309,1047,15,28],[73,1082,17,42],[405,1080,15,43]];
 lights.innerHTML=windows.map(([x,y,w,h])=>`<g class="hs-castle-window" transform="translate(${x} ${y})"><path fill="#fff4ab" d="M0 ${h}V${w/2}Q${w/2} ${-w/2} ${w} ${w/2}V${h}Z"/><path d="M${w/2} 1V${h}M1 ${h*.62}H${w-1}" fill="none" stroke="#aa6a2a" stroke-width="2"/></g>`).join('');stage.insertBefore(lights,stage.querySelector('.hs-layer'));
 let dragonMotion=null,dragonTimer=0,dragonBusy=false,castleMotions=[],castleBusy=false,disposed=false;
 const stopDragon=()=>{clearTimeout(dragonTimer);dragonTimer=0;if(dragonMotion){dragonMotion.onfinish=null;dragonMotion.cancel();dragonMotion=null;}dragonBusy=false;delete body.dataset.action;};
 const stopCastle=()=>{castleMotions.forEach(a=>{a.onfinish=null;a.cancel();});castleMotions=[];castleBusy=false;delete lights.dataset.lit;};
 const schedule=()=>{clearTimeout(dragonTimer);dragonTimer=setTimeout(()=>{if(!disposed&&gate.isActive())playDragon('idle');},14000+Math.random()*8000);};
 function playDragon(kind){
  const visible=getComputedStyle(body).backgroundImage,from=Math.max(0,files.findIndex(f=>visible.includes(f)));stopDragon();const story=kingdomDragonStory(kind,from);dragonBusy=kind==='tap';body.dataset.action=kind;
  dragonMotion=body.animate(story.poses.map(p=>({offset:p.offset,backgroundImage:`url("${files[p.frame]}")`,easing:'steps(1,end)'})),{duration:story.duration,fill:'both'});dragonMotion.onfinish=()=>{stopDragon();if(gate.isActive())schedule();};
 }
 const gate=watchActive(home,root,active=>{if(active){svg.unpauseAnimations();schedule();}else{stopDragon();stopCastle();svg.pauseAnimations();svg.setCurrentTime(0);}});
 return {
  reactDragon(){if(dragonBusy||disposed)return true;onTap();if(gate.isActive())playDragon('tap');return true;},
  reactCastle(){if(castleBusy||disposed||document.hidden||!home.classList.contains('active'))return;onTap();if(!gate.isActive())return;castleBusy=true;lights.dataset.lit='true';svg.querySelector('.hs-flag-tap-motion').beginElement();castleMotions=[...lights.children].map((win,i)=>win.animate([{opacity:0},{opacity:.9,offset:.2},{opacity:.55,offset:.52},{opacity:1,offset:.72},{opacity:0}],{duration:1600,delay:i*100,fill:'both'}));castleMotions.at(-1).onfinish=stopCastle;},
  cleanup(){disposed=true;gate.stop();stopDragon();stopCastle();svg.pauseAnimations();plateImages.forEach(im=>im.style.removeProperty('filter'));svg.remove();lights.remove();}
 };
}
