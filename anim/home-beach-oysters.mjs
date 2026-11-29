import {watchActive} from './home-worlds-util.mjs';

export function decorateBeachOysters({hop,img,W,H,extras}){
  img.hidden=true;img.style.display='none';
  const place=(node,x,y,w,h)=>{node.style.cssText=`left:${x/W*100}%;top:${y/H*100}%;width:${w/W*100}%;height:${h/H*100}%`;return node;};
  const image=name=>{const im=extras.get(`stories/beach-oyster-${name}-v1.webp`).cloneNode();im.alt='';im.draggable=false;return im;};
  const x=250,width=380,foot=1793;
  for(let i=0;i<8;i++){
    const shell=image('closed');shell.className='hs-oyster-closed';place(shell,x+[0,3,-3,4,-2,2,-3,0][i],foot-210-i*170,width,210);
    shell.style.transform=`rotate(${[0,-.8,.7,-.6,.8,-.7,.6,0][i]}deg)`;hop.appendChild(shell);
  }
  const top=document.createElement('div');top.className='hs-oyster-top';place(top,x,43,width,380);hop.appendChild(top);
  const bowl=image('bowl');bowl.className='hs-oyster-bowl';const bowlHeight=width*bowl.naturalHeight/bowl.naturalWidth;
  bowl.style.cssText=`left:0;bottom:0;width:100%;height:${bowlHeight/380*100}%`;top.appendChild(bowl);
  const lid=document.createElement('div');lid.className='hs-oyster-lid';lid.style.cssText='left:0;top:51.315789%;width:100%;height:78.947368%';
  const outer=image('lid-outer'),inner=image('lid-inner');outer.className='hs-oyster-lid-outer';inner.className='hs-oyster-lid-inner';lid.append(outer,inner);top.appendChild(lid);
  const sparkle=document.createElement('i');sparkle.className='hs-oyster-pearl-glint';sparkle.textContent='✦';top.appendChild(sparkle);
  return {top};
}

export function oysterOpening(kind,from){
  const idle=kind==='idle',angle=idle?65:165;
  return {duration:idle?2600:2400,poses:[{offset:0,angle:from},{offset:idle?.3:.28,angle},{offset:idle?.6:.72,angle},{offset:1,angle:0}]};
}

export function installBeachOysters(root,home){
  const top=root.querySelector('.hs-oyster-top'),lid=top.querySelector('.hs-oyster-lid'),inner=top.querySelector('.hs-oyster-lid-inner'),bowl=top.querySelector('.hs-oyster-bowl'),glint=top.querySelector('.hs-oyster-pearl-glint');
  let motions=[],timer=0,tapFlag=false,disposed=false;
  const cancel=()=>{clearTimeout(timer);timer=0;motions.forEach(a=>{a.onfinish=null;a.cancel();});motions=[];};
  const close=()=>{lid.style.transform='perspective(1000px) rotateX(0deg) scaleY(.65)';inner.style.opacity='0';bowl.style.opacity='0';delete top.dataset.oysterMotion;};
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(()=>{timer=0;if(!disposed&&gate.isActive())play('idle');},12000+Math.random()*8000);};
  function play(kind){
    const m=new DOMMatrixReadOnly(getComputedStyle(lid).transform),angle=Math.atan2(m.m23,m.m22)*180/Math.PI,opacity=Number(getComputedStyle(inner).opacity),bowlOpacity=Number(getComputedStyle(bowl).opacity);cancel();
    const story=oysterOpening(kind,angle);top.dataset.oysterMotion=kind;
    motions=[lid.animate(story.poses.map(p=>({offset:p.offset,transform:`perspective(1000px) rotateX(${p.angle}deg) scaleY(${.65+(13/60)*Math.min(1,Math.max(0,(p.angle-65)/100))})`,easing:'ease-in-out'})),{duration:story.duration,fill:'both'}),
      inner.animate(story.poses.map((p,i)=>({offset:p.offset,opacity:i===0?opacity:Math.min(1,Math.max(0,(p.angle-75)/45)),easing:'ease-in-out'})),{duration:story.duration,fill:'both'}),bowl.animate(story.poses.map((p,i)=>({offset:p.offset,opacity:i===0?bowlOpacity:Math.min(1,p.angle/45),easing:'ease-in-out'})),{duration:story.duration,fill:'both'}),glint.animate([{offset:0,opacity:0,transform:'scale(.5) rotate(0)'},{offset:.25,opacity:0,transform:'scale(.5) rotate(0)'},{offset:.4,opacity:kind==='idle'?.4:.9,transform:'scale(1.1) rotate(25deg)'},{offset:.6,opacity:kind==='idle'?.4:.9,transform:'scale(1.1) rotate(25deg)'},{offset:.8,opacity:0,transform:'scale(.5) rotate(0)'},{offset:1,opacity:0,transform:'scale(.5) rotate(0)'}],{duration:story.duration,fill:'both'})];
    const first=motions[0];first.onfinish=()=>{if(disposed||motions[0]!==first)return;close();cancel();if(gate.isActive())schedule();};
  }
  close();const gate=watchActive(home,root,active=>{if(active)schedule();else{cancel();close();}});
  const observer=new MutationObserver(()=>{const tap=(root.dataset.reaction||'').split(' ').includes('oyster-open');if(tap&&!tapFlag&&!disposed&&gate.isActive())play('tap');tapFlag=tap;});
  observer.observe(root,{attributes:true,attributeFilter:['data-reaction']});
  return()=>{disposed=true;observer.disconnect();gate.stop();cancel();close();};
}
