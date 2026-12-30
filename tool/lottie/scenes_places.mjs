// Scenes about going places, and Khmer scenes.
import { box, glow, grad, join, oval, put, wave } from './kit.mjs';
import { C, backdrop, bob, puff, shadow, twinkles } from './parts.mjs';

const TAU = 360;

/** A strip that slides left forever. It is drawn twice, one width apart. */
function strip(s, width, turns, draw) {
  const l = s.layer({ name: 'Strip', move: [[0, [0, 0], 'lin'], [s.t, [-width * turns, 0]]] });
  for (let n = 0; n <= turns + Math.ceil(400 / width); n++) draw(l, n * width);
}

function wheel(s, x, y, r, parent, { tire = C.ink, rim = '#E8E6FA', hub = C.amber, turns = 3 } = {}) {
  const l = s.layer({ name: 'Wheel', pivot: [x, y], parent, turn: [[0, 0, 'lin'], [s.t, TAU * turns]] });
  l.fill(oval(x, y, r), tire).fill(oval(x, y, r * 0.62), rim).fill(oval(x, y, r * 0.5), '#C9C5EC');
  for (let n = 0; n < 5; n++) l.line(put(`M0 0V${-r * 0.5}`, x, y, 1, n * 72), rim, r * 0.13);
  l.fill(oval(x, y, r * 0.2), hub);
}

function speedLines(s, list, color = C.haze) {
  list.forEach(([x, y, w], n) => {
    const a = (n * 0.23 * s.t) % (s.t * 0.55), b = a + s.t * 0.42;
    s.layer({ name: 'Speed' }).line(`M${x + w} ${y}H${x}`, color, 4, {
      trim: { s: [[a, 0, 'in'], [b, 1]], e: [[a, 0, 'out'], [b - s.t * 0.12, 1]] },
      fade: [...(a > 0 ? [[0, 0, 'hold']] : []), [a, 1, 'hold'], [b, 0]],
    });
  });
}

function exhaust(s, x, y, parent, n = 4) {
  for (let k = 0; k < n; k++) {
    // Each puff lives for one part of the loop, so the loop has no seam.
    const a = (k * s.t) / n, b = a + s.t / n;
    s.layer({
      name: 'Puff', pivot: [x, y], parent,
      move: [[a, [0, 0], 'out'], [b, [-34, -10]]], scale: [[a, 0.3, 'out'], [b, 1.25]],
      fade: [...(a > 0 ? [[0, 0, 'hold']] : []), [a, 0.9, 'in'], [b, 0]],
    }).fill(oval(x, y, 9), '#CFCBEF').fill(oval(x + 7, y - 5, 6), '#DEDBF6');
  }
}

