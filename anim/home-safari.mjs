import {installMovingHomeTaps} from './home-moving-taps.mjs';

export function installSafari(root,home,extras,onTap){
  const stage=root.querySelector('.hs-stage'),trees=document.createElement('div');
  trees.className='hs-safari-trees';
  const body=document.createElement('div');body.className='hs-safari-tree-body';
  const image=extras.get('stories/safari-acacias-v2.webp').cloneNode();image.alt='';image.draggable=false;
  body.appendChild(image);trees.appendChild(body);
  stage.insertBefore(trees,stage.querySelector('.hs-layer'));
  const stop=installMovingHomeTaps(root,home,onTap,[
    {selector:'.hs-route[data-critter-index="0"]',subject:'safari-butterfly',label:'Make the butterfly flutter',bounds:[257/1536,119/1024,1060/1536,829/1024],bug:true},
    {selector:'.hs-route[data-critter-index="1"]',subject:'safari-bird',label:'Make the little bird flap and bob',bounds:[307/1536,70/1024,944/1536,854/1024],speed:3,duration:1400},
  ]);
  return()=>{stop();trees.remove();};
}
