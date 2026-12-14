// Big picture view gestures: the picture first fills the box (its empty transparent edges are trimmed by eye, not cut),
// then pinch zooms in and out, twisting turns it, one finger drags it, a double tap resets, and the mouse wheel zooms.
const MIN = 0.4, MAX = 6;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The part of the picture that is not transparent, as fractions of its width and height.
function contentBox(img) {
  try {
    const W = img.naturalWidth, H = img.naturalHeight; if (!W || !H) return null;
    const k = Math.min(1, 256 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    return { l: x0 / w, t: y0 / h, w: (x1 - x0 + 1) / w, h: (y1 - y0 + 1) / h };
  } catch (e) { return null; }
}

export function attachZoomGestures(art, img, { onGesture = () => {} } = {}) {
  let base = 1, cx = 0, cy = 0, dispW = 0, dispH = 0;   // fit: scale and the content centre's offset from the picture centre (px)
  let s = 1, r = 0, x = 0, y = 0;                        // the viewer's own zoom, turn and drag
  const apply = (animate) => {
    img.style.transition = animate ? 'transform .22s ease-out' : 'none';
    img.style.transformOrigin = `calc(50% + ${cx}px) calc(50% + ${cy}px)`;
    img.style.transform = `translate(${x - cx}px, ${y - cy}px) rotate(${r}deg) scale(${base * s})`;
  };
  function fit() {
    const A = art.getBoundingClientRect(), W = img.naturalWidth, H = img.naturalHeight;
    if (!A.width || !A.height || !W || !H) return;
    const k = Math.min(A.width / W, A.height / H); dispW = W * k; dispH = H * k;
    const b = contentBox(img);
    if (!b) { base = 1; cx = cy = 0; }
    else {
      cx = (b.l + b.w / 2 - 0.5) * dispW; cy = (b.t + b.h / 2 - 0.5) * dispH;
      base = clamp(0.94 * Math.min(A.width / (b.w * dispW), A.height / (b.h * dispH)), 1, 4);
    }
    apply(false);
  }
  const reset = (animate = true) => { s = 1; r = 0; x = 0; y = 0; apply(animate); };
  if (img.complete && img.naturalWidth) fit(); else img.addEventListener('load', fit, { once: true });

  const pts = new Map(); let start = null, lastTap = 0, moved = false;
  const snapshot = () => {
    const p = [...pts.values()];
    if (p.length >= 2) {
      const [a, b] = p, dx = b.x - a.x, dy = b.y - a.y;
      start = { two: true, d: Math.hypot(dx, dy) || 1, ang: Math.atan2(dy, dx), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, s, r, x, y };
    } else if (p.length === 1) start = { two: false, px: p[0].x, py: p[0].y, x, y };
    else start = null;
  };
  art.addEventListener('pointerdown', (e) => {
    try { art.setPointerCapture(e.pointerId); } catch (err) {}
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false; snapshot();
  });
  art.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = [...pts.values()];
    if (start.two && p.length >= 2) {
      const [a, b] = p, dx = b.x - a.x, dy = b.y - a.y;
      s = clamp(start.s * (Math.hypot(dx, dy) / start.d), MIN, MAX);
      r = start.r + ((Math.atan2(dy, dx) - start.ang) * 180) / Math.PI;
      x = start.x + (a.x + b.x) / 2 - start.mx; y = start.y + (a.y + b.y) / 2 - start.my;
    } else if (!start.two) {
      const dx = e.clientX - start.px, dy = e.clientY - start.py;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      x = start.x + dx; y = start.y + dy;
    } else return;
    if (!moved) { moved = true; onGesture(); }
    apply(false);
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (!pts.size && !moved && e.type === 'pointerup') {
      const now = Date.now();
      if (now - lastTap < 320) { lastTap = 0; onGesture(); s === 1 && !r && !x && !y ? (s = 2.2, apply(true)) : reset(); }
      else lastTap = now;
    }
    if (!pts.size && r && (((r % 360) + 360) % 360 < 6 || ((r % 360) + 360) % 360 > 354)) { r = 0; apply(true); }   // a nearly straight picture snaps straight
    snapshot();
  };
  art.addEventListener('pointerup', up); art.addEventListener('pointercancel', up);
  art.addEventListener('wheel', (e) => { e.preventDefault(); onGesture(); s = clamp(s * Math.exp(-e.deltaY * 0.0015), MIN, MAX); apply(false); }, { passive: false });
  return { reset, refit: fit, state: () => ({ base, s, r, x, y }) };
}
