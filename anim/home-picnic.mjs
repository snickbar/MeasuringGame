import {artCell} from './home-layer-art.mjs';
import {installMovingHomeTaps} from './home-moving-taps.mjs';

export function installPicnic(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),sheet=extras.get('stories/picnic-basket-v2.webp');
  const canvas=document.createElement('canvas');canvas.width=sheet.naturalWidth;canvas.height=sheet.naturalHeight;
  const ctx=canvas.getContext('2d');ctx.drawImage(sheet,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const crops=[0,1].map(i=>{const start=Math.round(i*canvas.width/2),end=Math.round((i+1)*canvas.width/2);let l=end,t=canvas.height,r=start,b=0;for(let y=0;y<canvas.height;y++)for(let x=start;x<end;x++)if(data[(y*canvas.width+x)*4+3]>180){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}return[l,t,r-l+1,b-t+1];});
  const basket=document.createElement('div');basket.className='hs-picnic-basket';basket.style.aspectRatio=crops[0][2]+'/'+crops[0][3];
  const body=document.createElement('div');body.className='hs-picnic-basket-body';
  const piece=(i,cls)=>{const [,,w,h]=crops[i];return artCell(sheet,crops[i],[0,0,w,h],{sw:w,sh:h},cls);};
  body.appendChild(piece(0,'hs-picnic-basket-art'));
  const lid=document.createElement('div');lid.className='hs-picnic-lid';lid.style.aspectRatio=crops[1][2]+'/'+crops[1][3];
  const [lx,ly,lw,lh]=crops[1];
  for(let i=0;i<2;i++){const flap=document.createElement('div');flap.className='hs-picnic-flap hs-picnic-flap-'+i;flap.appendChild(artCell(sheet,[lx+i*lw/2,ly,lw/2,lh],[0,0,lw/2,lh],{sw:lw/2,sh:lh},'hs-picnic-lid-art'));lid.appendChild(flap);}
  body.appendChild(lid);
  // The original wooden arch stays above both hinged half-lids.
  body.appendChild(piece(0,'hs-picnic-fixed-handle'));
  basket.appendChild(body);stage.insertBefore(basket,stage.querySelector('.hs-layer'));
  // A wide phone crops the tall scene at the bottom. Keep the basket above
  // the real play tiles rather than relying on the scene-only preview.
  const buttons=home.querySelector('#home-btn-row');
  const placeBasket=()=>{
    if(!buttons)return;
    const scene=stage.getBoundingClientRect(),row=buttons.getBoundingClientRect();
    const floor=Math.min(scene.height*.77,row.top-scene.top-12);
    basket.style.bottom=Math.max(scene.height*.23,scene.height-floor)+'px';
  };
  placeBasket();
  const sizing=new ResizeObserver(placeBasket);sizing.observe(home);sizing.observe(stage);if(buttons)sizing.observe(buttons);
  const stop=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-picnic-basket',body:'.hs-picnic-basket-body',subject:'picnic-basket',label:'Open the picnic basket',bounds:[0,.3,1,.7],duration:3200,
      keyframes:[{transform:'translateY(0)'},{offset:.15,transform:'translateY(-1px)'},{offset:.8,transform:'translateY(-1px)'},{transform:'translateY(0)'}],
      extraAnimations:[0,1].map(i=>({selector:'.hs-picnic-flap-'+i,keyframes:[{transform:'rotateY(0deg)'},{offset:.28,transform:`rotateY(${i?-105:105}deg)`},{offset:.72,transform:`rotateY(${i?-105:105}deg)`},{transform:'rotateY(0deg)'}],timing:{duration:3200,easing:'ease-in-out'}})),
    },
    {selector:'.hs-route[data-critter-index="0"]',subject:'picnic-butterfly',label:'Make the butterfly flutter',bounds:[96/1374,73/1145,1232/1374,1020/1145],bug:true},
    ...['.hs-crit:not(.hs-following-ant)','.hs-following-ant'].map((selector,i)=>({selector:'.hs-route[data-critter-index="1"] '+selector,subject:'picnic-ant-'+i,label:'Make the picnic ant hop',bounds:[272/1319,88/1192,767/1319,1032/1192],origin:'50% 85%',duration:1400,keyframes:[[0,0],[-6,-3],[0,2],[-3,-1],[0,0]].map(([y,a])=>({transform:`translateY(${y}px) rotate(${a}deg)`,easing:'ease-in-out'}))})),
  ]);
  return()=>{sizing.disconnect();stop();basket.remove();};
}
