import {timelineFrame} from './mascot-action-timing.mjs';

const sheet = new URL('./mode-mascots/highstakes-pig-round-reactions.webp',import.meta.url).href;
const reactions = {
  win: {
    entry:[[0,195],[1,125],[2,420],[3,175],[0,250]],
    hold:[[0,560],[1,105],[2,335],[3,160],[0,1550]],
  },
  lose: {
    entry:[[4,265],[5,560],[4,180]],
    hold:[[4,1460],[5,480],[4,920]],
  },
  soso: {
    entry:[[7,180],[6,540],[7,180]],
    hold:[[7,1320],[6,430],[7,810]],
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
  return {src:sheet,frame,count:4,rows:2};
}
