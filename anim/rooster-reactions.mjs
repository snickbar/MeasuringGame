import {timelineFrame} from './mascot-action-timing.mjs';
import {mascotNoise} from './mascot-natural-timing.mjs';

const art=new URL('../icons/mascot-poses/rooster-drawn-reactions.webp',import.meta.url).href;
export const roosterArt=frame=>({src:art,frame,count:8,rows:7});
let ready;
export function preloadRooster(){
  if(typeof Image==='undefined')return;
  return ready??=(()=>{const image=new Image();image.src=art;return image.decode().catch(()=>{ready=null;});})();
}

// Original entrances play once. The apex of the jump and the falling
// feather stay in those entrances, outside the grounded follow-throughs.
const rounds={
  3:{route:[[17,120],[18,130],[3,300]],rest:3,mid:43,gesture:34,blink:3},
  4:{route:[[19,120],[20,100],[4,130],[20,100],[19,120],[44,110]],rest:35,mid:44,gesture:55,blink:35},
  5:{route:[[21,130],[22,130]],rest:5,mid:45,gesture:36,blink:5},
  6:{route:[[23,120],[24,130]],rest:6,mid:46,gesture:37,blink:6},
  7:{route:[[25,130],[26,130]],rest:7,mid:47,gesture:38,blink:7},
  8:{route:[[27,140],[28,140]],rest:8,mid:48,gesture:39,blink:49},
  9:{route:[[27,130],[28,130],[29,140],[30,160]],rest:9,mid:50,gesture:40,blink:51},
  10:{route:[[25,130],[26,140],[32,150]],rest:10,mid:52,gesture:41,blink:10},
};

export function roosterFrame(selected,mood,age,key,still,variant){
  if(mood==='idle'){
    if(still||age<0)return 0;
    const beat=age%(4500+Math.round(mascotNoise(key)*900));
    return timelineFrame([[0,920],[42,130],[33,330],[42,150],[0,900],[53,115],[0,Infinity]],beat);
  }
  const result=rounds[variant.startsWith('perfect')?4:variant.startsWith('finish')?3:selected]??rounds[3];
  const {route,rest,mid,gesture,blink}=result;
  if(still)return rest;
  if(age<0)return 0;
  const entrance=variant.endsWith('-rest')?[]:[[0,190],...route];
  const landed=entrance.reduce((total,[,duration])=>total+duration,0);
  if(age<landed)return timelineFrame(entrance,age);
  const beat=(age-landed)%(3500+Math.round(mascotNoise(key)*750));
  return timelineFrame([[rest,490],[mid,145],[gesture,360],[mid,180],[rest,770],[blink,115],[rest,Infinity]],beat);
}
