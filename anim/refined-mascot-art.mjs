const banks={bluffrefined:{base:11,count:3,poses:[1,2,3]},monthlyrefined:{base:25,count:4,poses:[1,3,6,7]}};
const loaded=new Set();let promise;
const src=id=>new URL(`../icons/mascot-poses/${id}-eyes-v9.webp`,import.meta.url).href;
export const refinedBaseCount=id=>banks[id]?.base;
export function refinedEyeFrame(id,frame){
 const b=banks[id];if(!b||frame<b.base)return null;
 const index=frame-b.base;if(index>=b.count)return null;
 return loaded.has(id)?{src:src(id),frame:index,count:b.count}:{fallback:b.poses[index]};
}
export function preloadRefinedEyes(){
 if(typeof Image==='undefined')return Promise.resolve();
 return promise||=Promise.all(Object.keys(banks).map(async id=>{const image=new Image();image.src=src(id);try{await image.decode();loaded.add(id);}catch{}}));
}
