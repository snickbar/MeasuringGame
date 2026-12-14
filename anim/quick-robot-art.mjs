import {ROBOT_COLUMNS,ROBOT_ROWS,ROBOT_DRAWN_FIRST,ROBOT_DRAWN_COUNT,ROBOT_REACTION_FIRST,ROBOT_REACTION_COUNT,ROBOT_IDLE_FIRST,ROBOT_IDLE_COUNT,ROBOT_WAIT,ROBOT_DANCE_HOLD,ROBOT_MISS_HOLD,ROBOT_THOUGHTFUL_HOLD,ROBOT_PODIUM_INTRO,robotAction} from './robot-action-timing.mjs';

export const ROBOT_ART = new URL('./mode-mascots/quick-robot-expressions.webp',import.meta.url).href;
export const ROBOT_DRAWN_ART = new URL('./mode-mascots/quick-robot-drawn-dance.webp',import.meta.url).href;
const ROBOT_REACTION_ART = new URL('./mode-mascots/quick-robot-drawn-reactions.webp',import.meta.url).href;
const ROBOT_IDLE_ART = new URL('./mode-mascots/quick-robot-drawn-idles.webp',import.meta.url).href;
let ready;
export function preloadQuickRobot() {
  return ready ||= (async()=>{
    await Promise.all([ROBOT_ART,ROBOT_DRAWN_ART,ROBOT_REACTION_ART,ROBOT_IDLE_ART].map(src=>{
      const art=new Image();art.src=src;return art.decode();
    }));
  })().catch(()=>{ready=null;});
}

export function robotFrame(el,frame) {
  const drawn=frame>=ROBOT_DRAWN_FIRST;
  const reaction=frame>=ROBOT_REACTION_FIRST;
  const idle=frame>=ROBOT_IDLE_FIRST;
  const columns=idle?ROBOT_IDLE_COUNT:reaction?ROBOT_REACTION_COUNT:drawn?ROBOT_DRAWN_COUNT:ROBOT_COLUMNS;
  const cell=frame-(idle?ROBOT_IDLE_FIRST:reaction?ROBOT_REACTION_FIRST:drawn?ROBOT_DRAWN_FIRST:0);
  const x=(cell%columns)/(columns-1)*100;
  const y=drawn?0:Math.floor(cell/columns)/(ROBOT_ROWS-1)*100;
  el.style.backgroundImage=`url("${idle?ROBOT_IDLE_ART:reaction?ROBOT_REACTION_ART:drawn?ROBOT_DRAWN_ART:ROBOT_ART}")`;
  el.style.backgroundSize=`${columns*100}% ${drawn?100:ROBOT_ROWS*100}%`;
  el.style.backgroundPosition=`${x}% ${y}%`;
  el.dataset.pose=String(frame);
}

export function installRobotArt(el) {
  robotFrame(el,ROBOT_WAIT);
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

export function animatePodiumRobot(root,delay,reduceMotion,win,active,close=false) {
  const el=root.querySelector('.pd-robot-sprite');
  if(!el) return ()=>{};
  const body=el.parentElement;
  installRobotArt(el);
  const rest=win?103:close?106:110;
  if (reduceMotion()) { robotFrame(el,rest);return ()=>{}; }
  const stopped=()=>reduceMotion()||!el.isConnected||!active();
  if (!win) {
    const action=robotAction(close?'soso-scratch':'lose-sheepish');
    const idle=close?ROBOT_THOUGHTFUL_HOLD:ROBOT_MISS_HOLD;
    let cancel;
    const stopWhenStill=()=>{
      if(!stopped())return false;
      if(el.isConnected)robotFrame(el,rest);
      return true;
    };
    const repeat=()=>{cancel=playRobotFrames({el,steps:idle,stopped:stopWhenStill,onEnd:repeat});};
    cancel=playRobotFrames({el,steps:action,delay,stopped:stopWhenStill,onEnd:repeat});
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
  const jump=hop(28,delay);
  let stop;
  const stopWhenStill=()=>{
    if(!stopped()) return false;
    if(el.isConnected){jump.cancel();robotFrame(el,rest);}
    return true;
  };
  const hold=()=>{stop=playRobotFrames({el,steps:ROBOT_DANCE_HOLD,stopped:stopWhenStill,onEnd:hold});};
  stop=playRobotFrames({el,steps:ROBOT_PODIUM_INTRO,delay,stopped:stopWhenStill,onEnd:hold});
  return ()=>{jump.cancel();stop?.();robotFrame(el,rest);};
}
