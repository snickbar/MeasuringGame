// Separate the tiny painted sky silhouettes at runtime. Only these clear-sky
// rectangles are repaired; the approved scenery and source files remain intact.
const regions={
 ants:[[157,579,37,19],[134,610,27,14],[664,581,24,15],[682,612,34,20],[66,625,28,16]],
 giraffe:[[55,623,48,28],[29,664,34,17],[688,630,28,17],[712,663,41,25]],
 lighthouse:[[156,582,37,18],[133,613,28,13],[663,582,24,16],[681,613,34,20],[63,626,31,17]],
};
export function installPaintedBirds(root,scene,plate){
 const boxes=regions[scene];if(!boxes)return()=>{};
 const stage=root.querySelector('.hs-stage'),group=document.createElement('div');group.className='hs-painted-birds';
 // Only the small sky patches are copied out of the picture (copying the whole picture made startup slow on phones).
 const source={width:plate.naturalWidth,height:plate.naturalHeight},piece=document.createElement('canvas'),ctx=piece.getContext('2d',{willReadFrequently:true});
 const refH=scene==='lighthouse'?1843:1842,refW=scene==='lighthouse'?853:854;
 for(const [i,box]of boxes.entries()){
  const [x,y,w,h]=box.map((n,j)=>Math.round(n*(j%2?source.height/refH:source.width/refW)));
  piece.width=w;piece.height=h;ctx.drawImage(plate,x,y,w,h,0,0,w,h);
  const original=ctx.getImageData(0,0,w,h),clean=new ImageData(w,h),delta=[];let peak=0,color=[90,153,189];
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
   const p=(yy*w+xx)*4,t=xx*4,b=((h-1)*w+xx)*4;let diff=0;
   for(let c=0;c<3;c++){clean.data[p+c]=Math.round(original.data[t+c]+(original.data[b+c]-original.data[t+c])*yy/(h-1));diff=Math.max(diff,Math.abs(original.data[p+c]-clean.data[p+c]));}
   clean.data[p+3]=255;delta.push(diff);if(diff>peak){peak=diff;color=[...original.data.slice(p,p+3)];}
  }
  const patch=document.createElement('canvas');patch.width=w;patch.height=h;patch.className='hs-painted-sky-patch';patch.getContext('2d').putImageData(clean,0,0);
  const position=`left:${x/source.width*100}%;top:${y/source.height*100}%;width:${w/source.width*100}%;height:${h/source.height*100}%;`;
  patch.style.cssText=position;group.appendChild(patch);
  const sprite=document.createElement('canvas');sprite.width=w;sprite.height=h;const ink=new ImageData(w,h);
  for(let p=0;p<delta.length;p++){ink.data.set(color,p*4);ink.data[p*4+3]=delta[p]>3?Math.min(255,delta[p]/peak*255):0;}sprite.getContext('2d').putImageData(ink,0,0);
  const bird=document.createElement('div');bird.className='hs-painted-bird';bird.style.cssText=position+`--bird-delay:${-i*2.1}s;--bird-drift:${i%2?-14:18}px;--bird-cycle:${22+i*2}s;--bird-flap:${1.3+i*.19}s`;
  const url=sprite.toDataURL();
  for(let side=0;side<2;side++){const wing=document.createElement('i');wing.className='hs-painted-bird-wing hs-painted-bird-wing-'+side;wing.style.backgroundImage=`url("${url}")`;bird.appendChild(wing);}
  group.appendChild(bird);
 }
 stage.insertBefore(group,stage.querySelector('.hs-layer'));
 return()=>group.remove();
}
