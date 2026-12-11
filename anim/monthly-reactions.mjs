// New gestures happen after the existing acorn release, never by replaying it.
const extra=(name,offset,start)=>({name,pose:30+offset,bridge:[32+offset,29+offset],blink:31+offset,start});
export const MONTHLY_REACTIONS={
  pleased:[{name:'thumb',pose:3},extra('proud',0,2100)],
  cheer:[{name:'hop',pose:3},extra('pump',4,2100)],
  puzzled:[{name:'scratch',pose:7},extra('shrug',8,1040),extra('think',12,1040)],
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
export function monthlyVariantFrame(mood,variant,age,still){
  const r=monthlyReaction(mood,variant);if(r?.blink===undefined)return null;
  if(still)return r.pose;if(age<r.start)return null;
  return age<r.start+140?r.bridge[0]:age<r.start+300?r.bridge[1]:r.pose;
}
export function monthlySettledAt(variant){const r=all.find(r=>r.name===variant&&r.start!==undefined);return r?r.start+300:2400;}
export function preloadMonthlyReaction(mood,variant){
  if(typeof Image==='undefined'||monthlyReaction(mood,variant)?.blink===undefined)return;
  return preloaded??=(()=>{const image=new Image();image.src=monthlyExtraFrame(29).src;return image.decode().catch(()=>{preloaded=null;});})();
}
