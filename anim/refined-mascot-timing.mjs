import {mascotNoise} from './mascot-natural-timing.mjs';
// One continuous action per answer. Acorns stay gone after release.
export const REFINED_MASCOTS=new Set(['bluffrefined','monthlyrefined']);
const at=(age,steps)=>{let frame=steps[0][1];for(const [time,next]of steps){if(age<time)break;frame=next;}return frame;};
function settled(id,end,age,key){
 const period=3600+mascotNoise(id+key+'blink')*1900,t=(age+period-1600-mascotNoise(id+key+'first')*700)%period,blink=t>period-160;
 if(id==='bluffrefined')return end; // continuous renderer owns pose-preserving blinks
 if(end===1||end===3)return blink?end:end===1?25:26;
 if(end===6)return blink?27:6;
 if(end===7)return blink?28:t>period-900&&t<period-790?22:7;
 if(end===4)return t>period-160?16:4;
 return end;
}
export function refinedMascotFrame(id,mood,age,key,still){
  if(id==='bluffrefined'){
    const end={win:1,soso:2,lose:3}[mood]??0;
    if(still)return end;
    const bridge={win:[4,5],soso:[8,9],lose:[6,7]}[mood];
    if(age>=1800)return settled(id,end,age-1800,key);
    return bridge?at(age,[[0,0],[120,bridge[0]],[240,bridge[1]],[360,end]]):0;
  }
  if(id!=='monthlyrefined')return null;
  const end={pleased:3,deflated:6,puzzled:7,cheer:8}[mood]??0;
  if(still)return mood==='pleased'&&!key.endsWith(':toss')?1:mood==='deflated'&&!key.endsWith(':toss')?4:end;
  if(age<0)return 0;
  const toss=key.endsWith(':toss');
  if(age>=2400){const rest=mood==='pleased'?(toss?3:1):mood==='deflated'?(toss?6:4):mood==='puzzled'?7:mood==='cheer'?3:0;return settled(id,rest,age-2400,key);}
  if(mood==='pleased')return at(age,[[0,0],[700,9],[820,10],[940,1],...(toss?[[1300,11],[1420,12],[1540,2],[1700,13],[1820,14],[1980,3]]:[])]);
  if(mood==='deflated')return at(age,[[0,0],[700,15],[820,16],[940,4],...(toss?[[1300,17],[1420,18],[1540,5],[1700,19],[1820,20],[1980,6]]:[])]);
  if(mood==='puzzled')return at(age,[[0,0],[700,21],[820,22],[1080,7]]);
  // The generated first cheer step retained a thinking gesture; do not play it.
  // The arms-open connecting drawing starts exactly as the acorn leaves.
  if(mood==='cheer')return at(age,[[0,0],[1080,24],[1200,8],[1360,24],[1460,14],[1570,3]]);
  return 0;
}
