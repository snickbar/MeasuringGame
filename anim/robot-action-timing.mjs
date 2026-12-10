export const ROBOT_FRAME_COUNT=64;
export const ROBOT_REACTIONS = {
  win: [['win-cheer',64],['win-dance',64]],
  soso: [['soso-shrug',64],['soso-scratch',64]],
  lose: [['lose-slump',64],['lose-sheepish',64]],
};
export const ROBOT_TARGETS = {'win-cheer':7,'win-dance':43,'soso-shrug':12,'soso-scratch':17,'lose-slump':22,'lose-sheepish':27};
export function robotAction(id) {
  const target=ROBOT_TARGETS[id];
  if(!target)throw Error('Unknown robot action '+id);
  if(id==='win-dance')return [[0,120],...Array.from({length:24},(_,i)=>[32+i,i%4===3?170:70]),[55,350],...[56,57,58,59].map(f=>[f,80]),[0,320]];
  const bridge=Array.from({length:4},(_,i)=>target+1+i);
  return [[0,100],...bridge.map(f=>[f,70]),[target,450],...bridge.slice().reverse().map(f=>[f,70]),[0,240]];
}
