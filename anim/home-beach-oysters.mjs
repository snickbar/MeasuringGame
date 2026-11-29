import {watchActive} from './home-worlds-util.mjs';

export function decorateBeachOysters({hop,img,W,H,extras}){
  img.hidden=true;img.style.display='none';
  const place=(node,x,y,w,h)=>{node.style.cssText=`left:${x/W*100}%;top:${y/H*100}%;width:${w/W*100}%;height:${h/H*100}%`;return node;};
  const x=250,width=380,foot=1793;
  for(let i=0;i<8;i++){
    const shell=extras.get('stories/beach-oyster-closed-v1.webp').cloneNode();shell.alt='';shell.draggable=false;shell.className='hs-oyster-closed';place(shell,x+[0,3,-3,4,-2,2,-3,0][i],foot-210-i*170,width,210);
    shell.style.transform=`rotate(${[0,-.8,.7,-.6,.8,-.7,.6,0][i]}deg)`;hop.appendChild(shell);
  }
  const top=document.createElement('div');top.className='hs-oyster-top';place(top,230,423-420*432/440,420,420);hop.appendChild(top);
  const frame=document.createElement('div');frame.className='hs-oyster-frame';frame.dataset.frames=JSON.stringify(Array.from({length:8},(_,i)=>extras.get(`stories/beach-oyster-drawn-v5-${i}.webp`).src));frame.style.backgroundImage=`url("${JSON.parse(frame.dataset.frames)[0]}")`;top.appendChild(frame);
  const sparkle=document.createElement('i');sparkle.className='hs-oyster-pearl-glint';sparkle.textContent='✦';top.appendChild(sparkle);
  return {top};
}

export function oysterOpening(kind,from=0){
  const idle=kind==='idle',last=idle?2:7,poses=[{offset:0,frame:from}];
  for(let i=from+1;i<=last;i++)poses.push({offset:.30*(i-from)/(last-from),frame:i});
  poses.push({offset:.62,frame:last});
  for(let i=last-1;i>=0;i--)poses.push({offset:.62+.32*(last-i)/last,frame:i});
  poses.push({offset:1,frame:0});
  return {duration:idle?2600:2400,poses};
}

export function installBeachOysters(root,home){
  const top=root.querySelector('.hs-oyster-top'),frame=top.querySelector('.hs-oyster-frame'),glint=top.querySelector('.hs-oyster-pearl-glint'),files=JSON.parse(frame.dataset.frames);
  let motions=[],timer=0,tapFlag=false,disposed=false;
  const cancel=()=>{clearTimeout(timer);timer=0;motions.forEach(a=>{a.onfinish=null;a.cancel();});motions=[];};
  const close=()=>{frame.style.backgroundImage=`url("${files[0]}")`;delete top.dataset.oysterMotion;};
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(()=>{timer=0;if(!disposed&&gate.isActive())play('idle');},12000+Math.random()*8000);};
  function play(kind){
    const visible=getComputedStyle(frame).backgroundImage,from=Math.max(0,files.findIndex(f=>visible.includes(f)));cancel();
    const story=oysterOpening(kind,from);top.dataset.oysterMotion=kind;
    motions=[frame.animate(story.poses.map(p=>({offset:p.offset,backgroundImage:`url("${files[p.frame]}")`,easing:'steps(1,end)'})),{duration:story.duration,fill:'both'}),
      glint.animate([{offset:0,opacity:0,transform:'scale(.5)'},{offset:.35,opacity:0,transform:'scale(.5)'},{offset:.42,opacity:kind==='idle'?0:.9,transform:'scale(1.1)'},{offset:.55,opacity:kind==='idle'?0:.9,transform:'scale(1.1)'},{offset:.62,opacity:0,transform:'scale(.5)'},{offset:1,opacity:0,transform:'scale(.5)'}],{duration:story.duration,fill:'both'})];
    const first=motions[0];first.onfinish=()=>{if(disposed||motions[0]!==first)return;close();cancel();if(gate.isActive())schedule();};
  }
  close();const gate=watchActive(home,root,active=>{if(active)schedule();else{cancel();close();}});
  const observer=new MutationObserver(()=>{const tap=(root.dataset.reaction||'').split(' ').includes('oyster-open');if(tap&&!tapFlag&&!disposed&&gate.isActive())play('tap');tapFlag=tap;});
  observer.observe(root,{attributes:true,attributeFilter:['data-reaction']});
  return()=>{disposed=true;observer.disconnect();gate.stop();cancel();close();};
}