export function delivery_van() { return ['travel', 2.4, (s) => {
  backdrop(s, '#E9F4FF', '#D5E6FF');
  s.clip(oval(200, 148, 124), (c) => {
    c.layer().fill(oval(262, 92, 21), C.butter).fill(oval(262, 92, 15), C.amber);
    puff(c, 140, 84, 0.62, { move: wave([10, 0], c.t) }, '#FFFFFF', '#F1F7FF');
    puff(c, 236, 116, 0.42, { move: wave([-8, 0], c.t) }, '#FFFFFF', '#F1F7FF');
    strip(c, 200, 1, (l, x) => {
      for (const [bx, w, h] of [[4, 34, 116], [44, 46, 84], [96, 30, 138], [130, 54, 98]]) {
        l.fill(box(x + bx, 226 - h, w, h + 4, 4), '#B8CDF7');
        const panes = [];
        for (let r = 0; r < Math.min(4, Math.floor((h - 14) / 16)); r++) for (let k = 0; k < Math.floor((w - 8) / 12); k++) panes.push(`M${x + bx + 7 + k * 12} ${235 - h + r * 16}h5.500v7h-5.500Z`);
        l.fill(panes.join(''), '#DCE8FF');
      }
    });
    strip(c, 200, 2, (l, x) => {
      for (const [bx, k] of [[20, 1], [112, 0.8], [164, 1.15]]) {
        l.line(`M${x + bx} 230V${230 - 34 * k}`, '#7C93C9', 4);
        l.fill(oval(x + bx, 230 - 42 * k, 15 * k, 19 * k), '#6FD3B4').fill(oval(x + bx - 5 * k, 230 - 47 * k, 6 * k, 9 * k), '#93E3CB');
      }
    });
    c.layer().fill(box(60, 228, 280, 60), '#A9BCEB');
    c.layer().fill(box(60, 228, 280, 5), '#C3D2F6');
  });
  s.layer().line('M44 240H356', C.haze, 4);
  s.layer().line('M44 254H356', C.haze, 3.500, { dash: [18, 14], shift: [[0, 0, 'lin'], [s.t, 192]], fade: 0.7 });
  const rig = s.layer({ name: 'Rig', pivot: [200, 241], scale: 0.84 });
  shadow(s, 204, 240, 122, { parent: rig });
  exhaust(s, 78, 224, rig);
  const body = s.layer({ name: 'Van', parent: rig, pivot: [200, 236], move: wave([0, 1.500], s.t, { n: 4 }), turn: wave(0.500, s.t, { n: 2, q: 1 }) });
  body
    .fill('M88 116H232V222H88A8 8 0 0 1 80 214V124A8 8 0 0 1 88 116Z', grad(80, 116, 80, 222, '#FFFFFF', '#ECEAFB'))
    .fill('M80 184H232V222H88A8 8 0 0 1 80 214Z', 'accent')
    .fill('M80 206H232V222H88A8 8 0 0 1 80 214Z', 'accentDark')
    .fill('M226 132H270C278 132 284 135 289 141L312 172C318 178 324 180 324 190V214A8 8 0 0 1 316 222H226Z', 'accent')
    .fill('M226 206H324V214A8 8 0 0 1 316 222H226Z', 'accentDark')
    .fill('M240 144H267C272 144 276 146 279 150L297 175H240A4 4 0 0 1 236 171V148A4 4 0 0 1 240 144Z', grad(236, 144, 290, 176, '#BFE4FF', '#7DBEF7'))
    .fill('M246 144H257L246 175H240A4 4 0 0 1 236 171V165Z', '#FFFFFF', { fade: 0.5 })
    .line('M232 122V218', 'accentDark', 2.500)
    .line('M240 190H252', '#FFFFFF', 4)
    .fill(box(314, 184, 10, 14, 5), C.butter).fill(box(80, 188, 7, 14, 3), C.coral)
    .fill(box(306, 210, 24, 9, 4.500), C.navy).fill(box(74, 212, 22, 8, 4), C.navy)
    // The driver.
    .fill('M255 175C255 164 260 160 267 160S279 164 280 175Z', C.amber).fill(oval(268, 155, 7.500), C.skin).fill('M260 154C259 146 264 144 269 145C274 145 277 148 276 152L268 151Z', C.ink)
    // A parcel on the side.
    .fill(box(132, 132, 48, 42, 6), C.amber).fill(box(132, 156, 48, 18, 6), C.amberDark, { fade: 0.5 }).fill(box(149, 132, 14, 18), '#FFF1CF').line('M140 164H150', '#FFFFFF', 3)
    .fill('M118 222A24 24 0 0 1 166 222Z', C.navy).fill('M252 222A24 24 0 0 1 300 222Z', C.navy);
  wheel(s, 142, 222, 19, rig); wheel(s, 276, 222, 19, rig);
  speedLines(s, [[20, 140, 40], [8, 168, 52], [30, 196, 32]]);
}]; }

