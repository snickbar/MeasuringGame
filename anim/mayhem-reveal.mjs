import {standingSprite} from './rapid-fire-pose.mjs';
import {ORIENT} from './orient-data.js';
import {landingBurst} from './mayhem-effects.mjs';
const upright={rot:0,flip:false,leanL:'none',leanR:'none',mirR:false};
const loadImage=url=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url;});
// Stack questions open with their pieces landing one on another, biggest first, before the shared unit-stacking animation plays.
// The shared animation's own big-object entrance is skipped (it starts SKIP_S in), so the combined object is already standing when the units arrive.
const PIECE_STEP_MS=850,PIECE_DROP_MS=560,INTRO_TAIL_MS=700,SKIP_S=1.45;
export const stackIntroMs=n=>n>1?(n-1)*PIECE_STEP_MS+PIECE_DROP_MS+INTRO_TAIL_MS:0;
function buildIntro(node,pieces,geo){
  // geo.ground is the scene's own floor line (in this box's pixels), so the pieces stand on the same ground the shared animation draws.
  const W=node.clientWidth||340,H=node.clientHeight||260,ground=Math.min(H-4,Math.max(120,geo?.ground||H*.88)),room=ground-10,total=pieces.reduce((a,p)=>a+p.mm,0),shares=pieces.map(p=>Math.max(p.mm/total,.1)),norm=shares.reduce((a,b)=>a+b,0),biggest=Math.max(...pieces.map(p=>p.mm));
  let heights=shares.map(v=>v/norm*room*.94);const widest=Math.max(...pieces.map((p,i)=>heights[i]*p.w/p.h)),k=Math.min(1,W*.6/widest);heights=heights.map(h=>h*k);
  const root=document.createElement('div');root.className='mm-stack-intro';root.setAttribute('aria-hidden','true');
  let base=ground;const items=pieces.map((p,i)=>{
    const h=heights[i],w=h*p.w/p.h,top=base-h;base=top;
    const img=document.createElement('img');img.src=p.url;img.alt='';img.draggable=false;img.className='mm-stack-piece';Object.assign(img.style,{left:(W-w)/2+'px',top:top+'px',width:w+'px',height:h+'px',opacity:'0'});
    const tag=document.createElement('span');tag.className='mm-stack-piece-name';tag.textContent=p.name;Object.assign(tag.style,{top:top+h/2+'px'});
    root.append(img,tag);return {img,tag,rise:top+h+24,landed:false,whooshed:false,weight:Math.max(.15,Math.min(1,p.mm/biggest)),w,h,top,bottom:top+h};
  });
  node.append(root);
  // A puff of dust where a piece lands: bigger pieces kick up a wider, slower cloud. Only transform and opacity move.
  const dust=(it)=>{for(const side of [-1,1]){const d=document.createElement('i');d.className='mm-stack-dust';const size=14+it.weight*22;Object.assign(d.style,{left:(W/2+side*it.w*.42-size/2)+'px',top:(it.bottom-size*.7)+'px',width:size+'px',height:size+'px','--dust-x':side*(18+it.weight*34)+'px'});root.append(d);setTimeout(()=>d.remove(),900);}};
  // Match the shared renderer's exact composition before it starts moving the camera.
  // Small pieces have a minimum size during the drop. Ease each one back to its
  // real share of the height, keeping adjoining edges together throughout.
  const frame=geo.frame;
  const uEnd=stackIntroMs(pieces.length);
  let bottom=frame.floorY;
  for(const [i,it] of items.entries()){
    const h=frame.height*pieces[i].mm/total;
    it.dy=bottom-it.bottom;
    it.scale=h/it.h;
    bottom-=h;
  }
  return {root,items,frame(ms,onLand,onDrop){
    const progress=Math.max(0,Math.min(1,(ms-uEnd+360)/360));
    const ease=progress*progress*(3-2*progress);
    const dx=(frame.x+frame.width/2-W/2)*ease;
    items.forEach((it,i)=>{
      const start=i*PIECE_STEP_MS,u=(ms-start)/PIECE_DROP_MS;
      if(u<0){it.img.style.opacity='0';return;}
      if(!it.whooshed){it.whooshed=true;onDrop?.(i,it);}
      if(u<1){it.img.style.opacity='1';it.img.style.transform=`translateY(${-(1-u*u)*it.rise}px)`;return;}
      it.img.style.opacity='1';
      if(!it.landed){
        it.landed=true;it.tag.style.opacity='1';
        if(ms-start-PIECE_DROP_MS<300){dust(it);landingBurst(root,it,i);onLand?.(i,it);}
      }
      if(progress>0)it.tag.style.opacity='0';
      const t=Math.min(1,(ms-start-PIECE_DROP_MS)/380),squash=Math.sin(Math.PI*t)*(1-t)*(.1+.14*it.weight);
      const size=1+(it.scale-1)*ease;
      it.img.style.transform=`translate(${dx}px,${it.dy*ease}px) scale(${size*(1+squash*.5)},${size*(1-squash)})`;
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
        const heights=q.targetMM.map(mm=>h*mm/sum),width=Math.ceil(Math.max(...sprites.map((s,i)=>s.w/s.h*heights[i])));
        const scale=Math.min(1,1024/width);
        const c=document.createElement('canvas');c.width=Math.min(1024,width);c.height=Math.max(1,Math.round(h*scale));
        const ctx=c.getContext('2d');ctx.scale(scale,c.height/h);let y=h;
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
        const scene=await controller.prepare(...objects,{hMax:h-70,minStageH:h,cameraMotion:objects[1].pieces?'current':undefined});if(stopped||!node.isConnected){controller.stop();return;}
        node.querySelector('.mm-animation-loading')?.remove();node.dataset.ready='true';initAudio();
        const cue=cueForRun(),pieces=objects[1]?.pieces,introMs=pieces?.length>1&&!reduced()?stackIntroMs(pieces.length):0;
        if(!introMs){controller.start(scene,{startAt:state.startedAt,now:clock,onCue:cue});return;}
        // Show the scene's own sky and ground behind the falling pieces, and stand them on that ground.
        try{scene.render(0);}catch{}
        const frame=scene.getFraming(SKIP_S);
        const intro=buildIntro(node,pieces,{ground:frame.floorY,frame});let finished=false;
        const tick=()=>{
          if(stopped||!node.isConnected)return;
          const ms=clock()-state.startedAt;
          // Bigger pieces sound deeper and heavier: a whoosh as each one falls, a body thud (louder with size) and a crisp tap as it lands.
          intro.frame(Math.min(ms,introMs),(i,it)=>{
            cue?.({name:'thud',vol:.4+.6*it.weight});cue?.({name:'tap',vol:.45+.25*it.weight,rate:.62+.5*(1-it.weight)});
            if(i===pieces.length-1&&!finished){finished=true;timers.push(setTimeout(()=>{if(!stopped)cue?.({name:'reel-clink-b',vol:.45});},260));}
          },(i,it)=>cue?.({name:'swipe',vol:.4+.2*it.weight,rate:.65+.45*(1-it.weight)}));
          if(ms<introMs){raf=requestAnimationFrame(tick);return;}
          // start() paints on the next frame. Remove the landing art in that same
          // paint, never before it (flash) or during the zoom (double image).
          controller.start(scene,{startAt:state.startedAt+introMs-SKIP_S*1000,now:clock,onCue:cue,
            onFrame(){if(intro.root.isConnected)intro.root.remove();}});
        };
        tick();
      }catch(e){if(!stopped){console.warn('Mayhem reveal',e);node.textContent='The answer is '+Number(q.answer.toFixed(2))+'.';}}})();
      return ()=>{stopped=true;if(raf)cancelAnimationFrame(raf);timers.forEach(clearTimeout);controller?.stop();};
    }
  };
}
