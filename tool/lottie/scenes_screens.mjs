// Scenes for app screens: results, payments, messages and empty pages.
import { box, cloud, glow, grad, heart, join, oval, put, star, tint, wave } from './kit.mjs';
import { C, backdrop, bob, confetti, puff, shadow, twinkles } from './parts.mjs';

/** Pops in at [a] and leaves at [b]. */
const pop = (a, b, T, out = 0.25) => [[0, 0, 'hold'], [a, 0, 'back'], [a + 0.45, 1, 'hold'], [b, 1, 'in'], [b + out, 0, 'hold'], [T, 0]].filter(([t], n, all) => n === 0 || t > all[n - 1][0]);
const show = (a, b, T, ease = 0.25) => [[0, 0, 'hold'], [a, 0, 'io'], [a + ease, 1, 'hold'], [b, 1, 'io'], [Math.min(b + ease, T - 0.02), 0, 'hold'], [T, 0]];
const breathe = (k, T, o) => wave(k, T, o).map(([t, v, e]) => [t, 1 + v, e]);

function phone(s, x, y, w, h, o = {}) {
  const l = s.layer({ name: 'Phone', ...o });
  l.fill(box(x, y, w, h, 20), C.ink).fill(box(x + 3, y + 3, w - 6, h - 6, 17.500), '#4A4390').fill(box(x + 6, y + 6, w - 12, h - 12, 15), grad(0, y, 0, y + h, '#FFFFFF', '#F3F1FF')).fill(box(x + w / 2 - 15, y + 11, 30, 7, 3.500), C.ink);
  return l;
}

export function chat_phone() { return ['message', 5, (s) => {
  const T = s.t;
  backdrop(s, '#EAF3FF', '#D3E3FF');
  puff(s, 92, 92, 0.7, { move: wave([8, 0], T) }); puff(s, 324, 70, 0.52, { move: wave([-7, 0], T) }); puff(s, 312, 226, 0.6, { move: wave([6, 0], T, { q: 1 }) });
  shadow(s, 200, 270, 84);
  phone(s, 142, 34, 116, 232).fill(box(148, 40, 104, 34, 15), 'accent').fill(box(148, 58, 104, 16), 'accent').fill(box(185, 45, 30, 7, 3.500), C.ink)
    .fill(oval(163, 60, 8), C.butter).fill('M156 64A8 8 0 0 0 170 64C167 60 159 60 156 64Z', C.coral).fill(oval(163, 58, 3.500), C.skin).fill(box(176, 56, 36, 4, 2), '#FFFFFF').fill(box(176, 63, 22, 3, 1.500), '#C9C2FF')
    .fill(box(154, 240, 76, 14, 7), '#E6E2FA').fill(oval(240, 247, 7), 'accent').line('M237.500 247H242.500M240.500 244.800L242.700 247L240.500 249.200', '#FFFFFF', 1.600);
  const bubble = (x, y, w, h, side, a, color, lines, ink) => {
    const px = side < 0 ? x : x + w, r = 13;
    const l = s.layer({ name: 'Bubble', pivot: [px, y + h], scale: pop(a, T - 0.55, T) });
    l.fill(box(x + 2, y + 5, w, h, r), C.ink, { fade: 0.08 }).fill(box(x, y, w, h, r), color).fill(side < 0 ? `M${x + 4} ${y + h - 14}C${x + 3} ${y + h - 2} ${x - 2} ${y + h + 3} ${x - 7} ${y + h + 4}C${x + 3} ${y + h + 6} ${x + 12} ${y + h + 2} ${x + 16} ${y + h - 2}Z` : `M${x + w - 4} ${y + h - 14}C${x + w - 3} ${y + h - 2} ${x + w + 2} ${y + h + 3} ${x + w + 7} ${y + h + 4}C${x + w - 3} ${y + h + 6} ${x + w - 12} ${y + h + 2} ${x + w - 16} ${y + h - 2}Z`, color);
    lines.forEach(([dx, dy, lw]) => l.fill(box(x + dx, y + dy, lw, 5, 2.500), ink));
    return l;
  };
  bubble(104, 88, 104, 36, -1, 0.2, '#FFFFFF', [[14, 10, 66], [14, 21, 44]], '#C5C0E8');
  bubble(206, 134, 100, 36, 1, 1, C.teal, [[14, 10, 70], [14, 21, 50]], '#E4FBF5');
  const three = bubble(98, 182, 84, 34, -1, 1.900, '#FFFFFF', [], '#fff');
  for (let n = 0; n < 3; n++) s.layer({ name: 'Dot', pivot: [122 + n * 18, 199], parent: three, move: [[0, [0, 0], 'hold'], ...[2.2, 2.9, 3.6].flatMap((t) => [[t + n * 0.13, [0, 0], 'out'], [t + 0.18 + n * 0.13, [0, -7], 'in'], [t + 0.36 + n * 0.13, [0, 0], 'hold']]), [T, [0, 0]]] }).fill(oval(122 + n * 18, 199, 4.800), 'accent');
  s.layer({ name: 'Like', pivot: [298, 172], scale: pop(2.7, T - 0.55, T), turn: wave(6, T, { n: 3 }) }).fill(oval(298, 172, 14), '#FFFFFF').fill(heart(298, 173, 8), C.pink);
}]; }

export function checklist() { return ['work', 5, (s) => {
  const T = s.t;
  backdrop(s);
  shadow(s, 196, 266, 92);
  s.layer().fill(box(120, 52, 152, 210, 16), tint('accentShade', 0, 52, 0, 262)).fill(box(130, 66, 132, 186, 8), '#FFFFFF')
    .fill('M168 46H184A12 12 0 0 1 208 46H224A7 7 0 0 1 231 53V66A6 6 0 0 1 225 72H167A6 6 0 0 1 161 66V53A7 7 0 0 1 168 46Z', C.navy).fill(oval(196, 47, 4.500), '#8D84D8')
    .fill(box(146, 84, 62, 8, 4), C.ink).fill(box(146, 97, 40, 5, 2.500), C.edge);
  const rows = [118, 150, 182, 214], at = [0.5, 1.350, 2.2, 3.050];
  rows.forEach((y, n) => {
    const a = at[n], c = [C.teal, C.sky, C.amber, C.pink][n];
    s.layer().fill(box(146, y, 22, 22, 7), '#EFECFF').fill(box(178, y + 3, [62, 54, 66, 48][n], 6, 3), '#CFCBEC').fill(box(178, y + 14, [40, 46, 34, 30][n], 5, 2.500), '#E6E3F6');
    s.layer({ name: 'Box', pivot: [157, y + 11], scale: pop(a, T - 0.5, T) }).fill(box(146, y, 22, 22, 7), c);
    s.layer({ name: 'Check' }).line(`M151.500 ${y + 11.500}L155.500 ${y + 15.500}L163 ${y + 7}`, '#FFFFFF', 3.200, { trim: [[0, 0, 'hold'], [a + 0.12, 0, 'out'], [a + 0.5, 1, 'hold'], [T, 1]], fade: [[0, 0, 'hold'], [a + 0.12, 1, 'hold'], [T - 0.45, 0, 'hold'], [T, 0]] });
  });
  // The pencil goes from box to box.
  const tip = [152, 130];
  const keys = [[0, [118, -30]], [0.4, [118, -30], 'io']];
  at.forEach((a, n) => { const y = rows[n] - rows[0]; keys.push([a + 0.1, [0, y], 'out'], [a + 0.26, [4, y + 4], 'out'], [a + 0.5, [14, y - 8], 'io']); });
  keys.push([3.950, [104, 40], 'io'], [T, [118, -30]]);
  const pen = s.layer({ name: 'Pencil', pivot: tip, move: keys, turn: wave(3, T, { n: 6 }) });
  const q = (d) => put(d, tip[0], tip[1], 1.150, 45);
  pen.fill(q('M-9-26H9V-96H-9Z'), C.amber).fill(q('M-9-26H-3V-96H-9Z'), '#FFD070').fill(q('M3-26H9V-96H3Z'), C.amberDark).fill(q('M-9-26C-6-30-3-30 0-26C3-30 6-30 9-26L0 0Z'), '#FFE4C4').fill(q('M-3.200-9.200H3.200L0 0Z'), C.ink)
    .fill(q('M-9-96H9V-104H-9Z'), '#D6D2F0').fill(q('M-9-104H9V-110A9 7 0 0 0-9-110Z'), C.pink);
  twinkles(s, [[98, 96, 10, C.amber], [306, 214, 9, C.teal], [292, 78, 8, C.pink]]);
}]; }

