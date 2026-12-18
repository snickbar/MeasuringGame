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
  3:{route:[[86,110],[65,135],[66,410],[67,125],[87,140],[69,130]],rest:64,idle:[[83,115]]},
  4:{route:[[19,110],[68,100],[20,100],[4,120],[20,100],[68,130],[44,110],[19,120],[69,150]],rest:64,idle:[[83,115]]},
  5:{route:[[70,155],[71,460],[72,145]],rest:5,idle:[[72,150],[70,250],[72,155]]},
  6:{route:[[23,120],[74,125],[73,115],[6,460],[73,110],[74,130],[23,115],[72,125]],rest:5,idle:[[72,145],[70,240],[72,150]]},
  7:{route:[[25,125],[26,125],[7,515],[75,155],[72,150]],rest:5,idle:[[72,145],[70,240],[72,150]]},
  8:{route:[[77,160],[27,145],[28,160],[48,120],[78,330],[79,155]],rest:8,idle:[[79,150],[49,150],[79,150]]},
  9:{route:[[77,160],[27,150],[28,145],[29,150],[30,165]],rest:9,idle:[[50,145],[51,170],[50,155]]},
  10:{route:[[77,150],[80,145],[32,145],[10,460],[81,240],[76,145]],rest:82,idle:[[84,150]]},
};

const waiting=[
  [0,950],[56,95],[57,115],[58,110],[85,95],[59,95],[61,100],[60,100],
  [61,125],[60,105],[61,100],[85,105],[62,130],[63,115],[56,130],[0,730],[53,110],[0,Infinity],
];

export function roosterFrame(selected,mood,age,key,still,variant=''){
  if(mood==='idle'){
    if(still||age<0)return 0;
    if(variant==='lock-in')return timelineFrame([[0,60],[56,75],[57,95],[56,79],[0,Infinity]],age);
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
