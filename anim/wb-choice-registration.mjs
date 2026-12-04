// Skull spans (temple to cheek, excluding ears, trunk, hands and props),
// reviewed in the 352px source cells. Raised limbs must not determine scale.
const headWidths={
  elephant:[107,100,122,107,103,120,105,119,100,90,98,95,104,87,105,112,122,114,113],
  mouse:[115,110,105,113,109,104,98,115,108,110,108,107,108,105,106,115,109,112,111],
};
export function wbChoiceScale(animal,frame){
  const widths=headWidths[animal];
  if(!widths||frame<0||frame>=26)return 1;
  const index=frame>=19?frame-19:frame;
  // The same physical skull width in every stance, including the held poses.
  // A blink uses its pose's exact registration, so closing eyes cannot resize it.
  return widths[0]/widths[index];
}
export const wbChoiceHeadWidths=animal=>[...headWidths[animal]];
