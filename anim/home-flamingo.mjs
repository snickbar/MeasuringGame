import {FLAMINGO_POSES} from './home-flamingo-art.mjs';
export const FLAMINGO_ART=Object.values(FLAMINGO_POSES).map(p=>p.file);
export const FLAMINGO_LEG_POSES=['one','leg-mid','two'];
const WINGS=['one','wing-mid','up'];
export const flamingoWingFrame=t=>t<120?0:t<320?1:t<1100?2:t<1300?1:0;

// Complete birds preserve the neck, wing and leg joins throughout the movement.
export function installFlamingo(element,{active,splash}) {
  let raf=0,hold=0,leg=0,mode='legs',running=false,wingBusy=false,disposed=false;
  const show=(kind,frame)=>{mode=kind;element.dataset.flMode=kind;element.dataset.flFrame=String(frame);element.dataset.flPose=(kind==='legs'?FLAMINGO_LEG_POSES:WINGS)[frame];if(kind==='legs')leg=frame;};
  const cancel=()=>{cancelAnimationFrame(raf);raf=0;clearTimeout(hold);hold=0;running=false;};
  function legs(to,done=()=>{}) {
    cancel();const from=leg,start=performance.now(),duration=Math.max(40,Math.abs(to-from)*180);running=true;
    const tick=time=>{
      if(disposed||!active()){stop();return;}
      const progress=Math.min(1,Math.max(0,(time-start)/duration));show('legs',from+Math.round((to-from)*progress));
      if(progress<1)raf=requestAnimationFrame(tick);else{raf=0;running=false;done();}
    };raf=requestAnimationFrame(tick);
  }
  function wingStory() {
    cancel();running=true;show('wings',0);splash();const start=performance.now();
    const tick=time=>{
      if(disposed||!active()){stop();return;}
      const elapsed=time-start;show('wings',flamingoWingFrame(elapsed));
      if(elapsed<1440)raf=requestAnimationFrame(tick);else{raf=0;running=false;wingBusy=false;show('legs',0);}
    };raf=requestAnimationFrame(tick);
  }
  const wings=()=>{
    if(disposed||!active()||wingBusy)return false;
    wingBusy=true;cancel();
    if(mode==='legs'&&leg>0)legs(0,wingStory);else wingStory();
    return true;
  };
  const swapLegs=()=>{
    if(disposed||!active()||running||hold||wingBusy)return;
    legs(2,()=>{hold=setTimeout(()=>{hold=0;if(active())legs(0);},4500+Math.random()*2500);});
  };
  function stop(){cancel();wingBusy=false;show('legs',0);}
  show('legs',0);
  return {wings,swapLegs,stop,cleanup(){disposed=true;stop();}};
}
