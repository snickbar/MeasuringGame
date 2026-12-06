import {standingSprite} from './rapid-fire-pose.mjs';
import {ORIENT} from './orient-data.js';
const upright={rot:0,flip:false,leanL:'none',leanR:'none',mirR:false};
const loadImage=url=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url;});
// Stack questions open with their pieces landing one on another, biggest first, before the shared unit-stacking animation plays.
// The shared animation's own big-object entrance is skipped (it starts SKIP_S in), so the combined object is already standing when the units arrive.
const PIECE_STEP_MS=850,PIECE_DROP_MS=560,INTRO_TAIL_MS=700,FADE_MS=380,SKIP_S=1.45;
export const stackIntroMs=n=>n>1?(n-1)*PIECE_STEP_MS+PIECE_DROP_MS+INTRO_TAIL_MS:0;
function buildIntro(node,pieces){
  const W=node.clientWidth||340,H=node.clientHeight||260,ground=H*.88,total=pieces.reduce((a,p)=>a+p.mm,0),shares=pieces.map(p=>Math.max(p.mm/total,.1)),norm=shares.reduce((a,b)=>a+b,0);
  let heights=shares.map(v=>v/norm*H*.84);const widest=Math.max(...pieces.map((p,i)=>heights[i]*p.w/p.h)),k=Math.min(1,W*.6/widest);heights=heights.map(h=>h*k);
  const root=document.createElement('div');root.className='mm-stack-intro';root.setAttribute('aria-hidden','true');
  const floor=document.createElement('i');floor.className='mm-stack-intro-floor';floor.style.top=ground+'px';root.append(floor);
  let base=ground;const items=pieces.map((p,i)=>{
    const h=heights[i],w=h*p.w/p.h,top=base-h;base=top;
    const img=document.createElement('img');img.src=p.url;img.alt='';img.draggable=false;img.className='mm-stack-piece';Object.assign(img.style,{left:(W-w)/2+'px',top:top+'px',width:w+'px',height:h+'px',opacity:'0'});
    const tag=document.createElement('span');tag.className='mm-stack-piece-name';tag.textContent=p.name;Object.assign(tag.style,{top:top+h/2+'px'});
    root.append(img,tag);return {img,tag,rise:top+h+24,landed:false};
  });
  node.append(root);
  return {root,items,frame(ms,onLand){
    items.forEach((it,i)=>{
      const start=i*PIECE_STEP_MS,u=(ms-start)/PIECE_DROP_MS;
      if(u<0){it.img.style.opacity='0';return;}
      if(u<1){it.img.style.opacity='1';it.img.style.transform=`translateY(${-(1-u*u)*it.rise}px)`;return;}
      it.img.style.opacity='1';
      if(!it.landed){it.landed=true;it.tag.style.opacity='1';onLand?.(i);}
      const t=Math.min(1,(ms-start-PIECE_DROP_MS)/380),squash=Math.sin(Math.PI*t)*(1-t)*.16;
      it.img.style.transform=`scale(${1+squash*.5},${1-squash})`;
    });
  }};
}
export function createMayhemReveal({object,load,clock,reduced,initAudio,cueForRun}){
  const pairs=new Map();
  function pair(q){
    const key=JSON.stringify([q.ids,q.unitMM,q.targetMM]);
    if(!pairs.has(key))pairs.set(key,(async()=>{
      let unit={...object(q.unitId),mm:q.unitMM},target={...object(q.targetId),mm:q.targetMM[0]};
      if(q.targetIds.length>1){
        const sprites=await Promise.all(q.targetIds.map(id=>standingSprite(object(id),true))),sum=q.targetMM.reduce((a,b)=>a+b,0),h=768;
        const heights=q.targetMM.map(mm=>h*mm/sum),width=Math.min(1024,Math.ceil(Math.max(...sprites.map((s,i)=>s.w/s.h*heights[i]))));
        const c=document.createElement('canvas');c.width=width;c.height=h;const ctx=c.getContext('2d');let y=h;
        const order=sprites.map((_,i)=>i).sort((a,b)=>q.targetMM[b]-q.targetMM[a]); // biggest at the bottom, like the landing intro
        for(const i of order){const image=await loadImage(sprites[i].url),sh=heights[i],sw=sh*sprites[i].w/sprites[i].h;y-=sh;ctx.drawImage(image,(width-sw)/2,y,sw,sh);}
        target={id:'mayhem-combined',name:q.targetName,plural:q.targetName,mm:sum,image:c.toDataURL('image/png'),mayhemReady:true,pieces:sprites.map((sp,i)=>({url:sp.url,w:sp.w,h:sp.h,mm:q.targetMM[i],name:object(q.targetIds[i])?.name||''})).sort((a,b)=>b.mm-a.mm)};
      }
      // A fraction of one measured unit: keep the unit's full width and crop its height.
      // The shared renderer assumes at least one unit and swaps smaller targets otherwise.
      if(q.answer<1){const sprite=await standingSprite(unit,false),image=await loadImage(sprite.url),c=document.createElement('canvas');c.width=sprite.w;c.height=Math.max(1,Math.round(sprite.h*q.answer));c.getContext('2d').drawImage(image,0,c.height-sprite.h);unit={...unit,id:'mayhem-fraction',mm:target.mm,image:c.toDataURL('image/png'),mayhemReady:true};}
      return [unit,target];
    })().catch(e=>{pairs.delete(key);throw e;}));
    return pairs.get(key);
  }
  return {
    preload:q=>{void Promise.all([load(),pair(q)]).catch(()=>{});},
    duration:async q=>{try{const [mod,objects]=await Promise.all([load(),pair(q)]),pieces=objects[1]?.pieces;return mod?mod.animationDuration(...objects)*1000+(pieces?.length>1&&!reduced()?stackIntroMs(pieces.length)-SKIP_S*1000:0):15000;}catch{return 15000;}},
    mount(node,q,state){
      let stopped=false,controller,raf=0;const timers=[];node.innerHTML='<p class="mm-animation-loading">Setting up the reveal…</p>';
      void (async()=>{try{
        const [mod,objects]=await Promise.all([load(),pair(q)]);if(stopped||!node.isConnected)return;if(!mod)throw Error('Reveal unavailable');
        controller=mod.createStackAnimation(node,{theme:mod.LIGHT_THEME,imageUrl:o=>o.image,orientationFor:o=>o.mayhemReady?upright:(ORIENT[o.id]||{rot:0,flip:false,leanL:'ccw',leanR:'cw',mirR:false}),reduceMotion:reduced(),formatTally:n=>Number(n*(q.answer<1?q.answer:1)).toLocaleString('en-US',{maximumFractionDigits:2})});
        const bottom=document.getElementById('bottom-toolbar')?.getBoundingClientRect().top||innerHeight,h=Math.max(235,Math.min(570,bottom-node.getBoundingClientRect().top-24));
        const scene=await controller.prepare(...objects,{hMax:h-55,minStageH:h});if(stopped||!node.isConnected){controller.stop();return;}
        node.querySelector('.mm-animation-loading')?.remove();node.dataset.ready='true';initAudio();
        const cue=cueForRun(),pieces=objects[1]?.pieces,introMs=pieces?.length>1&&!reduced()?stackIntroMs(pieces.length):0;
        if(!introMs){controller.start(scene,{startAt:state.startedAt,now:clock,onCue:cue});return;}
        const intro=buildIntro(node,pieces);let begun=false,faded=false;
        const tick=()=>{
          if(stopped||!node.isConnected)return;
          const ms=clock()-state.startedAt;
          intro.frame(Math.min(ms,introMs),i=>cue?.({name:'tap',vol:.6,rate:.78+i*.1}));
          if(ms>=introMs&&!begun){begun=true;controller.start(scene,{startAt:state.startedAt+introMs-SKIP_S*1000,now:clock,onCue:cue});}
          if(ms>=introMs+110&&!faded){faded=true;intro.root.style.opacity='0';timers.push(setTimeout(()=>intro.root.remove(),FADE_MS+60));}
          if(!faded)raf=requestAnimationFrame(tick);
        };
        tick();
      }catch(e){if(!stopped){console.warn('Mayhem reveal',e);node.textContent='The answer is '+Number(q.answer.toFixed(2))+'.';}}})();
      return ()=>{stopped=true;if(raf)cancelAnimationFrame(raf);timers.forEach(clearTimeout);controller?.stop();};
    }
  };
}
