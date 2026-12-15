import {mascotNoise} from './mascot-natural-timing.mjs';

// The extra half-beat is shared by the drawn release and the flying acorn.
export const MONTHLY_ACORN_PAUSE_MS=500;
const settledAt=2400;
const pauseAt=1000;
const cheerWindupAt=1030;
export const MONTHLY_MIXED_RELEASE_MS=1040;
const mixedReachAt=MONTHLY_MIXED_RELEASE_MS+MONTHLY_ACORN_PAUSE_MS-260;

// New gestures happen after the existing acorn release, never by replaying it.
const extra=(name,offset,start)=>({name,pose:30+offset,bridge:[32+offset,29+offset],blink:31+offset,start});
export const MONTHLY_REACTIONS={
  pleased:[{name:'thumb',pose:3},extra('proud',0,2100)],
  cheer:[{name:'hop',pose:3},extra('pump',4,2100)],
  puzzled:[{name:'scratch',pose:73},extra('shrug',8,1320),extra('think',12,1320)],
  deflated:[{name:'droop',pose:6},extra('sheepish',16,2100)],
};
const all=Object.values(MONTHLY_REACTIONS).flat(),choices=new Map(),bags=new Map(),last=new Map(),runs=new WeakMap();let runSequence=0,preloaded;
export function monthlyReactionKey(run,index){
  if(!runs.has(run))runs.set(run,++runSequence);
  return [run.key,run.level,run.runId||runs.get(run),index].join(':');
}
export function pickMonthlyReaction(mood,key,random=Math.random){
  const pool=MONTHLY_REACTIONS[mood];if(!pool)return '';
  const signature=mood+':'+key;if(choices.has(signature))return choices.get(signature);
  let bag=bags.get(mood);
  if(!bag?.length){bag=pool.map(r=>r.name);for(let i=bag.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[bag[i],bag[j]]=[bag[j],bag[i]];}if(bag[0]===last.get(mood)&&bag.length>1)[bag[0],bag[1]]=[bag[1],bag[0]];bags.set(mood,bag);}
  const name=bag.shift();choices.set(signature,name);last.set(mood,name);if(choices.size>256)choices.delete(choices.keys().next().value);return name;
}
export const monthlyReaction=(mood,variant)=>(MONTHLY_REACTIONS[mood]||[]).find(r=>r.name===variant);
export const monthlyExtraIdle=frame=>all.find(r=>r.blink!==undefined&&r.pose===frame);
export function monthlyExtraFrame(frame){return frame>=29&&frame<49?{src:new URL('../icons/mascot-poses/monthly-variants-v23.webp',import.meta.url).href,frame:frame-29,count:20}:null;}

// Each row is blink, follow-through, and the drawing shared by the way in
// and the way out. The held acorn appears only in the appropriate rows.
export const MONTHLY_DRAWN_IDLES={
  0:[49,50,61],
  1:[1,54,65],
  3:[3,51,62],
  4:[72,55,66],
  6:[27,52,63],
  7:[28,53,64],
  30:[31,56,67],
  34:[35,57,68],
  38:[39,58,69],
  42:[43,59,70],
  46:[47,60,71],
  73:[74,75,76],
};

export const MONTHLY_ROUND_FOLLOW_THROUGH={
  thumb:[62,86,77],
  proud:[67,87,78],
  pump:[68,88,79],
  scratch:[76,89,80],
  shrug:[69,90,81],
  think:[70,91,82],
  droop:[63,92,83],
  sheepish:[71,93,84],
  hop:[62,94,85],
};

function monthlyDrawnIdle(pose,age,key,followThrough){
  const [blink,gesture,between]=MONTHLY_DRAWN_IDLES[pose];
  const pace=3300+Math.round(mascotNoise(key)*720);
  const beat=age%pace;
  if(followThrough){
    const [lead,reach,peak]=followThrough;
    if(beat>=430&&beat<550)return lead;
    if(beat>=550&&beat<690)return reach;
    if(beat>=690&&beat<1030)return peak;
    if(beat>=1030&&beat<1170)return reach;
    if(beat>=1170&&beat<1320)return lead;
    if(beat>=1990&&beat<2110)return blink;
    return pose;
  }
  if(beat>=640&&beat<760)return between;
  if(beat>=760&&beat<990)return gesture;
  if(beat>=990&&beat<1150)return between;
  if(beat>=1990&&beat<2110)return blink;
  return pose;
}

const roundActions={
  pleased:[[700,9],[820,10],[940,1],[1300,11],[1420,12],[1540,2],[1700,13],[1820,14],[1980,3]],
  deflated:[[700,15],[820,16],[940,4],[1300,17],[1420,18],[1540,5],[1700,19],[1820,20],[1980,6]],
  puzzled:[[700,21],[820,22],[1000,23],[MONTHLY_MIXED_RELEASE_MS,97],[1180,98],[1320,73]],
  cheer:[[1080,24],[1200,8],[1360,24],[1460,14],[1570,3]],
};
export function monthlyDrawnFrame(mood,variant,age,key,still){
  const round=Boolean(variant)||key.endsWith(':toss');
  const action=roundActions[mood];
  if(!action)return still?0:monthlyDrawnIdle(0,Math.max(0,age),key);

  const reaction=monthlyReaction(mood,variant);
  const rest={pleased:1,cheer:1,puzzled:7,deflated:4}[mood];
  const end=round?reaction?.pose??action.at(-1)[1]:rest;
  if(still)return end;
  if(!round)return monthlyDrawnIdle(rest,Math.max(0,age),key);

  if(mood==='puzzled'&&age>=mixedReachAt&&age<MONTHLY_MIXED_RELEASE_MS+MONTHLY_ACORN_PAUSE_MS){
    return age<mixedReachAt+140?95:96;
  }

  // Play the initial reaction promptly, then add time to read the held
  // expression before following through into the synchronized release.
  const windupAge=age-cheerWindupAt;
  if(mood==='cheer'&&windupAge>=0&&windupAge<MONTHLY_ACORN_PAUSE_MS){
    return windupAge<120||windupAge>=MONTHLY_ACORN_PAUSE_MS-120?61:50;
  }
  if(age>=pauseAt)age=Math.max(pauseAt,age-MONTHLY_ACORN_PAUSE_MS);
  const followThrough=MONTHLY_ROUND_FOLLOW_THROUGH[reaction?.name??MONTHLY_REACTIONS[mood][0].name];
  if(reaction?.bridge&&age>=reaction.start){
    const elapsed=age-reaction.start;
    if(elapsed<140)return reaction.bridge[0];
    if(elapsed<300)return reaction.bridge[1];
    return monthlyDrawnIdle(end,elapsed-300,key,followThrough);
  }
  if(age>=settledAt)return monthlyDrawnIdle(end,age-settledAt,key,followThrough);

  let frame=0;
  for(const [time,next] of action){
    if(age<time)break;
    frame=next;
  }
  return frame;
}

const drawnArt=new URL('../icons/mascot-poses/monthly-drawn-reactions.webp',import.meta.url).href;
export const monthlyDrawnArt=frame=>({src:drawnArt,frame,count:10,rows:10});
export function preloadMonthlyReaction(){
  if(typeof Image==='undefined')return;
  return preloaded??=(()=>{const image=new Image();image.src=drawnArt;return image.decode().catch(()=>{preloaded=null;});})();
}
