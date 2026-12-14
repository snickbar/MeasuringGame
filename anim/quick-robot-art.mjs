import {ROBOT_COLUMNS,ROBOT_ROWS,ROBOT_DANCE_HOLD,ROBOT_PODIUM_INTRO} from './robot-action-timing.mjs';

export const ROBOT_ART = new URL('./mode-mascots/quick-robot-expressions.webp',import.meta.url).href;
let ready;
export function preloadQuickRobot() {
  return ready ||= (async()=>{
    const art=new Image();art.src=ROBOT_ART;
    await art.decode();
  })().catch(()=>{ready=null;});
}

export function robotFrame(el,frame) {
  el.style.backgroundPosition=`${(frame%ROBOT_COLUMNS)/(ROBOT_COLUMNS-1)*100}% ${Math.floor(frame/ROBOT_COLUMNS)/(ROBOT_ROWS-1)*100}%`;
  el.dataset.pose=String(frame);
}

export function installRobotArt(el) {
  el.style.backgroundImage=`url("${ROBOT_ART}")`;
  el.style.backgroundSize=`${ROBOT_COLUMNS*100}% ${ROBOT_ROWS*100}%`;
  robotFrame(el,0);
}

// Schedule against elapsed time. The last frame continues to own the screen
// until the next beat, and a late timer never replays missed beats at once.
export function playRobotFrames({el,steps,delay=0,onEnd=()=>{},stopped=()=>false}) {
  const origin=performance.now()+delay;
  let timer=0,index=0,end=0;
  function tick() {
    if (!el.isConnected || stopped()) return;
    const elapsed=performance.now()-origin;
    while(index<steps.length&&elapsed>=end){end+=steps[index][1];index++;}
    if(elapsed>=end){onEnd();return;}
    if(index>0) robotFrame(el,steps[index-1][0]);
    timer=setTimeout(tick,index>0?end-elapsed:-elapsed);
  }
  if (delay>0) timer=setTimeout(tick,delay);
  else tick();
  return ()=>clearTimeout(timer);
}

export function animatePodiumRobot(root,delay,reduceMotion,win,active) {
  const el=root.querySelector('.pd-robot-sprite');
  if(!el) return ()=>{};
  const body=el.parentElement;
  installRobotArt(el);
  const rest=win?59:2;
  if (reduceMotion()) { robotFrame(el,rest);return ()=>{}; }
  const stopped=()=>reduceMotion()||!el.isConnected||!active();
  if (!win) {
    const nod=[[6,110],[2,450],[68,135],[71,190],[6,110],[4,130],[5,370],[4,125],[0,460],[1,140],[0,740]];
    let cancel;
    const repeat=()=>{cancel=playRobotFrames({el,steps:nod,stopped,onEnd:repeat});};
    cancel=playRobotFrames({el,steps:nod,delay,stopped,onEnd:repeat});
    return ()=>{cancel();robotFrame(el,rest);};
  }
  function hop(height,wait=0) {
    const animation=body.animate([
      {translate:'0 0',offset:0},
      {translate:'0 0',offset:.15,easing:'cubic-bezier(.2,.65,.4,1)'},
      {translate:`0 -${height}%`,offset:.47,easing:'cubic-bezier(.5,0,.8,.35)'},
      {translate:'0 0',offset:.64},
      {translate:'0 0',offset:1},
    ],{duration:750,delay:wait,fill:'none'});
    animation.id='robot-podium-hop';
    return animation;
  }
  let jump=hop(28,delay),stop;
  const stopWhenStill=()=>{
    if(!stopped()) return false;
    if(el.isConnected){jump.cancel();robotFrame(el,59);}
    return true;
  };
  const cheer=()=>{
    if(stopWhenStill())return;
    jump=hop(16);
    stop=playRobotFrames({el,steps:[[63,115],[95,85],[74,280],[99,110],[59,160]],stopped:stopWhenStill,onEnd:hold});
  };
  const hold=()=>{stop=playRobotFrames({el,steps:ROBOT_DANCE_HOLD,stopped:stopWhenStill,onEnd:cheer});};
  stop=playRobotFrames({el,steps:ROBOT_PODIUM_INTRO,delay,stopped:stopWhenStill,onEnd:hold});
  return ()=>{jump.cancel();stop?.();robotFrame(el,59);};
}
