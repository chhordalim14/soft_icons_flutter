// A small drawing kit that writes Lottie files (the JSON format After Effects
// exports through Bodymovin). No dependencies.
//
// Everything is drawn in scene coordinates (400 x 300). A layer has a `pivot`;
// `move`, `turn`, `scale` and `fade` are lists of [seconds, value, ease] keys
// around that pivot, so art stays where it was drawn when nothing moves it.

export const W = 400;
export const H = 300;
const FPS = 60;
const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;

// ---------------------------------------------------------------- paths

/** SVG path data to a list of cubic outlines: {v, i, o, c}. */
export function parse(d) {
  if (typeof d !== 'string') return d;
  const out = [];
  let cur = null;
  let x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, last = '';
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  let k = 0;
  const num = () => {
    const n = Number(tokens[k++]);
    if (Number.isNaN(n)) throw new Error(`Bad path: ${d}`);
    return n;
  };
  const start = () => {
    cur = { v: [[x, y]], i: [[0, 0]], o: [[0, 0]], c: false };
    out.push(cur);
  };
  const curve = (x1, y1, x2, y2, x3, y3) => {
    if (!cur) start();
    cur.o[cur.o.length - 1] = [x1 - x, y1 - y];
    cur.v.push([x3, y3]);
    cur.i.push([x2 - x3, y2 - y3]);
    cur.o.push([0, 0]);
    x = x3; y = y3;
  };
  let cmd = '';
  while (k < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[k])) cmd = tokens[k++];
    const rel = cmd === cmd.toLowerCase();
    const bx = rel ? x : 0, by = rel ? y : 0;
    const op = cmd.toUpperCase();
    if (op === 'M') {
      x = bx + num(); y = by + num(); sx = x; sy = y; start();
      cmd = rel ? 'l' : 'L';
    } else if (op === 'L') { const a = bx + num(), b = by + num(); curve(x, y, a, b, a, b); }
    else if (op === 'H') { const a = bx + num(); curve(x, y, a, y, a, y); }
    else if (op === 'V') { const b = by + num(); curve(x, y, x, b, x, b); }
    else if (op === 'C' || op === 'S') {
      let x1, y1;
      if (op === 'C') { x1 = bx + num(); y1 = by + num(); }
      else { const s = 'CS'.includes(last); x1 = s ? 2 * x - px : x; y1 = s ? 2 * y - py : y; }
      const x2 = bx + num(), y2 = by + num(), x3 = bx + num(), y3 = by + num();
      px = x2; py = y2;
      curve(x1, y1, x2, y2, x3, y3);
    } else if (op === 'Q' || op === 'T') {
      let qx, qy;
      if (op === 'Q') { qx = bx + num(); qy = by + num(); }
      else { const s = 'QT'.includes(last); qx = s ? 2 * x - px : x; qy = s ? 2 * y - py : y; }
      const a = bx + num(), b = by + num();
      px = qx; py = qy;
      curve(x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), a + (2 / 3) * (qx - a), b + (2 / 3) * (qy - b), a, b);
    } else if (op === 'A') {
      const rx = num(), ry = num(), rot = num(), large = num(), sweep = num();
      for (const c of arc(x, y, rx, ry, rot, large, sweep, bx + num(), by + num())) curve(...c);
    } else if (op === 'Z') {
      const n = cur.v.length - 1;
      if (n > 0 && Math.hypot(cur.v[n][0] - sx, cur.v[n][1] - sy) < 0.01) {
        cur.i[0] = cur.i[n];
        cur.v.pop(); cur.i.pop(); cur.o.pop();
      }
      cur.c = true; cur = null; x = sx; y = sy;
    } else throw new Error(`Unknown path command ${cmd}`);
    last = op;
  }
  return out;
}

