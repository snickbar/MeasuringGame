import {timelineFrame} from './mascot-action-timing.mjs';

export const REMAINING_MASCOTS=new Set(['teamworlds','hlbird','hlshark']);
export const REMAINING_FRAME_COUNT=32;
export const connectingFrames=pose=>Array.from({length:4},(_,i)=>7+(pose-1)*4+i);

export function remainingReturn(frame){
  if(frame<=0||frame===31)return [];
  if(frame<7)return connectingFrames(frame).reverse().concat(0);
  const first=7+Math.floor((frame-7)/4)*4;
  return Array.from({length:frame-first+1},(_,i)=>frame-i).concat(0);
}

export function remainingAction(pose,mood){
  const bridge=connectingFrames(pose);
  const enter=[[0,260],...bridge.map(f=>[f,75]),[pose,mood==='lose'?1400:mood==='soso'?700:550]];
  // Disappointed characters keep their expression. They do not inexplicably
  // grin between repeats; a small anticipation drawing adds a quiet settle.
  if(mood==='lose')return enter;
  return [...enter,...bridge.slice().reverse().map(f=>[f,75]),[0,1800]];
}

export function remainingIdle(id){
  const lift=connectingFrames(1),lower=connectingFrames(2);
  if(id==='hlbird')return [[0,700],[31,130],[0,420],...lift.map(f=>[f,65]),[1,80],...lift.slice().reverse().map(f=>[f,65]),
    [0,80],...lower.map(f=>[f,65]),[2,80],...lower.slice().reverse().map(f=>[f,65]),[0,950]];
  return [[0,1600],[31,140],[0,950],...[7,8,9,8,7].map(f=>[f,id==='hlshark'?100:110]),[0,1400]];
}

// Stable per round and cycle: rerendering a card must not roll new timings on
// every frame. Bird and shark have distinct ranges as well as distinct seeds.
function timingNoise(seed){
  let n=2166136261;
  for(let i=0;i<seed.length;i++)n=Math.imul(n^seed.charCodeAt(i),16777619);
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
function highLowSteps(id,pose,mood,key,cycle){
  const bird=id==='hlbird',random=part=>timingNoise(`${id}:${key}:${mood}:${cycle}:${part}`);
  const pace=(bird?58:85)+random('pace')*(bird?22:25);
  if(mood==='idle')return remainingIdle(id).map(([f,ms],i)=>[f,f===31?110+random('blink')*50:f===0?ms*(.8+random('rest:'+i)*.7):ms*pace/75]);
  const hold=mood==='lose'?1100+random('hold')*600:mood==='win'?(bird?350:800)+random('hold')*(bird?300:400):(bird?500:900)+random('hold')*(bird?300:400);
  const bridge=connectingFrames(pose);
  const steps=[[0,(bird?180:640)+random('start')*(bird?180:220)],...bridge.map(f=>[f,pace]),[pose,hold]];
  // Each result enters its pose once. Local motion takes over after the hold;
  // earlier transition drawings are never replayed as an idle gesture.
  return steps;
}
export function highLowSettledAt(id,pose,mood,key=''){
 return highLowSteps(id,pose,mood,key,0).reduce((sum,[,ms])=>sum+ms,0);
}
const highLowClocks=new Map();
function highLowFrame(id,pose,mood,age,key){
  if(mood!=='idle')return timelineFrame(highLowSteps(id,pose,mood,key,0),age);
  const signature=`${id}:${pose}:${mood}:${key}`;
  let clock=highLowClocks.get(signature);
  if(!clock||age<clock.start){clock={cycle:0,start:0,end:0,steps:[]};highLowClocks.set(signature,clock);if(highLowClocks.size>256)highLowClocks.delete(highLowClocks.keys().next().value);}
  // Cache just the current cycle, so a long-open screen doesn't rebuild its
  // entire history on every tick or retain hundreds of old timelines.
  while(age>=clock.end){
    clock.start=clock.end;clock.steps=highLowSteps(id,pose,mood,key,clock.cycle++);
    clock.end+=clock.steps.reduce((sum,[,ms])=>sum+ms,0);
  }
  return timelineFrame(clock.steps,age-clock.start);
}

export function remainingMascotFrame(id,pose,mood,age,still=false,key=''){
  if(!REMAINING_MASCOTS.has(id))return null;
  if(still)return mood==='idle'?0:pose;
  if(age<0)return 0;
  if(id==='hlbird'||id==='hlshark')return highLowFrame(id,pose,mood,age,key);
  const steps=mood==='idle'?remainingIdle(id):remainingAction(pose,mood);
  const duration=steps.reduce((n,[,ms])=>n+ms,0);
  if(mood==='lose'){
    if(age<duration)return timelineFrame(steps,age);
    return timelineFrame([[pose,2300],[connectingFrames(pose).at(-1),100],[pose,600]],(age-duration)%3000);
  }
  return timelineFrame(steps,age%duration);
}
