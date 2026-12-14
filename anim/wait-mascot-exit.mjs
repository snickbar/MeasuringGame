// Freeze the visible art at its actual size before its question screen disappears.
// A container can be wide and short; its sprites must keep their own proportions.
export function captureWaitMascot(host){
 const r=host.getBoundingClientRect(),view=host.ownerDocument.defaultView;
 if(r.width<20||r.height<20||view.getComputedStyle(host).opacity==='0')return null;
 // Only art that is actually showing: a sprite hidden for lack of room (the short Team Worlds box) must not pop up in the exit copy.
 const children=[...host.children].filter(e=>e.matches('img,.mp-sprite,.qw-robot-pointing')&&view.getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0).map(source=>{
  const copy=source.cloneNode(true),s=view.getComputedStyle(source);
  for(const [name,value]of Object.entries({width:s.width,height:s.height,maxWidth:'none',maxHeight:'none',flex:'none',animation:'none',transform:s.transform,transformOrigin:s.transformOrigin,rotate:s.rotate,translate:s.translate,scale:s.scale,objectFit:s.objectFit}))copy.style.setProperty(name.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),value,'important');
  // Exit copies are frozen pictures, not new mascot instances or blank canvases.
  copy.removeAttribute('data-mascot-id');copy.querySelectorAll('[data-mascot-id]').forEach(e=>e.removeAttribute('data-mascot-id'));
  const originals=source.querySelectorAll('canvas');copy.querySelectorAll('canvas').forEach((c,i)=>c.getContext('2d').drawImage(originals[i],0,0));
  return copy;
 });
 return{left:r.left,top:r.top,width:r.width,height:r.height,right:r.right,children};
}
export function slideWaitMascot(snapshot,doc=document){
 const r=snapshot;if(!r?.children.length)return null;
 const copy=doc.createElement('div');copy.setAttribute('aria-hidden','true');copy.dataset.waitMascotExit='true';
 copy.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;display:flex;align-items:center;justify-content:center;gap:4px;pointer-events:none;z-index:60`;
 copy.append(...r.children);doc.body.append(copy);
 copy.animate([{transform:'none'},{transform:`translateX(${-(r.right+30)}px)`}],{duration:520,easing:'cubic-bezier(.45,0,.55,1)',fill:'forwards'}).finished.then(()=>copy.remove(),()=>copy.remove());
 return copy;
}