const bill = (l, x, y, k, a, dark = false) => {
  const q = (d) => put(d, x, y, k, a);
  l.fill(q(box(-62, -33, 124, 66, 9)), dark ? '#17977C' : '#2CC9A6').fill(q(box(-54, -25, 108, 50, 5)), dark ? '#1FA98C' : '#53DBBC').fill(q(oval(0, 0, 17)), dark ? '#17977C' : '#1FA98C')
    .line(q('M5-6C2-9-6-8-6-4C-6 1 6-1 6 4C6 8-2 9-6 6M0-11V11'), '#FFFFFF', 2.800 * k).fill(q(oval(-40, 0, 5)), '#D7F8EF').fill(q(oval(40, 0, 5)), '#D7F8EF');
};

export function cash_back() { return ['money', 3.2, (s) => {
  const T = s.t;
  backdrop(s, '#E6FBF4', '#C5F0E4');
  shadow(s, 200, 262, 96);
  bill(s.layer({ pivot: [200, 170], turn: wave(2, T, { q: 1 }), move: bob(3, T) }), 178, 172, 1.250, -20, true);
  bill(s.layer({ pivot: [200, 170], turn: wave(2, T), move: bob(4, T, { q: 1 }) }), 214, 164, 1.350, -8);
  // The coin turns: its width goes to a line and back.
  const c = [252, 196];
  const hop = [[0, [0, 0], 'out'], [T * 0.25, [0, -30], 'in'], [T * 0.5, [0, 0], 'out'], [T * 0.75, [0, -30], 'in'], [T, [0, 0]]];
  s.layer({ pivot: [252, 252], scale: [[0, 1, 'out'], [T * 0.25, 0.7, 'in'], [T * 0.5, 1, 'out'], [T * 0.75, 0.7, 'in'], [T, 1]] }).fill(oval(252, 254, 34, 5), C.ink, { fade: 0.16 });
  const turn = Array.from({ length: 9 }, (_, n) => [(n * T) / 8, n % 2 ? [0.06, 1] : [1, 1], n % 2 ? 'sup' : 'sdown']);
  const coin = s.layer({ name: 'Coin', pivot: c, move: hop, scale: turn });
  coin.fill(oval(...c, 44), C.amberDark).fill(oval(c[0], c[1] - 1, 40), grad(220, 160, 284, 236, '#FFD873', C.amber)).line(oval(...c, 31), '#FFEFC2', 3, { dash: [4, 7] })
    .line(put('M10-11C5-18-12-16-12-8C-12 2 12-3 12 8C12 16-6 18-12 11M0-22V22', ...c, 0.820), '#FFFFFF', 6).line('M222 182A34 34 0 0 1 238 166', '#FFFFFF', 4, { fade: 0.7 });
  // Arrows going around mean money back.
  s.layer({ pivot: [200, 150], turn: [[0, 0, 'io'], [T, 360]] }).line('M92 104A118 118 0 0 1 174 35', 'accent', 6).line('M162 28L177 34L170 49', 'accent', 6).line('M308 196A118 118 0 0 1 226 265', 'accentSoft', 6).line('M238 272L223 266L230 251', 'accentSoft', 6);
  twinkles(s, [[126, 96, 10, C.amber], [290, 110, 9, C.white], [124, 226, 8, C.teal]]);
}]; }

export function card_payment() { return ['money', 4.4, (s) => {
  const T = s.t;
  backdrop(s, '#F0EEFF', '#DAD5FF');
  shadow(s, 218, 266, 90);
  // Receipt prints out behind the terminal once the payment is done.
  const paper = [[0, [0, 84], 'hold'], [2.150, [0, 84], 'out'], [2.950, [0, 0], 'hold'], [T - 0.450, [0, 0], 'in'], [T, [0, 84]]];
  s.clip(box(150, 10, 140, 96), (c) => {
    c.layer({ name: 'Receipt', move: paper }).fill('M188 34L194 29L200 34L206 29L212 34L218 29L224 34L230 29L236 34L242 29L248 34V130H188Z', '#FFFFFF').fill(box(198, 46, 26, 5, 2.500), C.ink).fill(box(198, 58, 40, 4, 2), C.edge).fill(box(198, 67, 32, 4, 2), C.edge).fill(box(198, 80, 18, 5, 2.500), C.teal).fill(box(226, 80, 12, 5, 2.500), C.teal);
  });
  s.layer({ name: 'Terminal' }).fill(box(166, 88, 104, 176, 20), grad(166, 0, 270, 0, '#5A51A8', '#3A3478')).fill(box(166, 88, 104, 12, 6), '#7A71CC').fill(box(178, 96, 80, 6, 3), C.ink).fill(box(178, 112, 80, 58, 9), grad(0, 112, 0, 170, '#F4FCFF', '#CFEBFF'));
  const keys = s.layer({ name: 'Keys' });
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) keys.fill(box(180 + k * 27, 182 + r * 18, 22, 12, 5), r === 3 ? [C.coral, C.amber, C.teal][k] : '#8B83D6');
  // Screen: the amount, then a check.
  s.layer({ fade: [[0, 1, 'hold'], [1.550, 1, 'io'], [1.700, 0, 'hold'], [T - 0.3, 0, 'io'], [T, 1]] }).fill(box(190, 124, 28, 5, 2.500), '#A9C8E6').line(put('M8-9C4-14-9-12-9-6C-9 2 9-2 9 6C9 12-4 14-9 9M0-17V17', 202, 148, 0.620), C.ink, 3).fill(box(214, 142, 32, 11, 4), C.ink);
  s.layer({ pivot: [218, 141], scale: pop(1.700, T - 0.5, T) }).fill(oval(218, 141, 21), C.teal);
  s.layer().line('M208 142L215 149L229 134', '#FFFFFF', 5, { trim: [[0, 0, 'hold'], [1.900, 0, 'out'], [2.250, 1, 'hold'], [T, 1]], fade: [[0, 0, 'hold'], [1.900, 1, 'hold'], [T - 0.450, 0, 'hold'], [T, 0]] });
  // The card taps.
  const card = s.layer({ name: 'Card', pivot: [128, 168], move: [[0, [-22, 26], 'io'], [1.150, [26, -8], 'out'], [1.350, [32, -12], 'io'], [1.750, [26, -8], 'hold'], [2, [26, -8], 'io'], [2.900, [-22, 26], 'hold'], [T, [-22, 26]]], turn: [[0, -6], [1.150, 4], [1.750, 4, 'hold'], [2, 4], [2.900, -6, 'hold'], [T, -6]] });
  const q = (d) => put(d, 128, 168, 1, -16);
  card.fill(put(box(-62, -39, 124, 78, 11), 132, 174, 1, -16), C.ink, { fade: 0.12 }).fill(q(box(-62, -39, 124, 78, 11)), grad(70, 130, 190, 210, '#FF9A7D', '#F0588F')).fill(q('M62-28A11 11 0 0 0 51-39H6C16-10 34 8 62 14Z'), '#FFFFFF', { fade: 0.18 })
    .fill(q(box(-49, -14, 21, 16, 4)), '#FFE2A3').line(q('M-49-6H-28M-38.500-14V2'), C.amberDark, 1.500).line(q('M-49 15H-27M-20 15H2M9 15H22'), '#FFFFFF', 3.500).line(q('M-49 27H-14'), '#FFD9DF', 3).fill(q(oval(38, 24, 8)), C.amber).fill(q(oval(48, 24, 8)), '#FFFFFF', { fade: 0.75 });
  for (let n = 0; n < 3; n++) s.layer({ name: 'Wave' }).line(put(`M0 ${-9 - n * 8}A${12 + n * 10} ${12 + n * 10} 0 0 1 0 ${9 + n * 8}`, 282 + n * 9, 124, 1), 'accent', 5, { fade: [[0, 0, 'hold'], [1.050 + n * 0.12, 0, 'out'], [1.250 + n * 0.12, 1, 'io'], [1.900 + n * 0.08, 0, 'hold'], [T, 0]] });
  confetti(s, 218, 130, 1.850, { count: 14, spread: 110, seconds: 1.300 });
}]; }

