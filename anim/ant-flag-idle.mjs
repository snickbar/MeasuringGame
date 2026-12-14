import {mascotNoise} from './mascot-natural-timing.mjs';

const SIZE = 256;
export const ANT_BLINK = 31;
export const ANT_FLUTTER = 34;
export const ANT_VICTORY_FLUTTER = 42;
const FLUTTER_MS = 930;

export function antIdleBeat(age, key = '') {
  const cycle = 4700 + mascotNoise(key + 'ant-idle') * 1400;
  const beat = Math.max(0, age) % cycle;
  if (beat >= 1350 && beat < 1480) return {frame: ANT_BLINK, flutter: 0};
  const wave = (beat - 2250) / FLUTTER_MS;
  if (wave < 0 || wave >= 1) return {frame: 0, flutter: 0};
  return {frame: ANT_FLUTTER, flutter: antFlagWave(wave)};
}

export function antFlagWave(progress) {
  return 7 * Math.sin(Math.PI * progress) ** 2 * Math.sin(progress * Math.PI * 4);
}

const atlases = new Map();
function loadAtlas(src) {
  if(!atlases.has(src)) atlases.set(src,(async()=>{
    const image=new Image();image.src=src;await image.decode();return image;
  })().catch(()=>{atlases.delete(src);}));
  return atlases.get(src);
}

// The original drawing remains fixed. Move only the eyelids or cloth pixels
// beyond the pole so the grip and feet stay registered.
export function createAntIdleArt(el, src, victory = false) {
  const canvas = el.ownerDocument.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  canvas.className = 'mp-ant-idle';
  const ctx = canvas.getContext('2d');
  const background = el.style.backgroundImage;
  let image, frame, flutter, destroyed = false;
  function draw() {
    if (!image || !el.isConnected) return;
    const base = victory ? 3*SIZE : 0;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(image,base,0,SIZE,SIZE,0,0,SIZE,SIZE);
    if (frame === ANT_BLINK) {
      const x=90,y=94,w=66,h=30;
      ctx.drawImage(image,ANT_BLINK*SIZE+x,y,w,h,x,y,w,h);
    } else {
      const [x0,x1,y,h]=victory?[191,234,80,41]:[175,213,84,43];
      ctx.clearRect(x0,y,x1-x0,h);
      ctx.save();ctx.beginPath();ctx.rect(x0,y,x1-x0,h);ctx.clip();
      for(let x=x0;x<x1;x++) {
        const reach=(x-x0)/(x1-x0);
        const shift=Math.round(flutter*reach*reach);
        ctx.drawImage(image,base+x,y,1,h,x,y+shift,1,h);
      }
      ctx.restore();
    }
    if (!canvas.isConnected) el.appendChild(canvas);
    el.style.backgroundImage = 'none';
  }
  loadAtlas(src).then(loaded=>{
    if(destroyed||!loaded)return;
    image=loaded;draw();
  });
  return {
    paint(nextFrame,nextFlutter){frame=nextFrame;flutter=nextFlutter;draw();},
    destroy(){
      destroyed=true;canvas.remove();
      if(el.style.backgroundImage==='none')el.style.backgroundImage=background;
    },
  };
}
