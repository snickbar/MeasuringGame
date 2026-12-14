export const ROBOT_COLUMNS=10;
export const ROBOT_ROWS=10;
export const ROBOT_FRAME_COUNT=ROBOT_COLUMNS*ROBOT_ROWS;
export const ROBOT_DRAWN_FIRST=ROBOT_FRAME_COUNT;
export const ROBOT_DRAWN_COUNT=5;
export const ROBOT_REACTIONS = {
  win: [['win-cheer',ROBOT_FRAME_COUNT],['win-dance',ROBOT_FRAME_COUNT]],
  soso: [['soso-shrug',ROBOT_FRAME_COUNT],['soso-scratch',ROBOT_FRAME_COUNT]],
  lose: [['lose-slump',ROBOT_FRAME_COUNT],['lose-sheepish',ROBOT_FRAME_COUNT]],
};
export const ROBOT_TARGETS = {'win-cheer':7,'win-dance':103,'soso-shrug':12,'soso-scratch':17,'lose-slump':22,'lose-sheepish':27};
export const ROBOT_DANCE_HOLD = [[103,540],[104,145],[103,885],[104,145],[103,840]];
export const ROBOT_CHEER_HOLD = [[59,380],[60,135],[59,440],[62,90],[61,380],[62,85],[63,125],[59,970]];
export const ROBOT_MISS_HOLD = [[22,720],[67,135],[94,110],[27,520],[97,140],[27,350],[94,115],[22,880]];
export const ROBOT_THOUGHTFUL_HOLD = [[93,520],[84,135],[93,630],[96,330],[93,960]];

export function robotOutcome(from) {
  if (from === 22 || from === 67) return [[22,60],[26,65],[25,65],[24,65],[23,65],[0,60]];
  if ([27,94,97].includes(from)) return [[27,65],[31,65],[30,65],[29,65],[28,65],[0,60]];
  if ([84,93,96].includes(from)) return [[from,80],[0,65]];
  if (from === 2 || from === 68 || from === 71) return [[from,65],[6,85],[0,65]];
  if ([3,69,70].includes(from)) return [[from,65],[69,85],[0,65]];
  if(from>=ROBOT_DRAWN_FIRST) return [[from,75],[76,65],[77,65],[78,65],[79,65],[0,65]];
  if ((from>=59&&from<=63)||[7,74,95,99].includes(from)) return [[from,70],[59,60],[76,65],[77,65],[78,65],[79,65],[0,60]];
  if (from === 5) return [[5,60],[4,100],[0,90]];
  if (from === 4) return [[4,60],[0,90]];
  return [];
}

export function robotAction(id) {
  const target=ROBOT_TARGETS[id];
  if(!target)throw Error('Unknown robot action '+id);
  if(id==='win-dance')return [[0,80],[6,85],[100,180],[101,235],[100,95],[102,235],[100,80],[101,170],[102,175],[103,330],[104,145],[103,230]];
  const bridge=Array.from({length:4},(_,i)=>target+1+i);
  const enter=[[0,100],...bridge.map(f=>[f,65]),[target,220]];
  if(id==='soso-shrug')return [...enter,[80,90],[81,360],[82,85],[83,180],[85,125],[93,130]];
  if(id==='soso-scratch')return [...enter,[86,85],[87,120],[88,150],[89,185],[90,100],[91,270],[92,135],[93,130]];
  if(id==='win-cheer')return [...enter,[99,90],[59,280],[95,105],[74,180],[99,110],[59,200]];
  if(id==='lose-slump')return [[0,90],...bridge.map(f=>[f,60]),[64,220],[65,190],[66,185],[22,350]];
  return [...enter,[98,125],[27,420],[97,135],[94,115],[22,300]];
}

export const ROBOT_PODIUM_INTRO = [[100,115],[101,85],[103,280],[100,105],[103,165]];
