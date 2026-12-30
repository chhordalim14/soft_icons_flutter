import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { generatePreviewHtml } from './preview_template.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SVG_DIR = path.join(ROOT, 'assets', 'svg');
const SVG_OUTLINED_DIR = path.join(ROOT, 'assets', 'svg_outlined');
const FONT_DIR = path.join(ROOT, 'fonts');
const CAT_PATH = path.join(ROOT, 'assets', 'categories.json');
const PREVIEW_HTML_PATH = path.join(ROOT, 'preview.html');

const VIEWBOX_SIZE = 24;
const UPEM = 1024;
const ASCENT = 896;
const DESCENT = -128;
const START_CODEPOINT = 0xe900;

// ---------------------------------------------------------------------------
// 1. Lightweight SVG Parser -> Polylines (stroke / fill primitives)
// ---------------------------------------------------------------------------

function parseAttrs(str) {
  const attrs = {};
  const re = /([\w:-]+)\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(str)) !== null) attrs[m[1]] = m[2];
  return attrs;
}

function tokenizePath(d) {
  const tokens = [];
  const re = /([a-zA-Z])|([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;
  let m;
  while ((m = re.exec(d)) !== null) {
    if (m[1]) tokens.push({ type: 'cmd', val: m[1] });
    else tokens.push({ type: 'num', val: parseFloat(m[2]) });
  }
  return tokens;
}

function sampleQuad(p0, p1, p2, steps = 18) {
  const pts = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push({
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    });
  }
  return pts;
}

function sampleCubic(p0, p1, p2, p3, steps = 24) {
  const pts = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    pts.push({
      x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
      y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
    });
  }
  return pts;
}

function sampleArc(x1, y1, rx, ry, xAxisRotDeg, largeArcFlag, sweepFlag, x2, y2, stepsPerQuad = 16) {
  if (rx === 0 || ry === 0) return [{ x: x2, y: y2 }];
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const phi = (xAxisRotDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cosPhi * dx + sinPhi * dy;
  const y1p = -sinPhi * dx + cosPhi * dy;

  let lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) {
    const s = Math.sqrt(lam);
    rx *= s;
    ry *= s;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const x1p2 = x1p * x1p;
  const y1p2 = y1p * y1p;
  let num = rx2 * ry2 - rx2 * y1p2 - ry2 * x1p2;
  const den = rx2 * y1p2 + ry2 * x1p2;
  if (num < 0) num = 0;
  const factor = (largeArcFlag === sweepFlag ? -1 : 1) * Math.sqrt(num / (den || 1));

  const cxp = factor * ((rx * y1p) / ry);
  const cyp = factor * (-(ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const angle = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const mag = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const clamped = Math.max(-1, Math.min(1, dot / (mag || 1)));
    const a = Math.acos(clamped);
    return ux * vy - uy * vx < 0 ? -a : a;
  };

  const theta1 = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = angle(
    (x1p - cxp) / rx,
    (y1p - cyp) / ry,
    (-x1p - cxp) / rx,
    (-y1p - cyp) / ry
  );
  if (!sweepFlag && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweepFlag && dTheta < 0) dTheta += 2 * Math.PI;

  const steps = Math.max(8, Math.ceil((Math.abs(dTheta) / (Math.PI / 2)) * stepsPerQuad));
  const pts = [];
  for (let i = 1; i <= steps; i++) {
    const t = theta1 + (dTheta * i) / steps;
    const ex = rx * Math.cos(t);
    const ey = ry * Math.sin(t);
    pts.push({
      x: cosPhi * ex - sinPhi * ey + cx,
      y: sinPhi * ex + cosPhi * ey + cy,
    });
  }
  return pts;
}

/**
 * Rewrites rounded corners in path data. `keep` is how much of each corner
 * radius survives: 1 leaves the path alone, 0 makes every corner a true point.
 * Only curves that round off a straight edge count as corners; real curves
 * (a smile, a wave, a circle) are never touched.
 */
function tightenCorners(d, keep) {
  const segs = [];
  let cx = 0, cy = 0, sx = 0, sy = 0;
  for (const m of d.matchAll(/([MLQCAZHVST])([^MLQCAZHVST]*)/g)) {
    const n = (m[2].match(/[-+]?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const size = { M: 2, L: 2, Q: 4, C: 6, A: 7, Z: 0 }[m[1]];
    if (size === undefined) return d; // shorthand commands are not used by our artwork
    for (let i = 0; i < Math.max(1, size ? n.length / size : 1); i++) {
      const v = n.slice(i * size, (i + 1) * size);
      const end = size ? { x: v[size - 2], y: v[size - 1] } : { x: sx, y: sy };
      segs.push({ cmd: m[1] === 'M' && i > 0 ? 'L' : m[1], v, from: { x: cx, y: cy }, end });
      if (m[1] === 'M' && i === 0) { sx = end.x; sy = end.y; }
      cx = end.x; cy = end.y;
    }
  }
  const straight = (seg) => seg && (seg.cmd === 'L' || seg.cmd === 'Z') && Math.hypot(seg.end.x - seg.from.x, seg.end.y - seg.from.y) > 0.05;
  const aligned = (a, b, c, e) => {
    const u = Math.atan2(b.y - a.y, b.x - a.x), w = Math.atan2(e.y - c.y, e.x - c.x);
    return Math.abs(Math.atan2(Math.sin(u - w), Math.cos(u - w))) < 0.2;
  };
  const out = segs.map((seg, i) => {
    if (seg.cmd !== 'Q') return `${seg.cmd} ${seg.v.join(' ')}`;
    const ctrl = { x: seg.v[0], y: seg.v[1] };
    const legA = Math.hypot(ctrl.x - seg.from.x, ctrl.y - seg.from.y);
    const legB = Math.hypot(seg.end.x - ctrl.x, seg.end.y - ctrl.y);
    // Neighbours wrap around closed subpaths.
    let first = i;
    while (first > 0 && segs[first].cmd !== 'M') first--;
    let last = i;
    while (last + 1 < segs.length && segs[last + 1].cmd !== 'M') last++;
    const closed = segs[last].cmd === 'Z';
    const zero = (q) => q.cmd === 'Z' && !straight(q);
    let prev = segs[i - 1];
    if (prev?.cmd === 'M' && closed) prev = zero(segs[last]) ? segs[last - 1] : segs[last];
    let next = segs[i + 1];
    if (next && zero(next)) next = segs[first + 1];
    const touches =
      (straight(prev) && aligned(prev.from, prev.end, seg.from, ctrl)) ||
      (straight(next) && aligned(next.from, next.end, ctrl, seg.end));
    if (!touches || Math.max(legA, legB) > 4.3 || Math.min(legA, legB) < 0.05) return `Q ${seg.v.join(' ')}`;
    const mix = (p) => `${ctrl.x + (p.x - ctrl.x) * keep} ${ctrl.y + (p.y - ctrl.y) * keep}`;
    return keep === 0
      ? `L ${ctrl.x} ${ctrl.y} L ${seg.end.x} ${seg.end.y}`
      : `L ${mix(seg.from)} Q ${ctrl.x} ${ctrl.y} ${mix(seg.end)} L ${seg.end.x} ${seg.end.y}`;
  });
  return out.join(' ');
}

function pathToSubpaths(d) {
  const tokens = tokenizePath(d);
  const subpaths = [];
  let current = null;
  let cx = 0, cy = 0, sx = 0, sy = 0;
  let lastCmd = null;
  let lastCtrl = null;
  let i = 0;

  const nextNum = () => tokens[i++]?.val ?? 0;
  const hasNum = () => i < tokens.length && tokens[i].type === 'num';

  let cmd = null;
  while (i < tokens.length) {
    if (tokens[i].type === 'cmd') cmd = tokens[i++].val;
    if (!cmd) break;

    const isRel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();

    if (C === 'M') {
      const x = nextNum() + (isRel ? cx : 0);
      const y = nextNum() + (isRel ? cy : 0);
      current = { pts: [{ x, y }], closed: false };
      subpaths.push(current);
      cx = sx = x;
      cy = sy = y;
      lastCtrl = null;
      lastCmd = C;
      cmd = isRel ? 'l' : 'L';
      continue;
    }

    if (!current) {
      current = { pts: [{ x: cx, y: cy }], closed: false };
      subpaths.push(current);
    }

    if (C === 'L') {
      while (hasNum()) {
        const x = nextNum() + (isRel ? cx : 0);
        const y = nextNum() + (isRel ? cy : 0);
        current.pts.push({ x, y });
        cx = x; cy = y;
        lastCtrl = null;
      }
    } else if (C === 'H') {
      while (hasNum()) {
        const x = nextNum() + (isRel ? cx : 0);
        current.pts.push({ x, y: cy });
        cx = x;
        lastCtrl = null;
      }
    } else if (C === 'V') {
      while (hasNum()) {
        const y = nextNum() + (isRel ? cy : 0);
        current.pts.push({ x: cx, y });
        cy = y;
        lastCtrl = null;
      }
    } else if (C === 'Q') {
      while (hasNum()) {
        const x1 = nextNum() + (isRel ? cx : 0);
        const y1 = nextNum() + (isRel ? cy : 0);
        const x = nextNum() + (isRel ? cx : 0);
        const y = nextNum() + (isRel ? cy : 0);
        current.pts.push(...sampleQuad({ x: cx, y: cy }, { x: x1, y: y1 }, { x, y }));
        lastCtrl = { x: x1, y: y1 };
        cx = x; cy = y;
      }
    } else if (C === 'T') {
      while (hasNum()) {
        const x1 = lastCmd === 'Q' || lastCmd === 'T' ? 2 * cx - lastCtrl.x : cx;
        const y1 = lastCmd === 'Q' || lastCmd === 'T' ? 2 * cy - lastCtrl.y : cy;
        const x = nextNum() + (isRel ? cx : 0);
        const y = nextNum() + (isRel ? cy : 0);
        current.pts.push(...sampleQuad({ x: cx, y: cy }, { x: x1, y: y1 }, { x, y }));
        lastCtrl = { x: x1, y: y1 };
        cx = x; cy = y;
        lastCmd = C;
      }
    } else if (C === 'C') {
      while (hasNum()) {
        const x1 = nextNum() + (isRel ? cx : 0);
        const y1 = nextNum() + (isRel ? cy : 0);
        const x2 = nextNum() + (isRel ? cx : 0);
        const y2 = nextNum() + (isRel ? cy : 0);
        const x = nextNum() + (isRel ? cx : 0);
        const y = nextNum() + (isRel ? cy : 0);
        current.pts.push(...sampleCubic({ x: cx, y: cy }, { x: x1, y: y1 }, { x: x2, y: y2 }, { x, y }));
        lastCtrl = { x: x2, y: y2 };
        cx = x; cy = y;
      }
    } else if (C === 'S') {
      while (hasNum()) {
        const x1 = lastCmd === 'C' || lastCmd === 'S' ? 2 * cx - lastCtrl.x : cx;
        const y1 = lastCmd === 'C' || lastCmd === 'S' ? 2 * cy - lastCtrl.y : cy;
        const x2 = nextNum() + (isRel ? cx : 0);
        const y2 = nextNum() + (isRel ? cy : 0);
        const x = nextNum() + (isRel ? cx : 0);
        const y = nextNum() + (isRel ? cy : 0);
        current.pts.push(...sampleCubic({ x: cx, y: cy }, { x: x1, y: y1 }, { x: x2, y: y2 }, { x, y }));
        lastCtrl = { x: x2, y: y2 };
        cx = x; cy = y;
        lastCmd = C;
      }
    } else if (C === 'A') {
      while (hasNum()) {
        const rx = nextNum();
        const ry = nextNum();
        const rot = nextNum();
        const laf = nextNum();
        const sf = nextNum();
        const x = nextNum() + (isRel ? cx : 0);
        const y = nextNum() + (isRel ? cy : 0);
        current.pts.push(...sampleArc(cx, cy, rx, ry, rot, laf, sf, x, y));
        cx = x; cy = y;
        lastCtrl = null;
      }
    } else if (C === 'Z') {
      current.closed = true;
      cx = sx; cy = sy;
      lastCtrl = null;
    }
    lastCmd = C;
  }
  return subpaths;
}

function circleToSubpath(cx, cy, r, steps = 64) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return { pts, closed: true };
}

function ellipseToSubpath(cx, cy, rx, ry, steps = 64) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) });
  }
  return { pts, closed: true };
}

