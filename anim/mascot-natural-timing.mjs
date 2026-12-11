// Stable variation: redraws preserve the gesture, new rounds/repeats vary pace.
export function mascotNoise(key){
 let n=2166136261;for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619);
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
export function mascotBreathStyle(id,key){
 return `--mp-breath-ms:${Math.round(3100+mascotNoise(id+key+'breath')*1700)}ms;--mp-breath-phase:${-Math.round(mascotNoise(id+key+'phase')*3200)}ms;`;
}