export function gift_open() { return ['shopping', 4, (s) => {
  const T = s.t;
  backdrop(s, '#FFF0F6', '#FFD7E6');
  shadow(s, 200, 264, 88);
  const a = 0.9;
  s.layer({ pivot: [200, 160], scale: [[0, 0, 'hold'], [a, 0, 'out'], [a + 0.5, 1, 'io'], [T - 0.7, 1, 'io'], [T - 0.3, 0, 'hold'], [T, 0]], turn: [[0, 0, 'lin'], [T, 60]] }).fill(oval(200, 126, 96), glow(200, 126, 96, '#FFE08A', 0.95));
  s.layer({ name: 'Heart', pivot: [200, 170], move: [[0, [0, 40], 'hold'], [a, [0, 40], 'out'], [a + 0.7, [0, -66]], [a + 1.400, [0, -58]], [T - 0.9, [0, -66]], [T - 0.4, [0, 40], 'hold'], [T, [0, 40]]], scale: [[0, 0, 'hold'], [a, 0.2, 'back'], [a + 0.6, 1, 'io'], [a + 0.9, 1.120], [a + 1.200, 1], [a + 1.500, 1.120], [a + 1.800, 1, 'io'], [T - 0.9, 1], [T - 0.4, 0.2, 'hold'], [T - 0.390, 0, 'hold'], [T, 0]] })
    .fill(heart(200, 170, 38), grad(170, 134, 232, 206, '#FF9CC2', '#EF4F8D')).line('M174 158C174 150 179 145 186 145', '#FFFFFF', 5, { fade: 0.8 });
  s.layer({ name: 'Box', pivot: [200, 262], scale: [[0, 1], [0.3, 1], [0.6, [1.050, 0.93]], [a, [0.96, 1.050], 'out'], [a + 0.25, 1, 'hold'], [T - 0.4, 1, 'hold'], [T - 0.32, [1.040, 0.95]], [T, 1]] })
    .fill(box(134, 168, 132, 94, 10), tint('accentDeep', 134, 0, 266, 0)).fill(box(134, 168, 132, 14), C.ink, { fade: 0.16 }).fill(box(186, 168, 28, 94), C.amber).fill(box(205, 168, 9, 94), C.amberDark, { fade: 0.6 }).fill(box(134, 250, 132, 12, 6), C.ink, { fade: 0.1 });
  const lid = s.layer({ name: 'Lid', pivot: [262, 168], move: [[0, [0, 0]], [0.3, [0, 0]], [0.6, [0, 5]], [a, [0, -6], 'out'], [a + 0.4, [58, -26], 'io'], [a + 0.9, [58, -18]], [T - 0.9, [58, -22], 'in'], [T - 0.4, [0, 0], 'hold'], [T, [0, 0]]], turn: [[0, 0], [0.12, -2], [0.24, 2], [0.36, -2], [0.48, 1.500], [0.6, 0], [a, 0, 'out'], [a + 0.4, 62, 'io'], [a + 0.9, 56], [T - 0.9, 59, 'in'], [T - 0.4, 0, 'hold'], [T, 0]] });
  lid.fill(box(124, 142, 152, 32, 9), tint('accentShade', 124, 0, 276, 0)).fill(box(184, 142, 32, 32), C.amber).fill(box(206, 142, 10, 32), C.amberDark, { fade: 0.6 }).fill(box(132, 146, 46, 5, 2.500), '#FFFFFF', { fade: 0.35 })
    .fill('M200 142C184 142 160 134 162 118C164 104 188 112 200 142Z', C.amber).fill('M200 142C216 142 240 134 238 118C236 104 212 112 200 142Z', C.amberDark).fill('M196 137C186 135 172 128 173 121C175 115 188 121 196 137Z', '#FFE2A3').fill('M204 137C214 135 228 128 227 121C225 115 212 121 204 137Z', '#FFC761').fill(box(191, 131, 18, 14, 6), '#FFD070');
  confetti(s, 200, 160, a, { count: 24, spread: 150, seconds: 1.900, from: -165, to: -15, drop: 90 });
}]; }

export function shopping_cart() { return ['shopping', 4, (s) => {
  const T = s.t;
  backdrop(s, '#FFF6E5', '#FFE3BC');
  shadow(s, 206, 262, 92);
  const land = [0.550, 1.250, 1.950];
  const squash = [[0, 1]];
  land.forEach((t) => squash.push([t - 0.04, 1, 'out'], [t + 0.08, [1.030, 0.95], 'io'], [t + 0.28, 1]));
  const roll = [[0, [0, 0], 'hold'], [2.700, [0, 0], 'in'], [3.200, [260, 0], 'hold'], [3.210, [-300, 0], 'out'], [T, [0, 0]]];
  const cart = s.layer({ name: 'Cart', pivot: [206, 252], move: roll });
  const drop = (t, x, y, a) => ({ parent: cart, pivot: [x, y], move: [[0, [0, -190], 'hold'], [Math.max(0.02, t - 0.450), [0, -190], 'in'], [t, [0, 0], 'out'], [t + 0.14, [0, -9], 'in'], [t + 0.28, [0, 0], 'hold'], [T, [0, 0]]], turn: [[0, a, 'hold'], [Math.max(0.02, t - 0.450), a, 'in'], [t, 0, 'hold'], [T, 0]], fade: [[0, 0, 'hold'], [Math.max(0.02, t - 0.450), 0, 'lin'], [t - 0.3, 1, 'hold'], [3.200, 0, 'hold'], [T, 0]] });
  s.layer({ parent: cart }).line('M150 124H292', '#B9B4E6', 5);
  s.layer(drop(land[0], 184, 150, -30)).fill(box(160, 92, 46, 96, 7), tint('accentShade', 160, 0, 206, 0)).fill(box(160, 112, 46, 34), '#FFFFFF').fill(star(183, 129, 11), C.amber).fill(box(160, 92, 46, 9, 4), 'accentDark');
  s.layer(drop(land[1], 236, 150, 30)).fill('M214 120H262L266 188H210Z', C.pink).fill('M246 120H262L266 188H248Z', C.pinkDark, { fade: 0.6 }).line('M226 126V112C226 98 250 98 250 112V126', '#FFFFFF', 4.500).fill(heart(237, 152, 10), '#FFFFFF');
  s.layer(drop(land[2], 212, 120, -20)).fill('M196 108C196 88 230 88 230 108V152H196Z', C.teal).fill(box(204, 78, 18, 13, 4), C.tealDark).fill(box(196, 118, 34, 20), '#E9FBF6').fill(box(202, 125, 22, 5, 2.500), C.teal);
  const c = s.layer({ name: 'Basket', parent: cart, pivot: [206, 220], scale: squash });
  c.fill('M138 128H302L286 206C285 212 281 215 275 215H166C160 215 156 212 155 206Z', grad(0, 128, 0, 215, '#FF9A7D', C.coral)).fill('M138 128H302L300 139H140Z', '#FFB59E');
  const slots = [[166, 172], [190, 194], [214, 216], [238, 238], [262, 260], [284, 280]].map(([a, b]) => `M${a - 4} 152L${b - 2} 200`).join('');
  c.line(slots, '#FFFFFF', 6, { fade: 0.6 }).line('M94 98H112C118 98 121 101 122 106L144 214C146 224 150 230 160 230H284', C.ink, 7).line('M88 98H104', C.coral, 10);
  for (const x of [172, 268]) {
    s.layer({ parent: cart, pivot: [x, 247], turn: [[0, 0, 'hold'], [2.700, 0, 'in'], [3.200, 760, 'hold'], [3.210, 0, 'out'], [T, 720]] }).fill(oval(x, 247, 14), C.ink).fill(oval(x, 247, 7), '#E8E6FA').line(`M${x} ${241}V${253}`, C.steel, 2.500);
  }
  s.layer({ pivot: [310, 92], scale: pop(2.050, 2.850, T) }).fill(oval(310, 92, 21), C.teal).line('M300 92L307 99L320 85', '#FFFFFF', 5.500);
  twinkles(s, [[104, 160, 9, C.coral], [322, 176, 9, C.amber]]);
}]; }

