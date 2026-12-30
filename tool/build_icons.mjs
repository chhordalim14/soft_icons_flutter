import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SVG_DIR = path.join(ROOT, 'assets', 'svg');
const SVG_OUTLINED_DIR = path.join(ROOT, 'assets', 'svg_outlined');
const FONT_DIR = path.join(ROOT, 'fonts');
const FONT_PATH = path.join(FONT_DIR, 'soft_icons.ttf');
const DART_OUT_PATH = path.join(ROOT, 'lib', 'src', 'soft_icons_data.dart');
const CAT_PATH = path.join(ROOT, 'assets', 'categories.json');
const PREVIEW_HTML_PATH = path.join(ROOT, 'preview.html');

const FONT_FAMILY = 'SoftIcons';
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

  const elements = [];
  const tagRe = /<(path|circle|ellipse|rect|line|polyline|polygon)\b([^>]*)\/?>/gi;
  let m;
  while ((m = tagRe.exec(svgText)) !== null) {
    const tag = m[1].toLowerCase();
    const attrs = parseAttrs(m[2]);
    const stroke = attrs['stroke'] ?? defaultStroke;
    const fill = attrs['fill'] ?? defaultFill;
    const rawStrokeWidth = parseFloat(attrs['stroke-width'] ?? baseStrokeWidth);
    const strokeWidth =
      isOutlineRoot && strokeOverride !== null && stroke !== 'none'
        ? strokeOverride
        : rawStrokeWidth;

    let subpaths = [];
    if (tag === 'path' && attrs.d) {
      subpaths = pathToSubpaths(attrs.d);
    } else if (tag === 'circle') {
      let r = parseFloat(attrs.r || 0);
      const isTinyDot = fill !== 'none' && stroke === 'none' && r <= 1.6;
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
          parseFloat(attrs.rx || 0),
          parseFloat(attrs.ry || 0)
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

    elements.push({ subpaths, stroke, fill, strokeWidth });
  }
  return elements;
}

// ---------------------------------------------------------------------------
// 2. Geometry Helpers: Stroke Expansion (Round Caps + Round Joins) & Winding
// ---------------------------------------------------------------------------

function dedupe(pts, closed = false, eps = 1e-4) {
  const out = [];
  for (const p of pts) {
    if (out.length === 0 || Math.hypot(p.x - out[out.length - 1].x, p.y - out[out.length - 1].y) > eps) {
      out.push(p);
    }
  }
  if (closed && out.length > 1 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) <= eps) {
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

function pointInPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = (yi > pt.y) !== (yj > pt.y) && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function normalize(vx, vy) {
  const len = Math.hypot(vx, vy) || 1;
  return { x: vx / len, y: vy / len };
}

function arcPoints(cx, cy, r, startAngle, endAngle, steps = 10) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = startAngle + ((endAngle - startAngle) * i) / steps;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return pts;
}

