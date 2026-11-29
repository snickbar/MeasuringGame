// The top visitor is independent of the stationary stack. Its complete head
// expressions share one box. The plain abdomen carries no painted-in wings;
// the same visible pair hinges above it throughout the reaction.
export function decorateGardenLadybug({hop,img,base,W,H,extras}){
  const place=(node,x,y,w,h)=>{node.style.cssText=`left:${x/W*100}%;top:${y/H*100}%;width:${w/W*100}%;height:${h/H*100}%`;return node;};
  const art=(name,cls,x,y,w,h,parent)=>{
    const image=extras.get(`stories/garden-lady-${name}-${name==='body'?'v3':'v2'}.webp`).cloneNode();image.alt='';image.draggable=false;image.className=cls;place(image,x,y,w,h);parent.appendChild(image);return image;
  };
  // Keep the lower original artwork untouched. A complete support bug fills
  // the overlap that used to be hidden behind the painted-in top character.
  img.style.clipPath=`inset(${410/1642*100}% 0 0 0)`;
  art('support','hs-garden-lady-support',base.x,base.y+252,base.w,185,hop);
  const flyer=document.createElement('div');flyer.className='hs-garden-lady-top';hop.appendChild(flyer);
  art('body','hs-garden-lady-body',base.x+42,base.y+139,256,146,flyer);
  for(const expression of ['open','blink','wink'])art(expression,`hs-garden-lady-face hs-lady-face-${expression}`,base.x,base.y,188,245,flyer);
  return {flyer};
}
