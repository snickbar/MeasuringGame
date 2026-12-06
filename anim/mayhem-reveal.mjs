import {standingSprite} from './rapid-fire-pose.mjs';
import {ORIENT} from './orient-data.js';
const upright={rot:0,flip:false,leanL:'none',leanR:'none',mirR:false};
const loadImage=url=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url;});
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
        for(let i=0;i<sprites.length;i++){const image=await loadImage(sprites[i].url),sh=heights[i],sw=sh*sprites[i].w/sprites[i].h;y-=sh;ctx.drawImage(image,(width-sw)/2,y,sw,sh);}
        target={id:'mayhem-combined',name:q.targetName,plural:q.targetName,mm:sum,image:c.toDataURL('image/png'),mayhemReady:true};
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
    duration:async q=>{try{const [mod,objects]=await Promise.all([load(),pair(q)]);return mod?mod.animationDuration(...objects)*1000:15000;}catch{return 15000;}},
    mount(node,q,state){
      let stopped=false,controller;node.innerHTML='<p class="mm-animation-loading">Setting up the reveal…</p>';
      void (async()=>{try{
        const [mod,objects]=await Promise.all([load(),pair(q)]);if(stopped||!node.isConnected)return;if(!mod)throw Error('Reveal unavailable');
        controller=mod.createStackAnimation(node,{theme:mod.LIGHT_THEME,imageUrl:o=>o.image,orientationFor:o=>o.mayhemReady?upright:(ORIENT[o.id]||{rot:0,flip:false,leanL:'ccw',leanR:'cw',mirR:false}),reduceMotion:reduced(),formatTally:n=>Number(n*(q.answer<1?q.answer:1)).toLocaleString('en-US',{maximumFractionDigits:2})});
        const bottom=document.getElementById('bottom-toolbar')?.getBoundingClientRect().top||innerHeight,h=Math.max(235,Math.min(570,bottom-node.getBoundingClientRect().top-24));
        const scene=await controller.prepare(...objects,{hMax:h-55,minStageH:h});if(stopped||!node.isConnected){controller.stop();return;}
        node.querySelector('.mm-animation-loading')?.remove();node.dataset.ready='true';initAudio();controller.start(scene,{startAt:state.startedAt,now:clock,onCue:cueForRun()});
      }catch(e){if(!stopped){console.warn('Mayhem reveal',e);node.textContent='The answer is '+Number(q.answer.toFixed(2))+'.';}}})();
      return ()=>{stopped=true;controller?.stop();};
    }
  };
}
