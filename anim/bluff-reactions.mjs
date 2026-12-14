import {mascotNoise} from './mascot-natural-timing.mjs';

export const BLUFF_REACTIONS = {
  win:[
    {name:'grin',pose:1,bridge:[4,5],blink:11,idle:31,between:40},
    {name:'fist',pose:23,bridge:[22,25],blink:24,idle:35,between:39},
  ],
  soso:[
    {name:'shrug',pose:2,bridge:[8,9],blink:12,idle:32,between:38},
    {name:'scratch',pose:15,bridge:[17,14],blink:16,idle:36,between:42},
    {name:'study',pose:19,bridge:[21,18],blink:20,idle:37,between:44},
  ],
  lose:[
    {name:'caught',pose:3,bridge:[6,7],blink:13,idle:33,between:41},
    {name:'facepalm',pose:27,bridge:[29,26],blink:28,idle:34,between:43},
  ],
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
export const bluffExtraIdle=frame=>all.find(p=>p.pose===frame&&frame>=14);

export function bluffDrawnFrame(mood,variant,age,key,still){
  const reaction=bluffReaction(mood,variant)??BLUFF_REACTIONS[mood]?.[0];
  if(still)return reaction?.pose??0;
  // The first blink is on the neutral drawing. The scale gives nothing away.
  if(!reaction||age<0){
    const waitingBeat=((age%2700)+2700)%2700;
    return waitingBeat>=1260&&waitingBeat<1380?30:0;
  }
  const {pose,bridge,blink,idle,between}=reaction;
  if(age<120)return 0;
  if(age<240)return bridge[0];
  if(age<360)return bridge[1];

  // A small follow-through and a blink are enough to keep the tableau alive.
  // Spend a little longer on the return cel so the gesture eases into rest.
  const pace=3300+Math.round(mascotNoise(key+reaction.name)*720);
  const beat=(age-360)%pace;
  if(beat>=1760&&beat<1880)return blink;
  const gesture=beat-630;
  if(gesture>=0&&gesture<100)return between;
  if(gesture>=100&&gesture<300)return idle;
  if(gesture>=300&&gesture<460)return between;
  return pose;
}

const drawnArt=new URL('../icons/mascot-poses/bluff-drawn-reactions.webp',import.meta.url).href;
export const bluffDrawnArt=frame=>({src:drawnArt,frame,count:8,rows:6});
let preloaded;
export function preloadBluffReaction(){
  if(typeof Image==='undefined')return;
  return preloaded??=(()=>{const image=new Image();image.src=drawnArt;return image.decode().catch(()=>{preloaded=null;});})();
}
export function bluffExtraFrame(frame){
  return frame>=14&&frame<30?{src:new URL('../icons/mascot-poses/bluff-variants-v22.webp',import.meta.url).href,frame:frame-14,count:16}:null;
}