function rectToSubpath(x, y, w, h, rx = 0, ry = 0) {
  rx = Math.min(rx || ry || 0, w / 2);
  ry = Math.min(ry || rx || 0, h / 2);
  if (rx <= 0 || ry <= 0) {
    return {
      pts: [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ],
      closed: true,
    };
  }
  const d = [
    `M ${x + rx} ${y}`,
    `L ${x + w - rx} ${y}`,
    `A ${rx} ${ry} 0 0 1 ${x + w} ${y + ry}`,
    `L ${x + w} ${y + h - ry}`,
    `A ${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}`,
    `L ${x + rx} ${y + h}`,
    `A ${rx} ${ry} 0 0 1 ${x} ${y + h - ry}`,
    `L ${x} ${y + ry}`,
    `A ${rx} ${ry} 0 0 1 ${x + rx} ${y}`,
    'Z',
  ].join(' ');
  return pathToSubpaths(d)[0];
}

/** Rect radius for a style; true pills (a toggle, a mic) always stay pills. */
function cornerRadius(attrs, keep = 1) {
  const rx = parseFloat(attrs.rx || 0);
  const half = Math.min(parseFloat(attrs.width || 0), parseFloat(attrs.height || 0)) / 2;
  return rx >= half * 0.92 ? rx : rx * keep;
}

function parseSvgElements(svgText, opts = {}) {
  const rootMatch = svgText.match(/<svg\b([^>]*)>/i);
  const rootAttrs = rootMatch ? parseAttrs(rootMatch[1]) : {};
  const defaultStroke = rootAttrs['stroke'] || 'none';
  const defaultFill = rootAttrs['fill'] || 'none';
  const baseStrokeWidth = parseFloat(rootAttrs['stroke-width'] || '1.85');
  const isOutlineRoot = defaultStroke !== 'none' && defaultStroke !== 'transparent';
  const strokeOverride = opts.strokeWidthOverride ?? null;
  const dotScale =
    isOutlineRoot && strokeOverride !== null
      ? Math.max(0.58, strokeOverride / (baseStrokeWidth || 1.85))
      : 1;

  // <mask> children painted black become cut-outs for the <g mask="url(#id)"> they
  // are applied to (white children are just the mask's backdrop).
  const masks = {};
  let maskDef = null;
  let groupMask = null;

  const elements = [];
  const tagRe = /<(\/?)(path|circle|ellipse|rect|line|polyline|polygon|mask|g)\b([^>]*)\/?>/gi;
  let m;
  while ((m = tagRe.exec(svgText)) !== null) {
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    const attrs = parseAttrs(m[3]);
    if (tag === 'mask') {
      maskDef = closing ? null : (masks[attrs.id] = []);
      continue;
    }
    if (tag === 'g') {
      groupMask = closing ? null : attrs.mask?.match(/#([\w-]+)/)?.[1] ?? null;
      continue;
    }
    if (maskDef && (attrs.fill === 'white' || attrs.stroke === 'white')) continue;
    const stroke = attrs['stroke'] ?? defaultStroke;
    const fill = attrs['fill'] ?? defaultFill;
    const rawStrokeWidth = parseFloat(attrs['stroke-width'] ?? baseStrokeWidth);
    // Detailed artwork marks its finer lines with data-scale, so they stay finer in every weight.
    const scale = parseFloat(attrs['data-scale'] ?? 1);
    const strokeWidth =
      isOutlineRoot && strokeOverride !== null && stroke !== 'none'
        ? maskDef
          ? rawStrokeWidth - (baseStrokeWidth - strokeOverride) // keep the visible gap constant
          : strokeOverride * scale
        : rawStrokeWidth;

    let subpaths = [];
    if (tag === 'path' && attrs.d) {
      subpaths = pathToSubpaths(opts.corner === undefined ? attrs.d : tightenCorners(attrs.d, opts.corner));
    } else if (tag === 'circle') {
      let r = parseFloat(attrs.r || 0);
      const isTinyDot = !maskDef && fill !== 'none' && stroke === 'none' && r <= 1.6;
      if (isTinyDot && dotScale !== 1) r *= dotScale;
      subpaths = [circleToSubpath(parseFloat(attrs.cx || 0), parseFloat(attrs.cy || 0), r)];
    } else if (tag === 'ellipse') {
      subpaths = [ellipseToSubpath(parseFloat(attrs.cx || 0), parseFloat(attrs.cy || 0), parseFloat(attrs.rx || 0), parseFloat(attrs.ry || 0))];
    } else if (tag === 'rect') {
      subpaths = [
        rectToSubpath(
          parseFloat(attrs.x || 0),
          parseFloat(attrs.y || 0),
          parseFloat(attrs.width || 0),
          parseFloat(attrs.height || 0),
          cornerRadius(attrs, opts.corner),
          cornerRadius(attrs, opts.corner)
        ),
      ];
    } else if (tag === 'line') {
      subpaths = [
        {
          pts: [
            { x: parseFloat(attrs.x1 || 0), y: parseFloat(attrs.y1 || 0) },
            { x: parseFloat(attrs.x2 || 0), y: parseFloat(attrs.y2 || 0) },
          ],
          closed: false,
        },
      ];
    } else if ((tag === 'polyline' || tag === 'polygon') && attrs.points) {
      const nums = attrs.points.trim().split(/[\s,]+/).map(Number);
      const pts = [];
      for (let i = 0; i + 1 < nums.length; i += 2) pts.push({ x: nums[i], y: nums[i + 1] });
      subpaths = [{ pts, closed: tag === 'polygon' }];
    }

    (maskDef ?? elements).push({ tag, subpaths, stroke, fill, strokeWidth, scale, mask: groupMask });
  }
  return { elements, masks };
}

// ---------------------------------------------------------------------------
// 2. Geometry: Stroke Expansion (round caps + round joins) & Boolean Union
// ---------------------------------------------------------------------------

function dedupe(pts, closed = false, eps = 1e-4) {
  const out = [];
  for (const p of pts) {
    if (out.length === 0 || Math.hypot(p.x - out[out.length - 1].x, p.y - out[out.length - 1].y) > eps) {
      out.push(p);
    }
  }
  while (closed && out.length > 1 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) <= eps) {
    out.pop();
  }
  return out;
}

function signedArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

/** Points of an arc around `p` from angle a0, turning by `delta` (inclusive). */
function arcAround(p, r, a0, delta, maxStep = 0.16) {
  const steps = Math.max(1, Math.ceil(Math.abs(delta) / maxStep));
  const pts = [];
  for (let s = 0; s <= steps; s++) {
    const a = a0 + (delta * s) / steps;
    pts.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r });
  }
  return pts;
}

/**
 * Walks one side of a polyline at distance `hw` (always the side of the normal
 * (dy, -dx), i.e. visually LEFT of travel). Outer corners get a round join;
 * inner corners pivot through the centre point. That makes the outline exactly
 * the sum of same-winding segment quads + join wedges, so the non-zero rule
 * always yields the true stroke, however tight the bend is.
 */
function offsetSide(pts, closed, hw, joinStyle = 'round') {
  const n = pts.length;
  const segCount = closed ? n : n - 1;
  const normals = [];
  for (let i = 0; i < segCount; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    normals.push({ x: (b.y - a.y) / len, y: -(b.x - a.x) / len });
  }
  const at = (p, nrm) => ({ x: p.x + nrm.x * hw, y: p.y + nrm.y * hw });

  const out = [];
  for (let i = 0; i < n; i++) {
    if (!closed && i === 0) { out.push(at(pts[0], normals[0])); continue; }
    if (!closed && i === n - 1) { out.push(at(pts[i], normals[n - 2])); continue; }
    const n0 = normals[(i - 1 + segCount) % segCount];
    const n1 = normals[i];
    const turn = Math.atan2(n0.x * n1.y - n0.y * n1.x, n0.x * n1.x + n0.y * n1.y);
    if (Math.abs(turn) < 0.04) {
      const m = Math.hypot(n0.x + n1.x, n0.y + n1.y);
      out.push(at(pts[i], { x: (n0.x + n1.x) / m, y: (n0.y + n1.y) / m }));
    } else if (turn > 0) {
      if (joinStyle === 'miter') {
        const ratio = 1 / Math.max(Math.cos(turn / 2), 1e-3);
        const m = Math.hypot(n0.x + n1.x, n0.y + n1.y) || 1;
        if (ratio <= 2.4) out.push(at(pts[i], { x: ((n0.x + n1.x) / m) * ratio, y: ((n0.y + n1.y) / m) * ratio }));
        else out.push(at(pts[i], n0), at(pts[i], n1)); // needle tips are bevelled
      } else {
        out.push(...arcAround(pts[i], hw, Math.atan2(n0.y, n0.x), turn));
      }
    } else {
      out.push(at(pts[i], n0), pts[i], at(pts[i], n1));
    }
  }
  return out;
}