function arc(x1, y1, rx, ry, deg, large, sweep, x2, y2) {
  const phi = (deg * Math.PI) / 180, cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const xp = cos * dx + sin * dy, yp = -sin * dx + cos * dy;
  const grow = Math.sqrt((xp / rx) ** 2 + (yp / ry) ** 2);
  if (grow > 1) { rx *= grow; ry *= grow; }
  const q = Math.max(0, (rx * ry) ** 2 - (rx * yp) ** 2 - (ry * xp) ** 2) / ((rx * yp) ** 2 + (ry * xp) ** 2 || 1);
  const f = (large === sweep ? -1 : 1) * Math.sqrt(q);
  const cxp = (f * rx * yp) / ry, cyp = (-f * ry * xp) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2, cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const a0 = Math.atan2((yp - cyp) / ry, (xp - cxp) / rx);
  let da = Math.atan2((-yp - cyp) / ry, (-xp - cxp) / rx) - a0;
  if (sweep && da < 0) da += 2 * Math.PI;
  if (!sweep && da > 0) da -= 2 * Math.PI;
  const n = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 2) - 1e-6));
  const step = da / n, t = (4 / 3) * Math.tan(step / 4);
  const pt = (a, k) => {
    const ux = Math.cos(a) - k * Math.sin(a), uy = Math.sin(a) + k * Math.cos(a);
    return [cx + cos * rx * ux - sin * ry * uy, cy + sin * rx * ux + cos * ry * uy];
  };
  return Array.from({ length: n }, (_, j) => {
    const a = a0 + j * step, b = a + step;
    return [...pt(a, t), ...pt(b, -t), ...pt(b, 0)];
  });
}

/** Places a path: scaled by [s], turned by [deg], then moved to x, y. */
export function put(d, x, y, s = 1, deg = 0) {
  const [kx, ky] = Array.isArray(s) ? s : [s, s];
  const a = (deg * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a);
  const lin = ([px, py]) => [px * kx * c - py * ky * n, px * kx * n + py * ky * c];
  return parse(d).map((p) => ({
    v: p.v.map((q) => { const [a1, b1] = lin(q); return [a1 + x, b1 + y]; }),
    i: p.i.map(lin), o: p.o.map(lin), c: p.c,
  }));
}

export const join = (...paths) => paths.flatMap((p) => parse(p));
export const oval = (x, y, rx, ry = rx) =>
  `M${x} ${y - ry}A${rx} ${ry} 0 0 1 ${x} ${y + ry}A${rx} ${ry} 0 0 1 ${x} ${y - ry}Z`;
export function box(x, y, w, h, r = 0) {
  if (!r) return `M${x} ${y}h${w}v${h}h${-w}Z`;
  r = Math.min(r, w / 2, h / 2);
  const a = `a${r} ${r} 0 0 1`;
  return `M${x + r} ${y}H${x + w - r}${a} ${r} ${r}V${y + h - r}${a} ${-r} ${r}H${x + r}${a} ${-r} ${-r}V${y + r}${a} ${r} ${-r}Z`;
}
export function star(x, y, r, inner = 0.5, points = 5, turn = -90) {
  const p = Array.from({ length: points * 2 }, (_, k) => {
    const a = ((turn + (k * 180) / points) * Math.PI) / 180, q = k % 2 ? r * inner : r;
    return `${r3(x + q * Math.cos(a))} ${r3(y + q * Math.sin(a))}`;
  });
  return `M${p.join('L')}Z`;
}
/** A four-point twinkle with curved sides. */
export const twinkle = (x, y, r) =>
  `M${x} ${y - r}Q${x + r * 0.14} ${y - r * 0.14} ${x + r} ${y}Q${x + r * 0.14} ${y + r * 0.14} ${x} ${y + r}Q${x - r * 0.14} ${y + r * 0.14} ${x - r} ${y}Q${x - r * 0.14} ${y - r * 0.14} ${x} ${y - r}Z`;
export const heart = (x, y, s) =>
  put('M0 9C-3 6.6-10 1.6-10-3.6C-10-7-7.6-9-5-9C-2.8-9-1-7.8 0-6C1-7.8 2.8-9 5-9C7.6-9 10-7 10-3.6C10 1.6 3 6.6 0 9Z', x, y, s / 10);
export const cloud = (x, y, s) =>
  put('M-30 14C-39 14-44 8-44 1C-44-7-38-12-31-12C-29-23-20-30-9-30C1-30 9-25 13-16C16-18 19-18.600 22-18.600C31-18.600 38-12 38-3C38 7 31 14 22 14Z', x, y, s);

// ---------------------------------------------------------------- motion

const EASE = {
  io: [0.45, 0, 0.55, 1],
  lin: [0.333, 0.333, 0.667, 0.667],
  in: [0.5, 0, 0.9, 0.6],
  out: [0.15, 0.6, 0.35, 1],
  back: [0.3, 0.9, 0.35, 1.45],
  // The two halves of a sine wave.
  sup: [1 / 3, 0.5236, 2 / 3, 1],
  sdown: [1 / 3, 0, 2 / 3, 0.4764],
};

