// Cue the actual avatar animation, rather than starting unrelated wall-clock timers.
export function podiumSoundPlan(winner) {
  return winner
    ? [{at:.12,kind:'podium-enter',gain:.8},{at:.82,kind:'podium-land',gain:1}]
    : [{at:.08,kind:'podium-enter',gain:.6},{at:.45,kind:'podium-land',gain:.4},{at:.83,kind:'podium-land',gain:.65}];
}
export function attachPodiumAudio(animation,{winner=false,play,active=()=>true,raf=requestAnimationFrame,caf=cancelAnimationFrame}={}) {
  const timing=animation.effect.getTiming(),cues=podiumSoundPlan(winner);let next=0,handle=0,stopped=false;
  const stop=()=>{stopped=true;caf(handle);};
  function tick(){
    if(stopped||!active()||animation.playState==='idle'){stop();return;}
    if(animation.playState!=='paused'&&animation.currentTime!==null){
      const age=Number(animation.currentTime)-Number(timing.delay||0);
      while(next<cues.length&&age>=cues[next].at*timing.duration){
        const cue=cues[next++];
        // A throttled/background frame must never replay a backlog of sounds.
        if(age-cue.at*timing.duration<=180)play(cue.kind,cue.gain);
      }
    }
    if(next<cues.length&&animation.playState!=='finished')handle=raf(tick);
  }
  animation.addEventListener('cancel',stop,{once:true});
  animation.addEventListener('finish',stop,{once:true});
  handle=raf(tick);return stop;
}
