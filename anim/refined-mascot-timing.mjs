import {bluffDrawnFrame} from './bluff-reactions.mjs';
import {monthlyDrawnFrame} from './monthly-reactions.mjs';
// One continuous action per answer. Acorns stay gone after release.
export const REFINED_MASCOTS=new Set(['bluffrefined','monthlyrefined']);
export function refinedMascotFrame(id,mood,age,key,still,variant=''){
  if(id==='bluffrefined')return bluffDrawnFrame(mood,variant,age,key,still);
  if(id==='monthlyrefined')return monthlyDrawnFrame(mood,variant,age,key,still);
  return null;
}
