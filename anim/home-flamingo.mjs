export const FLAMINGO_LEG_POSES=[0,3,5,7];
export const FLAMINGO_ART = ['flamingo-body-v3.webp','flamingo-standing-leg-v3.webp','flamingo-up.webp',
  ...FLAMINGO_LEG_POSES.map(i=>`flamingo-leg-v3-${i}.webp`)];

// The head, body and planted leg never swap. A single wing opens on its joint;
// only the loose leg uses a small set of drawn steps.
export function installFlamingo(element,{active,splash}) {
  const wing=element.querySelector('.p-flamingo-wing');
  let raf=0,hold=0,leg=0,mode='legs',running=false,wingBusy=false,disposed=false,wingMotion;
  const show=(kind,frame)=>{mode=kind;element.dataset.flMode=kind;element.dataset.flFrame=String(frame);if(kind==='legs')leg=frame;};
  const cancel=()=>{cancelAnimationFrame(raf);clearTimeout(hold);hold=0;wingMotion?.cancel();wingMotion=null;running=false;};
  function legs(to,done=()=>{}) {
    cancel();const from=leg,start=performance.now(),duration=Math.max(40,Math.abs(to-from)*130);running=true;
    const tick=time=>{
      if(disposed||!active())return;
      const progress=Math.min(1,(time-start)/duration),frame=from+Math.round((to-from)*progress);show('legs',frame);
      if(progress<1)raf=requestAnimationFrame(tick);else{running=false;done();}
    };raf=requestAnimationFrame(tick);
  }
  function wingStory() {
    cancel();running=true;show('wings',0);splash();
    const motion=wing.animate([
      {transform:'rotate(-12deg) rotateY(-88deg)',opacity:0},
      {transform:'rotate(-5deg) rotateY(-28deg)',opacity:1,offset:.22},
      {transform:'rotate(0deg) rotateY(0deg)',opacity:1,offset:.42},
      {transform:'rotate(-2deg) rotateY(-12deg)',opacity:1,offset:.65},
      {transform:'rotate(-6deg) rotateY(-40deg)',opacity:1,offset:.84},
      {transform:'rotate(-12deg) rotateY(-88deg)',opacity:0}
    ],{duration:1500,easing:'ease-in-out',fill:'both'});
    wingMotion=motion;
    motion.onfinish=()=>{if(disposed||wingMotion!==motion)return;wingMotion=null;motion.cancel();show('legs',0);running=false;wingBusy=false;};
  }
  const wings=()=>{
    if(disposed||!active()||wingBusy)return false;
    wingBusy=true;cancel();
    if(mode==='legs'&&leg>0)legs(0,wingStory);else wingStory();
    return true;
  };
  const swapLegs=()=>{
    if(disposed||!active()||running||hold||wingBusy)return;
    legs(3,()=>{hold=setTimeout(()=>{hold=0;if(active())legs(0);},4500+Math.random()*2500);});
  };
  const stop=()=>{cancel();hold=0;wingBusy=false;show('legs',0);};
  show('legs',0);
  return {wings,swapLegs,stop,cleanup(){disposed=true;stop();}};
}