/** Expands a stroked subpath into rings meant for the non-zero fill rule. */
function expandStroke(subpath, strokeWidth, styleOpts = {}) {
  const capStyle = styleOpts.capStyle ?? 'round';
  const joinStyle = styleOpts.joinStyle ?? 'round';
  const hw = strokeWidth / 2;
  const pts = dedupe(subpath.pts, subpath.closed);
  if (pts.length === 0) return [];
  if (pts.length === 1) {
    if (capStyle === 'square') {
      const p = pts[0];
      return [[
        { x: p.x - hw, y: p.y - hw },
        { x: p.x + hw, y: p.y - hw },
        { x: p.x + hw, y: p.y + hw },
        { x: p.x - hw, y: p.y + hw },
      ]];
    }
    return [arcAround(pts[0], hw, 0, Math.PI * 2).slice(0, -1)];
  }

  const back = pts.slice().reverse();
  if (subpath.closed && pts.length >= 3) {
    return [offsetSide(pts, true, hw, joinStyle), offsetSide(back, true, hw, joinStyle)];
  }

  const cap = (from, to) => {
    if (capStyle === 'square') {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = (dx / len) * hw;
      const ty = (dy / len) * hw;
      const nx = -ty;
      const ny = tx;
      return [{ x: to.x - nx + tx, y: to.y - ny + ty }, { x: to.x + nx + tx, y: to.y + ny + ty }];
    }
    return arcAround(to, hw, Math.atan2(-(to.x - from.x), to.y - from.y), Math.PI).slice(1, -1);
  };
  return [[
    ...offsetSide(pts, false, hw, joinStyle),
    ...cap(pts[pts.length - 2], pts[pts.length - 1]),
    ...offsetSide(back, false, hw, joinStyle),
    ...cap(pts[1], pts[0]),
  ]];
}

/** Deterministic PRNG (Mulberry32) seeded from a string. */
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth hand-drawn drift: one slow wave field per icon, so joints stay joined. */
function sketchField(seedText, amp) {
  const rand = hashSeed(seedText);
  const waves = Array.from({ length: 4 }, () => {
    const dir = rand() * Math.PI * 2;
    const freq = (Math.PI * 2) / (7.5 + rand() * 6);
    return { kx: Math.cos(dir) * freq, ky: Math.sin(dir) * freq, px: rand() * 6.28, py: rand() * 6.28 };
  });
  return (p) => {
    let dx = 0;
    let dy = 0;
    for (const w of waves) {
      const a = p.x * w.kx + p.y * w.ky;
      dx += Math.sin(a + w.px);
      dy += Math.sin(a + w.py);
    }
    return { x: p.x + (dx * amp) / 2, y: p.y + (dy * amp) / 2 };
  };
}

/** Splits long segments so a bend can be applied along them. */
function subdivide(sp, maxLen) {
  const pts = [];
  const n = sp.pts.length;
  for (let i = 0; i < (sp.closed ? n : n - 1); i++) {
    const a = sp.pts[i];
    const b = sp.pts[(i + 1) % n];
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / maxLen));
    for (let s = 0; s < steps; s++) pts.push({ x: a.x + ((b.x - a.x) * s) / steps, y: a.y + ((b.y - a.y) * s) / steps });
  }
  if (!sp.closed) pts.push(sp.pts[n - 1]);
  return { pts, closed: sp.closed };
}

/** Draws centre lines as connected one-pixel paths on an N x N grid. */
function svgToPixelContours(svgText, gridSize) {
  const cellSize = VIEWBOX_SIZE / gridSize;
  const grid = Array.from({ length: gridSize }, () => new Uint8Array(gridSize));
  const { elements, masks } = parseSvgElements(svgText);
  const set = (layer, col, row) => {
    if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) layer[row][col] = 1;
  };
  const plot = (el) => {
    const layer = Array.from({ length: gridSize }, () => new Uint8Array(gridSize));
    if (isPainted(el.fill)) {
      let hit = false;
      const { w, h } = boundsOf(el.subpaths[0].pts);
      const isDot = Math.max(w, h) < 3.4; // a dot is exactly one pixel
      for (let row = 0; row < gridSize && !isDot; row++) {
        for (let col = 0; col < gridSize; col++) {
          const at = { x: (col + 0.5) * cellSize, y: (row + 0.5) * cellSize };
          let inside = false;
          for (const sp of el.subpaths) if (pointInPolygon(at, sp.pts)) inside = !inside;
          if (inside) { layer[row][col] = 1; hit = true; }
        }
      }
      if (!hit) {
        const pts = el.subpaths[0].pts;
        const mean = (k) => pts.reduce((sum, p) => sum + p[k], 0) / pts.length;
        set(layer, Math.floor(mean('x') / cellSize), Math.floor(mean('y') / cellSize));
      }
    }
    if (isPainted(el.stroke)) {
      for (const sp of el.subpaths) {
        const cells = [];
        const dense = subdivide(sp, 0.12);
        for (const p of sp.closed ? [...dense.pts, dense.pts[0]] : dense.pts) {
          const c = { col: Math.floor(p.x / cellSize + 1e-6), row: Math.floor(p.y / cellSize + 1e-6) };
          const last = cells[cells.length - 1];
          if (last && last.col === c.col && last.row === c.row) continue;
          // Fill the elbow of diagonal steps so slanted lines look as heavy as straight ones.
          if (last && last.col !== c.col && last.row !== c.row) cells.push({ col: c.col, row: last.row });
          cells.push(c);
        }
        for (const c of cells) set(layer, c.col, c.row);
      }
    }
    return layer;
  };
  const cutRegions = new Map(Object.entries(masks).map(([id, els]) => [id, els.flatMap((el) => elementRegions(el))]));
  for (const regions of cutRegions.values()) regions.forEach(indexRegion);
  for (const el of elements) {
    const layer = plot(el);
    const cuts = cutRegions.get(el.mask) ?? [];
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        if (!layer[row][col]) continue;
        const x = ((col + 0.5) / gridSize) * UPEM;
        const y = ASCENT - ((row + 0.5) / gridSize) * UPEM;
        if (!cuts.some((c) => regionContains(c, x, y))) grid[row][col] = 1;
      }
    }
  }
  return traceGrid(grid);
}

/** Traces filled grid cells into square contours. */
function traceGrid(grid) {
  const gridSize = grid.length;
  const cell = UPEM / gridSize;
  // Emit boundary edges around filled pixels (CW outer, CCW hole in font coords)
  const dirEdges = new Map(); // "x,y" -> list of [nx, ny]
  const addEdge = (x1, y1, x2, y2) => {
    const k = `${x1},${y1}`;
    if (!dirEdges.has(k)) dirEdges.set(k, []);
    dirEdges.get(k).push([x2, y2]);
  };
  const filled = (r, c) => r >= 0 && r < gridSize && c >= 0 && c < gridSize && grid[r][c] === 1;
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (!grid[r][c]) continue;
      if (!filled(r - 1, c)) addEdge(c, r, c + 1, r);       // top -> right
      if (!filled(r, c + 1)) addEdge(c + 1, r, c + 1, r + 1); // right -> down
      if (!filled(r + 1, c)) addEdge(c + 1, r + 1, c, r + 1); // bottom -> left
      if (!filled(r, c - 1)) addEdge(c, r + 1, c, r);       // left -> up
    }
  }
  const out = [];
  for (const [startKey, list] of dirEdges) {
    while (list.length > 0) {
      const [sx, sy] = startKey.split(',').map(Number);
      let [cx, cy] = [sx, sy];
      const [nx0, ny0] = list.pop();
      const raw = [{ x: sx, y: sy }];
      let prevDx = nx0 - sx;
      let prevDy = ny0 - sy;
      cx = nx0;
      cy = ny0;
      let guard = 0;
      while ((cx !== sx || cy !== sy) && guard++ < 2000) {
        const nextList = dirEdges.get(`${cx},${cy}`);
        if (!nextList || nextList.length === 0) break;
        // Prefer straight continuation or right turn to keep loops simple
        let pickIdx = 0;
        if (nextList.length > 1) {
          const found = nextList.findIndex(([tx, ty]) => (tx - cx) === prevDx && (ty - cy) === prevDy);
          if (found !== -1) pickIdx = found;
        }
        const [tx, ty] = nextList.splice(pickIdx, 1)[0];
        const dx = tx - cx;
        const dy = ty - cy;
        if (dx !== prevDx || dy !== prevDy) raw.push({ x: cx, y: cy });
        prevDx = dx;
        prevDy = dy;
        cx = tx;
        cy = ty;
      }
      if (raw.length >= 4) {
        const pts = raw.map((p) => ({
          x: Math.round(p.x * cell),
          y: Math.round(ASCENT - p.y * cell),
        }));
        if (Math.abs(signedArea(pts)) > 16) out.push({ pts });
      }
    }
  }
  return out;
}


const SNAP = 32; // vertices are welded on a 1/32 font-unit grid

function ringsToRegion(rings, rule) {
  const edges = [];
  for (const ring of rings) {
    const q = ring.map((p) => ({
      x: Math.round((p.x / VIEWBOX_SIZE) * UPEM * SNAP) / SNAP,
      y: Math.round((ASCENT - (p.y / VIEWBOX_SIZE) * UPEM) * SNAP) / SNAP,
    }));
    for (let i = 0; i < q.length; i++) {
      const a = q[i];
      const b = q[(i + 1) % q.length];
      if (a.x !== b.x || a.y !== b.y) edges.push({ a, b });
    }
  }
  return { edges, rule };
}

const BAND = 8; // font units per row of the edge lookup below

/** Groups a region's edges by the rows they span, so point tests stay cheap. */
function indexRegion(region) {
  region.bands = new Map();
  for (const edge of region.edges) {
    const lo = Math.floor(Math.min(edge.a.y, edge.b.y) / BAND);
    const hi = Math.floor(Math.max(edge.a.y, edge.b.y) / BAND);
    for (let row = lo; row <= hi; row++) {
      if (!region.bands.has(row)) region.bands.set(row, []);
      region.bands.get(row).push(edge);
    }
  }
}

function regionContains(region, x, y) {
  let w = 0;
  for (const { a, b } of region.bands.get(Math.floor(y / BAND)) ?? []) {
    if (a.y > y === b.y > y) continue;
    if (a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x) > x) w += b.y > a.y ? 1 : -1;
  }
  return region.rule === 'evenodd' ? w % 2 !== 0 : w !== 0;
}

