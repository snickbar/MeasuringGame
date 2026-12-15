import {timelineFrame} from './mascot-action-timing.mjs';
import {mascotNoise} from './mascot-natural-timing.mjs';

const art=new URL('../icons/mascot-poses/rooster-drawn-reactions.webp',import.meta.url).href;
export const roosterArt=frame=>({src:art,frame,count:8,rows:11});
let ready;
export function preloadRooster(){
  if(typeof Image==='undefined')return;
  return ready??=(()=>{const image=new Image();image.src=art;return image.decode().catch(()=>{ready=null;});})();
}

// Each result tells a short story and settles into its own expression.
// Big actions only occur in the entrance, including the loose feather.
const rounds={
  3:{route:[[17,120],[65,160],[66,440],[67,170]],rest:64,idle:[[83,115]]},
  4:{route:[[19,140],[68,115],[20,105],[4,130],[20,105],[68,130],[44,150],[69,180]],rest:64,idle:[[83,115]]},
  5:{route:[[21,130],[70,165],[71,510],[72,145]],rest:5,idle:[[72,150],[70,250],[72,155]]},
  6:{route:[[23,120],[73,135],[24,115],[6,520],[74,170],[73,140],[72,140]],rest:5,idle:[[72,145],[70,240],[72,150]]},
  7:{route:[[25,135],[75,145],[26,140],[7,560],[75,170],[72,150]],rest:5,idle:[[72,145],[70,240],[72,150]]},
  8:{route:[[77,160],[27,145],[28,160],[48,120],[78,330],[79,155]],rest:8,idle:[[79,150],[49,150],[79,150]]},
  9:{route:[[77,160],[27,150],[28,145],[29,150],[30,165]],rest:9,idle:[[50,145],[51,170],[50,155]]},
  10:{route:[[77,150],[80,145],[32,145],[10,460],[81,280]],rest:82,idle:[[84,150]]},
};

const waiting=[
  [0,950],[57,145],[58,135],[59,120],[60,115],[61,145],
  [60,100],[61,130],[62,125],[63,155],[58,115],[57,130],[56,145],[0,730],[53,110],[0,Infinity],
];

export function roosterFrame(selected,mood,age,key,still,variant=''){
  if(mood==='idle'){
    if(still||age<0)return 0;
    return timelineFrame(waiting,age%(4900+Math.round(mascotNoise(key)*1000)));
  }
  const result=rounds[variant.startsWith('perfect')?4:variant.startsWith('finish')?3:selected]??rounds[3];
  const {route,rest,idle}=result;
  if(still)return rest;
  if(age<0)return 0;
  const settleAge=variant.endsWith('-rest')?0:190+route.reduce((total,[,duration])=>total+duration,0);
  if(age<settleAge)return timelineFrame([[0,190],...route],age);
  const beat=(age-settleAge)%(3100+Math.round(mascotNoise(key)*900));
  return timelineFrame([[rest,780],...idle,[rest,Infinity]],beat);
}
