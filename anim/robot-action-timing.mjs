export const ROBOT_COLUMNS=10;
export const ROBOT_ROWS=10;
export const ROBOT_FRAME_COUNT=ROBOT_COLUMNS*ROBOT_ROWS;
export const ROBOT_REACTIONS = {
  win: [['win-cheer',ROBOT_FRAME_COUNT],['win-dance',ROBOT_FRAME_COUNT]],
  soso: [['soso-shrug',ROBOT_FRAME_COUNT],['soso-scratch',ROBOT_FRAME_COUNT]],
  lose: [['lose-slump',ROBOT_FRAME_COUNT],['lose-sheepish',ROBOT_FRAME_COUNT]],
};
export const ROBOT_TARGETS = {'win-cheer':7,'win-dance':59,'soso-shrug':12,'soso-scratch':17,'lose-slump':22,'lose-sheepish':27};
export const ROBOT_DANCE_HOLD = [[59,380],[60,135],[59,440],[62,90],[61,380],[62,85],[63,125],[95,100],[74,175],[99,120],[59,970]];
export const ROBOT_MISS_HOLD = [[22,720],[67,135],[94,95],[27,520],[97,140],[27,350],[94,100],[22,880]];
export const ROBOT_SMALL_SHRUG = [[12,530],[85,90],[83,320],[84,135],[96,230],[85,90],[12,900]];
export const ROBOT_THINK_HOLD = [[17,520],[86,120],[87,170],[88,220],[89,230],[90,105],[91,410],[92,135],[93,130],[17,840]];

export function robotOutcome(from) {
  if (from === 22 || from === 67) return [[22,60],[26,65],[25,65],[24,65],[23,65],[0,60]];
  if ([27,94,97].includes(from)) return [[27,65],[31,65],[30,65],[29,65],[28,65],[0,60]];
  if ([12,83,84,85,96].includes(from)) return [[12,65],[16,65],[15,65],[14,65],[13,65],[0,60]];
  if ([17,86,87,88,89,90,91,92,93].includes(from)) return [[17,65],[21,65],[20,65],[19,65],[18,65],[0,60]];
  if (from === 2 || from === 68 || from === 71) return [[from,65],[6,85],[0,65]];
  if ([3,69,70].includes(from)) return [[from,65],[69,85],[0,65]];
  if ((from>=59&&from<=63)||[7,74,95,99].includes(from)) return [[from,70],[59,60],[76,65],[77,65],[78,65],[79,65],[0,60]];
  if (from === 5) return [[5,60],[4,100],[0,90]];
  if (from === 4) return [[4,60],[0,90]];
  return [];
}

export function robotAction(id) {
  const target=ROBOT_TARGETS[id];
  if(!target)throw Error('Unknown robot action '+id);
  if(id==='win-dance')return [[0,90],[6,85],[2,145],...Array.from({length:24},(_,i)=>[32+i,i%4===3?140:55]),[55,170],...[56,57,58,59].map(f=>[f,75])];
  const bridge=Array.from({length:4},(_,i)=>target+1+i);
  const enter=[[0,100],...bridge.map(f=>[f,65]),[target,220]];
  if(id==='soso-shrug')return [...enter,[80,90],[81,300],[82,85],[83,330],[84,140],[96,140],[85,100],[12,210]];
  if(id==='soso-scratch')return [...enter,[86,85],[87,145],[88,175],[89,180],[90,95],[91,420],[92,140],[93,100],[17,230]];
  if(id==='win-cheer')return [...enter,[99,90],[59,280],[95,105],[74,180],[99,110],[59,200]];
  if(id==='lose-slump')return [[0,90],...bridge.map(f=>[f,60]),[64,220],[65,190],[66,185],[22,350]];
  return [...enter,[98,125],[27,420],[97,135],[94,115],[22,300]];
}

export const ROBOT_PODIUM_INTRO = [[72,115],[73,85],[74,280],[75,105],[76,75],[59,90]];
