// Reuse fixed artwork and move its existing joints. No new pictures or game state.
export const RIG_REACTIONS={
 rabbit:{intro:['wave','hello'],cheer:['hop','pump'],offer:['palm','beckon','watch'],sad:['droop','watch']},
 chameleon:{tap:['wiggle','wave','bounce'],win:['hooray','proud'],lose:['droop','bashful'],land:['flutter','nod']},
 survival:{safe:['slash','salute'],miss:['scorch','shrug'],saved:['block','nod'],record:['leap','pump']}
};
export function createRigReactionPicker(random=Math.random){
 const bags=new Map(),last=new Map(),chosen=new Map();
 return (group,kind,key='')=>{
  const pool=RIG_REACTIONS[group]?.[kind];if(!pool)return 0;
  const channel=group+':'+kind,signature=channel+':'+key;
  if(key&&chosen.has(signature))return chosen.get(signature);
  let bag=bags.get(channel);if(!bag?.length){bag=pool.map((_,i)=>i);bags.set(channel,bag);}
  const fresh=bag.filter(i=>i!==last.get(channel)),options=fresh.length?fresh:bag,pick=options[Math.min(options.length-1,Math.floor(random()*options.length))];
  bag.splice(bag.indexOf(pick),1);last.set(channel,pick);
  if(key){chosen.set(signature,pick);if(chosen.size>512)chosen.delete(chosen.keys().next().value);}
  return pick;
 };
}
export const chooseRigReaction=createRigReactionPicker();