export function tuk_tuk() { return ['khmer', 2.4, (s) => {
  backdrop(s, '#FFE9C9', '#FFC9B2');
  s.clip(oval(200, 148, 124), (c) => {
    c.layer({ pivot: [208, 100], scale: wave([0.03, 0.03], c.t).map(([t, v, e]) => [t, v.map((q) => 1 + q), e]) }).fill(oval(208, 100, 56), '#FFF1D2', { fade: 0.6 }).fill(oval(208, 100, 40), '#FFC94F');
    strip(c, 320, 1, (l, x) => l.fill(put(ANGKOR, x + 160, 218, 1.22), '#EE9A80').fill(box(x - 2, 214, 324, 20), '#E98C74'));
    strip(c, 160, 3, (l, x) => { palm(l, x + 34, 236, 0.9, '#B9574E', '#C96A58'); l.fill(oval(x + 104, 236, 26, 13), '#C96A58'); });
    c.layer().fill(box(60, 230, 280, 60), '#D97C62').fill(box(60, 230, 280, 5), '#F0A183');
  });
  s.layer().line('M40 242H360', '#E2AC97', 4);
  s.layer().line('M40 256H360', '#E2AC97', 3.500, { dash: [18, 14], shift: [[0, 0, 'lin'], [s.t, 192]], fade: 0.7 });
  const rig = s.layer({ name: 'Rig', pivot: [200, 243], scale: 0.84 });
  shadow(s, 204, 242, 120, { parent: rig }); exhaust(s, 78, 228, rig);
  const b = s.layer({ name: 'Tuk tuk', parent: rig, pivot: [200, 236], move: wave([0, 1.800], s.t, { n: 4 }), turn: wave(0.700, s.t, { n: 2, q: 1 }) });
  b
    .fill('M112 118H250L262 196H112Z', '#5B3A54')
    // Back seat with a passenger.
    .fill('M112 156H134C140 156 143 160 143 166V200H112Z', C.coralDark)
    .fill('M132 206C130 176 138 166 152 166S174 178 173 206Z', C.teal).fill(oval(154, 151, 12), C.skin)
    .fill('M141 153C138 138 148 134 156 136C166 137 169 145 166 150C160 149 154 147 150 145C149 151 146 156 141 158Z', C.ink)
    .line('M158 182L176 194', C.skin, 7)
    // Driver.
    .fill('M208 206C205 178 212 168 224 168S246 180 245 206Z', '#FFFFFF').fill('M212 176C216 168 232 168 238 176L234 184C226 180 220 180 214 184Z', C.coral).line('M216 178L220 174M226 176L230 180', '#FFFFFF', 1.800)
    .fill(oval(227, 152, 12), C.skin).fill('M214 150C213 138 222 135 230 137C238 138 241 144 239 148L226 148Z', C.ink)
    .line('M232 184L256 190', C.skin, 7).line('M252 178L262 196', C.ink, 4)
    // Body.
    .fill('M96 188H190V206H250L262 160L276 156C290 164 306 184 310 206C311 216 308 222 300 222H106C96 222 90 216 90 206V196C90 190 92 188 96 188Z', grad(90, 170, 90, 222, '#2FD3B6', '#12A58A'))
    .fill('M90 206H310C311 216 308 222 300 222H106C96 222 90 216 90 206Z', C.tealDark)
    .line('M98 198H184', C.amber, 4).line('M268 176C280 182 288 190 292 200', '#FFFFFF', 3, { fade: 0.6 })
    .fill(oval(299, 192, 8), C.white).fill(oval(300, 192, 5.500), C.amber)
    .fill('M262 160L250 126H256L276 156Z', '#BFE7F6', { fade: 0.85 })
    .line('M108 188V118M190 206V118M262 162L248 118', C.ink, 4.500)
    // Roof with a hanging edge.
    .fill('M94 116C94 104 104 98 118 98H236C250 98 262 106 266 116L268 122H94Z', C.coral).fill('M118 98H236C243 98 249 100 254 104H102C106 100 111 98 118 98Z', '#FF9A7D');
  const fringe = Array.from({ length: 11 }, (_, n) => `M${94 + n * 15.800} 121h15.800q-1.200 11-7.900 11t-7.900-11Z`);
  fringe.forEach((d, n) => b.fill(d, n % 2 ? C.white : C.amber));
  b.fill('M116 224A26 26 0 0 1 168 224Z', C.ink).fill('M254 224A24 24 0 0 1 302 224Z', C.ink);
  s.layer({ name: 'Flag', parent: rig, pivot: [94, 98], turn: wave(5, s.t, { n: 3 }) }).line('M94 98V70', C.ink, 3).fill([[0, 'M93 70C84 66 78 76 66 71V86C78 91 84 81 93 85Z'], [s.t / 4, 'M93 70C84 76 78 66 66 71V86C78 81 84 91 93 85Z'], [s.t / 2, 'M93 70C84 66 78 76 66 71V86C78 91 84 81 93 85Z'], [s.t * 0.750, 'M93 70C84 76 78 66 66 71V86C78 81 84 91 93 85Z'], [s.t, 'M93 70C84 66 78 76 66 71V86C78 91 84 81 93 85Z']], C.sky);
  wheel(s, 142, 224, 18, rig, { hub: C.coral }); wheel(s, 278, 224, 18, rig, { hub: C.coral });
  speedLines(s, [[22, 150, 38], [10, 178, 48], [34, 204, 30]], '#E9B8A2');
}]; }