/** Splits edges where they cross or touch, welded to the grid. Returns true if any edge changed. */
function splitEdges(regions) {
  const edges = [];
  regions.forEach((r) => {
    for (const { a, b, settled } of r.edges) {
      edges.push({
        a, b, r, settled, t: [1],
        x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x),
        y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y),
      });
    }
    r.edges = [];
  });
  edges.sort((p, q) => p.x0 - q.x0);

  const touch = (e, p) => {
    const dx = e.b.x - e.a.x;
    const dy = e.b.y - e.a.y;
    const t = ((p.x - e.a.x) * dx + (p.y - e.a.y) * dy) / (dx * dx + dy * dy);
    if (t <= 0 || t >= 1) return;
    if (Math.hypot(e.a.x + t * dx - p.x, e.a.y + t * dy - p.y) < 0.7 / SNAP) e.t.push(t);
  };
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    for (let j = i + 1; j < edges.length && edges[j].x0 <= e.x1 + 0.05; j++) {
      const f = edges[j];
      // Two edges the previous pass left alone cannot affect each other now.
      if ((e.settled && f.settled) || f.y0 > e.y1 + 0.05 || f.y1 < e.y0 - 0.05) continue;
      touch(e, f.a); touch(e, f.b); touch(f, e.a); touch(f, e.b);
      const rx = e.b.x - e.a.x, ry = e.b.y - e.a.y;
      const sx = f.b.x - f.a.x, sy = f.b.y - f.a.y;
      const den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-9) continue;
      const qx = f.a.x - e.a.x, qy = f.a.y - e.a.y;
      const t = (qx * sy - qy * sx) / den;
      const u = (qx * ry - qy * rx) / den;
      if (t > 0 && t < 1 && u >= 0 && u <= 1) e.t.push(t);
      if (u > 0 && u < 1 && t >= 0 && t <= 1) f.t.push(u);
    }
  }

  const snap = (v) => Math.round(v * SNAP) / SNAP;
  let changed = false;
  for (const e of edges) {
    e.t.sort((p, q) => p - q);
    let prev = e.a;
    for (const t of e.t) {
      const next = t === 1 ? e.b : {
        x: snap(e.a.x + t * (e.b.x - e.a.x)),
        y: snap(e.a.y + t * (e.b.y - e.a.y)),
      };
      if (next.x === prev.x && next.y === prev.y) continue;
      const settled = prev === e.a && next === e.b;
      if (!settled) changed = true;
      e.r.edges.push({ a: prev, b: next, settled });
      prev = next;
    }
  }
  return changed;
}

/**
 * Merges all shapes (minus their masks) into clean, non-overlapping contours:
 * split every edge at every crossing, keep the pieces that separate ink from
 * no-ink, then stitch them with ink on the right (TrueType: outer = CW).
 */
function mergeShapes(shapes, label) {
  const regions = [...new Set(shapes.flatMap((s) => [s.region, ...s.cuts]))];
  // Welding can nudge an edge across a neighbour, so settle with extra passes.
  for (let pass = 0; pass < 6 && splitEdges(regions); pass++);
  regions.forEach(indexRegion);

  const isInk = (x, y) =>
    shapes.some((s) => regionContains(s.region, x, y) && !s.cuts.some((c) => regionContains(c, x, y)));

  // Welded points as one number each: far cheaper to look up than strings.
  const key = (p) => (Math.round(p.x * SNAP) + 131072) * 262144 + Math.round(p.y * SNAP) + 131072;
  const kept = [];
  const tested = new Map();
  for (const { a, b } of regions.flatMap((r) => r.edges)) {
    const ka = key(a), kb = key(b);
    const lo = Math.min(ka, kb), hi = Math.max(ka, kb);
    if (!tested.has(lo)) tested.set(lo, new Set());
    if (tested.get(lo).has(hi)) continue;
    tested.get(lo).add(hi);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const nx = ((b.y - a.y) / len) * 1e-3, ny = (-(b.x - a.x) / len) * 1e-3;
    const right = isInk(mx + nx, my + ny);
    const left = isInk(mx - nx, my - ny);
    if (right && !left) kept.push({ from: ka, to: kb, a, b });
    if (left && !right) kept.push({ from: kb, to: ka, a: b, b: a });
  }

  const outgoing = new Map();
  const balance = new Map();
  for (const s of kept) {
    if (!outgoing.has(s.from)) outgoing.set(s.from, []);
    outgoing.get(s.from).push(s);
    balance.set(s.from, (balance.get(s.from) ?? 0) + 1);
    balance.set(s.to, (balance.get(s.to) ?? 0) - 1);
  }
  // Start at loose ends (if any) so a rounding gap costs one chord, not a ring.
  const starts = [...kept].sort((p, q) => (balance.get(q.from) > 0) - (balance.get(p.from) > 0));
  const contours = [];
  for (const start of starts) {
    if (start.used) continue;
    const ring = [];
    let s = start;
    let last = null;
    while (s) {
      s.used = true;
      ring.push(s.a);
      last = s;
      const back = Math.atan2(s.a.y - s.b.y, s.a.x - s.b.x);
      // Where contours touch, take the sharpest right turn so they stay separate.
      const sweep = (o) => {
        const d = Math.atan2(o.b.y - o.a.y, o.b.x - o.a.x) - back;
        return d <= 1e-9 ? d + Math.PI * 2 : d;
      };
      s = (outgoing.get(s.to) ?? []).filter((o) => !o.used).sort((p, q) => sweep(p) - sweep(q))[0];
    }
    if (last.to !== start.from) {
      ring.push(last.b);
      const gap = Math.hypot(last.b.x - start.a.x, last.b.y - start.a.y);
      if (gap > 1) console.warn(`  ! ${label}: contour left open by ${gap.toFixed(2)} units`);
    }
    contours.push(ring);
  }
  return contours;
}

/** Drops points closer than `tol` to the line through their kept neighbours. */
function simplifyContour(pts, tol) {
  const far = (lo, hi) => {
    const a = pts[lo], b = pts[hi % pts.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let best = -1, bestD = tol;
    for (let i = lo + 1; i < hi; i++) {
      const p = pts[i];
      const d = len < 1e-6
        ? Math.hypot(p.x - a.x, p.y - a.y)
        : Math.abs((b.y - a.y) * (p.x - a.x) - (b.x - a.x) * (p.y - a.y)) / len;
      if (d > bestD) { bestD = d; best = i; }
    }
    return best === -1 ? [] : [...far(lo, best), best, ...far(best, hi)];
  };
  let mid = 0, md = 0;
  pts.forEach((p, i) => {
    const d = Math.hypot(p.x - pts[0].x, p.y - pts[0].y);
    if (d > md) { md = d; mid = i; }
  });
  if (!mid) return pts;
  return [0, ...far(0, mid), mid, ...far(mid, pts.length)].map((i) => pts[i]);
}

const isPainted = (c) => Boolean(c) && c !== 'none' && c !== 'transparent';

function pointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

const boundsOf = (pts) => ({
  w: Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x)),
  h: Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y)),
});

/** Fill and stroke outlines of one parsed element, as mergeable regions. */
function elementRegions(el, style = {}, width = el.strokeWidth) {
  const regions = [];
  const bend = (sp) => (style.bend ? { pts: subdivide(sp, 0.9).pts.map(style.bend), closed: sp.closed } : sp);
  const move = (sp) => (style.shift ? { pts: sp.pts.map((p) => ({ x: p.x + style.shift.x, y: p.y + style.shift.y })), closed: sp.closed } : sp);
  if (isPainted(el.fill)) regions.push(ringsToRegion(el.subpaths.map((s) => move(bend(s)).pts), 'evenodd'));
  if (isPainted(el.stroke) && width > 0) {
    for (const sp of el.subpaths) regions.push(ringsToRegion(expandStroke(move(bend(sp)), width, style), 'nonzero'));
  }
  return regions;
}

function finishContours(shapes, opts) {
  const contours = [];
  for (const ring of mergeShapes(shapes, opts.label ?? 'icon')) {
    const pts = dedupe(
      simplifyContour(ring, 0.45).map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })),
      true
    );
    // Slivers under ~6x6 font units are invisible rounding leftovers.
    if (pts.length >= 3 && Math.abs(signedArea(pts)) > 36) contours.push({ pts });
  }
  return contours;
}

function svgToGlyphContours(svgText, opts = {}) {
  const { elements, masks } = parseSvgElements(svgText, opts);
  const cutRegions = new Map(Object.entries(masks).map(([id, els]) => [id, els.flatMap((el) => elementRegions(el))]));
  // Heavy weights thin their small details, or counters would clog up.
  const widthOf = (el) => {
    if (!opts.detailWidth || !isPainted(el.stroke)) return el.strokeWidth;
    const { w, h } = boundsOf(el.subpaths.flatMap((s) => s.pts));
    return Math.max(w, h) <= 6.6 ? opts.detailWidth * el.scale : el.strokeWidth;
  };
  const style = { capStyle: opts.capStyle, joinStyle: opts.joinStyle };
  if (opts.sketchAmp) style.bend = sketchField(opts.seed ?? '', opts.sketchAmp);

  const passes = [{ style, scale: 1 }];
  if (opts.press) passes.push({ style: { ...style, shift: opts.press }, scale: 1 });
  if (opts.secondLine) {
    // A lighter second pencil pass that wanders off the first one.
    passes.push({ style: { ...style, bend: sketchField(`${opts.seed}2`, opts.sketchAmp * 1.7) }, scale: opts.secondLine });
  }
  const shapes = passes.flatMap(({ style: st, scale }) =>
    elements.flatMap((el) =>
      elementRegions(el, st, widthOf(el) * scale).map((region) => ({ region, cuts: cutRegions.get(el.mask) ?? [] }))
    )
  );
  return finishContours(shapes, opts);
}

/**
 * Open paths that still enclose a body (a page, a cup, a cloud with an arrow
 * through it). Solid and Duotone fill these as if they were closed.
 */
const FILL_OPEN = new Set([
  'trash', 'flag', 'book', 'book_open', 'audiobook', 'book_audio', 'cloud_upload', 'cloud_download', 'takeaway_cup', 'cake', 'ice_cream',
  'ship', 'fuel', 'cactus', 'butterfly', 'door', 'presentation', 'flask', 'test_tube', 'beaker', 'podium', 'hotel', 'bed', 'sunrise', 'sunset',
  'brain', 'coffee', 'burger', 'printer', 'cast', 'heart_pulse', 'folder_open', 'archive', 'graduation_cap', 'store', 'gift', 'box', 'sofa',
  'lamp', 'mushroom', 'potted_plant', 'chats', 'images', 'inbox', 'mask', 'dog', 'beer', 'clapperboard', 'popcorn', 'cinema_seat', 'truck',
  'thumbs_up', 'thumbs_down', 'hat', 'hard_hat', 'helicopter', 'bridge', 'fuel_ev', 'cap', 'sunrise_clock', 'hand_open', 'tshirt', 'airplay',
  'hand_point_up', 'hand_point_down', 'hand_point_left', 'hand_point_right', 'hand_wave', 'hourglass', 'speech_bubbles', 'gauge',
  'backpack', 'picture_in_picture', 'flower', 'glove', 'truck_fast', 'scarf', 'hand_fist',
]);

/** Icons made of rings and rods: Solid thickens these instead of filling them. */
const KEEP_LINES = new Set([
  'search', 'zoom_in', 'zoom_out', 'search_sparkle', 'scissors', 'bicycle', 'motorcycle', 'cycling', 'key', 'glasses', 'wheelchair',
  'at_sign', 'incognito', 'git_branch', 'git_merge', 'git_commit', 'git_pull_request', 'webhook', 'atom', 'anchor', 'steering_wheel',
  'infinity', 'orbit', 'ring', 'scooter', 'route', 'fan', 'peace_symbol', 'link', 'compass_draft', 'braille', 'stethoscope',
  'fishing', 'ban', 'bold', 'fan',
]);

