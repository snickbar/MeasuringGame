export const ROBOT_COLUMNS=10;
export const ROBOT_ROWS=10;
export const ROBOT_FRAME_COUNT=ROBOT_COLUMNS*ROBOT_ROWS;
export const ROBOT_DRAWN_FIRST=ROBOT_FRAME_COUNT;
export const ROBOT_DRAWN_COUNT=5;
export const ROBOT_REACTION_FIRST=ROBOT_DRAWN_FIRST+ROBOT_DRAWN_COUNT;
export const ROBOT_REACTION_COUNT=12;
const ROBOT_CHIN_BRIDGE=113, ROBOT_CHEST_BRIDGE=114, ROBOT_POINT_BRIDGE=115, ROBOT_FIST_BRIDGE=116;
export const ROBOT_IDLE_FIRST=ROBOT_REACTION_FIRST+ROBOT_REACTION_COUNT;
export const ROBOT_IDLE_COUNT=10;
export const ROBOT_WAIT=ROBOT_IDLE_FIRST;
const WAIT_LEFT=118, WAIT_DIP=119, WAIT_CROSS=120, WAIT_RIGHT=121, WAIT_CENTER=122;
const PUMP_DIP=123, PUMP_TUCK=124, PUMP_UP=125, PUMP_RELEASE=126;
export const IDLE_STORY = [
  [ROBOT_WAIT,610],[WAIT_LEFT,150],[WAIT_DIP,210],[WAIT_LEFT,125],[ROBOT_WAIT,520],
  [WAIT_CROSS,145],[WAIT_RIGHT,230],[WAIT_CENTER,165],[ROBOT_WAIT,760],
];
export const ROBOT_REACTIONS = {
  win: [['win-cheer',ROBOT_FRAME_COUNT],['win-dance',ROBOT_FRAME_COUNT]],
  soso: [['soso-shrug',ROBOT_FRAME_COUNT],['soso-scratch',ROBOT_FRAME_COUNT]],
  lose: [['lose-slump',ROBOT_FRAME_COUNT],['lose-sheepish',ROBOT_FRAME_COUNT]],
};
export const ROBOT_TARGETS = {'win-cheer':7,'win-dance':103,'soso-shrug':106,'soso-scratch':106,'lose-slump':110,'lose-sheepish':110};
export const ROBOT_DANCE_HOLD = [
  [103,620],[104,140],[103,380],
  [PUMP_DIP,100],[PUMP_TUCK,125],[PUMP_UP,170],[PUMP_RELEASE,140],[103,260],
  [PUMP_DIP,100],[PUMP_TUCK,110],[PUMP_UP,175],[PUMP_RELEASE,135],[103,1050],
];
export const ROBOT_CHEER_HOLD = [[59,380],[60,135],[59,440],[62,90],[61,380],[62,85],[63,125],[59,970]];
export const ROBOT_MISS_HOLD = [[110,670],[111,145],[110,630],[112,310],[110,920]];
export const ROBOT_THOUGHTFUL_HOLD = [[106,510],[107,135],[106,610],[108,310],[106,920]];

export function robotOutcome(from) {
  if(from>=ROBOT_WAIT){
    if(from>=PUMP_DIP)return [[from,75],[103,100],[100,100],[ROBOT_WAIT,80]];
    if(from===WAIT_DIP)return [[from,80],[WAIT_LEFT,90],[ROBOT_WAIT,90]];
    if(from===WAIT_RIGHT)return [[from,80],[WAIT_CENTER,100],[ROBOT_WAIT,90]];
    return from===ROBOT_WAIT?[]:[[from,80],[ROBOT_WAIT,100]];
  }
  if(from===ROBOT_POINT_BRIDGE||from===ROBOT_FIST_BRIDGE)return [[from,75],[100,85],[6,65],[0,65]];
  if(from>=ROBOT_REACTION_FIRST){
    const close=from<109||from===ROBOT_CHIN_BRIDGE;
    const settled=close?106:110, bridge=close?ROBOT_CHIN_BRIDGE:ROBOT_CHEST_BRIDGE;
    if(from===105||from===109)return [[from,75],[bridge,90],[settled,90],[ROBOT_WAIT,80]];
    return from===settled?[[from,75],[ROBOT_WAIT,80]]:[[from,75],[settled,90],[ROBOT_WAIT,80]];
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
  if(id==='win-dance')return [[ROBOT_WAIT,80],[6,85],[100,130],[ROBOT_POINT_BRIDGE,85],[101,195],[ROBOT_POINT_BRIDGE,85],[100,115],[102,210],[ROBOT_FIST_BRIDGE,100],[103,330],[104,145],[103,230]];
  if(id==='win-cheer')return [[0,100],[8,65],[9,65],[10,65],[11,65],[7,220],[99,90],[59,280],[95,105],[74,180],[99,110],[59,200]];
  if(target===106)return [[ROBOT_WAIT,80],[106,110],[ROBOT_CHIN_BRIDGE,85],[105,id==='soso-shrug'?385:490],[ROBOT_CHIN_BRIDGE,105],[106,260]];
  return [[ROBOT_WAIT,85],[110,120],[ROBOT_CHEST_BRIDGE,90],[109,id==='lose-slump'?445:350],[ROBOT_CHEST_BRIDGE,105],[110,270]];
}

export const ROBOT_PODIUM_INTRO = [[100,100],[ROBOT_POINT_BRIDGE,85],[101,115],[ROBOT_POINT_BRIDGE,65],[100,70],[102,100],[ROBOT_FIST_BRIDGE,85],[103,235]];
