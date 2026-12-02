import {installMovingHomeTaps} from './home-moving-taps.mjs';
import {artCell} from './home-layer-art.mjs';

export function installPicnic(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),sheet=extras.get('stories/picnic-open-basket-v3.webp'),flowers=[];
  const basket=document.createElement('div');basket.className='hs-picnic-basket';basket.style.aspectRatio=sheet.naturalWidth+'/'+sheet.naturalHeight;
  const body=document.createElement('div');body.className='hs-picnic-basket-body';
  const picture=sheet.cloneNode();picture.alt='';picture.className='hs-picnic-basket-art';body.appendChild(picture);
  basket.appendChild(body);stage.insertBefore(basket,stage.querySelector('.hs-layer'));
  for(const [i,name]of ['daisy','tulip'].entries()){
    const flower=document.createElement('div');flower.className='hs-picnic-flower';flower.dataset.flower=String(i);
    const stalk=document.createElement('div');stalk.className='hs-picnic-flower-body';const image=extras.get('../../items/'+name+'.webp');
    const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const g=c.getContext('2d');g.drawImage(image,0,0);const data=g.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,r=0,b=0;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(data[(y*c.width+x)*4+3]>80){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}l=Math.max(0,l-3);t=Math.max(0,t-3);r=Math.min(c.width,r+4);b=Math.min(c.height,b+4);const w=r-l,h=b-t;
    stalk.style.aspectRatio=w+'/'+h;stalk.appendChild(artCell(image,[l,t,w,h],[0,0,w,h],{sw:w,sh:h},'hs-picnic-flower-art'));
    for(let j=0;j<4;j++){const pollen=document.createElement('i');pollen.className='hs-picnic-pollen';pollen.style.cssText=`left:${25+j*12}%;top:${16+j%2*5}%;--pollen-x:${(j-1.5)*7}px`;stalk.appendChild(pollen);}
    flower.appendChild(stalk);stage.insertBefore(flower,stage.querySelector('.hs-layer'));flowers.push(flower);
  }
  // A wide phone crops the tall scene at the bottom. Keep the basket above
  // the real play tiles rather than relying on the scene-only preview.
  const buttons=home.querySelector('#home-btn-row');
  const placeBasket=()=>{
    if(!buttons)return;
    const scene=stage.getBoundingClientRect(),row=buttons.getBoundingClientRect();
    const floor=Math.min(scene.height*.77,row.top-scene.top-12);
    basket.style.bottom=Math.max(scene.height*.23,scene.height-floor)+'px';
    flowers.forEach((flower,i)=>{flower.style.top=Math.min(scene.height*(i?.52:.54),row.top-scene.top-16-flower.offsetHeight)+'px';});
  };
  placeBasket();
  const sizing=new ResizeObserver(placeBasket);sizing.observe(home);sizing.observe(stage);if(buttons)sizing.observe(buttons);
  const stop=installMovingHomeTaps(root,home,onTap,[
    ...[0,1].map(i=>({selector:'.hs-picnic-flower[data-flower="'+i+'"]',body:'.hs-picnic-flower-body',subject:'picnic-flower-'+i,label:'Sway the picnic flower',bounds:[.05,0,.9,1],origin:'50% 100%',duration:1700,keyframes:[0,-12,9,-6,3,0].map(a=>({transform:`rotate(${a}deg)`,easing:'ease-in-out'})),extraAnimations:[{selector:'.hs-picnic-pollen',keyframes:[{opacity:0,transform:'translate(0,0)'},{offset:.2,opacity:1},{opacity:0,transform:'translate(var(--pollen-x),-24px)'}],timing:{duration:1300,easing:'ease-out'}}]})),
    {selector:'.hs-route[data-critter-index="0"]',subject:'picnic-butterfly',label:'Make the butterfly flutter',bounds:[96/1374,73/1145,1232/1374,1020/1145],bug:true},
    ...['.hs-crit:not(.hs-following-ant)','.hs-following-ant'].map((selector,i)=>({selector:'.hs-route[data-critter-index="1"] '+selector,subject:'picnic-ant-'+i,label:'Make the picnic ant hop',bounds:[272/1319,88/1192,767/1319,1032/1192],origin:'50% 85%',duration:1400,keyframes:[[0,0],[-6,-3],[0,2],[-3,-1],[0,0]].map(([y,a])=>({transform:`translateY(${y}px) rotate(${a}deg)`,easing:'ease-in-out'}))})),
  ]);
  return()=>{sizing.disconnect();stop();basket.remove();flowers.forEach(f=>f.remove());};
}
