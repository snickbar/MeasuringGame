import {artCell} from './home-layer-art.mjs';
import {installMovingHomeTaps} from './home-moving-taps.mjs';

export function installArctic(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),sheet=extras.get('stories/polar-bear-walk-v2.webp');
  const canvas=document.createElement('canvas');canvas.width=sheet.naturalWidth;canvas.height=sheet.naturalHeight;const ctx=canvas.getContext('2d');ctx.drawImage(sheet,0,0);
  const data=ctx.getImageData(0,0,canvas.width,canvas.height).data,cells=Array.from({length:8},(_,i)=>{const x=Math.round(i%4*canvas.width/4),y=Math.round(Math.floor(i/4)*canvas.height/2);return[x,y,Math.round((i%4+1)*canvas.width/4)-x,Math.round((Math.floor(i/4)+1)*canvas.height/2)-y];});
  let l=canvas.width,t=canvas.height,r=0,b=0;
  for(const [cx,cy,cw,ch]of cells)for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(data[((cy+y)*canvas.width+cx+x)*4+3]>180){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}
  l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(...cells.map(c=>c[2]),r+2);b=Math.min(...cells.map(c=>c[3]),b+2);
  const route=document.createElement('div');route.className='hs-route hs-bidirectional hs-polar-route';route.style.cssText='--cs:40s;--cd:-8s';
  const track=document.createElement('div');track.className='hs-polar-track';
  const shadow=document.createElement('i');shadow.className='hs-polar-shadow';track.appendChild(shadow);
  const body=document.createElement('div');body.className='hs-polar-body';body.style.aspectRatio=(r-l)+'/'+(b-t);
  for(let i=0;i<8;i++){
    const frame=artCell(sheet,[cells[i][0]+l,cells[i][1]+t,r-l,b-t],[0,0,r-l,b-t],{sw:r-l,sh:b-t},'hs-polar-frame');
    frame.style.setProperty('--polar-phase',(i?-(8-i)*.125:0)+'s');body.appendChild(frame);
  }
  track.appendChild(body);route.appendChild(track);
  // Trace the visible snowbank in the 854x1842 plate. The fixed scenery mask
  // stays outside the mirrored travel route, so both crossings use the same dune.
  const ridge=[[0,1283],[560,1287],[608,1280],[624,1265],[642,1253],[650,1242],[670,1228],[690,1220],[707,1218],[726,1220],[739,1222],[753,1210],[769,1204],[787,1198],[805,1195],[810,1198],[815,1204],[827,1207],[839,1203],[854,1195]];
  const behindDune=document.createElement('div');behindDune.className='hs-arctic-behind-dune';
  behindDune.style.clipPath='polygon(0 0,100% 0,'+[...ridge].reverse().map(([x,y])=>`${x/854*100}% ${y/1842*100}%`).join(',')+')';
  behindDune.appendChild(route);stage.insertBefore(behindDune,stage.querySelector('.hs-layer'));
  const stop=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-polar-route',body:'.hs-polar-body',subject:'arctic-bear',label:'Make the polar bear trot',bounds:[0,0,1,1],speedSelector:'.hs-polar-frame',speed:1.7,duration:1500,keyframes:[[0,0],[-3,-2],[0,1],[-2,-1],[0,0]].map(([y,a])=>({transform:`translateY(${y}px) rotate(${a}deg)`,easing:'ease-in-out'}))},
    {selector:'.hs-route[data-critter-index="0"]',subject:'arctic-slider',label:'Make the sliding penguin wiggle',bounds:[32/1774,148/887,1710/1774,641/887],duration:1300,keyframes:[0,-5,4,-2,0].map(a=>({transform:`rotate(${a}deg)`,easing:'ease-in-out'}))},
    {selector:'.hs-route[data-critter-index="1"]',subject:'arctic-seal',label:'Make the little seal bounce',bounds:[54/1193,266/1319,1118/1193,838/1319],duration:1400},
  ]);
  return()=>{stop();behindDune.remove();};
}
