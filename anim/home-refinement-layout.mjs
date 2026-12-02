// Authored adjustments preserve the source metadata and each subject's foot anchor.
export function refinedHomeLayout(scene,art,viewport){
 const target={corgi:1.25,underwater:1.15}[scene];if(!target)return art;
 const room=viewport?scene==='underwater'?Math.min(1,Math.max(0,(viewport.width/viewport.height-.38)/.08)):Math.min(1,Math.max(.45,(viewport.width/viewport.height-.32)/.11)):1,factor=1+(target-1)*room;
 const old=art.hero,hero={...old},height=old.w/100*704*old.sh/old.sw;
 hero.w=old.w*factor;hero.x=old.x+(old.w-hero.w)*old.ox/100-(scene==='corgi'?2:.5+4*room);
 hero.y=old.y+height*(1-factor)*old.oy/100/1520*100;
 return {...art,hero,...(scene==='corgi'?{hero2:{...art.hero2,x:art.hero2.x+2}}:{})};
}
