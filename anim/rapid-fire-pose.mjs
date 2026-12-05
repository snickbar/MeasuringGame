// Rapid Fire: the picture of an object as it stands in the game's reveal, ready to draw.
// Same rules as the stack animation (anim/stack-anim.js): turn the saved pose (rot, flip; the big object on the right is also
// mirrored when mirR is set), then swing it a quarter turn the way it leans up (leanL on the left, leanR on the right), so the
// side the game measures runs up and down. The result is trimmed to the artwork, so stacked copies touch and share one floor.
import { ORIENT } from './orient-data.js';

const DEFAULT = { rot: 0, flip: false, leanL: 'ccw', leanR: 'cw', mirR: false };
const MAX_SIDE = 512;          // the longest side of a ready sprite, in pixels
const cache = new Map();       // key -> Promise<sprite>

export const orientOf = (o) => ORIENT[o.id] || DEFAULT;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('picture did not load: ' + src));
    img.src = src;
  });
}

// onRight: the object is on the right (the big one in a how-many reveal). Resolves { url, w, h } (w/h = aspect of the sprite).
export function standingSprite(o, onRight) {
  const key = o.id + '|' + o.image + '|' + (onRight ? 'r' : 'l');
  if (!cache.has(key)) cache.set(key, loadImage(o.image).then((img) => draw(img, orientOf(o), onRight)).catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
}

function draw(img, st, onRight) {
  const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const iw = Math.max(1, Math.round(img.naturalWidth * k)), ih = Math.max(1, Math.round(img.naturalHeight * k));
  // 1. the saved pose: rotate, then mirror (flip, or mirR on the right)
  const ang = (st.rot || 0) * Math.PI / 180, cos = Math.abs(Math.cos(ang)), sin = Math.abs(Math.sin(ang));
  let w = Math.max(1, Math.round(iw * cos + ih * sin)), h = Math.max(1, Math.round(iw * sin + ih * cos));
  let c = document.createElement('canvas'); c.width = w; c.height = h;
  let x = c.getContext('2d');
  x.translate(w / 2, h / 2);
  if (!!st.flip !== !!(onRight && st.mirR)) x.scale(-1, 1);
  x.rotate(ang);
  x.drawImage(img, -iw / 2, -ih / 2, iw, ih);
  // 2. the lean: a quarter turn up from lying down
  const lean = onRight ? st.leanR : st.leanL;
  if (lean === 'cw' || lean === 'ccw') {
    const p = c;
    c = document.createElement('canvas'); c.width = p.height; c.height = p.width;
    x = c.getContext('2d');
    if (lean === 'ccw') { x.translate(0, c.height); x.rotate(-Math.PI / 2); } else { x.translate(c.width, 0); x.rotate(Math.PI / 2); }
    x.drawImage(p, 0, 0);
    w = c.width; h = c.height;
  }
  // 3. trim the transparent margins
  try {
    const px = c.getContext('2d').getImageData(0, 0, w, h).data;
    let l = w, r = -1, t = h, b = -1;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      if (px[(yy * w + xx) * 4 + 3] < 48) continue;
      if (xx < l) l = xx; if (xx > r) r = xx; if (yy < t) t = yy; if (yy > b) b = yy;
    }
    if (r >= l && b >= t && (r - l + 1 < w || b - t + 1 < h)) {
      const tr = document.createElement('canvas'); tr.width = r - l + 1; tr.height = b - t + 1;
      tr.getContext('2d').drawImage(c, l, t, tr.width, tr.height, 0, 0, tr.width, tr.height);
      c = tr; w = tr.width; h = tr.height;
    }
  } catch (e) { /* a picture the browser will not read keeps its margins */ }
  return { url: c.toDataURL('image/png'), w, h };
}
