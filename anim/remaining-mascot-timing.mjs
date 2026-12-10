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

export function remainingMascotFrame(id,pose,mood,age,still=false){
  if(!REMAINING_MASCOTS.has(id))return null;
  if(still)return mood==='idle'?0:pose;
  if(age<0)return 0;
  const steps=mood==='idle'?remainingIdle(id):remainingAction(pose,mood);
  const duration=steps.reduce((n,[,ms])=>n+ms,0);
  if(mood==='lose'){
    if(age<duration)return timelineFrame(steps,age);
    return timelineFrame([[pose,2300],[connectingFrames(pose).at(-1),100],[pose,600]],(age-duration)%3000);
  }
  return timelineFrame(steps,age%duration);
}