// Angkor Wat from the front, 260 wide, standing on y = 0.
const tower = (x, base, h, w) => {
  const y = (k) => base - h * k;
  return `M${x - w} ${base}V${y(0.30)}H${x - w * 0.86}C${x - w * 0.98} ${y(0.36)} ${x - w * 0.9} ${y(0.44)} ${x - w * 0.74} ${y(0.48)}C${x - w * 0.8} ${y(0.55)} ${x - w * 0.7} ${y(0.62)} ${x - w * 0.52} ${y(0.67)}C${x - w * 0.54} ${y(0.74)} ${x - w * 0.42} ${y(0.80)} ${x - w * 0.28} ${y(0.84)}C${x - w * 0.24} ${y(0.91)} ${x - w * 0.1} ${y(0.95)} ${x} ${y(1)}C${x + w * 0.1} ${y(0.95)} ${x + w * 0.24} ${y(0.91)} ${x + w * 0.28} ${y(0.84)}C${x + w * 0.42} ${y(0.80)} ${x + w * 0.54} ${y(0.74)} ${x + w * 0.52} ${y(0.67)}C${x + w * 0.7} ${y(0.62)} ${x + w * 0.8} ${y(0.55)} ${x + w * 0.74} ${y(0.48)}C${x + w * 0.9} ${y(0.44)} ${x + w * 0.98} ${y(0.36)} ${x + w * 0.86} ${y(0.30)}H${x + w}V${base}Z`;
};
const ANGKOR = join(tower(0, -30, 92, 19), tower(-48, -26, 66, 15), tower(48, -26, 66, 15), tower(-94, -18, 50, 12), tower(94, -18, 50, 12),
  box(-66, -40, 132, 30), box(-112, -27, 224, 27), box(-130, -14, 260, 14), 'M-20-38L0-56L20-38Z');

function palm(l, x, y, k, trunk, crown) {
  l.line(put('M0 0C-2-20-1-42 3-62', x, y, k), trunk, 4.500 * k);
  for (const a of [-80, -48, -16, 16, 48, 80, 112, -112]) l.fill(put('M0 0C-5-8-4-20 0-27C4-20 5-8 0 0Z', x + 3 * k, y - 62 * k, k, a), crown);
}

