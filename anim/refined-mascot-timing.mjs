// One continuous action per answer. Acorns stay gone after release.
export const REFINED_MASCOTS=new Set(['bluffrefined','monthlyrefined']);
const at=(age,steps)=>{let frame=steps[0][1];for(const [time,next]of steps){if(age<time)break;frame=next;}return frame;};
export function refinedMascotFrame(id,mood,age,key,still){
  if(id==='bluffrefined'){
    const end={win:1,soso:2,lose:3}[mood]??0;
    if(still)return end;
    const bridge={win:[4,5],soso:[8,9],lose:[6,7]}[mood];
    return bridge?at(age,[[0,0],[120,bridge[0]],[240,bridge[1]],[360,end]]):0;
  }
  if(id!=='monthlyrefined')return null;
  const end={pleased:3,deflated:6,puzzled:7,cheer:8}[mood]??0;
  if(still)return end;
  if(age<0)return 0;
  const toss=key.endsWith(':toss');
  if(mood==='pleased')return at(age,[[0,0],[700,9],[820,10],[940,1],...(toss?[[1300,11],[1420,12],[1540,2],[1700,13],[1820,14],[1980,3]]:[])]);
  if(mood==='deflated')return at(age,[[0,0],[700,15],[820,16],[940,4],...(toss?[[1300,17],[1420,18],[1540,5],[1700,19],[1820,20],[1980,6]]:[])]);
  if(mood==='puzzled')return at(age,[[0,0],[700,21],[820,22],[1080,7]]);
  // The generated first cheer step retained a thinking gesture; do not play it.
  // The arms-open connecting drawing starts exactly as the acorn leaves.
  if(mood==='cheer')return at(age,[[0,0],[1080,24],[1200,8]]);
  return 0;
}