/** Hand-placed seams for solids whose halves would otherwise fuse; they replace the automatic gaps. */
const SOLID_SEAMS = {
  western: 'M 6.6 12.3 L 17.4 12.3',
  flower: 'M 15.2 12 A 3.2 3.2 0 0 1 8.8 12 A 3.2 3.2 0 0 1 15.2 12 Z',
  brain: 'M 12 2 L 12 22', butterfly: 'M 12 2 L 12 22', book_open: 'M 12 2 L 12 22',
  audiobook: 'M 8.4 17.9 L 22 17.9', book_audio: 'M 8.4 17.9 L 22 17.9', podium: 'M 8.8 13.6 L 8.8 22 M 15.2 16.4 L 15.2 22',
};

/** Skip-seconds icons: a ring around digits, which must stay readable at any weight. */
const isSeek = (name) => /^(back|forward)_\d+$/.test(name);

/** Solids whose arrow crosses the body: it gets a clear outline so it stays visible. */
const LIFTED = new Set(['cloud_upload', 'cloud_download']);

/** Detailed drawings close their own shapes, so the tables above do not apply to them. */
const isDetailed = (svgText) => svgText.includes('data-scale');

/** Splits an icon into filled bodies, details inside them, and loose strokes. */
function analyseLayers(name, svgText) {
  const { elements, masks } = parseSvgElements(svgText);
  const detailed = isDetailed(svgText);
  const cutRegions = new Map(Object.entries(masks).map(([id, els]) => [id, els.flatMap((el) => elementRegions(el))]));
  const masked = elements.some((el) => el.mask);
  const holes = [...cutRegions.values()].flat();
  holes.forEach(indexRegion);
  const items = elements.flatMap((el) =>
    (isPainted(el.fill) ? [el.subpaths] : el.subpaths.map((sp) => [sp])).map((subpaths) => {
      const pts = subpaths.flatMap((s) => s.pts);
      const area = Math.abs(signedArea(subpaths[0].pts));
      const stroked = isPainted(el.stroke);
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      const centre = [((Math.min(...xs) + Math.max(...xs)) / 48) * UPEM, ASCENT - ((Math.min(...ys) + Math.max(...ys)) / 48) * UPEM];
      return {
        el: { ...el, subpaths }, part: el, pts, area,
        // Badges and slashes sit in the gap cut out of a masked body, on top of it.
        overlay: masked && !el.mask && (name.endsWith('_off') || holes.some((c) => regionContains(c, ...centre))),
        body: stroked && area > 3 && (subpaths[0].closed || (!detailed && FILL_OPEN.has(name) && area > 20 && area > 0.5 * boundsOf(pts).w * boundsOf(pts).h)),
        cuts: cutRegions.get(el.mask) ?? [],
      };
    })
  );
  // Measured along the whole line, so a divider that ends on the border still counts as inside.
  const along = new Map(items.map((i) => [i, i.el.subpaths.flatMap((sp) => subdivide(sp, 0.4).pts)]));
  const share = (a, b) => along.get(a).filter((p) => pointInPolygon(p, b.el.subpaths[0].pts)).length / along.get(a).length;
  const bodies = items.filter((i) => i.body);
  const outer = bodies.filter((b) => !bodies.some((o) => o !== b && o.overlay === b.overlay && o.area > b.area && share(b, o) > 0.9));
  const rest = items.filter((i) => !outer.includes(i));
  const inner = rest.filter((i) => outer.some((o) => o.overlay === i.overlay && share(i, o) > 0.55));
  return { items, outer, inner, share, loose: rest.filter((i) => !inner.includes(i)) };
}

const filledRegion = (item) => ringsToRegion([item.el.subpaths[0].pts], 'nonzero');

/** Solid: bodies become silhouettes, inner details are knocked out of them. */
function svgToSolidContours(name, svgText, opts = {}) {
  const { outer, inner, loose, share } = analyseLayers(name, svgText);
  const seams = isDetailed(svgText) ? undefined : SOLID_SEAMS[name];
  if (isSeek(name)) return svgToGlyphContours(svgText, { ...opts, strokeWidthOverride: 2.4, detailWidth: 1.5 });
  if (outer.length === 0 || KEEP_LINES.has(name)) {
    return svgToGlyphContours(svgText, { ...opts, strokeWidthOverride: 2.7, detailWidth: 1.9 });
  }
  const details = inner.map((i) => ({ overlay: i.overlay, regions: elementRegions(i.el, {}, 1.6 * Math.max(0.68, i.el.scale)) }));
  const knockouts = [];
  if (seams) {
    knockouts.push(...pathToSubpaths(seams).map((sp) => ringsToRegion(expandStroke(sp, 1.4), 'nonzero')));
  }
  if (LIFTED.has(name)) knockouts.push(...loose.flatMap((i) => elementRegions(i.el, {}, 5)));
  // A badge is only cut by its own details, not by lines of the body behind it.
  const detailsOn = (o) => details.filter((d) => d.overlay === o.overlay).flatMap((d) => d.regions);
  const shapes = outer.flatMap((o, k) => {
    // Where bodies overlap, the front one keeps a clear gap around itself.
    const gaps = seams ? [] : outer.slice(k + 1).filter((f) => {
      const overlap = Math.max(share(f, o), share(o, f));
      return f.overlay === o.overlay && overlap > 0.08 && overlap < 0.9;
    }).flatMap((f) => [filledRegion(f), ...elementRegions({ ...f.el, stroke: 'black' }, {}, 4.2 * Math.max(0.68, f.el.scale))]);
    return [filledRegion(o), ...elementRegions(o.el)].map((region) => ({ region, cuts: [...o.cuts, ...detailsOn(o), ...knockouts, ...gaps] }));
  });
  for (const i of loose) {
    for (const region of elementRegions(i.el, {}, 2.1 * i.el.scale)) shapes.push({ region, cuts: i.cuts });
  }
  return finishContours(shapes, opts);
}

/** Duotone: a translucent body layer under a full-strength line layer. */
function svgToDuotoneLayers(name, svgText, opts = {}) {
  const { items, outer, inner } = analyseLayers(name, svgText);
  const paint = (list) =>
    finishContours(list.flatMap((i) => elementRegions(i.el).map((region) => ({ region, cuts: i.cuts }))), opts);
  if (outer.length > 0 && !isSeek(name)) {
    // Larger inner shapes (a lens, a gear hub) stay clear for extra contrast.
    const windows = inner.filter((i) => i.body && i.area > 9).map(filledRegion);
    const secondary = finishContours(
      outer.map((o) => ({ region: filledRegion(o), cuts: [...o.cuts, ...windows] })), opts
    );
    if (secondary.length > 0) return { primary: paint(items), secondary };
  }
  // Pure line icons: fade part of the drawing instead (an arrow's shaft, every other row).
  const parts = [...new Set(items.map((i) => i.part))];
  const sizeOf = (part) => {
    const { w, h } = boundsOf(items.filter((i) => i.part === part).flatMap((i) => i.pts));
    return Math.hypot(w, h);
  };
  const longest = parts.reduce((a, part) => (sizeOf(part) > sizeOf(a) ? part : a));
  const isLine = (part) => items.find((i) => i.part === part).el.tag === 'line';
  const mixed = parts.some(isLine) && !parts.every(isLine);
  const isFaded = (part) => {
    if (name.endsWith('_off')) return part !== parts[parts.length - 1] && !items.find((i) => i.part === part).overlay;
    if (isSeek(name) || parts.length === 2) return part === longest;
    return mixed ? isLine(part) : parts.indexOf(part) % 2 === 1;
  };
  const faded = items.filter((i) => isFaded(i.part));
  const strong = items.filter((i) => !faded.includes(i));
  return { primary: paint(strong), secondary: paint(faded.length ? faded : strong) };
}

/** Drawings whose meaning is in their small lines: faces, fronds and spines. */
const CLEAN_KEEP = new Set([
  'bayon_face', 'buddha_head', 'sugar_palm', 'rambutan', 'incense', 'durian', 'khmer_letter', 'riel', 'ox_plow', 'rice_field',
]);

/** Clean artwork: the outline plus the few inner lines that describe the object. */
function cleanSvg(name, svg) {
  if (!isDetailed(svg)) return svg;
  const measure = (tag) => {
    const { pts, closed } = parseSvgElements(`<svg stroke="currentColor" fill="none">${tag}</svg>`).elements[0].subpaths[0];
    const length = pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);
    return { length, window: closed && Math.abs(signedArea(pts)) > 7 };
  };
  const fine = /<(?:path|circle|rect|ellipse)\b[^>]*?data-scale="0\.52"[^>]*?\/>/g;
  let least = 0;
  if (!CLEAN_KEEP.has(name) && !svg.includes('data-clean')) {
    const lengths = [...svg.matchAll(fine)].map(([tag]) => measure(tag)).filter((m) => !m.window).map((m) => m.length).sort((a, b) => b - a);
    const fourth = lengths[3] ?? 0;
    least = Math.max(3.4, fourth - 0.05);
    // A long row of equal lines (planks, stripes) goes as a whole.
    if (lengths.filter((l) => l >= least).length > 5) least = fourth + 0.06;
  }
  return svg
    .replace(fine, (tag) => {
      const { length, window } = measure(tag);
      return window || length >= least ? tag : '';
    })
    .replace(/data-scale="0\.8"/g, 'data-scale="1"')
    .replace(/data-scale="0\.52"/g, 'data-scale="0.8"');
}

/** The rounded square behind a Tile icon, in font units. */
const TILE = Array.from({ length: 96 }, (_, i) => {
  const a = (-i / 48) * Math.PI;
  const bulge = (v) => 448 * Math.sign(v) * Math.abs(v) ** 0.4;
  return { x: Math.round(UPEM / 2 + bulge(Math.cos(a))), y: Math.round((ASCENT + DESCENT) / 2 + bulge(Math.sin(a))) };
});

/** Tile: the solid icon, sized to the eye and cut out of a rounded square. */
function cutFromTile(solid) {
  const all = solid.flatMap((c) => c.pts);
  const range = (k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))];
  const [x0, x1] = range('x');
  const [y0, y1] = range('y');
  const scale = Math.min(0.86, 590 / Math.max(x1 - x0, y1 - y0));
  const place = (p) => ({
    x: Math.round(UPEM / 2 + (p.x - (x0 + x1) / 2) * scale),
    y: Math.round((ASCENT + DESCENT) / 2 + (p.y - (y0 + y1) / 2) * scale),
  });
  // Turned around, outlines become holes and holes become ink.
  const cuts = solid.map((c) => dedupe(c.pts.map(place), true).reverse()).filter((pts) => pts.length >= 3);
  return [{ pts: TILE }, ...cuts.map((pts) => ({ pts }))];
}