export function angkor_sunrise() { return ['khmer', 6, (s) => {
  const arch = box(58, 26, 284, 236, 44);
  s.clip(arch, (c) => {
    c.layer().fill(box(50, 20, 300, 190), grad(0, 26, 0, 206, [0, '#6E63D9'], [0.42, '#C983CE'], [0.74, '#FF9F86'], [1, '#FFD08A']));
    c.layer().fill(oval(200, 150, 130), glow(200, 150, 130, '#FFE7A8', 0.9));
    const rays = c.layer({ pivot: [200, 146], turn: [[0, 0, 'lin'], [c.t, 30]], fade: 0.32 });
    for (let n = 0; n < 12; n++) rays.fill(put('M-7-56L-13-150H13L7-56Z', 200, 146, 1, n * 30), '#FFF0C4');
    c.layer({ pivot: [200, 146], move: bob(4, c.t), name: 'Sun' }).fill(oval(200, 146, 46), grad(200, 100, 200, 192, '#FFF6D6', '#FFC04D'));
    puff(c, 104, 82, 0.72, { move: wave([12, 0], c.t), fade: 0.85 }, '#FFE3E6', '#F3AFC4');
    puff(c, 302, 66, 0.560, { move: wave([-10, 0], c.t), fade: 0.8 }, '#EFD9FF', '#C79BE3');
    puff(c, 296, 126, 0.46, { move: wave([14, 0], c.t, { q: 1 }), fade: 0.8 }, '#FFE9D8', '#FFBFA0');
    // Birds cross once a loop.
    [[0, 96, 1], [0.35, 84, 0.75], [0.6, 106, 0.65]].forEach(([d, y, k]) => {
      const flap = Array.from({ length: 17 }, (_, n) => [(n * c.t) / 16, put(n % 2 ? 'M-10 4Q-5-1 0 0Q5-1 10 4' : 'M-10-6Q-5-5 0 0Q5-5 10-6', 48, y, k), 'io']);
      c.layer({ name: 'Bird', move: [[d, [-10, 0], 'lin'], [c.t, [320, -34]]] }).line(flap, '#5B3F86', 2.600);
    });
    c.layer().fill(put(ANGKOR, 200, 206, 1.02), grad(0, 90, 0, 206, '#6A3F7E', '#43295F'));
    const win = c.layer();
    for (const x of [-100, -84, -68, -52, -36, 36, 52, 68, 84, 100]) win.fill(box(198 + x, 188, 4, 8, 2), '#FFC977');
    win.fill('M192 206V186A8 8 0 0 1 208 186V206Z', '#FFC977');
    c.layer().fill(box(50, 204, 300, 70), grad(0, 204, 0, 262, '#FFB58A', '#6A5BC9'));
    c.layer({ pivot: [200, 206], fade: 0.42, scale: [1, -0.480] }).fill(put(ANGKOR, 200, 204, 1.02), '#5B2F70');
    c.layer({ fade: 0.75 }).fill(oval(200, 212, 34, 4), '#FFE7B0').fill(oval(200, 222, 24, 3), '#FFE7B0').fill(oval(200, 231, 15, 2.500), '#FFE7B0');
    [[92, 224, 38], [246, 218, 46], [140, 240, 52], [262, 246, 40], [80, 252, 30]].forEach(([x, y, w], n) => {
      c.layer({ move: wave([7, 0], c.t, { n: 2, q: n % 4 }), fade: 0.55 }).line(`M${x} ${y}h${w}`, '#FFE9D2', 2.600);
    });
    [[80, 1], [320, -1]].forEach(([x, f]) => {
      const p = c.layer({ pivot: [x, 210], turn: wave(1.600, c.t, { n: 1, q: f > 0 ? 0 : 1 }) });
      palm(p, x, 212, 1.55, '#3B2354', '#472B66'); p.fill(oval(x, 212, 34, 11), '#3B2354');
    });
    lotus(c, 124, 250, 0.6, 0); lotus(c, 286, 254, 0.480, 1);
  });
}]; }

const PETAL = 'M0 0C-13-10-15-30 0-50C15-30 13-10 0 0Z';
function lotus(s, x, y, k, q) {
  const l = s.layer({ pivot: [x, y], move: wave([0, 1.600], s.t, { n: 2, q }) });
  l.fill(oval(x, y + 2, 36 * k, 8 * k), '#2E8F78');
  for (const [a, c] of [[-62, '#F27FB2'], [62, '#F27FB2'], [-34, '#FF9CC6'], [34, '#FF9CC6'], [0, '#FFC4DD']]) l.fill(put(PETAL, x, y, 0.62 * k, a), c);
}

