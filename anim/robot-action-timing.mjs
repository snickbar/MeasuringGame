export const ROBOT_COLUMNS=10;
export const ROBOT_ROWS=8;
export const ROBOT_FRAME_COUNT=ROBOT_COLUMNS*ROBOT_ROWS;
export const ROBOT_REACTIONS = {
  win: [['win-cheer',ROBOT_FRAME_COUNT],['win-dance',ROBOT_FRAME_COUNT]],
  soso: [['soso-shrug',ROBOT_FRAME_COUNT],['soso-scratch',ROBOT_FRAME_COUNT]],
  lose: [['lose-slump',ROBOT_FRAME_COUNT],['lose-sheepish',ROBOT_FRAME_COUNT]],
};
export const ROBOT_TARGETS = {'win-cheer':7,'win-dance':59,'soso-shrug':12,'soso-scratch':17,'lose-slump':22,'lose-sheepish':27};
export const ROBOT_DANCE_HOLD = [[59,620],[60,135],[59,930],[62,85],[61,430],[62,85],[63,90],[59,1960]];
export const ROBOT_MISS_HOLD = [[22,1450],[67,130],[22,1950]];

export function robotOutcome(from) {
  if (from === 22 || from === 67) return [[22,60],[26,65],[25,65],[24,65],[23,65],[0,60]];
  if (from === 2 || from === 68 || from === 71) return [[from,65],[6,85],[0,65]];
  if ([3,69,70].includes(from)) return [[from,65],[69,85],[0,65]];
  if (from >= 59 && from <= 63) return [[from,70],[59,60],[76,65],[77,65],[78,65],[79,65],[0,60]];
  if (from === 5) return [[5,60],[4,100],[0,90]];
  if (from === 4) return [[4,60],[0,90]];
  return [];
}

export function robotAction(id) {
  const target=ROBOT_TARGETS[id];
  if(!target)throw Error('Unknown robot action '+id);
  if(id==='win-dance')return [[0,90],[6,85],[2,145],...Array.from({length:24},(_,i)=>[32+i,i%4===3?140:55]),[55,170],...[56,57,58,59].map(f=>[f,75])];
  const bridge=Array.from({length:4},(_,i)=>target+1+i);
  if(id==='lose-slump')return [[0,90],...bridge.map(f=>[f,60]),[64,220],[65,190],[66,185],[22,350]];
  return [[0,100],...bridge.map(f=>[f,70]),[target,450],...bridge.slice().reverse().map(f=>[f,70]),[0,240]];
}

export const ROBOT_PODIUM_INTRO = [[72,115],[73,85],[74,280],[75,105],[76,75],[59,90]];