/** Sways between -amp and amp. [q] starts it a quarter turn later. */
export function wave(amp, length, { n = 1, q = 0 } = {}) {
  const at = [0, 1, 0, -1];
  const mul = (k) => (Array.isArray(amp) ? amp.map((a) => a * k) : amp * k);
  return Array.from({ length: n * 4 + 1 }, (_, k) =>
    [(k * length) / (n * 4), mul(at[(k + q) % 4]), (k + q) % 2 ? 'sdown' : 'sup']);
}

const flat = (v) => (Array.isArray(v) ? v : [v]);

function prop(keys, map, spatial = false) {
  if (!Array.isArray(keys) || !Array.isArray(keys[0])) return { a: 0, k: map(keys) };
  if (keys.length === 1) return { a: 0, k: map(keys[0][1]) };
  const k = keys.map(([t, v, ease = 'io'], n) => {
    const s = flat(map(v));
    const frame = { t: r2(t * FPS), s };
    if (n === keys.length - 1) return frame;
    if (keys[n + 1][0] <= t) throw new Error(`Keys out of order at ${t}`);
    if (ease === 'hold') return { ...frame, h: 1 };
    const e = EASE[ease].map(r3);
    const one = spatial || s.length === 1;
    const dim = (n1) => (one ? (spatial ? n1 : [n1]) : s.map(() => n1));
    return { ...frame, i: { x: dim(e[2]), y: dim(e[3]) }, o: { x: dim(e[0]), y: dim(e[1]) } };
  });
  return { a: 1, k };
}

const outline = (p) => ({
  c: p.c,
  v: p.v.map((q) => q.map(r2)), i: p.i.map((q) => q.map(r2)), o: p.o.map((q) => q.map(r2)),
});

function shapeProp(paths) {
  const parsed = paths.map(([t, d, e]) => [t, parse(d), e]);
  const count = parsed[0][1].length;
  return Array.from({ length: count }, (_, n) => {
    const first = parsed[0][1][n].v.length;
    for (const [, p] of parsed) if (p[n]?.v.length !== first) throw new Error('Morph shapes need the same points');
    return prop(parsed.map(([t, p, e]) => [t, p[n], e]), outline);
  });
}

function transform(o) {
  const p = o.pivot ?? [W / 2, H / 2];
  const pct = (v) => { const [a, b = a] = flat(v); return [r2(a * 100), r2(b * 100), 100]; };
  return {
    o: prop(o.fade ?? 1, (v) => r2(v * 100)),
    r: prop(o.turn ?? 0, r2),
    p: prop(o.move ?? [0, 0], ([x, y]) => [r2(p[0] + x), r2(p[1] + y), 0], true),
    a: { a: 0, k: [r2(p[0]), r2(p[1]), 0] },
    s: prop(o.scale ?? 1, pct),
  };
}

const rgb = (hex) => [1, 3, 5].map((n) => r3(parseInt(hex.slice(n, n + 2), 16) / 255));

/** A gradient from one point to another. Stops are [offset, color, alpha?]. */
export const grad = (x1, y1, x2, y2, ...stops) => ({ x1, y1, x2, y2, stops: stops.map((s, n) => (Array.isArray(s) ? s : [n / (stops.length - 1), s])) });
export const glow = (x, y, r, color, alpha = 1) => ({ ...grad(x, y, x + r, y, [0, color, alpha], [1, color, 0]), radial: true });

/** Colors an app can swap for its own. */
export const ACCENT = { accent: '#6C5CE7', accentDark: '#4B3BC4', accentSoft: '#A99FFF' };
const TINTS = { accentShade: ['#8F81F7', '#6C5CE7'], accentDeep: ['#7D6EF0', '#5344C9'] };
/** A gradient an app can swap for its own color. */
export const tint = (name, x1, y1, x2, y2) => ({ ...grad(x1, y1, x2, y2, ...TINTS[name]), name });