export function lotus_bloom() { return ['khmer', 4.8, (s) => {
  backdrop(s, '#E8FBF6', '#C6EEE6');
  s.clip(oval(200, 148, 124), (c) => {
    c.layer().fill(box(60, 196, 280, 90), grad(0, 196, 0, 272, '#8EDFD6', '#4FB8C4'));
    for (let n = 0; n < 3; n++) {
      const a = (n * c.t) / 3;
      // Rings spread out from the flower, one after another.
      c.layer({ pivot: [200, 214], scale: [[a, 0.5, 'out'], [a + c.t / 3, 1.7]], fade: [...(a ? [[0, 0, 'hold']] : []), [a, 0.8, 'lin'], [a + c.t / 3, 0]] }).line(oval(200, 214, 62, 13), '#E4FFFA', 2.500);
    }
    [[110, 236, 34], [254, 244, 44], [150, 256, 30]].forEach(([x, y, w], n) => c.layer({ move: wave([8, 0], c.t, { q: n }), fade: 0.6 }).line(`M${x} ${y}h${w}`, '#DFFCF7', 2.500));
  });
  const pad = (x, y, rx, a, q) => s.layer({ pivot: [x, y], move: wave([0, 1.500], s.t, { n: 2, q }) }).fill(put(`M0 0L${rx} ${-rx * 0.1}A${rx} ${rx * 0.28} 0 1 1 ${rx * 0.86} ${-rx * 0.16}Z`, x, y, 1, a), C.leaf).line(`M${x} ${y}L${x - rx * 0.7} ${y - 3}M${x} ${y}L${x - rx * 0.3} ${y + rx * 0.18}M${x} ${y}L${x + rx * 0.3} ${y + rx * 0.18}`, C.leafDark, 2);
  pad(118, 218, 44, 0, 1); pad(288, 222, 38, 0, 3);
  const T = s.t, at = [200, 216];
  const f = s.layer({ name: 'Flower', pivot: at, move: bob(2, T, { n: 2 }) });
  f.fill(oval(200, 218, 64, 13), C.leafDark).fill(oval(200, 215, 60, 11), C.leaf);
  // Petals open from the center, hold, then close.
  const petals = [
    [88, 1.86, '#E5629E', 0], [-88, 1.86, '#E5629E', 0], [66, 2.1, '#F27BB0', 0.08], [-66, 2.1, '#F27BB0', 0.08],
    [44, 2.32, '#FF93C1', 0.16], [-44, 2.32, '#FF93C1', 0.16], [22, 2.46, '#FFADD0', 0.24], [-22, 2.46, '#FFADD0', 0.24], [0, 2.52, '#FFC6DE', 0.3],
  ];
  petals.forEach(([a, k, color, d]) => {
    const l = s.layer({
      name: 'Petal', pivot: at, parent: f,
      turn: [[0, a * 0.14], [0.2 + d, a * 0.14, 'back'], [1.700 + d, a, 'io'], [T - 1.300 - d, a * 0.97, 'io'], [T - 0.1, a * 0.14, 'hold'], [T, a * 0.14]],
      scale: [[0, 0.8], [0.2 + d, 0.8, 'out'], [1.600 + d, 1, 'io'], [T - 1.300 - d, 1, 'io'], [T - 0.1, 0.8, 'hold'], [T, 0.8]],
    });
    l.fill(put(PETAL, 200, 216, k), grad(200, 216 - 50 * k, 200, 216, color, a === 0 ? '#FFF0C9' : '#FFE1EC'));
    l.line(put('M0-6V-38', 200, 216, k), '#FFFFFF', 1.800, { fade: 0.45 });
  });
  [[-26, 0.86], [26, 0.86], [0, 1]].forEach(([a, k]) => s.layer({ pivot: at, parent: f, turn: [[0, a * 0.2], [0.4, a * 0.2, 'back'], [1.900, a], [T - 1.500, a], [T - 0.1, a * 0.2, 'hold'], [T, a * 0.2]] }).fill(put(PETAL, 200, 216, 1.72 * k), grad(200, 216 - 80, 200, 216, '#FFE3EE', '#FF9CC6')));
  twinkles(s, [[128, 108, 9, C.amber], [276, 96, 11, C.pink], [296, 150, 7, '#FFFFFF'], [150, 66, 8, '#FFFFFF']]);
}]; }