function offsetAngleDelta(a0, a1) {
  let d = a1 - a0;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/**
 * Computes left/right parallel offset points along a polyline with smooth round
 * joins on convex corners and clamped miter joins on concave corners.
 */
function buildOffsetSide(pts, closed, hw, sideSign) {
  // sideSign = +1 -> right normal (-dy, dx) in y-down
  // sideSign = -1 -> left normal (dy, -dx) in y-down
  const n = pts.length;
  const segNormal = (i) => {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const t = normalize(b.x - a.x, b.y - a.y);
    return { x: -t.y * sideSign, y: t.x * sideSign };
  };

  const out = [];
  const count = closed ? n : n;
  for (let i = 0; i < count; i++) {
    const p = pts[i];
    if (!closed && i === 0) {
      const nr = segNormal(0);
      out.push({ x: p.x + nr.x * hw, y: p.y + nr.y * hw });
      continue;
    }
    if (!closed && i === n - 1) {
      const nl = segNormal(n - 2);
      out.push({ x: p.x + nl.x * hw, y: p.y + nl.y * hw });
      continue;
    }

    const n0 = segNormal((i - 1 + n) % n);
    const n1 = segNormal(i);
    const cross = n0.x * n1.y - n0.y * n1.x;
    const dot = Math.max(-1, Math.min(1, n0.x * n1.x + n0.y * n1.y));
    const ang = Math.acos(dot);

    if (ang < 0.04) {
      const m = normalize(n0.x + n1.x, n0.y + n1.y);
      out.push({ x: p.x + m.x * hw, y: p.y + m.y * hw });
    } else if (cross * sideSign > 0) {
      // Convex side -> smooth round join arc
      const a0 = Math.atan2(n0.y, n0.x);
      const a1 = Math.atan2(n1.y, n1.x);
      const delta = offsetAngleDelta(a0, a1);
      const steps = Math.max(2, Math.ceil(Math.abs(delta) / 0.25));
      for (let s = 0; s <= steps; s++) {
        const a = a0 + (delta * s) / steps;
        out.push({ x: p.x + Math.cos(a) * hw, y: p.y + Math.sin(a) * hw });
      }
    } else {
      // Concave side -> safe miter bisector
      const bx = n0.x + n1.x;
      const by = n0.y + n1.y;
      const blen = Math.hypot(bx, by);
      if (blen < 1e-4) {
        out.push({ x: p.x + n0.x * hw, y: p.y + n0.y * hw });
      } else {
        const ux = bx / blen;
        const uy = by / blen;
        const proj = ux * n0.x + uy * n0.y;
        const miterLen = Math.min(hw / Math.max(proj, 0.35), hw * 1.45);
        out.push({ x: p.x + ux * miterLen, y: p.y + uy * miterLen });
      }
    }
  }
  return out;
}

/**
 * Simple self-intersection cleanup for tight concave bends on closed rings.
 */
function pruneShortBacktracks(pts) {
  let out = dedupe(pts, true, 0.01);
  if (out.length < 4) return out;
  // Smooth tiny zigzags caused by sharp concave corners
  let changed = true;
  let guard = 0;
  while (changed && guard++ < 6 && out.length >= 4) {
    changed = false;
    const next = [];
    const n = out.length;
    for (let i = 0; i < n; i++) {
      const prev = out[(i - 1 + n) % n];
      const curr = out[i];
      const nxt = out[(i + 1) % n];
      const v1 = normalize(curr.x - prev.x, curr.y - prev.y);
      const v2 = normalize(nxt.x - curr.x, nxt.y - curr.y);
      if (v1.x * v2.x + v1.y * v2.y < -0.82) {
        changed = true;
        continue;
      }
      next.push(curr);
    }
    out = dedupe(next, true, 0.01);
  }
  return out;
}

function expandStroke(subpath, strokeWidth) {
  const hw = strokeWidth / 2;
  const pts = dedupe(subpath.pts, subpath.closed);
  if (pts.length === 0) return [];
  if (pts.length === 1) {
    // Dot
    return [circleToSubpath(pts[0].x, pts[0].y, hw, 24).pts];
  }

  if (subpath.closed && pts.length >= 3) {
    // Ensure centerline is CCW in math (negative signedArea in y-down = outer normal is sideSign +1)
    let area = signedArea(pts);
    const oriented = area < 0 ? pts.slice().reverse() : pts;
    // With area > 0 in y-down: segNormal(+1) points OUTWARD, segNormal(-1) points INWARD
    const outer = pruneShortBacktracks(buildOffsetSide(oriented, true, hw, +1));
    const inner = pruneShortBacktracks(buildOffsetSide(oriented, true, hw, -1));
    // Return as two SVG contours: outer (CW in y-down) + inner (opposite winding)
    // TTF exporter enforces exact TrueType winding per outer/hole contour.
    return [
      { pts: outer, role: 'outer' },
      { pts: inner.reverse(), role: 'hole' },
    ];
  }

  // Open stroke with round caps
  const sideR = buildOffsetSide(pts, false, hw, +1);
  const sideL = buildOffsetSide(pts, false, hw, -1);

  const endP = pts[pts.length - 1];
  const endDir = normalize(endP.x - pts[pts.length - 2].x, endP.y - pts[pts.length - 2].y);
  const endRightA = Math.atan2(endDir.x, -endDir.y); // normal (+1) = (-dy, dx)
  const endLeftA = Math.atan2(-endDir.x, endDir.y);
  const endCap = arcPoints(endP.x, endP.y, hw, endRightA, endRightA + offsetAngleDelta(endRightA, endLeftA), 12);
  // Make sure cap goes around the FRONT (dot with endDir > 0)
  const midEnd = endCap[Math.floor(endCap.length / 2)];
  const endCapFixed =
    (midEnd.x - endP.x) * endDir.x + (midEnd.y - endP.y) * endDir.y >= 0
      ? endCap
      : arcPoints(
          endP.x,
          endP.y,
          hw,
          endRightA,
          endRightA + (offsetAngleDelta(endRightA, endLeftA) >= 0 ? offsetAngleDelta(endRightA, endLeftA) - 2 * Math.PI : offsetAngleDelta(endRightA, endLeftA) + 2 * Math.PI),
          12
        );

  const startP = pts[0];
  const startDir = normalize(pts[1].x - startP.x, pts[1].y - startP.y);
  const startLeftA = Math.atan2(startDir.y, -startDir.x); // wait: normal (-1) = (dy, -dx)
  const startRightA = Math.atan2(startDir.x, -startDir.y); // normal (+1) = (-dy, dx)
  let sLeftA = Math.atan2(-startDir.x, startDir.y);
  let sDelta = offsetAngleDelta(sLeftA, startRightA);
  let startCap = arcPoints(startP.x, startP.y, hw, sLeftA, sLeftA + sDelta, 12);
  const midStart = startCap[Math.floor(startCap.length / 2)];
  if ((midStart.x - startP.x) * -startDir.x + (midStart.y - startP.y) * -startDir.y < 0) {
    sDelta = sDelta >= 0 ? sDelta - 2 * Math.PI : sDelta + 2 * Math.PI;
    startCap = arcPoints(startP.x, startP.y, hw, sLeftA, sLeftA + sDelta, 12);
  }

  const combined = dedupe([
    ...sideR,
    ...endCapFixed.slice(1, -1),
    ...sideL.reverse(),
    ...startCap.slice(1, -1),
  ], true, 0.005);

  return [{ pts: combined, role: 'outer' }];
}

function classifyContoursForFill(rawPolys) {
  const polys = rawPolys
    .map((p) => dedupe(p, true, 0.005))
    .filter((p) => p.length >= 3 && Math.abs(signedArea(p)) > 0.01);

  return polys.map((poly, idx) => {
    const sample = poly[0];
    let depth = 0;
    for (let j = 0; j < polys.length; j++) {
      if (j === idx) continue;
      if (Math.abs(signedArea(polys[j])) > Math.abs(signedArea(poly)) && pointInPoly(sample, polys[j])) {
        depth++;
      }
    }
    return { pts: poly, role: depth % 2 === 0 ? 'outer' : 'hole' };
  });
}

function simplifyContour(pts, tol = 0.018) {
  // Remove nearly collinear points to keep TTF crisp and compact
  const n = pts.length;
  if (n <= 4) return pts;
  const out = [];
  for (let i = 0; i < n; i++) {
    const prev = out.length > 0 ? out[out.length - 1] : pts[n - 1];
    const curr = pts[i];
    const nxt = pts[(i + 1) % n];
    const dx = nxt.x - prev.x;
    const dy = nxt.y - prev.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) continue;
    const dist = Math.abs(dy * curr.x - dx * curr.y + nxt.x * prev.y - nxt.y * prev.x) / len;
    if (dist > tol) out.push(curr);
  }
  return out.length >= 3 ? out : pts;
}

