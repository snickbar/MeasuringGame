export const FLAMINGO_ART = ['flamingo-body-v3.webp','flamingo-standing-leg-v3.webp',
  ...Array.from({length:8},(_,i)=>`flamingo-leg-v3-${i}.webp`),
  ...Array.from({length:14},(_,i)=>`flamingo-wing-v3-${i}.webp`)];

export function flamingoWingFrame(time) {
  if(time<560)return Math.max(0,Math.min(13,Math.floor(time/40)));
  if(time<900)return 13;
  if(time<1140)return 13-Math.min(3,Math.floor((time-900)/60));
  if(time<1380)return 10+Math.min(3,Math.floor((time-1140)/60));
  if(time<1700)return 13;
  return Math.max(0,13-Math.floor((time-1700)/40));
}

// Every pose shares one canvas and one planted-foot anchor. Leg changes keep
// the entire resting upper body still instead of swapping complete birds.
export function installFlamingo(element,{active,splash}) {
  let raf=0,hold=0,leg=0,mode='legs',running=false,wingBusy=false,disposed=false;
  const show=(kind,frame)=>{mode=kind;element.dataset.flMode=kind;element.dataset.flFrame=String(frame);if(kind==='legs')leg=frame;};
  const cancel=()=>{cancelAnimationFrame(raf);clearTimeout(hold);hold=0;running=false;};
  function legs(to,done=()=>{}) {
    cancel();const from=leg,start=performance.now(),duration=Math.max(40,Math.abs(to-from)*65);running=true;
    const tick=time=>{
      if(disposed||!active())return;
      const progress=Math.min(1,(time-start)/duration),frame=from+Math.round((to-from)*progress);show('legs',frame);
      if(progress<1)raf=requestAnimationFrame(tick);else{running=false;done();}
    };raf=requestAnimationFrame(tick);
  }
  function wingStory() {
    cancel();const start=performance.now();running=true;show('wings',0);splash();
    const tick=time=>{
      if(disposed||!active())return;
      const elapsed=time-start;
      if(elapsed>=2300){show('legs',0);running=false;wingBusy=false;return;}
      const frame=flamingoWingFrame(elapsed);if(element.dataset.flFrame!==String(frame))show('wings',frame);
      raf=requestAnimationFrame(tick);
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
    legs(7,()=>{hold=setTimeout(()=>{hold=0;if(active())legs(0);},4500+Math.random()*2500);});
  };
  const stop=()=>{cancel();hold=0;wingBusy=false;show('legs',0);};
  show('legs',0);
  return {wings,swapLegs,stop,cleanup(){disposed=true;stop();}};
}