export function rocket_launch() { return ['startup', 3, (s) => {
  backdrop(s, '#443C9E', '#241F5C');
  s.clip(oval(200, 148, 124), (c) => {
    const stars = [[112, 60, 2.2], [160, 96, 1.600], [262, 44, 2], [300, 110, 2.400], [92, 150, 1.800], [282, 186, 1.600], [226, 78, 1.400], [128, 196, 2]];
    const sky = c.layer({ move: [[0, [0, 0], 'lin'], [c.t, [0, 260]]] });
    for (const dy of [0, -260]) for (const [x, y, r] of stars) sky.fill(oval(x, y + dy, r), '#CFC9FF');
    const fast = c.layer({ move: [[0, [0, 0], 'lin'], [c.t, [0, 520]]], fade: 0.6 });
    for (const dy of [0, -260, -520]) for (const [x, y] of [[104, 100], [148, 190], [250, 130], [306, 60], [274, 230]]) fast.line(`M${x} ${y + dy}v22`, '#9C93F2', 2.600);
    c.layer({ pivot: [266, 92], move: wave([0, 3], c.t) }).fill(oval(266, 92, 20), grad(252, 74, 280, 110, '#FFD27A', C.amberDark)).fill(oval(258, 86, 4), '#FFE3A6').fill(oval(272, 82, 2.500), '#FFE3A6').line(put('M-20-3C-34 0-34 8 0 8S34 0 20-3', 266, 91, 1, -16), '#FFE7B8', 3.500);
    c.layer({ pivot: [122, 120] }).fill(oval(122, 116, 12), '#8E84F0').fill(oval(118, 112, 3), '#7469DB').fill(oval(126, 119, 2.200), '#7469DB');
  });
  // Smoke rolls away below.
  [[150, 252, 28, 0], [252, 252, 30, 1], [200, 256, 34, 2], [118, 262, 20, 3], [286, 262, 20, 0], [176, 264, 24, 1], [228, 264, 24, 3]].forEach(([x, y, r, q]) =>
    s.layer({ pivot: [x, y], scale: wave([0.09, 0.09], s.t, { n: 3, q }).map(([t, v, e]) => [t, v.map((n) => n + 1), e]), move: wave([4, 2], s.t, { n: 2, q }) }).fill(oval(x, y, r), grad(x, y - r, x, y + r, '#FFFFFF', '#D8D3FA')));
  const ship = s.layer({ name: 'Rocket', pivot: [200, 150], move: bob(6, s.t, { n: 2 }), turn: wave(1.800, s.t, { n: 1 }) });
  const flick = (big, small) => Array.from({ length: 13 }, (_, n) => [(n * s.t) / 12, n % 2 ? small : big, 'io']);
  s.layer({ parent: ship, pivot: [200, 206] }).fill(flick('M176 204C172 226 186 246 200 268C214 246 228 226 224 204Z', 'M178 204C178 222 188 238 198 250C212 238 222 222 222 204Z'), C.coral)
    .fill(flick('M184 204C182 220 192 234 200 248C208 234 218 220 216 204Z', 'M185 204C185 216 192 226 201 236C208 226 215 216 215 204Z'), C.amber)
    .fill(flick('M191 204C190 214 196 222 200 230C204 222 210 214 209 204Z', 'M191 204C192 211 196 216 199 221C204 216 208 211 209 204Z'), '#FFF3CF');
  s.layer({ parent: ship }).fill('M170 150C150 162 144 184 146 208L176 194Z', 'accent').fill('M230 150C250 162 256 184 254 208L224 194Z', 'accentDark')
    .fill('M184 196H216L220 208H180Z', C.navy)
    .fill('M200 42C232 68 240 118 228 170L220 198H180L172 170C160 118 168 68 200 42Z', grad(164, 0, 236, 0, [0, '#FFFFFF'], [0.55, '#F4F2FF'], [1, '#C7C1EE']))
    .fill('M200 42C215 54 225 72 230 92H170C175 72 185 54 200 42Z', 'accent').fill('M200 42C215 54 225 72 230 92H212C211 72 207 54 200 42Z', 'accentDark')
    .line('M181 100V104', '#FFFFFF', 4)
    .fill('M172 170H228L224 184H176Z', C.amber)
    .fill(oval(200, 122, 19), C.navy).fill(oval(200, 122, 14), grad(190, 108, 210, 136, '#BDE6FF', '#4FA8FF')).line('M191 119A10 10 0 0 1 198 112', '#FFFFFF', 3)
    .fill('M196 160H204V206A4 4 0 0 1 196 206Z', 'accentDark');
}]; }