export function success() { return ['result', 3.2, (s) => {
  const T = s.t, c = [200, 146];
  for (const [r, d, f] of [[124, 0, 0.5], [102, 0.08, 0.8]]) s.layer({ pivot: c, scale: [[0, 0, 'hold'], [0.02 + d, 0, 'back'], [0.620 + d, 1, 'io'], [1.500, 1.040], [T - 0.4 - d, 1, 'in'], [T - 0.050, 0, 'hold'], [T, 0]] }).fill(oval(...c, r), r > 110 ? '#E3FAF3' : '#C2F3E6', { fade: f });
  confetti(s, 200, 146, 0.550, { count: 26, spread: 168, seconds: 1.700, from: -190, to: 10, drop: 70 });
  const seal = join(oval(0, 0, 64), ...Array.from({ length: 12 }, (_, n) => oval(64 * Math.cos(n * Math.PI / 6), 64 * Math.sin(n * Math.PI / 6), 17)));
  s.layer({ pivot: c, scale: [[0, 0, 'hold'], [0.180, 0, 'back'], [0.750, 1, 'hold'], [T - 0.450, 1, 'in'], [T - 0.050, 0, 'hold'], [T, 0]], turn: [[0, -70, 'hold'], [0.180, -70, 'out'], [0.950, 0, 'lin'], [T, 14]] }).fill(put(seal, ...c), C.teal).fill(oval(...c, 58), grad(150, 94, 250, 200, '#45E0C1', '#16B093'));
  s.layer().line('M170 148L191 169L231 125', '#FFFFFF', 14, { trim: [[0, 0, 'hold'], [0.620, 0, 'out'], [1.080, 1, 'hold'], [T, 1]], fade: [[0, 0, 'hold'], [0.620, 1, 'hold'], [T - 0.300, 1, 'io'], [T - 0.120, 0, 'hold'], [T, 0]] });
  s.layer({ pivot: [200, 278], scale: [[0, [0, 1], 'hold'], [0.250, [0, 1], 'out'], [0.850, 1, 'hold'], [T - 0.450, 1, 'in'], [T - 0.050, [0, 1], 'hold'], [T, [0, 1]]] }).fill(oval(200, 278, 58, 5), C.ink, { fade: 0.12 });
}]; }

export function robot_error() { return ['result', 4, (s) => {
  const T = s.t;
  backdrop(s, '#FFF3E3', '#FFDDBB');
  shadow(s, 200, 264, 84);
  // A pulled out plug.
  s.layer({ name: 'Cable' }).line('M250 240C292 244 286 268 318 262S338 232 326 222', C.ink, 5);
  s.layer({ name: 'Plug', pivot: [326, 220], turn: wave(8, T, { n: 2 }) }).line('M320 196V206M332 196V206', C.steel, 4.500).fill(box(312, 204, 28, 20, 7), C.coral);
  for (let n = 0; n < 3; n++) s.layer({ name: 'Spark' }).line(['M326 186V174', 'M312 188L304 179', 'M340 188L348 179'][n], C.amber, 4.500, { fade: [0.2, 1.2, 2.4, 2.8].flatMap((t) => [[t, 0, 'hold'], [t + 0.1, 1, 'hold'], [t + 0.24, 0, 'hold']]).concat([[T, 0]]) });
  s.layer({ name: 'Legs' }).fill(box(166, 236, 22, 26, 8), C.navy).fill(box(212, 236, 22, 26, 8), C.navy).fill(box(158, 252, 34, 12, 6), C.ink).fill(box(208, 252, 34, 12, 6), C.ink);
  const body = s.layer({ name: 'Body', pivot: [200, 240], turn: wave(1.200, T, { n: 1 }) });
  s.layer({ parent: body, pivot: [146, 176], turn: wave(5, T, { n: 1 }) }).line('M146 178C130 186 124 200 126 214', '#8D84D8', 12).fill(oval(126, 218, 10), C.navy);
  s.layer({ parent: body, pivot: [254, 176], turn: [[0, 0], [0.5, -8], [0.8, 4], [1.1, -8], [1.4, 0, 'hold'], [T, 0]] }).line('M254 178C274 172 276 150 266 136', '#8D84D8', 12).fill(oval(264, 132, 10), C.navy);
  s.layer({ parent: body }).fill(box(148, 164, 104, 80, 22), grad(148, 0, 252, 0, '#B4ACFA', '#8D7FF0')).fill(box(166, 180, 68, 42, 11), '#4A4390').line('M176 201H188L194 190L204 212L210 201H224', C.teal, 4, { trim: { s: [[0, 0, 'lin'], [T, 0]], e: [[0, 0, 'lin'], [T / 2, 1], [T / 2 + 0.02, 0, 'lin'], [T, 1]] } });
  s.layer({ parent: body }).fill(box(188, 154, 24, 14, 4), C.navy);
  const head = s.layer({ name: 'Head', parent: body, pivot: [200, 158], turn: [[0, 0], [0.6, -7], [1.6, -7], [2.2, 6], [3.2, 6], [T, 0]] });
  s.layer({ parent: head, pivot: [200, 74], turn: wave(9, T, { n: 4 }) }).line('M200 76C200 62 206 58 204 46', C.navy, 5).fill(oval(204, 42, 8), C.coral);
  s.layer({ parent: head }).fill(box(130, 98, 14, 32, 6), C.navy).fill(box(256, 98, 14, 32, 6), C.navy).fill(box(140, 72, 120, 86, 28), grad(140, 72, 260, 158, '#D3CDFF', '#9C8FF5')).fill(box(154, 86, 92, 56, 18), C.ink).line('M160 84C166 79 172 78 180 78', '#FFFFFF', 4, { fade: 0.7 });
  const blink = [[0, [1, 1], 'hold'], [1.750, [1, 1], 'io'], [1.850, [1, 0.100], 'io'], [1.950, [1, 1], 'hold'], [T, [1, 1]]];
  s.layer({ parent: head, pivot: [200, 106], scale: blink }).line('M171 98L185 112M185 98L171 112M215 98L229 112M229 98L215 112', C.coral, 5.500);
  s.layer({ parent: head }).line([[0, 'M182 130Q188 122 194 128T206 128T218 128'], [T / 2, 'M182 127Q188 134 194 128T206 128T218 131'], [T, 'M182 130Q188 122 194 128T206 128T218 128']], '#FFFFFF', 4);
  s.layer({ pivot: [106, 116], move: bob(5, T), turn: wave(4, T, { n: 1 }) }).fill('M106 84C110 84 112 86 114 90L134 124C137 130 134 136 127 136H85C78 136 75 130 78 124L98 90C100 86 102 84 106 84Z', C.amber).line('M106 101V115', '#FFFFFF', 6).fill(oval(106, 125, 3.500), '#FFFFFF');
}]; }

