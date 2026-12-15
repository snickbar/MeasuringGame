import {timelineFrame} from './mascot-action-timing.mjs';
import {mascotNoise} from './mascot-natural-timing.mjs';

const balloon = new URL('../icons/mascot-poses/worlds-fox-flight.webp', import.meta.url).href;
const finale = new URL('../icons/mascot-poses/worlds-fox-finale.webp', import.meta.url).href;
export const WORLDS_FOX_REVEAL_DELAY = 2300;
const stillFrame = {win: 5, soso: 9, lose: 12};
const reactions = {
  win: {entrance: [[0,100],[2,140],[3,130],[4,440],[3,120],[2,120]], rest: [[5,2470],[14,115],[5,580]]},
  soso: {entrance: [[0,150],[6,160],[7,155],[8,460],[9,680],[8,170],[7,160],[6,120]], rest: [[0,2250],[1,115],[0,650]]},
  lose: {entrance: [[0,100],[10,185],[11,390]], rest: [[12,2100],[13,130],[12,610]]},
};
const finales = {
  win: {entrance: [[0,230],[1,580]], rest: [[1,2100],[2,115],[1,560]]},
  lose: {entrance: [[3,300],[5,300]], rest: [[3,1700],[4,120],[3,770],[5,340]]},
};
const duration = steps => steps.reduce((total, [, ms]) => total + ms, 0);

export function worldsFoxArt(frame, variant) {
  return variant === 'fox-finale'
    ? {src: finale, frame, count: 3, rows: 2}
    : {src: balloon, frame, count: 5, rows: 3};
}

export function worldsFoxFrame(mood, age, key, still, variant) {
  const ending = variant === 'fox-finale';
  const {entrance, rest} = ending ? finales[mood] || finales.win : reactions[mood] || reactions.soso;
  if (still) return ending ? rest[0][0] : stillFrame[mood] ?? stillFrame.soso;
  if (age < 0) {
    return ending ? entrance[0][0] : timelineFrame([[0,950],[1,120],[0,Infinity]], age + WORLDS_FOX_REVEAL_DELAY);
  }
  const settle = duration(entrance);
  if (age < settle) return timelineFrame(entrance, age);
  const hold = Math.round(mascotNoise(key) * 720);
  return timelineFrame(rest, (age - settle) % (duration(rest) + hold));
}

let loading;
export function preloadWorldsFox() {
  if (typeof Image === 'undefined') return;
  loading ??= Promise.all([balloon, finale].map(src => {
    const img = new Image();
    img.src = src;
    return img.decode().catch(() => { loading = null; });
  }));
}
