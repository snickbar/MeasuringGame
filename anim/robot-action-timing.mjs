export const ROBOT_REACTIONS = {
  win: [['win-cheer',32],['win-dance',32]],
  soso: [['soso-shrug',32],['soso-scratch',32]],
  lose: [['lose-slump',32],['lose-sheepish',32]],
};
export const ROBOT_TARGETS = {'win-cheer':1,'win-dance':2,'soso-shrug':3,'soso-scratch':4,'lose-slump':5,'lose-sheepish':6};
export function robotAction(id) {
  const target=ROBOT_TARGETS[id];
  if(!target)throw Error('Unknown robot action '+id);
  const bridge=Array.from({length:4},(_,i)=>7+(target-1)*4+i);
  return [[0,100],...bridge.map(f=>[f,70]),[target,450],...bridge.slice().reverse().map(f=>[f,70]),[0,240]];
}