export function offline() { return ['empty', 4, (s) => {
  const T = s.t;
  backdrop(s, '#EDF1FA', '#D6DEF2');
  shadow(s, 200, 262, 76, { scale: breathe(0.06, T, { q: 2 }) });
  puff(s, 98, 98, 0.560, { move: wave([10, 0], T) }); puff(s, 316, 92, 0.480, { move: wave([-10, 0], T) });
  const wifi = (n, d) => s.layer({ name: 'Wifi' }).line(d, '#8E9BC9', 9, { fade: [[0, 0.22, 'hold'], [0.300 + n * 0.250, 0.22, 'io'], [0.500 + n * 0.250, 1, 'hold'], [1.500, 1, 'io'], [1.700, 0.22, 'hold'], [2.300 + n * 0.250, 0.22, 'io'], [2.500 + n * 0.250, 1, 'hold'], [3.500, 1, 'io'], [3.700, 0.22, 'hold'], [T, 0.22]] });
  wifi(0, 'M186 86A20 20 0 0 1 214 86'); wifi(1, 'M172 70A40 40 0 0 1 228 70'); wifi(2, 'M158 54A60 60 0 0 1 242 54');
  s.layer({ pivot: [246, 86], scale: breathe(0.08, T, { n: 2 }) }).fill(oval(246, 86, 14), '#FFFFFF').fill(oval(246, 86, 11), C.coral).line('M242 82L250 90M250 82L242 90', '#FFFFFF', 3);
  const c = s.layer({ name: 'Cloud', pivot: [200, 180], move: bob(5, T) });
  c.fill(cloud(202, 192, 2.050), grad(0, 126, 0, 222, '#FFFFFF', '#C8CFEF'));
  c.line('M136 172C134 160 142 150 154 150', '#FFFFFF', 6, { fade: 0.9 });
  const eyes = [[0, [1, 1], 'hold'], [1.2, [1, 1]], [1.3, [1, 0.1]], [1.4, [1, 1], 'hold'], [3, [1, 1]], [3.1, [1, 0.1]], [3.2, [1, 1], 'hold'], [T, [1, 1]]];
  s.layer({ parent: c, pivot: [198, 182], scale: eyes }).fill(oval(174, 182, 6, 7.500), C.ink).fill(oval(222, 182, 6, 7.500), C.ink).fill(oval(176, 179, 2), '#FFFFFF').fill(oval(224, 179, 2), '#FFFFFF');
  s.layer({ parent: c }).line('M186 204C190 196 206 196 210 204', C.ink, 4.500).line('M164 168L176 165M232 168L220 165', C.ink, 3.500).fill(oval(160, 194, 8, 5), C.pink, { fade: 0.5 }).fill(oval(236, 194, 8, 5), C.pink, { fade: 0.5 });
  s.layer({ parent: c, pivot: [230, 192], move: [[0, [0, 0], 'hold'], [0.6, [0, 0], 'in'], [1.5, [2, 26], 'hold'], [T, [2, 26]]], scale: [[0, 0, 'hold'], [0.1, 0, 'out'], [0.6, 1, 'hold'], [1.4, 1, 'in'], [1.6, 0, 'hold'], [T, 0]] }).fill('M231 190C236 197 237 200 237 203A6 6 0 0 1 225 203C225 200 226 197 231 190Z', C.sky);
  // Two halves of a cable that no longer meet.
  s.layer({ move: wave([3, 0], T, { n: 2 }) }).line('M40 246C76 246 82 262 112 254', C.steel, 5).fill(put(box(0, -9, 24, 18, 6), 110, 254, 1, -14), C.navy).line(put('M24-4H33M24 4H33', 110, 254, 1, -14), C.steel, 3.500);
  s.layer({ move: wave([-3, 0], T, { n: 2 }) }).line('M360 246C324 246 318 262 290 254', C.steel, 5).fill(put(box(-26, -10, 26, 20, 7), 292, 254, 1, 14), 'accent').fill(put(box(-26, -5, 5, 10, 2), 292, 254, 1, 14), C.ink);
}]; }

export function searching() { return ['empty', 4.8, (s) => {
  const T = s.t;
  backdrop(s, '#EFEDFF', '#D9D4FF');
  shadow(s, 200, 266, 96);
  const page = (x, y, k, a, q, tint) => {
    const l = s.layer({ pivot: [x, y], turn: wave(1.500, T, { q }), move: bob(2, T, { q }) });
    const p = (d) => put(d, x, y, k, a);
    l.fill(p('M-36-58H22L44-36V50A8 8 0 0 1 36 58H-36A8 8 0 0 1-44 50V-50A8 8 0 0 1-36-58Z'), grad(x - 40, y - 60, x + 40, y + 60, '#FFFFFF', '#EDEAFF')).line(p('M-36-58H22L44-36V50A8 8 0 0 1 36 58H-36A8 8 0 0 1-44 50V-50A8 8 0 0 1-36-58Z'), '#CFC9F3', 1.600).fill(p('M22-58L44-36H28A6 6 0 0 1 22-42Z'), '#C4BDF5')
      .fill(p(box(-30, -42, 34, 30, 6)), tint).fill(p('M-30-20L-20-30L-11-20L-5-25L4-16V-18A6 6 0 0 1-2-12H-24A6 6 0 0 1-30-18Z'), '#FFFFFF', { fade: 0.7 }).fill(p(box(-30, 0, 60, 6, 3)), '#CFCAF0').fill(p(box(-30, 13, 52, 6, 3)), '#DEDAF6').fill(p(box(-30, 26, 58, 6, 3)), '#DEDAF6').fill(p(box(-30, 39, 34, 6, 3)), '#DEDAF6');
  };
  page(128, 160, 1.080, -14, 0, C.mint); page(272, 160, 1.080, 14, 2, C.rose); page(200, 156, 1.500, 0, 1, C.ice);
  // The glass looks around.
  const path = [[0, [0, 0]], [1.2, [-74, 34]], [2.4, [-6, 70]], [3.6, [54, 22]], [T, [0, 0]]];
  const g = s.layer({ name: 'Glass', pivot: [206, 122], move: path, turn: wave(5, T, { n: 1 }) });
  g.line('M240 156L272 188', C.navy, 12).line('M254 170L282 198', C.amber, 20).line('M258 168L282 192', '#FFD584', 5)
    .fill(oval(206, 122, 48), '#CBE8FF', { fade: 0.72 }).line(oval(206, 122, 48), C.ink, 11).line(oval(206, 122, 48), '#5A51A8', 4).line('M176 112A34 34 0 0 1 196 92', '#FFFFFF', 7);
  const eye = [[0, [0, 0]], [1.2, [-7, 4]], [2.4, [0, 6]], [3.6, [7, 2]], [T, [0, 0]]];
  const lid = [[0, 1, 'hold'], [1.900, 1], [2, [1, 0.080]], [2.100, 1, 'hold'], [4.100, 1], [4.200, [1, 0.080]], [4.300, 1, 'hold'], [T, 1]];
  for (const x of [190, 222]) { const e = s.layer({ parent: g, pivot: [x, 122], scale: lid }).fill(oval(x, 122, 11), '#FFFFFF'); s.layer({ parent: e, move: eye, pivot: [x, 122] }).fill(oval(x, 122, 5.500), C.ink); }
  s.layer({ parent: g }).line('M200 144Q206 149 212 144', C.ink, 3.500);
  twinkles(s, [[86, 92, 9, C.amber], [318, 98, 8, C.pink], [94, 236, 7, C.teal]]);
}]; }

