import {mascotNoise} from './mascot-natural-timing.mjs';

const SIZE = 256;
export const ANT_BLINK = 31;
export const ANT_FLUTTER = 34;
const FLUTTER_MS = 930;

export function antIdleBeat(age, key = '') {
  const cycle = 4700 + mascotNoise(key + 'ant-idle') * 1400;
  const beat = Math.max(0, age) % cycle;
  if (beat >= 1350 && beat < 1480) return {frame: ANT_BLINK, flutter: 0};
  const wave = (beat - 2250) / FLUTTER_MS;
  if (wave < 0 || wave >= 1) return {frame: 0, flutter: 0};
  const envelope = Math.sin(Math.PI * wave) ** 2;
  return {frame: ANT_FLUTTER, flutter: 7 * envelope * Math.sin(wave * Math.PI * 4)};
}

let atlas;
function loadAtlas(src) {
  return atlas ||= (async () => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  })().catch(() => { atlas = null; });
}

// The original ant is a fixed reference. Only the eyelids or the cloth
// beyond the pole change, so the grip, feet and body keep their registration.
export function createAntIdleArt(el, src) {
  const canvas = el.ownerDocument.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  canvas.className = 'mp-ant-idle';
  const ctx = canvas.getContext('2d');
  const background = el.style.backgroundImage;
  let image, frame, flutter, destroyed = false;
  function draw() {
    if (!image || !el.isConnected) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(image, 0, 0, SIZE, SIZE, 0, 0, SIZE, SIZE);
    if (frame === ANT_BLINK) {
      const x = 90, y = 94, width = 66, height = 30;
      ctx.drawImage(image, ANT_BLINK * SIZE + x, y, width, height, x, y, width, height);
    } else {
      const x0 = 175, x1 = 213, y = 84, height = 43;
      ctx.clearRect(x0, y, x1 - x0, height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y, x1 - x0, height);
      ctx.clip();
      for (let x = x0; x < x1; x++) {
        const reach = (x - x0) / (x1 - x0);
        const shift = Math.round(flutter * reach * reach);
        ctx.drawImage(image, x, y, 1, height, x, y + shift, 1, height);
      }
      ctx.restore();
    }
    if (!canvas.isConnected) el.appendChild(canvas);
    el.style.backgroundImage = 'none';
  }
  loadAtlas(src).then(loaded => {
    if (destroyed || !loaded) return;
    image = loaded;
    draw();
  });
  return {
    paint(nextFrame, nextFlutter) {
      frame = nextFrame;
      flutter = nextFlutter;
      draw();
    },
    destroy() {
      destroyed = true;
      canvas.remove();
      if (el.style.backgroundImage === 'none') el.style.backgroundImage = background;
    },
  };
}
