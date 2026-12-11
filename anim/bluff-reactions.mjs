// Only the four missing gestures need extra art. The original three keep their
// registered bodies, connecting drawings and facial idles.
const extra = (name, offset) => ({name, pose:15+offset, bridge:name==='fist'?[14+offset,17+offset]:[17+offset,14+offset], blink:16+offset});
export const BLUFF_REACTIONS = {
  win:[{name:'grin',pose:1,bridge:[4,5]},extra('fist',8)],
  soso:[{name:'shrug',pose:2,bridge:[8,9]},extra('scratch',0),extra('study',4)],
  lose:[{name:'caught',pose:3,bridge:[6,7]},extra('facepalm',12)],
};
const all=Object.values(BLUFF_REACTIONS).flat(),choices=new Map(),last=new Map(),bags=new Map();
export function pickBluffReaction(mood,key='',random=Math.random){
  const pool=BLUFF_REACTIONS[mood]||BLUFF_REACTIONS.soso,signature=mood+':'+key;
  if(choices.has(signature))return choices.get(signature);
  let bag=bags.get(mood);
  if(!bag?.length){
    bag=pool.map(p=>p.name);
    for(let i=bag.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[bag[i],bag[j]]=[bag[j],bag[i]];}
    if(bag[0]===last.get(mood)&&bag.length>1)[bag[0],bag[1]]=[bag[1],bag[0]];
    bags.set(mood,bag);
  }
  const pick=bag.shift();
  choices.set(signature,pick);last.set(mood,pick);
  if(choices.size>256)choices.delete(choices.keys().next().value);
  return pick;
}
export function bluffReaction(mood,variant){return (BLUFF_REACTIONS[mood]||[]).find(p=>p.name===variant);}
export const bluffExtraIdle=frame=>all.find(p=>p.pose===frame&&p.blink!==undefined);
let preloaded;
export function preloadBluffReaction(mood,variant){
  if(typeof Image==='undefined'||bluffReaction(mood,variant)?.blink===undefined)return;
  // Start the one small download while the scale plays, before a raised hand
  // first needs it. The three original gestures do not fetch the extra bank.
  return preloaded??=(()=>{const image=new Image();image.src=bluffExtraFrame(14).src;return image.decode().catch(()=>{preloaded=null;});})();
}
export function bluffExtraFrame(frame){
  return frame>=14&&frame<30?{src:new URL('../icons/mascot-poses/bluff-variants-v22.webp',import.meta.url).href,frame:frame-14,count:16}:null;
}