export function notification() { return ['message', 3, (s) => {
  const T = s.t;
  backdrop(s, '#FFF7E2', '#FFE5B0');
  shadow(s, 200, 266, 58);
  for (const f of [-1, 1]) for (let n = 0; n < 3; n++) s.layer({ name: 'Ring' }).line(put(`M0 ${-16 - n * 11}A${30 + n * 14} ${30 + n * 14} 0 0 1 0 ${16 + n * 11}`, 200 + f * (92 + n * 13), 134, [f, 1]), C.amber, 6, { fade: [[0, 0, 'hold'], [0.150 + n * 0.12, 0, 'out'], [0.350 + n * 0.12, 1 - n * 0.22, 'io'], [0.950 + n * 0.1, 0, 'hold'], [T, 0]] });
  const swing = [[0, 0], [0.150, 18], [0.400, -16], [0.650, 13], [0.900, -10], [1.150, 7], [1.400, -4], [1.650, 2], [1.900, 0, 'hold'], [T, 0]];
  s.layer({ name: 'Clapper', pivot: [200, 62], turn: swing.map(([t, v, e]) => [t ? t + 0.050 : 0, t === T ? v : v * -0.500, e]).map((k, n, a) => (n === a.length - 1 ? [T, 0] : k)) }).fill(oval(200, 228, 20), C.amberDark).fill(oval(200, 226, 13), '#D97F1E', { fade: 0.4 });
  const b = s.layer({ name: 'Bell', pivot: [200, 62], turn: swing });
  b.fill(oval(200, 62, 13), C.amberDark).fill(oval(200, 62, 6), '#FFF7E2')
    .fill('M200 68C160 68 142 98 142 134C142 172 134 182 122 196C116 204 120 214 130 214H270C280 214 284 204 278 196C266 182 258 172 258 134C258 98 240 68 200 68Z', grad(140, 68, 262, 214, '#FFD468', '#FFAE26')).fill('M258 134C258 98 240 68 200 68C226 78 234 104 234 138C234 176 242 196 250 214H270C280 214 284 204 278 196C266 182 258 172 258 134Z', C.amberDark, { fade: 0.55 })
    .fill('M122 196H278C284 204 280 214 270 214H130C120 214 116 204 122 196Z', C.amberDark).line('M160 122C162 106 170 94 184 88', '#FFFFFF', 8, { fade: 0.75 });
  const badge = s.layer({ name: 'Badge', pivot: [252, 92], scale: [[0, 0, 'hold'], [0.500, 0, 'back'], [0.950, 1, 'hold'], [1.500, 1], [1.650, 1.200], [1.800, 1, 'hold'], [T - 0.300, 1, 'in'], [T - 0.020, 0, 'hold'], [T, 0]] });
  badge.fill(oval(252, 92, 27), '#FFFFFF').fill(oval(252, 92, 22), C.coral);
  s.layer({ parent: badge }).line('M246 86L253 81V103', '#FFFFFF', 5, { fade: [[0, 1, 'hold'], [1.650, 0, 'hold'], [T, 0]] });
  s.layer({ parent: badge }).line('M245 86C246 79 259 79 259 87C259 93 246 98 245 103H260', '#FFFFFF', 5, { fade: [[0, 0, 'hold'], [1.650, 1, 'hold'], [T, 1]] });
  twinkles(s, [[112, 78, 9, C.coral], [300, 214, 9, C.amber], [92, 200, 8, C.white]]);
}]; }

export function cloud_upload() { return ['work', 3.6, (s) => {
  const T = s.t;
  backdrop(s, '#E8F3FF', '#C9DFFF');
  const files = [[132, C.coral, 0], [200, C.teal, T / 3], [268, C.pink, (2 * T) / 3]];
  files.forEach(([x, c, d]) => {
    // Every file takes one third of the loop to fly up.
    const l = s.layer({ name: 'File', pivot: [x, 250], move: [[d, [0, 14], 'io'], [d + T / 3, [(200 - x) * 0.700, -104]]], scale: [...(d ? [[0, 0, 'hold']] : []), [d, 0, 'out'], [d + 0.350, 1, 'hold'], [d + T / 3 - 0.350, 1, 'in'], [d + T / 3, 0.2, 'hold'], ...(d + T / 3 + 0.02 < T ? [[d + T / 3 + 0.010, 0, 'hold'], [T, 0]] : [])], turn: [[d, -10, 'io'], [d + T / 3, 8]] });
    const q = (path) => put(path, x, 226, 1.450);
    l.fill(q('M-14-25H8L19-14V20A5 5 0 0 1 14 25H-14A5 5 0 0 1-19 20V-20A5 5 0 0 1-14-25Z'), '#FFFFFF').fill(q('M8-25L19-14H12A4 4 0 0 1 8-18Z'), '#C9D8F5').fill(q(box(-12, -14, 14, 12, 3)), c).fill(q(box(-12, 4, 24, 4, 2)), '#CBD9F3').fill(q(box(-12, 12, 17, 4, 2)), '#CBD9F3');
  });
  const c = s.layer({ name: 'Cloud', pivot: [200, 130], move: bob(4, T, { n: 1 }), scale: breathe(0.018, T, { n: 3, q: 3 }) });
  c.fill(cloud(254, 104, 1.350), grad(0, 60, 0, 130, '#9CCBFF', '#6DB1FF')).fill(cloud(196, 140, 2.150), grad(0, 74, 0, 172, '#FFFFFF', '#DCE9FF')).line('M124 118C124 106 132 98 144 97', '#FFFFFF', 6);
  const up = s.layer({ parent: c, pivot: [192, 136], move: [[0, [0, 5]], [T / 6, [0, -5]], [T / 3, [0, 5]], [T / 2, [0, -5]], [(2 * T) / 3, [0, 5]], [(5 * T) / 6, [0, -5]], [T, [0, 5]]] });
  up.fill(oval(192, 132, 29), 'accent').line('M192 146V120M181 130L192 119L203 130', '#FFFFFF', 7);
  s.layer().fill(box(124, 262, 152, 16, 8), '#FFFFFF').line(box(124, 262, 152, 16, 8), '#C9DAF7', 1.600).line('M136 270H264', '#DCE4F7', 7);
  s.layer().line('M136 270H264', 'accent', 7, { trim: [[0, 0.02, 'io'], [T * 0.3, 0.340], [T * 0.62, 0.680], [T * 0.92, 1, 'hold'], [T, 1]], fade: [[0, 1, 'hold'], [T * 0.940, 1, 'io'], [T * 0.990, 0, 'hold'], [T, 0]] });
  twinkles(s, [[98, 92, 9, C.white], [316, 176, 9, C.amber], [84, 196, 7, C.sky]]);
}]; }

export function secure_lock() { return ['account', 4.4, (s) => {
  const T = s.t;
  backdrop(s, '#ECEAFF', '#D2CCFF');
  shadow(s, 200, 270, 74);
  const done = 2.250;
  s.layer({ pivot: [200, 146], scale: [[0, 0.7, 'hold'], [done, 0.7, 'out'], [done + 0.700, 1.500, 'hold'], [T, 1.500]], fade: [[0, 0, 'hold'], [done, 0.7, 'out'], [done + 0.700, 0, 'hold'], [T, 0]] }).line('M200 42C226 60 254 66 280 66V140C280 196 244 232 200 252C156 232 120 196 120 140V66C146 66 174 60 200 42Z', C.teal, 5, { pivot: [0, 0] });
  const sh = s.layer({ name: 'Shield', pivot: [200, 150], scale: [[0, 1, 'hold'], [done, 1, 'out'], [done + 0.150, 1.070, 'io'], [done + 0.400, 1, 'hold'], [T, 1]], move: bob(2.500, T) });
  sh.fill('M200 32C228 52 258 58 286 58V138C286 200 248 240 200 262C152 240 114 200 114 138V58C142 58 172 52 200 32Z', '#FFFFFF').fill('M200 44C226 61 252 67 276 68V138C276 192 242 230 200 250Z', 'accentDark').fill('M200 44C174 61 148 67 124 68V138C124 192 158 230 200 250Z', 'accent').line('M138 84V134C138 150 142 164 149 176', '#FFFFFF', 5, { fade: 0.4 });
  s.layer({ name: 'Shackle', parent: sh, pivot: [222, 132], move: [[0, [0, -13], 'hold'], [1.900, [0, -13], 'in'], [2.150, [0, 2], 'out'], [done + 0.05, [0, 0], 'hold'], [T - 0.450, [0, 0], 'io'], [T, [0, -13]]] }).line('M178 142V116A22 22 0 0 1 222 116V142', '#D9D5F7', 11).line('M178 124V116A22 22 0 0 1 184 101', '#FFFFFF', 4);
  s.layer({ parent: sh, name: 'Lock' }).fill(box(162, 130, 76, 62, 14), grad(162, 130, 238, 192, '#FFD468', '#FFAA2B')).fill(box(162, 180, 76, 12, 6), C.amberDark, { fade: 0.5 }).fill('M200 146A9 9 0 0 1 205 162.500L208 176H192L195 162.500A9 9 0 0 1 200 146Z', C.ink);
  // The password goes in.
  s.layer().fill(box(118, 214, 164, 42, 21), C.ink, { fade: 0.12 }).fill(box(118, 210, 164, 42, 21), '#FFFFFF').line(box(118, 210, 164, 42, 21), C.edge, 2);
  for (let n = 0; n < 5; n++) {
    const x = 142 + n * 21, a = 0.300 + n * 0.280;
    s.layer().fill(oval(x, 231, 4), '#D3CEF2');
    s.layer({ pivot: [x, 231], scale: pop(a, T - 0.500, T, 0.2) }).fill(oval(x, 231, 6.500), 'accent');
  }
  s.layer({ pivot: [260, 231], scale: pop(done, T - 0.500, T) }).fill(oval(260, 231, 14), C.teal).line('M254 231L258.500 235.500L266.500 227', '#FFFFFF', 3.800);
  twinkles(s, [[92, 104, 9, C.amber], [312, 92, 10, 'accentSoft'], [320, 190, 7, C.teal]]);
}]; }