function paint(color, extra = {}) {
  if (typeof color === 'object') {
    const { x1, y1, x2, y2, stops, radial } = color;
    const g = stops.flatMap(([o, c]) => [r3(o), ...rgb(c)]);
    if (stops.some((s) => s[2] !== undefined)) g.push(...stops.flatMap(([o, , a = 1]) => [r3(o), a]));
    return { ty: extra.w ? 'gs' : 'gf', nm: color.name ?? 'Gradient', o: { a: 0, k: 100 }, r: 1, g: { p: stops.length, k: { a: 0, k: g } }, s: { a: 0, k: [x1, y1] }, e: { a: 0, k: [x2, y2] }, t: radial ? 2 : 1, ...extra };
  }
  const named = ACCENT[color];
  return { ty: extra.w ? 'st' : 'fl', nm: named ? color : 'Color', c: { a: 0, k: [...rgb(named ?? color), 1] }, o: { a: 0, k: 100 }, r: 1, ...extra };
}

// ---------------------------------------------------------------- scenes

class Layer {
  constructor(o, ind) { this.o = o; this.ind = ind; this.groups = []; }

  /** Fills a path. Options: fade, move, turn, scale, pivot, and evenOdd. */
  fill(d, color, o = {}) { return this._add(d, [paint(color, o.evenOdd ? { r: 2 } : {})], o); }

  /** Draws a line. `trim` is [[seconds, end]] or {s: keys, e: keys, o: keys}. */
  line(d, color, width, o = {}) {
    const stroke = paint(color, { w: { a: 0, k: width }, lc: o.butt ? 1 : 2, lj: 2 });
    delete stroke.r;
    if (o.dash) stroke.d = [{ n: 'd', nm: 'dash', v: { a: 0, k: o.dash[0] } }, { n: 'g', nm: 'gap', v: { a: 0, k: o.dash[1] } }, { n: 'o', nm: 'offset', v: prop(o.shift ?? 0, r2) }];
    return this._add(d, [stroke], o);
  }

  _add(d, paints, o) {
    const paths = Array.isArray(d) && Array.isArray(d[0]) ? shapeProp(d) : parse(d).map((p) => ({ a: 0, k: outline(p) }));
    const it = paths.map((ks) => ({ ty: 'sh', ks }));
    if (o.trim) {
      const t = Array.isArray(o.trim) ? { e: o.trim } : o.trim;
      const pct = (v) => r2(v * 100);
      it.push({ ty: 'tm', s: prop(t.s ?? 0, pct), e: prop(t.e ?? 1, pct), o: prop(t.o ?? 0, r2), m: 1 });
    }
    it.push(...paints, { ty: 'tr', ...transform({ ...o, pivot: o.pivot ?? [0, 0] }) });
    this.groups.push({ ty: 'gr', nm: o.name ?? 'Shape', it });
    return this;
  }
}

export class Scene {
  constructor(seconds, root) {
    this.t = seconds;
    this.root = root ?? this;
    this.layers = [];
    if (!root) this.assets = [];
  }

  /** Adds a layer above the earlier ones. */
  layer(o = {}) {
    const l = new Layer(o, this.layers.length + 1);
    this.layers.push(l);
    return l;
  }

  /** Layers clipped together to a path. */
  clip(mask, draw, o = {}) {
    const inner = new Scene(this.t, this.root);
    draw(inner);
    const id = `comp_${this.root.assets.length}`;
    this.root.assets.push({ id, layers: null, inner });
    const l = new Layer({ ...o, mask, comp: id }, this.layers.length + 1);
    this.layers.push(l);
    return l;
  }

  _layers() {
    const op = this.t * FPS;
    return this.layers.map((l) => {
      const { o } = l;
      const base = {
        ddd: 0, ind: l.ind, ty: o.comp ? 0 : 4, nm: o.name ?? `Layer ${l.ind}`, sr: 1, ks: transform(o), ao: 0,
        ip: 0, op, st: 0, bm: 0,
      };
      if (o.parent) base.parent = o.parent.ind;
      if (o.mask) {
        base.hasMask = true;
        base.masksProperties = parse(o.mask).map((p) => ({ inv: false, mode: 'a', pt: { a: 0, k: outline(p) }, o: { a: 0, k: 100 }, x: { a: 0, k: 0 }, nm: 'Mask' }));
      }
      if (o.comp) return { ...base, refId: o.comp, w: W, h: H };
      return { ...base, shapes: [...l.groups].reverse() };
    }).reverse();
  }

  toJson(name) {
    return {
      v: '5.7.4', fr: FPS, ip: 0, op: this.t * FPS, w: W, h: H, nm: name, ddd: 0,
      assets: this.assets.map(({ id, inner }) => ({ id, layers: inner._layers() })),
      layers: this._layers(), markers: [],
    };
  }
}