export function map_route() { return ['travel', 4, (s) => {
  backdrop(s, '#E6F6FF', '#CFE4FF');
  shadow(s, 200, 252, 120);
  const panel = (x, f, fill, edge) => {
    const y0 = f ? 92 : 104, y1 = f ? 104 : 92;
    return [`M${x} ${y0}L${x + 78} ${y1}V${y1 + 138}L${x} ${y0 + 138}Z`, fill, edge];
  };
  const map = s.layer({ name: 'Map' });
  for (const [d, a] of [panel(83, 1, '#EAF8F0'), panel(161, 0, '#F4F7FF'), panel(239, 1, '#EAF8F0')]) map.fill(d, a);
  s.clip('M83 92L161 104L239 92L317 104V242L239 230L161 242L83 230Z', (c) => {
    c.layer().fill('M83 92H140C150 118 128 138 104 134L83 140Z', '#BDEBCF').fill('M262 92H317V150C292 156 270 142 268 120Z', '#BDEBCF').fill('M83 196C120 176 150 206 190 200S262 176 317 202V242H83Z', '#AEDBFF')
      .line('M83 168L317 158M146 92L160 242M232 92L226 242M83 122L317 128', '#FFFFFF', 9).line('M83 168L317 158M146 92L160 242M232 92L226 242', '#F1E3BC', 2, { dash: [7, 7] })
      .fill(box(168, 138, 22, 14, 3), '#DAD4F5').fill(box(194, 138, 20, 14, 3), '#E9DFF9').fill(box(246, 170, 26, 12, 3), '#DAD4F5').fill(box(170, 170, 34, 12, 3), '#E9DFF9').fill(box(112, 144, 24, 14, 3), '#DAD4F5')
      .fill('M161 92V250L239 250V92Z', C.ink, { fade: 0.045 });
  });
  const path = 'M112 206C132 206 134 178 152 166S196 186 218 160S246 124 274 132';
  s.layer().line(path, '#FFFFFF', 9, { fade: 0.9 }).line(path, C.haze, 4, { dash: [1, 9] });
  s.layer().line(path, 'accent', 6, { trim: [[0.500, 0, 'io'], [2.300, 1, 'hold'], [3.550, 1, 'hold'], [4, 1]], fade: [[0, 1, 'hold'], [3.550, 1, 'io'], [3.950, 0, 'hold'], [4, 0]] });
  s.layer({ pivot: [112, 206], scale: [[0, 1], [0.250, 1.300], [0.500, 1, 'hold'], [4, 1]] }).fill(oval(112, 206, 11), 'accentSoft', { fade: 0.6 }).fill(oval(112, 206, 7), '#FFFFFF').fill(oval(112, 206, 4.500), 'accent');
  // The pin drops when the route arrives.
  s.layer({ pivot: [274, 132], scale: [[0, 0, 'hold'], [2.350, 0, 'out'], [2.950, 2.400, 'hold'], [4, 2.400]], fade: [[0, 0, 'hold'], [2.350, 0.500, 'lin'], [2.950, 0, 'hold'], [4, 0]] }).fill(oval(274, 132, 16, 8), C.coral);
  s.layer({ pivot: [274, 132], scale: [[0, 0, 'hold'], [2.150, 0, 'out'], [2.350, 1], [3.600, 1], [3.950, 0, 'hold'], [4, 0]] }).fill(oval(274, 132, 13, 4.500), C.ink, { fade: 0.25 });
  s.layer({
    name: 'Pin', pivot: [274, 132],
    move: [[0, [0, -90], 'hold'], [2.050, [0, -90], 'in'], [2.350, [0, 0], 'out'], [2.550, [0, -14], 'in'], [2.750, [0, 0], 'hold'], [4, [0, 0]]],
    scale: [[0, 1, 'hold'], [2.350, [1.120, 0.84], 'out'], [2.550, [0.960, 1.060]], [2.750, [1.060, 0.93], 'out'], [2.950, 1], [3.600, 1, 'in'], [3.950, 0, 'hold'], [4, 0]],
    fade: [[0, 0, 'hold'], [2.050, 0, 'lin'], [2.150, 1, 'hold'], [4, 1]],
  }).fill('M274 132C262 112 244 98 244 78A30 30 0 0 1 304 78C304 98 286 112 274 132Z', grad(244, 50, 304, 130, '#FF9477', C.coralDark)).fill(oval(274, 78, 13), '#FFFFFF').line('M252 72A23 23 0 0 1 262 58', '#FFFFFF', 4, { fade: 0.6 });
  puff(s, 92, 74, 0.6, { move: wave([8, 0], s.t) }); puff(s, 330, 200, 0.480, { move: wave([-7, 0], s.t) });
}]; }