function contoursToOutlinedSvg(ttContours) {
  // Convert back to crisp 24x24 SVG path using fill-rule="evenodd"
  const parts = [];
  for (const c of ttContours) {
    const pts = c.pts.map((p) => ({
      x: +((p.x / UPEM) * VIEWBOX_SIZE).toFixed(3),
      y: +(((ASCENT - p.y) / UPEM) * VIEWBOX_SIZE).toFixed(3),
    }));
    parts.push(`M${pts[0].x} ${pts[0].y}` + pts.slice(1).map((p) => `L${p.x} ${p.y}`).join('') + 'Z');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">\n  <path fill-rule="evenodd" d="${parts.join(' ')}" />\n</svg>\n`;
}

// ---------------------------------------------------------------------------
// 3. Minimal Spec-Compliant TrueType (.ttf) Binary Writer
// ---------------------------------------------------------------------------

class BufWriter {
  constructor() {
    this.chunks = [];
    this.len = 0;
  }
  u8(v) { const b = Buffer.alloc(1); b.writeUInt8(v & 0xff, 0); this.chunks.push(b); this.len += 1; }
  i8(v) { const b = Buffer.alloc(1); b.writeInt8(v, 0); this.chunks.push(b); this.len += 1; }
  u16(v) { const b = Buffer.alloc(2); b.writeUInt16BE(v & 0xffff, 0); this.chunks.push(b); this.len += 2; }
  i16(v) { const b = Buffer.alloc(2); b.writeInt16BE(v, 0); this.chunks.push(b); this.len += 2; }
  u32(v) { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0, 0); this.chunks.push(b); this.len += 4; }
  i32(v) { const b = Buffer.alloc(4); b.writeInt32BE(v, 0); this.chunks.push(b); this.len += 4; }
  bytes(buf) { this.chunks.push(buf); this.len += buf.length; }
  pad4() { const r = (4 - (this.len % 4)) % 4; if (r) this.bytes(Buffer.alloc(r)); }
  toBuffer() { return Buffer.concat(this.chunks); }
}

function calcChecksum(buf) {
  const padded = buf.length % 4 === 0 ? buf : Buffer.concat([buf, Buffer.alloc(4 - (buf.length % 4))]);
  let sum = 0;
  for (let i = 0; i < padded.length; i += 4) {
    sum = (sum + padded.readUInt32BE(i)) >>> 0;
  }
  return sum;
}

function encodeSimpleGlyph(contours) {
  if (!contours || contours.length === 0) {
    return { buf: Buffer.alloc(0), xMin: 0, yMin: 0, xMax: 0, yMax: 0, totalPts: 0, numContours: 0 };
  }

  let xMin = Infinity, yMin = Infinity, xMax = -Infinity, yMax = -Infinity;
  const allPts = [];
  const endPts = [];
  for (const c of contours) {
    for (const p of c.pts) {
      allPts.push(p);
      if (p.x < xMin) xMin = p.x;
      if (p.y < yMin) yMin = p.y;
      if (p.x > xMax) xMax = p.x;
      if (p.y > yMax) yMax = p.y;
    }
    endPts.push(allPts.length - 1);
  }

  const w = new BufWriter();
  w.i16(contours.length);
  w.i16(xMin);
  w.i16(yMin);
  w.i16(xMax);
  w.i16(yMax);
  for (const ep of endPts) w.u16(ep);
  w.u16(0); // instructionLength = 0

  const flags = [];
  const dxs = [];
  const dys = [];
  let px = 0, py = 0;
  for (const p of allPts) {
    const dx = p.x - px;
    const dy = p.y - py;
    px = p.x; py = p.y;
    let f = 0x01; // onCurve
    if (dx === 0) f |= 0x10;
    else if (dx >= -255 && dx <= 255) f |= 0x02 | (dx > 0 ? 0x10 : 0);
    if (dy === 0) f |= 0x20;
    else if (dy >= -255 && dy <= 255) f |= 0x04 | (dy > 0 ? 0x20 : 0);
    flags.push(f);
    dxs.push(dx);
    dys.push(dy);
  }

  for (const f of flags) w.u8(f);
  for (let i = 0; i < dxs.length; i++) {
    const dx = dxs[i];
    if (dx === 0) continue;
    if (dx >= -255 && dx <= 255) w.u8(Math.abs(dx));
    else w.i16(dx);
  }
  for (let i = 0; i < dys.length; i++) {
    const dy = dys[i];
    if (dy === 0) continue;
    if (dy >= -255 && dy <= 255) w.u8(Math.abs(dy));
    else w.i16(dy);
  }
  w.pad4();

  return {
    buf: w.toBuffer(),
    xMin, yMin, xMax, yMax,
    totalPts: allPts.length,
    numContours: contours.length,
  };
}

function buildCmapTable(mappings) {
  // mappings: sorted array of { code, gid }
  // Build format 4 subtable mapping each contiguous codepoint range cleanly
  const segs = [];
  let s = 0;
  while (s < mappings.length) {
    let e = s;
    while (
      e + 1 < mappings.length &&
      mappings[e + 1].code === mappings[e].code + 1 &&
      mappings[e + 1].gid === mappings[e].gid + 1
    ) {
      e++;
    }
    const startCode = mappings[s].code;
    const endCode = mappings[e].code;
    const idDelta = (mappings[s].gid - startCode) & 0xffff;
    segs.push({ startCode, endCode, idDelta });
    s = e + 1;
  }
  segs.push({ startCode: 0xffff, endCode: 0xffff, idDelta: 1 });

  const segCount = segs.length;
  const segCountX2 = segCount * 2;
  const searchRange = 2 * (1 << Math.floor(Math.log2(segCount)));
  const entrySelector = Math.floor(Math.log2(segCount));
  const rangeShift = segCountX2 - searchRange;

  const sub = new BufWriter();
  sub.u16(4); // format
  sub.u16(16 + segCount * 8); // length
  sub.u16(0); // language
  sub.u16(segCountX2);
  sub.u16(searchRange);
  sub.u16(entrySelector);
  sub.u16(rangeShift);
  for (const seg of segs) sub.u16(seg.endCode);
  sub.u16(0); // reservedPad
  for (const seg of segs) sub.u16(seg.startCode);
  for (const seg of segs) sub.u16(seg.idDelta);
  for (const _seg of segs) sub.u16(0); // idRangeOffset
  const subBuf = sub.toBuffer();

  const w = new BufWriter();
  w.u16(0); // version
  w.u16(2); // numTables
  // Platform 0 (Unicode BMP)
  w.u16(0); w.u16(3); w.u32(4 + 16);
  // Platform 3 (Windows Unicode BMP)
  w.u16(3); w.u16(1); w.u32(4 + 16);
  w.bytes(subBuf);
  return w.toBuffer();
}

function buildNameTable(family) {
  const strings = [
    [1, family],
    [2, 'Regular'],
    [3, `${family}-Regular`],
    [4, `${family} Regular`],
    [5, 'Version 1.0'],
    [6, `${family}-Regular`],
  ];

  const records = [];
  const dataChunks = [];
  let offset = 0;

  // Platform 1 (Mac Roman)
  for (const [id, text] of strings) {
    const b = Buffer.from(text, 'ascii');
    records.push({ plat: 1, enc: 0, lang: 0, id, len: b.length, off: offset });
    dataChunks.push(b);
    offset += b.length;
  }
  // Platform 3 (Windows UTF-16BE)
  for (const [id, text] of strings) {
    const b = Buffer.alloc(text.length * 2);
    for (let i = 0; i < text.length; i++) b.writeUInt16BE(text.charCodeAt(i), i * 2);
    records.push({ plat: 3, enc: 1, lang: 0x0409, id, len: b.length, off: offset });
    dataChunks.push(b);
    offset += b.length;
  }

  const w = new BufWriter();
  w.u16(0); // format
  w.u16(records.length);
  w.u16(6 + records.length * 12); // stringOffset
  for (const r of records) {
    w.u16(r.plat);
    w.u16(r.enc);
    w.u16(r.lang);
    w.u16(r.id);
    w.u16(r.len);
    w.u16(r.off);
  }
  for (const ch of dataChunks) w.bytes(ch);
  return w.toBuffer();
}

