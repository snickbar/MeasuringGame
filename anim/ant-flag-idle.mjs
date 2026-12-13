import {mascotNoise} from './mascot-natural-timing.mjs';

const SIZE = 256;
export const ANT_BLINK = 31;
export const ANT_FLUTTER = 34;
export const ANT_CHEER = 35;
export const ANT_VICTORY_BLINK = 36;
const FLUTTER_MS = 930;
const CHEER_MS = 1080;
const CHEER_SPARKS = [[218, 72, .02, 8], [230, 96, .18, 6], [205, 54, .41, 7]];

export function antIdleBeat(age, key = '') {
  const cycle = 4700 + mascotNoise(key + 'ant-idle') * 1400;
  const beat = Math.max(0, age) % cycle;
  if (beat >= 1350 && beat < 1480) return {frame: ANT_BLINK, flutter: 0};
  const wave = (beat - 2250) / FLUTTER_MS;
  if (wave < 0 || wave >= 1) return {frame: 0, flutter: 0};
  const envelope = Math.sin(Math.PI * wave) ** 2;
  return {frame: ANT_FLUTTER, flutter: 7 * envelope * Math.sin(wave * Math.PI * 4)};
}

export function antCheerBeat(age, key = '') {
  if (age < CHEER_MS) {
    const progress = age / CHEER_MS;
    const wave = Math.sin(progress * Math.PI * 4) * Math.sin(progress * Math.PI) ** .7;
    return {frame: ANT_CHEER, flutter: 17 * wave, sparks: progress};
  }
  const rest = antIdleBeat(age - CHEER_MS + 900, key);
  if (rest.frame === ANT_BLINK) return {frame: ANT_VICTORY_BLINK, flutter: 0};
  if (rest.frame === ANT_FLUTTER) return {frame: ANT_CHEER, flutter: rest.flutter};
  return {frame: 1, flutter: 0};
}

let atlas;
let victoryEyes;
function loadAtlas(src) {
  return atlas ||= (async () => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  })().catch(() => { atlas = null; });
}

function raisedBlink(doc, image) {
  if (victoryEyes) return victoryEyes;
  const patch = doc.createElement('canvas');
  patch.width = patch.height = SIZE;
  const ctx = patch.getContext('2d');
  // Align the closed-eye drawing to each eye in the raised pose. Feather the
  // orange skin at the joins so the outline, smile and antennae stay intact.
  for (const [cx, cy, rx, ry, dx, dy, left, right] of [
    [105, 108, 17, 16, -2, -3, 88, 119],
    [139, 101, 13, 14, -3, -4, 126, 152],
  ]) {
    ctx.drawImage(image, ANT_BLINK * SIZE + left - dx, cy - ry - dy, right - left, 2 * ry, left, cy - ry, right - left, 2 * ry);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, cy - ry, right - left, 2 * ry);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const mask = ctx.createRadialGradient(0, 0, .78, 0, 0, 1);
    mask.addColorStop(0, '#000');
    mask.addColorStop(1, '#0000');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = mask;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  return victoryEyes = patch;
}

// Draw the standing or raised sprite on its original grid. Animating the eyelids
// and cloth on top keeps the grip, feet and body registered to that pose.
export function createAntIdleArt(el, src) {
  const canvas = el.ownerDocument.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  canvas.className = 'mp-ant-idle';
  const ctx = canvas.getContext('2d');
  const background = el.style.backgroundImage;
  let image, frame, flutter, sparks, destroyed = false;
  function drawSparkles(progress) {
    for (const [x, y, start, size] of CHEER_SPARKS) {
      const t = (progress - start) / .42;
      if (t <= 0 || t >= 1) continue;
      const r = size * Math.sin(Math.PI * t);
      ctx.save();
      ctx.translate(x + 4 * t, y - 9 * t);
      ctx.globalAlpha = 1 - t * t;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const radius = i % 2 ? r * .32 : r;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fillStyle = '#fff097';
      ctx.strokeStyle = '#a76528';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
  }
  function draw() {
    if (!image || !el.isConnected) return;
    const cheering = frame === ANT_CHEER || frame === ANT_VICTORY_BLINK;
    const base = cheering ? SIZE : 0;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(image, base, 0, SIZE, SIZE, 0, 0, SIZE, SIZE);
    if (frame === ANT_VICTORY_BLINK) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.drawImage(raisedBlink(el.ownerDocument, image), 0, 0);
      ctx.restore();
    } else if (frame === ANT_BLINK) {
      const x = 90, y = 94, width = 66, height = 30;
      ctx.drawImage(image, ANT_BLINK * SIZE + x, y, width, height, x, y, width, height);
    } else {
      const [x0, x1, y, height] = cheering ? [174, 214, 57, 52] : [175, 213, 84, 43];
      ctx.clearRect(x0, y, x1 - x0, height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y, x1 - x0, height);
      ctx.clip();
      for (let x = x0; x < x1; x++) {
        const reach = (x - x0) / (x1 - x0);
        const shift = Math.round(flutter * reach * reach);
        ctx.drawImage(image, base + x, y, 1, height, x, y + shift, 1, height);
      }
      ctx.restore();
    }
    if (sparks !== undefined) drawSparkles(sparks);
    if (!canvas.isConnected) el.appendChild(canvas);
    el.style.backgroundImage = 'none';
  }
  loadAtlas(src).then(loaded => {
    if (destroyed || !loaded) return;
    image = loaded;
    draw();
  });
  return {
    paint(nextFrame, nextFlutter, nextSparks) {
      frame = nextFrame;
      flutter = nextFlutter;
      sparks = nextSparks;
      draw();
    },
    destroy() {
      destroyed = true;
      canvas.remove();
      if (el.style.backgroundImage === 'none') el.style.backgroundImage = background;
    },
  };
}
