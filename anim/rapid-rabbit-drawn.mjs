import {timelineFrame} from './mascot-action-timing.mjs';

const WIDTH = 160;
const HEIGHT = 260;
const COLUMNS = 3;
const poses = {
  intro: {
    action: [[0,400],[1,120],[2,180],[3,150],[2,150],[3,130],[2,150],[4,155],[0,640]],
    rest: [[0,2110],[5,115],[0,680]],
    still: 0,
  },
  offer: {
    action: [[0,230],[1,135],[2,150],[3,660]],
    rest: [[3,1120],[4,115],[3,580],[5,420]],
    still: 3,
  },
  cheer: {
    action: [[0,200],[1,105],[2,200],[3,150],[4,600]],
    rest: [[4,880],[5,135],[4,1650]],
    still: 4,
  },
  sad: {
    action: [[0,260],[1,150],[2,210],[3,560]],
    rest: [[3,1080],[4,120],[3,560],[5,800],[3,240]],
    still: 3,
  },
};
const duration = steps => steps.reduce((total, [, ms]) => total + ms, 0);

export function drawnRabbitFrame(mode, age, still = false, variant = 0) {
  const {action, rest, still: portrait} = poses[mode] || poses.intro;
  if (still) return portrait;
  const opening = duration(action);
  const restDuration = duration(rest) + (variant % 3) * 180;
  const activeAge = Math.max(0, age);
  const elapsed = mode === 'intro' ? activeAge % (opening + restDuration * 2) : activeAge;
  const after = elapsed - opening;
  return after < 0 ? timelineFrame(action, elapsed) : timelineFrame(rest, after % restDuration);
}

const sheets = new Map();
// Keep the paths explicit so asset checks can see the four animated sheets.
const sheetArt = {
  intro: '../icons/rabbit/drawn-intro.webp',
  offer: '../icons/rabbit/drawn-offer.webp',
  cheer: '../icons/rabbit/drawn-cheer.webp',
  sad: '../icons/rabbit/drawn-sad.webp',
};
function loadSheet(mode) {
  if (!sheets.has(mode)) {
    const image = new Image();
    image.src = new URL(sheetArt[mode], import.meta.url);
    sheets.set(mode, image.decode().then(() => image).catch(() => null));
  }
  return sheets.get(mode);
}

export function preloadDrawnRabbit() {
  if (typeof Image !== 'undefined') Object.keys(poses).forEach(loadSheet);
}

export function attachDrawnRabbit(el, {mode, reduced, variant}) {
  const canvas = el.ownerDocument.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.className = 'rf-rabbit-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  let sheet, frame, raf, started, dead = false, visible = true;

  function paint(at) {
    if (dead || !canvas.isConnected || !visible) return;
    const still = reduced();
    const next = drawnRabbitFrame(mode, at - started, still, variant);
    if (next !== frame) {
      frame = next;
      canvas.dataset.frame = String(frame);
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.drawImage(sheet, frame % COLUMNS * WIDTH, Math.floor(frame / COLUMNS) * HEIGHT, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
    }
    if (!still) raf = requestAnimationFrame(paint);
  }

  const onMotionChange = () => {
    cancelAnimationFrame(raf);
    if (sheet && ctx) paint(performance.now());
  };
  const motion = new MutationObserver(onMotionChange);
  motion.observe(el.ownerDocument.documentElement, {attributeFilter: ['data-motion']});
  const media = el.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onMotionChange);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    onMotionChange();
  });
  visibility.observe(el);
  void loadSheet(mode).then(image => {
    if (!image || !ctx || dead || !el.isConnected) return;
    sheet = image;
    started = performance.now();
    canvas.dataset.renderer = 'drawn';
    canvas.dataset.rigVariant = String(variant);
    el.replaceChildren(canvas);
    paint(started);
  });
  return {
    get frame() { return frame; },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      motion.disconnect();
      visibility.disconnect();
      media.removeEventListener('change', onMotionChange);
    },
  };
}