export function analytics() { return ['work', 4.4, (s) => {
  const T = s.t;
  backdrop(s, '#EAF4FF', '#D0E0FF');
  shadow(s, 196, 264, 118);
  s.layer().fill(box(84, 64, 222, 164, 16), C.ink, { fade: 0.08, move: [0, 8] }).fill(box(84, 60, 222, 164, 16), '#FFFFFF').line(box(84, 60, 222, 164, 16), C.edge, 2).fill('M100 60H290A16 16 0 0 1 306 76V88H84V76A16 16 0 0 1 100 60Z', C.navy).fill(oval(100, 74, 4), C.coral).fill(oval(113, 74, 4), C.amber).fill(oval(126, 74, 4), C.teal).fill(box(224, 70, 66, 8, 4), '#5F57A8');
  s.layer().line('M104 116H230M104 140H230M104 164H230M104 188H230', '#ECE9FA', 2.500).line('M104 206H232', C.edge, 3);
  const bars = [[110, 38], [132, 58], [154, 46], [176, 74], [198, 88]];
  bars.forEach(([x, h], n) => {
    const a = 0.150 + n * 0.130;
    s.layer({ pivot: [x + 7, 206], scale: [[0, [1, 0], 'hold'], [a, [1, 0], 'back'], [a + 0.650, 1, 'io'], [2.300 + n * 0.060, [1, 0.820 + (n % 3) * 0.12]], [3.100 + n * 0.050, 1, 'io'], [T - 0.450, 1, 'in'], [T - 0.030, [1, 0], 'hold'], [T, [1, 0]]] })
      .fill(`M${x} 206V${206 - h + 6}A6 6 0 0 1 ${x + 6} ${206 - h}H${x + 8}A6 6 0 0 1 ${x + 14} ${206 - h + 6}V206Z`, n === 4 ? 'accent' : 'accentSoft', { fade: n === 4 ? 1 : 0.55 + n * 0.1 });
  });
  const fade = [[0, 0, 'hold'], [0.800, 1, 'hold'], [T - 0.500, 1, 'io'], [T - 0.200, 0, 'hold'], [T, 0]];
  s.layer().line('M112 152C124 146 130 130 142 134S158 146 168 128S188 108 206 98', C.coral, 5, { trim: [[0, 0, 'hold'], [0.800, 0, 'io'], [1.900, 1, 'hold'], [T, 1]], fade });
  s.layer({ pivot: [207, 97], scale: pop(1.850, T - 0.500, T) }).fill(oval(207, 97, 8), C.coral).fill(oval(207, 97, 4), '#FFFFFF');
  // A ring chart.
  const ring = (d, color, a, b) => s.layer().line(d, color, 13, { butt: true, trim: [[0, 0, 'hold'], [a, 0, 'io'], [b, 1, 'hold'], [T, 1]], fade: [[0, 0, 'hold'], [a, 1, 'hold'], [T - 0.500, 1, 'io'], [T - 0.200, 0, 'hold'], [T, 0]] });
  s.layer().line(oval(268, 128, 20), '#EFECFB', 13);
  ring('M268 108A20 20 0 1 1 249 134.200', C.teal, 0.500, 1.300); ring('M249 134.200A20 20 0 0 1 256.200 111.800', C.amber, 1.300, 1.600); ring('M256.200 111.800A20 20 0 0 1 268 108', C.pink, 1.600, 1.800);
  s.layer().fill(box(248, 166, 44, 6, 3), C.edge).fill(box(248, 179, 34, 6, 3), C.edge).fill(box(248, 192, 40, 6, 3), C.edge).fill(oval(240, 169, 3), C.teal).fill(oval(240, 182, 3), C.amber).fill(oval(240, 195, 3), C.pink);
  // Two floating cards.
  s.layer({ pivot: [312, 206], move: bob(5, T) }).fill(box(268, 188, 92, 46, 13), C.ink, { fade: 0.1, move: [0, 6] }).fill(box(268, 186, 92, 46, 13), '#FFFFFF').line(box(268, 186, 92, 46, 13), C.edge, 2).fill(oval(290, 209, 14), C.mint).line('M284 212L289 207L292 210L297 204', C.tealDark, 3.500).fill(box(311, 199, 38, 7, 3.500), C.ink).fill(box(311, 212, 26, 5, 2.500), C.teal);
  s.layer({ pivot: [74, 120], move: bob(5, T, { q: 2 }) }).fill(box(38, 104, 76, 42, 13), C.ink, { fade: 0.1, move: [0, 6] }).fill(box(38, 102, 76, 42, 13), 'accent').fill(oval(58, 123, 11), '#FFFFFF', { fade: 0.25 }).fill(oval(58, 119, 4), '#FFFFFF').fill('M50 130C51 124 65 124 66 130Z', '#FFFFFF').fill(box(76, 114, 27, 6, 3), '#FFFFFF').fill(box(76, 126, 18, 5, 2.500), '#C9C1FF');
}]; }

export function rating() { return ['result', 4.4, (s) => {
  const T = s.t;
  backdrop(s, '#F1EFFF', '#DAD5FF');
  shadow(s, 200, 264, 100);
  const side = (f, q) => {
    const x = 200 + f * 82, l = s.layer({ pivot: [x, 220], turn: wave(1.500, T, { q }) });
    const p = (d) => put(d, x, 156, 0.900, f * 12);
    l.fill(p(box(-44, -66, 88, 132, 14)), f < 0 ? '#B9B0F7' : '#A69BF2').fill(p(oval(0, -30, 19)), '#FFFFFF', { fade: 0.5 }).fill(p(oval(0, -35, 7)), '#8E82E6').fill(p('M-12-18C-10-29 10-29 12-18A19 19 0 0 1-12-18Z'), '#8E82E6').fill(p(box(-28, 6, 56, 7, 3.500)), '#FFFFFF', { fade: 0.5 }).fill(p(box(-20, 20, 40, 6, 3)), '#FFFFFF', { fade: 0.35 });
  };
  side(-1, 0); side(1, 2);
  const c = s.layer({ name: 'Card', pivot: [200, 160], move: bob(3, T) });
  c.fill(box(136, 56, 128, 196, 20), C.ink, { fade: 0.12, move: [0, 8] }).fill(box(136, 52, 128, 196, 20), grad(0, 52, 0, 248, '#4A4390', C.ink)).fill(oval(200, 104, 32), 'accentSoft').fill('M174.500 123C178 108 222 108 225.500 123A32 32 0 0 1 174.500 123Z', C.coral).fill(box(193, 104, 14, 14, 6), C.skinDark).fill(oval(200, 96, 14), C.skin)
    .fill('M185 98C182 80 194 76 204 79C216 80 218 90 214 100C212 94 208 91 204 90C198 92 192 92 188 91C187 94 187 97 185 98Z', '#1D1842').line('M195.500 102Q200 106 204.500 102', '#1D1842', 2.200).fill(oval(194.500, 97, 1.700), '#1D1842').fill(oval(205.500, 97, 1.700), '#1D1842').fill(box(170, 146, 60, 8, 4), '#FFFFFF').fill(box(180, 160, 40, 5, 2.500), '#8D84D8');
  for (let n = 0; n < 5; n++) {
    const x = 156 + n * 22, y = 186, a = 0.350 + n * 0.300;
    s.layer({ parent: c }).fill(star(x, y, 9.500, 0.500), '#5F57A8');
    s.layer({ parent: c, pivot: [x, y], scale: [[0, 0, 'hold'], [a, 0, 'back'], [a + 0.400, 1.150, 'io'], [a + 0.600, 1, 'hold'], [T - 0.550, 1, 'in'], [T - 0.300, 0, 'hold'], [T, 0]], turn: [[0, -80, 'hold'], [a, -80, 'out'], [a + 0.500, 0, 'hold'], [T, 0]] }).line(star(x, y, 8.500, 0.500), C.amber, 3).fill(star(x, y, 9, 0.500), C.amber);
    s.layer({ parent: c, pivot: [x, y], scale: [[0, 0.500, 'hold'], [a + 0.1, 0.500, 'out'], [a + 0.600, 1.700, 'hold'], [T, 1.700]], fade: [[0, 0, 'hold'], [a + 0.1, 0.9, 'out'], [a + 0.600, 0, 'hold'], [T, 0]] }).line(oval(x, y, 10), C.butter, 2);
  }
  const b = s.layer({ parent: c, pivot: [200, 220], scale: [[0, 1, 'hold'], [2.100, 1], [2.250, 0.920], [2.450, 1, 'hold'], [T, 1]] });
  b.fill(box(158, 206, 84, 26, 13), 'accent').line('M178 219H222', '#FFFFFF', 5);
  s.layer({ pivot: [222, 226], move: [[0, [70, 44], 'hold'], [1.400, [70, 44], 'io'], [2.080, [0, 0]], [2.250, [-2, -3]], [2.500, [0, 0]], [3.300, [70, 44], 'hold'], [T, [70, 44]]], fade: [[0, 0, 'hold'], [1.400, 0, 'io'], [1.650, 1, 'hold'], [3, 1, 'io'], [3.300, 0, 'hold'], [T, 0]] }).fill('M214 224A7.500 7.500 0 0 1 229 224V240L244 243C251 245 254 250 253 257L249 282H219L203 254C199 247 206 240 212 246L214 248Z', C.skin).fill('M229 240L244 243C251 245 254 250 253 257L249 282H240C246 262 244 250 229 246Z', C.skinDark, { fade: 0.5 }).fill(box(217.500, 218.500, 8, 10, 4), '#FFE3CF').fill(box(214, 276, 40, 20, 5), C.teal);
  confetti(s, 200, 186, 2.250, { count: 16, spread: 150, seconds: 1.400 });
}]; }

