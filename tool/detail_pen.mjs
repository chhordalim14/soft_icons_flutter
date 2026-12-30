// Drawing helpers for the detailed icons (icons_khmer.mjs and icons_real.mjs).
//
// Shapes are written as point lists: 'x,y x,y! x,y'. Lines run smoothly through every
// point; a point marked with "!" is a sharp corner. Two line weights keep the drawings
// readable: K* (contour) and F* (fine inner detail). I* shapes are filled.
const n = (v) => +v.toFixed(2);

const CONTOUR = 0.8;
const FINE = 0.52;
const pen = (scale) => `stroke-width="${n(1.85 * scale)}" data-scale="${scale}"`;

const read = (text) =>
  text.trim().split(/\s+/).map((t) => {
    const [x, y] = t.replace('!', '').split(',').map(Number);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error(`Bad point "${t}" in "${text}"`);
    return { x, y, corner: t.endsWith('!') };
  });
const write = (pts) => pts.map((p) => `${n(p.x)},${n(p.y)}${p.corner ? '!' : ''}`).join(' ');

/** Smooth path through the points, straight at corners. */
const trace = (pts, closed) => {
  const at = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]);
  const heading = (i, from, to) => {
    const p = at(i);
    const [a, b] = p.corner || (!closed && (i === 0 || i === pts.length - 1)) ? [from, to] : [at(i - 1), at(i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  };
  let d = `M ${n(pts[0].x)} ${n(pts[0].y)}`;
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const a = at(i);
    const b = at(i + 1);
    if ((a.corner && b.corner) || pts.length === 2) {
      d += ` L ${n(b.x)} ${n(b.y)}`;
      continue;
    }
    const reach = Math.hypot(b.x - a.x, b.y - a.y) * 0.36;
    const u = heading(i, a, b);
    const v = heading(i + 1, a, b);
    d += ` C ${n(a.x + u.x * reach)} ${n(a.y + u.y * reach)} ${n(b.x - v.x * reach)} ${n(b.y - v.y * reach)} ${n(b.x)} ${n(b.y)}`;
  }
  return closed ? `${d} Z` : d;
};

const flip = (pts) => pts.map((p) => ({ ...p, x: 24 - p.x }));
/** Right half, top to bottom, completed with its mirror image. */
const whole = (text) => {
  const right = read(text);
  return [...right, ...flip(right.filter((p) => p.x !== 12)).reverse()];
};
const corners = (text) => read(text).map((p) => ({ ...p, corner: true }));

const path = (scale) => (d) => `<path d="${d}" ${pen(scale)} />`;
const inkPath = (d) => `<path d="${d}" fill="currentColor" stroke-width="0.5" data-scale="0.27" />`;
const kit = (draw) => ({
  open: (t) => draw(trace(read(t), false)),
  closed: (t) => draw(trace(read(t), true)),
  sym: (t) => draw(trace(whole(t), true)),
  line: (t) => draw(trace(corners(t), false)),
  poly: (t) => draw(trace(corners(t), true)),
});

const k = kit(path(CONTOUR));
const f = kit(path(FINE));
const ink = kit(inkPath);
export const [K, KC, KS, KP, KPC] = [k.open, k.closed, k.sym, k.line, k.poly];
export const [F, FC, FS, FP, FPC] = [f.open, f.closed, f.sym, f.line, f.poly];
export const [IC, IS, IPC] = [ink.closed, ink.sym, ink.poly];
export const KO = (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" ${pen(CONTOUR)} />`;
export const FO = (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" ${pen(FINE)} />`;
export const KE = (x, y, rx, ry) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" ${pen(CONTOUR)} />`;
export const FE = (x, y, rx, ry) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" ${pen(FINE)} />`;
export const D = (x, y, r = 0.7) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="currentColor" stroke="none" />`;
const rect = (scale) => (x, y, w, h, r = 1.2) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" ${pen(scale)} />`;
export const KR = rect(CONTOUR);
export const FR = rect(FINE);
/** Extra-strong stroke for trunks, necks and handles. */
export const B = (t, scale = 1.15) => path(scale)(trace(read(t), false));

/** Draws the points and their mirror image. */
export const both = (draw, t) => draw(t) + draw(write(flip(read(t))));
/** The same drawing repeated over a list. */
export const each = (list, draw) => list.map(draw).join('');
/** Points turned by an angle around the origin, scaled and moved. */
export const put = (t, deg, cx, cy, size = 1) => {
  const a = (deg * Math.PI) / 180;
  return write(read(t).map((p) => ({
    ...p,
    x: cx + size * (p.x * Math.cos(a) - p.y * Math.sin(a)),
    y: cy + size * (p.x * Math.sin(a) + p.y * Math.cos(a)),
  })));
};
/** A ring of points: [[degrees, radius, corner?], ...] repeated around a centre (0 = up). */
export const ring = (cx, cy, times, spec, start = 0) =>
  Array.from({ length: times }, (_, i) =>
    spec.map(([deg, rad, corner]) => {
      const a = ((start + (360 / times) * i + deg) * Math.PI) / 180;
      return `${n(cx + rad * Math.sin(a))},${n(cy - rad * Math.cos(a))}${corner ? '!' : ''}`;
    }).join(' ')
  ).join(' ');
/** Straight fine spokes between two radii. */
export const rays = (cx, cy, angles, from, to, draw = FP) =>
  each(angles, (deg) => {
    const a = (deg * Math.PI) / 180;
    return draw(`${n(cx + from * Math.sin(a))},${n(cy - from * Math.cos(a))} ${n(cx + to * Math.sin(a))},${n(cy - to * Math.cos(a))}`);
  });