function buildTTF(family, icons) {
  // Glyph 0 = .notdef, Glyph 1 = space, Glyph 2.. = icons
  const glyphs = [
    encodeSimpleGlyph([]), // .notdef
    encodeSimpleGlyph([]), // space
    ...icons.map((ic) => encodeSimpleGlyph(ic.contours)),
  ];

  const numGlyphs = glyphs.length;
  let maxPts = 0, maxContours = 0;
  let gxMin = Infinity, gyMin = Infinity, gxMax = -Infinity, gyMax = -Infinity;
  const locaOffsets = [0];
  const glyfChunks = [];
  let curOff = 0;

  for (const g of glyphs) {
    if (g.totalPts > maxPts) maxPts = g.totalPts;
    if (g.numContours > maxContours) maxContours = g.numContours;
    if (g.buf.length > 0) {
      if (g.xMin < gxMin) gxMin = g.xMin;
      if (g.yMin < gyMin) gyMin = g.yMin;
      if (g.xMax > gxMax) gxMax = g.xMax;
      if (g.yMax > gyMax) gyMax = g.yMax;
    }
    glyfChunks.push(g.buf);
    curOff += g.buf.length;
    locaOffsets.push(curOff);
  }
  if (!isFinite(gxMin)) { gxMin = gyMin = 0; gxMax = gyMax = UPEM; }

  const glyfBuf = Buffer.concat(glyfChunks);

  // loca (format 1 = long uint32)
  const locaW = new BufWriter();
  for (const o of locaOffsets) locaW.u32(o);
  const locaBuf = locaW.toBuffer();

  // hmtx
  const hmtxW = new BufWriter();
  for (const g of glyphs) {
    hmtxW.u16(UPEM); // advanceWidth
    hmtxW.i16(g.buf.length > 0 ? g.xMin : 0); // lsb
  }
  const hmtxBuf = hmtxW.toBuffer();

  // maxp (version 1.0)
  const maxpW = new BufWriter();
  maxpW.u32(0x00010000);
  maxpW.u16(numGlyphs);
  maxpW.u16(maxPts);
  maxpW.u16(maxContours);
  maxpW.u16(0); maxpW.u16(0); maxpW.u16(2); maxpW.u16(0);
  maxpW.u16(0); maxpW.u16(0); maxpW.u16(0); maxpW.u16(0);
  maxpW.u16(0); maxpW.u16(0); maxpW.u16(0);
  const maxpBuf = maxpW.toBuffer();

  // hhea
  const hheaW = new BufWriter();
  hheaW.u32(0x00010000);
  hheaW.i16(ASCENT);
  hheaW.i16(DESCENT);
  hheaW.i16(0); // lineGap
  hheaW.u16(UPEM); // advanceWidthMax
  hheaW.i16(0); // minLSB
  hheaW.i16(0); // minRSB
  hheaW.i16(gxMax); // xMaxExtent
  hheaW.i16(1); hheaW.i16(0); hheaW.i16(0);
  hheaW.i16(0); hheaW.i16(0); hheaW.i16(0); hheaW.i16(0);
  hheaW.i16(0); // metricDataFormat
  hheaW.u16(numGlyphs); // numberOfHMetrics
  const hheaBuf = hheaW.toBuffer();

  // head (checkSumAdjustment filled after assembling file)
  const headW = new BufWriter();
  headW.u32(0x00010000); // majorVersion/minorVersion
  headW.u32(0x00010000); // fontRevision 1.0
  headW.u32(0); // checkSumAdjustment placeholder
  headW.u32(0x5f0f3cf5); // magicNumber
  headW.u16(0x000b); // flags
  headW.u16(UPEM);
  headW.u32(0); headW.u32(0); // created
  headW.u32(0); headW.u32(0); // modified
  headW.i16(gxMin); headW.i16(gyMin); headW.i16(gxMax); headW.i16(gyMax);
  headW.u16(0); // macStyle
  headW.u16(8); // lowestRecPPEM
  headW.i16(2); // fontDirectionHint
  headW.i16(1); // indexToLocFormat = long
  headW.i16(0); // glyphDataFormat
  const headBuf = headW.toBuffer();

  // cmap
  const mappings = [
    { code: 0x0020, gid: 1 },
    ...icons.map((ic, i) => ({ code: ic.codepoint, gid: 2 + i })),
  ].sort((a, b) => a.code - b.code);
  const cmapBuf = buildCmapTable(mappings);

  // OS/2 (version 4)
  const os2W = new BufWriter();
  os2W.u16(4); // version
  os2W.i16(UPEM); // xAvgCharWidth
  os2W.u16(400); // usWeightClass
  os2W.u16(5); // usWidthClass
  os2W.u16(0); // fsType
  os2W.i16(650); os2W.i16(600); os2W.i16(0); os2W.i16(75);
  os2W.i16(650); os2W.i16(600); os2W.i16(0); os2W.i16(350);
  os2W.i16(50); os2W.i16(250);
  os2W.i16(0); // sFamilyClass
  os2W.bytes(Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0])); // panose
  os2W.u32(0); os2W.u32(0); os2W.u32(0); os2W.u32(0); // ulUnicodeRange
  os2W.bytes(Buffer.from('SOFT')); // achVendID
  os2W.u16(0x00c0); // fsSelection: REGULAR | USE_TYPO_METRICS
  os2W.u16(0x0020); // usFirstCharIndex
  os2W.u16(icons[icons.length - 1]?.codepoint ?? 0x0020); // usLastCharIndex
  os2W.i16(ASCENT); // sTypoAscender
  os2W.i16(DESCENT); // sTypoDescender
  os2W.i16(0); // sTypoLineGap
  os2W.u16(ASCENT); // usWinAscent
  os2W.u16(Math.abs(DESCENT)); // usWinDescent
  os2W.u32(1); os2W.u32(0); // ulCodePageRange
  os2W.i16(512); // sxHeight
  os2W.i16(720); // sCapHeight
  os2W.u16(0); // usDefaultChar
  os2W.u16(0x0020); // usBreakChar
  os2W.u16(1); // usMaxContext
  const os2Buf = os2W.toBuffer();

  // post (format 3.0)
  const postW = new BufWriter();
  postW.u32(0x00030000);
  postW.u32(0); // italicAngle
  postW.i16(-100); // underlinePosition
  postW.i16(50); // underlineThickness
  postW.u32(0); // isFixedPitch
  postW.u32(0); postW.u32(0); postW.u32(0); postW.u32(0);
  const postBuf = postW.toBuffer();

  // name
  const nameBuf = buildNameTable(family);

  // Assemble sfnt directory in strict alphabetical tag order
  const tables = [
    ['OS/2', os2Buf],
    ['cmap', cmapBuf],
    ['glyf', glyfBuf],
    ['head', headBuf],
    ['hhea', hheaBuf],
    ['hmtx', hmtxBuf],
    ['loca', locaBuf],
    ['maxp', maxpBuf],
    ['name', nameBuf],
    ['post', postBuf],
  ].sort((a, b) => (a[0] < b[0] ? -1 : 1));

  const numTables = tables.length;
  const maxPow2 = 1 << Math.floor(Math.log2(numTables));
  const searchRange = maxPow2 * 16;
  const entrySelector = Math.floor(Math.log2(numTables));
  const rangeShift = numTables * 16 - searchRange;

  const headerSize = 12 + numTables * 16;
  let tableOffset = headerSize;
  let headTableFileOffset = 0;

  const dirW = new BufWriter();
  dirW.u32(0x00010000);
  dirW.u16(numTables);
  dirW.u16(searchRange);
  dirW.u16(entrySelector);
  dirW.u16(rangeShift);

  const paddedTables = [];
  for (const [tag, raw] of tables) {
    const padLen = (4 - (raw.length % 4)) % 4;
    const padded = padLen ? Buffer.concat([raw, Buffer.alloc(padLen)]) : raw;
    dirW.bytes(Buffer.from(tag, 'ascii'));
    dirW.u32(calcChecksum(padded));
    dirW.u32(tableOffset);
    dirW.u32(raw.length);
    if (tag === 'head') headTableFileOffset = tableOffset;
    tableOffset += padded.length;
    paddedTables.push(padded);
  }

  const fontBuf = Buffer.concat([dirW.toBuffer(), ...paddedTables]);
  const wholeSum = calcChecksum(fontBuf);
  const checkSumAdjustment = (0xb1b0afba - wholeSum) >>> 0;
  fontBuf.writeUInt32BE(checkSumAdjustment, headTableFileOffset + 8);
  return fontBuf;
}

// ---------------------------------------------------------------------------
// 4. Naming & Code Generation (Dart IconData + Preview HTML)
// ---------------------------------------------------------------------------

function toCamelCase(name) {
  return name.replace(/[-_]+([a-zA-Z0-9])/g, (_, ch) => ch.toUpperCase());
}

function generateDart(icons, { className, fontFamily, description, includeSharedTypes }) {
  const cats = [...new Set(icons.map((ic) => ic.category))];
  const lines = [
    '// GENERATED CODE - DO NOT MODIFY BY HAND.',
    '// Regenerate with: node tool/build_icons.mjs',
    '',
    "import 'package:flutter/widgets.dart';",
  ];
  if (!includeSharedTypes) {
    lines.push("import 'soft_icons_data.dart';");
  }
  lines.push('');

  if (includeSharedTypes) {
    lines.push(
      '/// Metadata entry for a [SoftIcons] glyph.',
      'class SoftIconInfo {',
      '  const SoftIconInfo({',
      '    required this.name,',
      '    required this.category,',
      '    required this.icon,',
      '    required this.isSolid,',
      '  });',
      '',
      '  final String name;',
      '  final String category;',
      '  final IconData icon;',
      '  final bool isSolid;',
      '}',
      ''
    );
  }

  lines.push(
    `/// ${description}`,
    '///',
    "/// Use directly with Flutter's [Icon] widget:",
    '/// ```dart',
    `/// Icon(${className}.home, size: 24, color: Colors.black)`,
    '/// ```',
    '@staticIconProvider',
    `class ${className} {`,
    `  ${className}._();`,
    '',
    `  static const String fontFamily = '${fontFamily}';`,
    "  static const String fontPackage = 'soft_icons_flutter';",
    ''
  );

  for (const ic of icons) {
    const hex = ic.codepoint.toString(16).padStart(4, '0');
    lines.push(`  /// \`${ic.name}\` icon (${ic.category}, U+${hex.toUpperCase()}).`);
    lines.push(`  static const IconData ${ic.dartName} = IconData(`);
    lines.push(`    0x${hex},`);
    lines.push('    fontFamily: fontFamily,');
    lines.push('    fontPackage: fontPackage,');
    lines.push('  );');
    lines.push('');
  }

  lines.push('  /// All available icons in display order.');
  lines.push('  static const List<SoftIconInfo> all = <SoftIconInfo>[');
  for (const ic of icons) {
    lines.push(
      `    SoftIconInfo(name: '${ic.name}', category: '${ic.category}', icon: ${ic.dartName}, isSolid: ${ic.isSolid}),`
    );
  }
  lines.push('  ];');
  lines.push('');
  lines.push('  /// Available icon categories.');
  lines.push(`  static const List<String> categories = <String>[${cats.map((c) => `'${c}'`).join(', ')}];`);
  lines.push('');
  lines.push('  /// Lookup an icon by its SVG file name.');
  lines.push('  static const Map<String, IconData> byName = <String, IconData>{');
  for (const ic of icons) {
    lines.push(`    '${ic.name}': ${ic.dartName},`);
  }
  lines.push('  };');
  lines.push('}');
  lines.push('');
  return lines.join('\n');
}

