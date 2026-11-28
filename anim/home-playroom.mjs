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
  const train=make(2,'hs-shelf-train',32,12.5),trainBody=train.querySelector('.hs-shelf-body');
  // The painted wheels are circular and unmarked. Turn independent spokes
  // inside their blue rims, leaving the train's body and gold hubs in place.
  for(const x of [15.5,41.7,67.5]){
    const wheel=document.createElement('div');wheel.className='hs-train-wheel';wheel.style.left=x+'%';
    for(let i=0;i<4;i++){const spoke=document.createElement('i');spoke.className='hs-train-spoke';spoke.style.rotate=i*90+'deg';wheel.appendChild(spoke);}
    trainBody.appendChild(wheel);
  }
  for(let i=0;i<2;i++){const puff=document.createElement('i');puff.className='hs-train-puff hs-train-puff-'+i;trainBody.appendChild(puff);}
  const stop=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-shelf-dinosaur',body:'.hs-shelf-body',subject:'shelf-dinosaur',label:'Make the toy dinosaur hop',bounds:[0,0,1,1],origin:'50% 95%',keyframes:[[0,0],[-2,-4],[-6,3],[0,-2],[0,0]].map(([y,a])=>({transform:`translateY(${y}px) rotate(${a}deg)`,easing:'ease-in-out'})),duration:1600},
    {selector:'.hs-shelf-plane',body:'.hs-shelf-body',subject:'shelf-plane',label:'Make the toy plane take off',bounds:[0,0,1,1],keyframes:[[0,0],[-3,-3],[-8,-5],[-4,2],[0,0]].map(([y,a])=>({transform:`translateY(${y}px) rotate(${a}deg)`,easing:'ease-in-out'})),duration:1700,extraAnimations:[{selector:'.hs-shelf-propeller',keyframes:[{transform:'rotate(0deg)'},{transform:'rotate(1800deg)'}],timing:{duration:1700,easing:'ease-out'}}]},
    {selector:'.hs-shelf-train',body:'.hs-shelf-body',subject:'shelf-train',label:'Roll the toy train wheels',bounds:[0,0,1,1],keyframes:[[0,0],[3,-1],[5,0],[2,0],[0,0]].map(([x,y])=>({transform:`translate(${x}px,${y}px)`,easing:'ease-in-out'})),duration:1800,extraAnimations:[
      {selector:'.hs-train-wheel',keyframes:[{transform:'translate(-50%,-50%) rotate(0deg)'},{transform:'translate(-50%,-50%) rotate(720deg)'}],timing:{duration:1800,easing:'ease-out'}},
      ...[0,1].map(i=>({selector:'.hs-train-puff-'+i,keyframes:[{opacity:0,transform:'translate(0,0) scale(.45)'},{opacity:.85,offset:.2,transform:'translate(-2px,-5px) scale(.8)'},{opacity:0,transform:'translate(-7px,-20px) scale(1.3)'}],timing:{duration:900,delay:150+i*350,easing:'ease-out'}})),
    ]},
    {selector:'.hs-route[data-critter-index="0"]',subject:'playroom-top',label:'Spin the moving top',bounds:[212/1236,140/1273,859/1236,989/1273],origin:'50% 70%',keyframes:[{transform:'rotate(-3deg) rotateY(0deg)'},{transform:'rotate(3deg) rotateY(360deg)'},{transform:'rotate(0deg) rotateY(720deg)'}],duration:1400},
    {selector:'.hs-route[data-critter-index="1"]',subject:'playroom-ball',label:'Bounce the moving ball',bounds:[230/1254,230/1254,794/1254,794/1254]},
    {selector:'.hs-bouncing-ball',body:'.hs-ball-height',subject:'playroom-beach-ball',label:'Bounce the beach ball',bounds:[0,0,1,1]},
  ]);
  return()=>{stop();background.remove();};
}
