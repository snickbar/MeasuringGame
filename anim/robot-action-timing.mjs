export const ROBOT_COLUMNS=10;
export const ROBOT_ROWS=10;
export const ROBOT_FRAME_COUNT=ROBOT_COLUMNS*ROBOT_ROWS;
export const ROBOT_DRAWN_FIRST=ROBOT_FRAME_COUNT;
export const ROBOT_DRAWN_COUNT=5;
export const ROBOT_REACTION_FIRST=ROBOT_DRAWN_FIRST+ROBOT_DRAWN_COUNT;
export const ROBOT_REACTION_COUNT=12;
const ROBOT_CHIN_BRIDGE=113, ROBOT_CHEST_BRIDGE=114, ROBOT_POINT_BRIDGE=115, ROBOT_FIST_BRIDGE=116;
export const ROBOT_REACTIONS = {
  win: [['win-cheer',ROBOT_FRAME_COUNT],['win-dance',ROBOT_FRAME_COUNT]],
  soso: [['soso-shrug',ROBOT_FRAME_COUNT],['soso-scratch',ROBOT_FRAME_COUNT]],
  lose: [['lose-slump',ROBOT_FRAME_COUNT],['lose-sheepish',ROBOT_FRAME_COUNT]],
};
export const ROBOT_TARGETS = {'win-cheer':7,'win-dance':103,'soso-shrug':106,'soso-scratch':106,'lose-slump':110,'lose-sheepish':110};
export const ROBOT_DANCE_HOLD = [[103,540],[104,145],[103,885],[104,145],[103,840]];
export const ROBOT_CHEER_HOLD = [[59,380],[60,135],[59,440],[62,90],[61,380],[62,85],[63,125],[59,970]];
export const ROBOT_MISS_HOLD = [[110,670],[111,145],[110,630],[112,310],[110,920]];
export const ROBOT_THOUGHTFUL_HOLD = [[106,510],[107,135],[106,610],[108,310],[106,920]];

export function robotOutcome(from) {
  if(from===ROBOT_POINT_BRIDGE||from===ROBOT_FIST_BRIDGE)return [[from,75],[100,85],[6,65],[0,65]];
  if(from>=ROBOT_REACTION_FIRST){
    const close=from<109||from===ROBOT_CHIN_BRIDGE;
    const settled=close?106:110, bridge=close?ROBOT_CHIN_BRIDGE:ROBOT_CHEST_BRIDGE;
    if(from===105||from===109)return [[from,75],[bridge,90],[settled,90],[0,80]];
    return from===settled?[[from,75],[0,80]]:[[from,75],[settled,90],[0,80]];
  }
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
  if(id==='win-dance')return [[0,80],[6,85],[100,130],[ROBOT_POINT_BRIDGE,85],[101,195],[ROBOT_POINT_BRIDGE,85],[100,115],[102,210],[ROBOT_FIST_BRIDGE,100],[103,330],[104,145],[103,230]];
  if(id==='win-cheer')return [[0,100],[8,65],[9,65],[10,65],[11,65],[7,220],[99,90],[59,280],[95,105],[74,180],[99,110],[59,200]];
  if(target===106)return [[0,80],[106,110],[ROBOT_CHIN_BRIDGE,85],[105,id==='soso-shrug'?385:490],[ROBOT_CHIN_BRIDGE,105],[106,260]];
  return [[0,85],[110,120],[ROBOT_CHEST_BRIDGE,90],[109,id==='lose-slump'?445:350],[ROBOT_CHEST_BRIDGE,105],[110,270]];
}

export const ROBOT_PODIUM_INTRO = [[100,100],[ROBOT_POINT_BRIDGE,85],[101,115],[ROBOT_POINT_BRIDGE,65],[100,70],[102,100],[ROBOT_FIST_BRIDGE,85],[103,235]];
