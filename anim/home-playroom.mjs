import {artCell} from './home-layer-art.mjs';
import {installMovingHomeTaps} from './home-moving-taps.mjs';
export function installPlayroom(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),sheet=extras.get('stories/playroom-shelf.webp'),canvas=document.createElement('canvas');canvas.width=sheet.naturalWidth;canvas.height=sheet.naturalHeight;
  const ctx=canvas.getContext('2d');ctx.drawImage(sheet,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const crops=Array.from({length:4},(_,i)=>{const cw=canvas.width/3,ch=canvas.height/2,x0=Math.round(i%3*cw),y0=Math.round(Math.floor(i/3)*ch),x1=Math.round((i%3+1)*cw),y1=Math.round((Math.floor(i/3)+1)*ch);let l=x1,t=y1,r=x0,b=y0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(data[(y*canvas.width+x)*4+3]>160){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}l=Math.max(x0,l-3);t=Math.max(y0,t-3);r=Math.min(x1-1,r+3);b=Math.min(y1-1,b+3);return[l,t,r-l+1,b-t+1];});
  const background=document.createElement('div');background.className='hs-playroom-shelf';stage.insertBefore(background,stage.querySelector('.hs-layer'));
  const make=(i,cls,left,width)=>{const crop=crops[i],node=document.createElement('div');node.className='hs-shelf-toy '+cls;node.style.cssText=`left:${left}%;width:${width}%;aspect-ratio:${crop[2]}/${crop[3]}`;const body=document.createElement('div');body.className='hs-shelf-body';body.appendChild(artCell(sheet,crop,[0,0,crop[2],crop[3]],{sw:crop[2],sh:crop[3]},'hs-shelf-art'));node.appendChild(body);background.appendChild(node);return node;};
  make(0,'hs-shelf-dinosaur',3,12);
  const plane=make(1,'hs-shelf-plane',18,12),p=crops[3],propeller=document.createElement('div');propeller.className='hs-shelf-propeller';propeller.style.aspectRatio=p[2]+'/'+p[3];propeller.appendChild(artCell(sheet,p,[0,0,p[2],p[3]],{sw:p[2],sh:p[3]},'hs-shelf-art'));plane.querySelector('.hs-shelf-body').appendChild(propeller);
  make(2,'hs-shelf-train',32,12.5);
  const stop=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-shelf-dinosaur',body:'.hs-shelf-body',subject:'shelf-dinosaur',label:'Rock the toy dinosaur',bounds:[0,0,1,1],origin:'50% 95%',keyframes:[0,-7,4,-2,0].map(a=>({transform:`rotate(${a}deg)`,easing:'ease-in-out'})),duration:1500},
    {selector:'.hs-shelf-plane',body:'.hs-shelf-body',subject:'shelf-plane',label:'Spin the toy plane propeller',bounds:[0,0,1,1],keyframes:[0,-3,2,0].map(a=>({transform:`rotate(${a}deg)`,easing:'ease-in-out'})),duration:1400,extraAnimations:[{selector:'.hs-shelf-propeller',keyframes:[{transform:'rotate(0deg)'},{transform:'rotate(1080deg)'}],timing:{duration:1400,easing:'ease-out'}}]},
    {selector:'.hs-shelf-train',body:'.hs-shelf-body',subject:'shelf-train',label:'Rock the toy train',bounds:[0,0,1,1],keyframes:[[0,0],[3,-3],[-1,2],[0,0]].map(([x,a])=>({transform:`translateX(${x}px) rotate(${a}deg)`,easing:'ease-in-out'})),duration:1400},
    {selector:'.hs-route[data-critter-index="0"]',subject:'playroom-top',label:'Spin the moving top',bounds:[212/1236,140/1273,859/1236,989/1273],origin:'50% 70%',keyframes:[{transform:'rotate(0deg)'},{transform:'rotate(720deg)'}],duration:1300},
    {selector:'.hs-route[data-critter-index="1"]',subject:'playroom-ball',label:'Bounce the moving ball',bounds:[230/1254,230/1254,794/1254,794/1254]},
    {selector:'.hs-bouncing-ball',body:'.hs-ball-height',subject:'playroom-beach-ball',label:'Bounce the beach ball',bounds:[0,0,1,1]},
  ]);
  return()=>{stop();background.remove();};
}