function svgToGlyphContours(svgText, opts = {}) {
  const elements = parseSvgElements(svgText, opts);
  const contours = [];
  for (const el of elements) {
    const hasFill = el.fill && el.fill !== 'none' && el.fill !== 'transparent';
    const hasStroke = el.stroke && el.stroke !== 'none' && el.stroke !== 'transparent' && el.strokeWidth > 0;
    if (hasFill) {
      const filled = classifyContoursForFill(el.subpaths.map((s) => s.pts));
      for (const c of filled) contours.push(c);
    }
    if (hasStroke) {
      for (const sp of el.subpaths) {
        for (const c of expandStroke(sp, el.strokeWidth)) {
          if (c.pts && c.pts.length >= 3) contours.push(c);
        }
      }
    }
  }

  // Convert to TrueType coordinates (y-up, UPEM=1024) and enforce CW outer / CCW hole
  const ttContours = [];
  for (const c of contours) {
    const simp = simplifyContour(c.pts, 0.014);
    let ttPts = simp.map((p) => ({
      x: Math.round((p.x / VIEWBOX_SIZE) * UPEM),
      y: Math.round(ASCENT - (p.y / VIEWBOX_SIZE) * UPEM),
    }));
    // Remove consecutive duplicate integer points
    const cleaned = [];
    for (const p of ttPts) {
      if (cleaned.length === 0 || p.x !== cleaned[cleaned.length - 1].x || p.y !== cleaned[cleaned.length - 1].y) {
        cleaned.push(p);
      }
    }
    if (cleaned.length > 1 && cleaned[0].x === cleaned[cleaned.length - 1].x && cleaned[0].y === cleaned[cleaned.length - 1].y) {
      cleaned.pop();
    }
    if (cleaned.length < 3) continue;

    // TrueType (y-up): outer = CW (negative signed area), hole = CCW (positive signed area)
    const area = signedArea(cleaned);
    if (Math.abs(area) < 4) continue;
    if (c.role === 'outer' && area > 0) cleaned.reverse();
    if (c.role === 'hole' && area < 0) cleaned.reverse();

    ttContours.push({ pts: cleaned, role: c.role });
  }
  return ttContours;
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

function generatePreviewHtml(stylesData) {
  const regular = stylesData[0];
  const icons = regular.icons;
  const navNames = ['home', 'cart', 'orders', 'profile'];
  const navLabels = { home: 'Home', cart: 'Cart', orders: 'Orders', profile: 'Profile' };
  const cats = ['all', ...new Set(icons.map((x) => x.category))];

  const fontFaces = stylesData
    .map(
      (st) => `@font-face {
      font-family: '${st.fontFamily}';
      src: url('data:font/ttf;base64,${st.ttfBase64}') format('truetype');
      font-weight: normal;
      font-style: normal;
    }`
    )
    .join('\n    ');

  const styleBtnsHtml = stylesData
    .map(
      (st, i) =>
        `<button class="weight-btn${i === 0 ? ' active' : ''}" data-family="${st.fontFamily}" data-class="${st.className}" data-key="${st.key}">${st.label}</button>`
    )
    .join('\n      ');

  const navItemsHtml = navNames
    .map((n, i) => {
      const ic = icons.find((x) => x.name === n);
      if (!ic) return '';
      const active = i === 0 ? ' active' : '';
      return `<div class="nav-item${active}" data-nav="${n}">
        <span class="sf">${String.fromCodePoint(ic.codepoint)}</span>
        <span class="nav-label">${navLabels[n]}</span>
      </div>`;
    })
    .join('\n      ');

  const chipsHtml = cats
    .map((c, i) => `<button class="chip${i === 0 ? ' active' : ''}" data-cat="${c}">${c}</button>`)
    .join('\n      ');

  const gridHtml = icons
    .map((ic) => {
      const hex = ic.codepoint.toString(16).toUpperCase();
      return `<button class="card" data-name="${ic.name}" data-dart="${ic.dartName}" data-cat="${ic.category}" data-solid="${ic.isSolid ? '1' : '0'}">
        <div class="glyph-row">
          <span class="sf glyph-lg">${String.fromCodePoint(ic.codepoint)}</span>
          <span class="sf glyph-sm">${String.fromCodePoint(ic.codepoint)}</span>
        </div>
        <div class="name">${ic.name}</div>
        <div class="code">U+${hex}</div>
      </button>`;
    })
    .join('\n    ');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>SoftIcons Flutter Catalog (Regular / Light / Thin)</title>
  <style>
    ${fontFaces}
    :root { --active-font: 'SoftIcons'; --icon-size: 32px; }
    .sf {
      font-family: var(--active-font);
      font-weight: normal;
      font-style: normal;
      line-height: 1;
      display: inline-block;
      -webkit-font-smoothing: antialiased;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 36px 24px 80px;
      background: #e9e9eb;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #1c1c1e;
    }
    .wrap { max-width: 1080px; margin: 0 auto; }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px; margin-bottom: 20px; }
    h1 { font-size: 24px; margin: 0 0 4px; }
    .sub { color: #6c6c70; font-size: 14px; margin: 0; }
    .weights {
      display: inline-flex;
      background: #dcdce0;
      padding: 4px;
      border-radius: 999px;
      gap: 4px;
    }
    .weight-btn {
      border: none;
      background: transparent;
      color: #48484a;
      padding: 8px 18px;
      border-radius: 999px;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .weight-btn.active { background: #181818; color: #fff; }
    .nav-bar {
      background: #fff;
      border-radius: 36px;
      padding: 24px 40px;
      display: flex;
      justify-content: space-around;
      align-items: center;
      box-shadow: 0 8px 28px rgba(0,0,0,0.06);
      margin-bottom: 26px;
    }
    .nav-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      color: #8e8e93;
      cursor: pointer;
    }
    .nav-item.active { color: #181818; }
    .nav-item .sf { font-size: 30px; }
    .nav-label { font-size: 14px; font-weight: 500; }
    .controls { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 16px; }
    input[type="search"] {
      flex: 1;
      min-width: 220px;
      padding: 12px 16px;
      border-radius: 16px;
      border: 1px solid #d1d1d6;
      background: #fff;
      font-size: 14px;
      outline: none;
    }
    .size-wrap { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #48484a; background: #fff; padding: 9px 14px; border-radius: 16px; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
    .chip {
      border: none;
      background: #fff;
      color: #48484a;
      padding: 8px 14px;
      border-radius: 999px;
      font-size: 13px;
      text-transform: capitalize;
      cursor: pointer;
      box-shadow: 0 2px 6px rgba(0,0,0,0.04);
    }
    .chip.active { background: #181818; color: #fff; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
      gap: 12px;
    }
    .card {
      border: none;
      background: #fff;
      border-radius: 20px;
      padding: 18px 10px 14px;
      text-align: center;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.04);
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    .card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.08); }
    .card.hidden { display: none; }
    .glyph-row {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
      color: #181818;
    }
    .glyph-lg { font-size: var(--icon-size); }
    .glyph-sm { font-size: 18px; color: #8e8e93; }
    .name { font-size: 11.5px; font-weight: 600; color: #1c1c1e; word-break: break-word; }
    .code { font-size: 10px; color: #8e8e93; margin-top: 3px; font-family: monospace; }
    #toast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%) translateY(80px);
      background: #181818;
      color: #fff;
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 13px;
      transition: transform 0.18s ease;
      pointer-events: none;
    }
    #toast.show { transform: translateX(-50%) translateY(0); }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>SoftIcons Catalog</h1>
        <p class="sub"><span id="count">${icons.length}</span> icons • active class: <code id="clsLabel">SoftIcons</code> • click any card to copy</p>
      </div>
      <div class="weights">
        ${styleBtnsHtml}
      </div>
    </header>
    <div class="nav-bar">
      ${navItemsHtml}
    </div>
    <div class="controls">
      <input id="search" type="search" placeholder="Search icons (e.g. cart, arrow, heart, lock, solid)..." />
      <label class="size-wrap">Size <input id="size" type="range" min="18" max="56" value="32" /> <span id="sizeVal">32px</span></label>
    </div>
    <div class="chips">
      ${chipsHtml}
    </div>
    <div class="grid" id="grid">
      ${gridHtml}
    </div>
  </div>
  <div id="toast">Copied</div>
  <script>
    const search = document.getElementById('search');
    const size = document.getElementById('size');
    const sizeVal = document.getElementById('sizeVal');
    const count = document.getElementById('count');
    const clsLabel = document.getElementById('clsLabel');
    const toast = document.getElementById('toast');
    const cards = [...document.querySelectorAll('.card')];
    const chips = [...document.querySelectorAll('.chip')];
    const weightBtns = [...document.querySelectorAll('.weight-btn')];
    let activeCat = 'all';
    let activeKey = 'regular';
    let activeClass = 'SoftIcons';
    let toastTimer;

    function filter() {
      const q = search.value.trim().toLowerCase();
      let shown = 0;
      for (const c of cards) {
        const isSolid = c.dataset.solid === '1';
        const hideForWeight = activeKey !== 'regular' && isSolid;
        const matchCat = activeCat === 'all' || c.dataset.cat === activeCat;
        const matchQ = !q || c.dataset.name.includes(q) || c.dataset.cat.includes(q);
        const show = !hideForWeight && matchCat && matchQ;
        c.classList.toggle('hidden', !show);
        if (show) shown++;
      }
      count.textContent = shown;
    }

    for (const btn of weightBtns) {
      btn.addEventListener('click', () => {
        weightBtns.forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        document.documentElement.style.setProperty('--active-font', "'" + btn.dataset.family + "'");
        activeKey = btn.dataset.key;
        activeClass = btn.dataset.class;
        clsLabel.textContent = activeClass;
        filter();
      });
    }

    search.addEventListener('input', filter);
    size.addEventListener('input', () => {
      document.documentElement.style.setProperty('--icon-size', size.value + 'px');
      sizeVal.textContent = size.value + 'px';
    });
    for (const ch of chips) {
      ch.addEventListener('click', () => {
        chips.forEach((x) => x.classList.remove('active'));
        ch.classList.add('active');
        activeCat = ch.dataset.cat;
        filter();
      });
    }
    for (const nav of document.querySelectorAll('.nav-item')) {
      nav.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach((x) => x.classList.remove('active'));
        nav.classList.add('active');
      });
    }
    for (const c of cards) {
      c.addEventListener('click', () => {
        const text = activeClass + '.' + c.dataset.dart;
        navigator.clipboard?.writeText(text);
        toast.textContent = 'Copied ' + text;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 1400);
      });
    }
  </script>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// 5. Main Build Pipeline
// ---------------------------------------------------------------------------

function main() {
  fs.mkdirSync(SVG_OUTLINED_DIR, { recursive: true });
  fs.mkdirSync(FONT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(DART_OUT_PATH), { recursive: true });

  let catMeta = { order: [], categories: {} };
  if (fs.existsSync(CAT_PATH)) {
    catMeta = JSON.parse(fs.readFileSync(CAT_PATH, 'utf8'));
  }
  const preferredOrder = catMeta.order?.length
    ? catMeta.order
    : ['home', 'cart', 'orders', 'profile'];

  const files = fs
    .readdirSync(SVG_DIR)
    .filter((f) => f.endsWith('.svg'))
    .sort((a, b) => {
      const na = path.basename(a, '.svg');
      const nb = path.basename(b, '.svg');
      const ia = preferredOrder.indexOf(na);
      const ib = preferredOrder.indexOf(nb);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return na.localeCompare(nb);
    });

  if (files.length === 0) {
    throw new Error(`No SVG files found in ${SVG_DIR}`);
  }

  const STYLES = [
    {
      key: 'regular',
      label: 'Regular',
      fontFamily: 'SoftIcons',
      className: 'SoftIcons',
      fontFile: 'soft_icons.ttf',
      dartFile: 'soft_icons_data.dart',
      strokeWidthOverride: null,
      includeSolid: true,
      includeSharedTypes: true,
      description: 'Soft, rounded monoline icons — Regular weight (1.85px) plus Solid variants.',
    },
    {
      key: 'light',
      label: 'Light',
      fontFamily: 'SoftIconsLight',
      className: 'SoftIconsLight',
      fontFile: 'soft_icons_light.ttf',
      dartFile: 'soft_icons_light_data.dart',
      strokeWidthOverride: 1.35,
      includeSolid: false,
      includeSharedTypes: false,
      description: 'Soft, rounded monoline icons — Light weight (1.35px).',
    },
    {
      key: 'thin',
      label: 'Thin',
      fontFamily: 'SoftIconsThin',
      className: 'SoftIconsThin',
      fontFile: 'soft_icons_thin.ttf',
      dartFile: 'soft_icons_thin_data.dart',
      strokeWidthOverride: 0.90,
      includeSolid: false,
      includeSharedTypes: false,
      description: 'Soft, rounded monoline icons — Thin hairline weight (0.90px).',
    },
  ];

  // Assign stable codepoints across ALL styles so switching fontFamily keeps codepoints aligned
  const codepointByName = new Map(files.map((f, idx) => [path.basename(f, '.svg'), START_CODEPOINT + idx]));

  const stylesData = [];
  for (const st of STYLES) {
    const selectedFiles = st.includeSolid
      ? files
      : files.filter((f) => !path.basename(f, '.svg').endsWith('_solid'));

    const icons = selectedFiles.map((file) => {
      const name = path.basename(file, '.svg');
      const svgText = fs.readFileSync(path.join(SVG_DIR, file), 'utf8');
      const contours = svgToGlyphContours(svgText, {
        strokeWidthOverride: st.strokeWidthOverride,
      });
      if (contours.length === 0) {
        throw new Error(`Icon "${file}" (${st.key}) produced 0 contours!`);
      }
      if (st.key === 'regular') {
        fs.writeFileSync(path.join(SVG_OUTLINED_DIR, file), contoursToOutlinedSvg(contours), 'utf8');
      }
      return {
        name,
        category: catMeta.categories?.[name] ?? (name.endsWith('_solid') ? 'solid' : 'custom'),
        dartName: toCamelCase(name),
        codepoint: codepointByName.get(name),
        isSolid: name.endsWith('_solid'),
        contours,
      };
    });

    const ttfBuf = buildTTF(st.fontFamily, icons);
    fs.writeFileSync(path.join(FONT_DIR, st.fontFile), ttfBuf);
    fs.writeFileSync(
      path.join(ROOT, 'lib', 'src', st.dartFile),
      generateDart(icons, st),
      'utf8'
    );
    stylesData.push({ ...st, icons, ttfBase64: ttfBuf.toString('base64') });
    console.log(
      `Built ${st.label.padEnd(7)}: ${icons.length} icons -> fonts/${st.fontFile} (${ttfBuf.length} bytes), lib/src/${st.dartFile}`
    );
  }

  fs.writeFileSync(PREVIEW_HTML_PATH, generatePreviewHtml(stylesData), 'utf8');
  console.log(`Updated preview: ${path.relative(ROOT, PREVIEW_HTML_PATH)}`);
}

main();
