// Fact discovery is independent of seeing/unlocking an object or scoring a guess.
export function uncoverFactEncounter(profile,key,ids){
  if(!profile||!key)return profile;
  const encounter={...profile.factEncounters?.[key]},missing=[...new Set(ids.filter(Boolean))].filter(id=>!Object.hasOwn(encounter,id));
  if(!missing.length)return profile;
  const found={...profile.objectFacts};
  for(const id of missing){const mask=factMask(found[id]),next=[0,1,2].find(i=>!(mask&(1<<i)));const index=next??(hash(key+id)%3);found[id]={...found[id],[index]:true};encounter[id]=String(index);}
  return {...profile,objectFacts:found,factEncounters:{...profile.factEncounters,[key]:encounter}};
}
function hash(s){let n=0;for(const c of s)n=(Math.imul(n,31)+c.charCodeAt(0))>>>0;return n;}
export function factMask(value){return typeof value==='number'?value&7:[0,1,2].reduce((n,i)=>n|(value?.[i]?1<<i:0),0);}
export function encounterFact(profile,key,id){const n=profile.factEncounters?.[key]?.[id];return n==null?null:Number(n);}
let loading;
export function loadObjectFacts(){return loading||=(import('./object-facts-data.mjs').then(m=>m.OBJECT_FACTS));}
