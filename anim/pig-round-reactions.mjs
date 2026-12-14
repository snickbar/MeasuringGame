import {timelineFrame} from './mascot-action-timing.mjs';

const sheet = new URL('./mode-mascots/highstakes-pig-round-reactions.webp',import.meta.url).href;
const reactions = {
  win: {
    entry:[[0,195],[1,125],[2,420],[3,175],[0,250]],
    hold:[[0,560],[1,105],[2,335],[3,160],[0,1550]],
  },
  lose: {
    entry:[[4,210],[8,115],[5,460],[8,115],[4,180]],
    hold:[[4,1370],[8,110],[5,420],[8,120],[4,840]],
  },
  soso: {
    entry:[[7,165],[9,115],[6,430],[9,120],[7,180]],
    hold:[[7,1230],[9,115],[6,375],[9,115],[7,730]],
  },
};
const duration = steps => steps.reduce((total,[,ms])=>total+ms,0);

export function pigRoundFrame(mood,age,still) {
  const {entry,hold}=reactions[mood]||reactions.soso;
  if(still)return hold[0][0];
  const elapsed=Math.max(0,age)-duration(entry);
  return elapsed<0?timelineFrame(entry,Math.max(0,age)):timelineFrame(hold,elapsed%duration(hold));
}

export function pigRoundArt(frame) {
  return {src:sheet,frame,count:4,rows:3};
}
