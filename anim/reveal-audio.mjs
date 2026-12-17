const LIMITS = {tap:.051,tick:.051,swipe:.105,thud:.075};
const LEVELS = {tap:.72,tick:.64,swipe:.84};

export function createRevealOutput(ctx) {
  const headroom = ctx.createGain();
  headroom.gain.value=.78;
  try {
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-7;limiter.knee.value=4;limiter.ratio.value=16;
    limiter.attack.value=.003;limiter.release.value=.09;
    headroom.connect(limiter);limiter.connect(ctx.destination);
  } catch {
    headroom.connect(ctx.destination);
  }
  return headroom;
}

export function revealCueIsFresh(cue,late) {
  const isContact=cue.name==='tap'||cue.name==='tick';
  return late<(isContact ? .065 : cue.kind ? .23 : .16);
}

export function acceptRevealCue(last,cue,now) {
  const entrance=cue.kind&&cue.kind!=='slide'&&cue.dur>0;
  const gap=LIMITS[cue.name];
  if(entrance||!gap)return true;
  // Ticks and taps are both stack contacts. Never double an impact on the
  // frame where a long stack switches to its faster sound.
  const group=cue.name==='tap'||cue.name==='tick'?'contact':cue.name;
  if(now-(last[group]??-Infinity)<gap)return false;
  last[group]=now;
  return true;
}

export function playRevealSample(ctx,output,buffer,cue,track) {
  if(!buffer)return;
  const source=track(ctx.createBufferSource()),gain=ctx.createGain();
  const rate=Math.min(2,Math.max(.5,cue.rate||1));
  const duration=Math.min(1,buffer.duration/rate),t=ctx.currentTime;
  const level=(cue.vol??.5)*(LEVELS[cue.name]??1);
  const edge=Math.min(.004,duration/4);
  source.buffer=buffer;source.playbackRate.value=rate;
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+edge);
  gain.gain.setValueAtTime(level,t+duration-edge);gain.gain.linearRampToValueAtTime(0,t+duration);
  source.connect(gain);gain.connect(output);
  source.addEventListener('ended',()=>gain.disconnect(),{once:true});
  source.start(t);source.stop(t+duration);
}