function generateDuotoneDart(icons, style) {
  const cats = [...new Set(icons.map((ic) => ic.category))];
  const lines = [
    '// GENERATED CODE - DO NOT MODIFY BY HAND.',
    '// Regenerate with: node tool/build_icons.mjs',
    '',
    "import 'package:flutter/widgets.dart';",
    "import 'soft_duotone_icon.dart';",
    '',
    `/// ${style.description}`,
    '///',
    '/// ```dart',
    `/// SoftDuotoneIcon(${style.className}.home, size: 24, primaryColor: Colors.black)`,
    '/// ```',
    '@staticIconProvider',
    `class ${style.className} {`,
    `  ${style.className}._();`,
    '',
    `  static const String fontFamily = '${style.className}';`,
    `  static const String primaryFontFamily = '${primaryFamily(style)}';`,
    "  static const String fontPackage = 'soft_icons_flutter';",
    '',
  ];
  for (const ic of icons) {
    const hex = ic.codepoint.toString(16).padStart(4, '0');
    lines.push(
      `  /// \`${ic.name}\` icon (${ic.category}, U+${hex.toUpperCase()}).`,
      `  static const SoftDuotoneIconData ${ic.dartName} = SoftDuotoneIconData(`,
      `    primary: IconData(0x${hex}, fontFamily: primaryFontFamily, fontPackage: fontPackage),`,
      `    secondary: IconData(0x${hex}, fontFamily: fontFamily, fontPackage: fontPackage),`,
      '  );',
      ''
    );
  }
  lines.push('  /// All available icons in display order.', '  static const List<SoftDuotoneIconInfo> all = <SoftDuotoneIconInfo>[');
  for (const ic of icons) {
    lines.push(`    SoftDuotoneIconInfo(name: '${ic.name}', category: '${ic.category}', icon: ${ic.dartName}),`);
  }
  lines.push(
    '  ];',
    '',
    '  /// Available icon categories.',
    `  static const List<String> categories = <String>[${cats.map((c) => `'${c}'`).join(', ')}];`,
    '',
    '  /// Lookup an icon by its SVG file name.',
    '  static const Map<String, SoftDuotoneIconData> byName = <String, SoftDuotoneIconData>{'
  );
  for (const ic of icons) lines.push(`    '${ic.name}': ${ic.dartName},`);
  lines.push('  };', '}', '');
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// 5. Main Build Pipeline
// ---------------------------------------------------------------------------

const STYLES = [
  { key: 'regular', label: 'Regular', className: 'SoftIcons', file: 'soft_icons', glyph: {}, includeSolid: true, description: 'Soft, rounded outline icons — Regular weight (1.85px) plus Solid variants.' },
  { key: 'solid', label: 'Solid', className: 'SoftIconsSolid', file: 'soft_icons_solid', description: 'Filled silhouettes with knocked-out details — the bold, classic icon look.' },
  { key: 'light', label: 'Light', className: 'SoftIconsLight', file: 'soft_icons_light', glyph: { strokeWidthOverride: 1.35 }, description: 'Soft, rounded outline icons — Light weight (1.35px).' },
  { key: 'thin', label: 'Thin', className: 'SoftIconsThin', file: 'soft_icons_thin', glyph: { strokeWidthOverride: 0.9 }, description: 'Soft, rounded outline icons — Thin hairline weight (0.90px).' },
  { key: 'bold', label: 'Bold', className: 'SoftIconsBold', file: 'soft_icons_bold', glyph: { strokeWidthOverride: 2.4, detailWidth: 1.95 }, description: 'Plump, rounded outline icons — Bold weight (2.40px, lighter small details).' },
  { key: 'sharp', label: 'Sharp', className: 'SoftIconsSharp', file: 'soft_icons_sharp', glyph: { strokeWidthOverride: 1.85, corner: 0, capStyle: 'square', joinStyle: 'miter' }, description: 'Crisp outline icons with true square corners and flat ends (1.85px).' },
  { key: 'slab', label: 'Slab', className: 'SoftIconsSlab', file: 'soft_icons_slab', glyph: { strokeWidthOverride: 1.4, corner: 0.3, capStyle: 'square', joinStyle: 'miter' }, description: 'Airy outline icons with tight corners and flat ends (1.40px).' },
  { key: 'slab_press', label: 'Slab Press', className: 'SoftIconsSlabPress', file: 'soft_icons_slab_press', glyph: { strokeWidthOverride: 1.15, corner: 0.3, capStyle: 'square', joinStyle: 'miter', press: { x: 0, y: 0.75 } }, description: 'Letterpress Slab icons: fine sides over a heavy pressed base.' },
  { key: 'pixel', label: 'Pixel', className: 'SoftIconsPixel', file: 'soft_icons_pixel', pixelGrid: 19, description: 'Retro pixel-art icons drawn with one-pixel lines on a 19x19 grid.' },
  { key: 'sketch', label: 'Sketch', className: 'SoftIconsSketch', file: 'soft_icons_sketch', glyph: { strokeWidthOverride: 1.3, sketchAmp: 0.24, secondLine: 0.55 }, description: 'Hand-drawn pencil icons with a loose second line.' },
  { key: 'clean', label: 'Clean', className: 'SoftIconsClean', file: 'soft_icons_clean', clean: true, glyph: { strokeWidthOverride: 1.4 }, description: 'Modern minimal outlines (1.40px) without the small inner details.' },
  { key: 'tile', label: 'Tile', className: 'SoftIconsTile', file: 'soft_icons_tile', clean: true, tile: true, description: 'App-icon tiles: the icon cut out of a filled rounded square.' },
  { key: 'duotone', label: 'Duotone', className: 'SoftIconsDuotone', file: 'soft_icons_duotone', duotone: true, description: 'Two-tone icons: a crisp line layer over a translucent body. Draw them with [SoftDuotoneIcon].' },
];

function loadIconList() {
  const meta = fs.existsSync(CAT_PATH) ? JSON.parse(fs.readFileSync(CAT_PATH, 'utf8')) : { order: [], categories: {} };
  const rank = new Map(meta.order.map((name, i) => [name, i]));
  const names = fs
    .readdirSync(SVG_DIR)
    .filter((f) => f.endsWith('.svg'))
    .map((f) => path.basename(f, '.svg'))
    .sort((a, b) => (rank.get(a) ?? Infinity) - (rank.get(b) ?? Infinity) || a.localeCompare(b));
  if (names.length === 0) throw new Error(`No SVG files found in ${SVG_DIR}`);
  // Codepoints are shared by every style, so switching style never changes them.
  return names.map((name, i) => ({
    name,
    category: meta.categories?.[name] ?? (name.endsWith('_solid') ? 'solid' : 'custom'),
    dartName: toCamelCase(name),
    codepoint: START_CODEPOINT + i,
    isSolid: name.endsWith('_solid'),
  }));
}

const iconsFor = (style, icons) => icons.filter((ic) => style.includeSolid || !ic.isSolid);
const primaryFamily = (style) => `${style.className}Primary`;

/** Turns the named icons into glyph contours for one style. */
function drawIcons(style, names, curatedSolids) {
  const plain = (svg, opts) => {
    const base = svg.match(/data-solid-of="(\w+)"/)?.[1];
    return base ? svgToSolidContours(base, svg, { label: opts.label }) : svgToGlyphContours(svg, opts);
  };
  const readSvg = (name) => {
    const svg = fs.readFileSync(path.join(SVG_DIR, `${name}.svg`), 'utf8');
    return style.clean ? cleanSvg(name.replace(/_solid$/, ''), svg) : svg;
  };
  return names.map((name) => {
    const opts = { label: `${name} (${style.key})`, seed: name };
    let contours;
    let primary;
    if (style.key === 'solid' || style.tile) {
      // Hand-tuned solids win; everything else is derived from its outline.
      contours = curatedSolids.has(`${name}_solid`)
        ? plain(readSvg(`${name}_solid`), opts)
        : svgToSolidContours(name, readSvg(name), opts);
      if (style.tile) contours = cutFromTile(contours);
    } else if (style.duotone) {
      ({ primary, secondary: contours } = svgToDuotoneLayers(name, readSvg(name), opts));
    } else if (style.pixelGrid) {
      contours = svgToPixelContours(readSvg(name), style.pixelGrid);
    } else {
      contours = plain(readSvg(name), { ...style.glyph, ...opts });
    }
    if (contours.length === 0 || primary?.length === 0) throw new Error(`Icon "${name}" (${style.key}) is empty`);
    return { contours, primary };
  });
}

/** Writes the font(s) and Dart file of one style from its drawn icons. */
function writeStyle(style, icons) {
  if (style.key === 'regular') {
    for (const ic of icons) {
      fs.writeFileSync(path.join(SVG_OUTLINED_DIR, `${ic.name}.svg`), contoursToOutlinedSvg(ic.contours), 'utf8');
    }
  }
  const ttf = buildTTF(style.className, icons);
  fs.writeFileSync(path.join(FONT_DIR, `${style.file}.ttf`), ttf);
  if (style.duotone) {
    const top = buildTTF(primaryFamily(style), icons.map((ic) => ({ ...ic, contours: ic.primary })));
    fs.writeFileSync(path.join(FONT_DIR, `${style.file}_primary.ttf`), top);
  }
  const dart = style.duotone
    ? generateDuotoneDart(icons, style)
    : generateDart(icons, { ...style, fontFamily: style.className, includeSharedTypes: style.key === 'regular' });
  fs.writeFileSync(path.join(ROOT, 'lib', 'src', `${style.file}_data.dart`), dart, 'utf8');
  return `Built ${style.label.padEnd(10)}: ${icons.length} icons -> fonts/${style.file}.ttf (${ttf.length} bytes)`;
}

function writePreview(allIcons) {
  const font = (file) => fs.readFileSync(path.join(FONT_DIR, `${file}.ttf`)).toString('base64');
  const stylesData = STYLES.map((style) => ({
    ...style,
    fontFamily: style.className,
    icons: iconsFor(style, allIcons),
    ttfBase64: font(style.file),
  }));
  const duotone = STYLES.find((style) => style.duotone);
  const layers = [{ fontFamily: primaryFamily(duotone), ttfBase64: font(`${duotone.file}_primary`) }];
  fs.writeFileSync(PREVIEW_HTML_PATH, generatePreviewHtml(stylesData, layers), 'utf8');
  console.log(`Updated preview: ${path.relative(ROOT, PREVIEW_HTML_PATH)}`);
}

/** Usage: build_icons.mjs [--preview-only] [style ...]  (no styles = all of them) */
async function main() {
  fs.mkdirSync(SVG_OUTLINED_DIR, { recursive: true });
  fs.mkdirSync(FONT_DIR, { recursive: true });
  fs.mkdirSync(path.join(ROOT, 'lib', 'src'), { recursive: true });

  const args = process.argv.slice(2);
  const wanted = args.filter((a) => !a.startsWith('--'));
  const unknown = wanted.filter((key) => !STYLES.some((style) => style.key === key));
  if (unknown.length) throw new Error(`Unknown style: ${unknown.join(', ')}`);

  const allIcons = loadIconList();
  if (!args.includes('--preview-only')) {
    const jobs = STYLES.filter((style) => !wanted.length || wanted.includes(style.key))
      .map((style) => ({ style, icons: iconsFor(style, allIcons), drawn: [] }));
    // Small batches keep every worker busy until the end.
    const queue = jobs.flatMap((job) => {
      const batches = [];
      for (let from = 0; from < job.icons.length; from += 60) batches.push({ job, from });
      job.pending = batches.length;
      return batches;
    });
    // Leave some cores free so the machine stays responsive.
    const lanes = Math.min(queue.length, Math.max(1, Math.floor(os.cpus().length * 0.6)));
    const runLane = async () => {
      const worker = new Worker(new URL(import.meta.url));
      for (let batch = queue.shift(); batch; batch = queue.shift()) {
        const { job, from } = batch;
        const drawn = await new Promise((resolve, reject) => {
          worker.once('message', resolve);
          worker.once('error', reject);
          worker.postMessage({ key: job.style.key, names: job.icons.slice(from, from + 60).map((ic) => ic.name) });
        });
        worker.removeAllListeners('error');
        drawn.forEach((glyph, k) => { job.drawn[from + k] = { ...job.icons[from + k], ...glyph }; });
        if (--job.pending === 0) console.log(writeStyle(job.style, job.drawn));
      }
      await worker.terminate();
    };
    await Promise.all(Array.from({ length: lanes }, runLane));
  }
  writePreview(allIcons);
}

if (isMainThread) {
  await main();
} else {
  const curatedSolids = new Set(loadIconList().filter((ic) => ic.isSolid).map((ic) => ic.name));
  parentPort.on('message', ({ key, names }) => {
    parentPort.postMessage(drawIcons(STYLES.find((style) => style.key === key), names, curatedSolids));
  });
}