export function movie_night() { return ['movie', 3.6, (s) => {
  const T = s.t;
  backdrop(s, '#4C43A8', '#28226A');
  s.clip(oval(200, 148, 124), (c) => {
    c.layer({ fade: wave(0.1, T, { n: 3 }).map(([t, v, e]) => [t, 0.300 + v, e]) }).fill('M96 60L330 120V250L96 84Z', grad(96, 70, 300, 180, '#FFF3C9', '#7469DB'));
    const st = c.layer(); for (const [x, y, r] of [[120, 70, 2], [170, 46, 1.600], [232, 52, 2], [286, 78, 1.800], [306, 140, 1.600], [96, 150, 1.600]]) st.fill(oval(x, y, r), '#CFC9FF');
    c.layer().fill(box(70, 236, 260, 60), '#1D1850');
  });
  s.layer().fill(oval(200, 262, 128, 8), C.ink, { fade: 0.2 });
  // Film reel.
  const r = s.layer({ name: 'Reel', pivot: [128, 126], turn: [[0, 0, 'lin'], [T, 360]] });
  r.fill(oval(128, 126, 46), '#A99FFF').fill(oval(128, 126, 40), '#8577EE'); for (let n = 0; n < 5; n++) r.fill(put(oval(0, -23, 11), 128, 126, 1, n * 72), '#352E7D'); r.fill(oval(128, 126, 7), '#FFFFFF');
  // Popcorn: kernels jump, then the bucket.
  const b = [258, 186];
  [[-34, 0], [-18, 0.18], [0, 0.42], [16, 0.62], [32, 0.3], [-26, 0.72], [8, 0.86], [24, 0.05]].forEach(([dx, p], n) => {
    const a = p * (T - 1.100), h = 62 + ((n * 37) % 40), x = b[0] + dx, out = dx * 1.250;
    kernel(s.layer({ name: 'Kernel', pivot: [x, 150], move: [...(a ? [[0, [0, 0], 'hold']] : []), [a, [0, 0], 'out'], [a + 0.500, [out * 0.500, -h], 'in'], [a + 1.050, [out, 14], 'hold'], [T, [out, 14]]], turn: [[a, 0, 'lin'], [a + 1.050, n % 2 ? 260 : -260]], fade: [...(a ? [[0, 0, 'hold']] : []), [a, 1, 'hold'], [a + 0.900, 1, 'lin'], [a + 1.050, 0, 'hold'], [T, 0]] }), x, 150, 0.900, n);
  });
  const heap = s.layer({ name: 'Heap', pivot: [258, 160], move: bob(1.500, T, { n: 6 }) });
  [[222, 158], [240, 146], [258, 140], [276, 146], [294, 158], [232, 162], [250, 154], [268, 154], [286, 163]].forEach(([x, y], n) => kernel(heap, x, y, 1.150, n));
  s.layer({ name: 'Bucket', pivot: [258, 262], turn: wave(0.800, T, { n: 6 }) }).fill('M206 164H310L298 254C297 260 293 263 287 263H229C223 263 219 260 218 254Z', '#FFFFFF')
    .fill('M206 164H221L230 263H229C223 263 219 260 218 254ZM236 164H251L253 263H242ZM266 164H281L275 263H264ZM296 164H310L298 254C297 260 293 263 287 263H286Z', C.coral).fill('M202 160H314A5 5 0 0 1 314 172H202A5 5 0 0 1 202 160Z', '#FFE1D6').fill(oval(258, 216, 21), '#FFFFFF').fill(star(258, 217, 14), C.amber);
  // Clapperboard.
  s.layer({ name: 'Board' }).fill(box(92, 196, 118, 68, 9), grad(0, 196, 0, 264, '#4A4390', C.ink)).fill(box(92, 196, 118, 16, 4), '#FFFFFF').fill('M104 196H118L110 212H96ZM132 196H146L138 212H124ZM160 196H174L166 212H152ZM188 196H202L194 212H180Z', C.ink).fill(box(104, 224, 40, 6, 3), '#8D84D8').fill(box(104, 238, 56, 6, 3), '#6A62B5').fill('M176 226L196 238L176 250Z', C.amber);
  const clap = [[0, 0], [0.500, -26], [0.750, -28, 'in'], [0.880, 0, 'out'], [0.980, -5, 'in'], [1.080, 0, 'hold'], [2.200, 0], [2.600, -26], [2.850, -28, 'in'], [2.980, 0, 'out'], [3.080, -5, 'in'], [3.180, 0, 'hold'], [T, 0]];
  s.layer({ name: 'Stick', pivot: [96, 194], turn: clap }).fill(box(90, 176, 120, 18, 5), '#FFFFFF').fill('M108 176H122L130 194H116ZM136 176H150L158 194H144ZM164 176H178L186 194H172ZM192 176H205A5 5 0 0 1 210 181V194H200Z', C.ink).fill(oval(97, 190, 4), C.amber);
  for (const t of [0.880, 2.980]) s.layer().line('M218 178L232 170M218 190H234M210 166L218 154', C.amber, 4.500, { trim: { s: [[t, 0, 'out'], [t + 0.300, 1]], e: [[t, 0.200, 'out'], [t + 0.200, 1]] }, fade: [[0, 0, 'hold'], [t, 1, 'hold'], [t + 0.300, 0, 'hold'], [T, 0]] });
}]; }

function kernel(l, x, y, k, n) {
  const c = n % 3 === 0 ? '#FFE9B0' : '#FFF6DC';
  l.fill(put('M-11 2C-15-5-8-12-2-9C1-15 11-13 11-6C17-3 14 7 7 6C4 12-6 12-7 6C-9 6-10 5-11 2Z', x, y, k), c).fill(put('M-3 1C-4-3 2-5 4-2C5 2 0 5-3 1Z', x, y, k), '#FFC95E').line(put('M-7-1C-8-4-5-6-3-5', x, y, k), '#FFFFFF', 2 * k);
}
