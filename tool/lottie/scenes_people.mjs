// Scenes with people, drawn from the waist up.
import { box, grad, heart, oval, put, tint, twinkle, wave } from './kit.mjs';
import { C, backdrop, bob, puff, shadow, twinkles } from './parts.mjs';

// Lets a figure rise out of the round backdrop while its base follows the edge.
const STAGE = 'M-20-20H420V148H324A124 124 0 0 1 76 148H-20Z';
const HAIR = '#2A2050', HAIR_LIT = '#463886';

const blink = (T, times) => [[0, 1], ...times.flatMap((t) => [[t, 1], [t + 0.08, [1, 0.08]], [t + 0.16, 1]]), [T, 1]];

/** A face looking at the viewer. Returns the head layer, to hang hair on. */
function face(s, x, y, k, o = {}) {
  const T = s.t, skin = o.skin ?? C.skin, dark = o.dark ?? C.skinDark;
  const head = s.layer({ name: 'Head', pivot: [x, y + 26 * k], ...o.layer });
  const q = (d) => put(d, x, y, k);
  o.back?.(head, q);
  head.fill(q(oval(-23, 0, 5, 6.500)), dark).fill(q(oval(23, 0, 5, 6.500)), dark)
    .fill(q('M-23-10C-23-34 23-34 23-10C23 12 13 27 0 27S-23 12-23-10Z'), skin)
    .fill(q(oval(-14, 9, 5, 3.200)), C.pink, { fade: 0.4 }).fill(q(oval(14, 9, 5, 3.200)), C.pink, { fade: 0.4 })
    .line(q('M0-1C-1 3-2 5-2.500 6.500C-1.500 7.800 0.500 7.800 1.500 7.200'), dark, 1.900 * k)
    .line(q(o.brows ?? 'M-14.500-11.500Q-10-14.500-5.500-12M14.500-11.500Q10-14.500 5.500-12'), HAIR, 2.200 * k);
  if (o.calm) head.line(q('M-14-2Q-9.500 2-5-2M14-2Q9.500 2 5-2'), HAIR, 2.400 * k);
  else s.layer({ name: 'Eyes', parent: head, pivot: [x, y - 3 * k], scale: blink(T, o.blinks ?? [T * 0.3, T * 0.74]) }).fill(q(oval(-9.500, -3, 2.900, 3.600)), HAIR).fill(q(oval(9.500, -3, 2.900, 3.600)), HAIR).fill(q(oval(-8.600, -4.400, 1)), '#FFFFFF').fill(q(oval(10.400, -4.400, 1)), '#FFFFFF');
  const front = s.layer({ name: 'Front', parent: head });
  if (o.grin) front.fill(q('M-8 12.500H8C8 21-8 21-8 12.500Z'), '#8C2F3F').fill(q('M-6.800 12.500H6.800C6.500 15.200-6.500 15.200-6.800 12.500Z'), '#FFFFFF');
  else front.line(q('M-6 14Q0 19 6 14'), '#A9483F', 2.300 * k);
  o.front?.(front, q);
  return head;
}

function hand(l, x, y, k, a, skin = C.skin) {
  const q = (d) => put(d, x, y, k, a);
  l.line(q('M-7-8L-11-22M-2.300-10L-3.800-27M2.600-10L3.600-26.500M7-8L10.600-21'), skin, 5.400 * k).line(q('M-8 2L-17-7'), skin, 5.800 * k).fill(q('M-10-9C-10-13 10-13 10-9C11 1 8 9 5 12H-5C-8 9-11 1-10-9Z'), skin)
    .line(q('M-5-1Q1-4 6 0'), C.skinDark, 1.400 * k, { fade: 0.7 });
}

export function hello_wave() { return ['account', 3.6, (s) => {
  const T = s.t;
  backdrop(s, '#E5F1FF', '#C7DEFF');
  puff(s, 104, 72, 0.6, { move: wave([8, 0], T) });
  s.clip(STAGE, (c) => {
    c.layer().fill('M70 236C110 210 150 226 200 226S292 208 332 236V300H70Z', '#A6C8FA', { fade: 0.7 });
    const body = c.layer({ name: 'Body', pivot: [200, 290], scale: wave([0.006, 0.012], T, { n: 2 }).map(([t, v, e]) => [t, v.map((n) => n + 1), e]) });
    // Shirt, open jacket and neck.
    body.fill('M132 300C130 226 142 186 178 176H222C258 186 270 226 268 300Z', '#FFFFFF').fill('M184 140H216V172C216 186 184 186 184 172Z', C.skinDark).fill('M182 168C184 192 216 192 218 168L226 174C222 206 178 206 174 174Z', '#E8E6FA')
      .fill('M178 174C140 182 128 226 126 300H182C186 260 184 214 174 178Z', tint('accentDeep', 184, 0, 126, 0)).fill('M222 174C260 182 272 226 274 300H218C214 260 216 214 226 178Z', tint('accentDeep', 218, 0, 274, 0))
      .fill('M178 173L168 180C166 200 172 214 180 222C182 204 180 188 178 173Z', 'accentSoft').fill('M222 173L232 180C234 200 228 214 220 222C218 204 220 188 222 173Z', 'accentSoft').fill(box(236, 236, 24, 5, 2.500), 'accentSoft');
    // The arm that holds a tablet.
    const arm = c.layer({ name: 'Arm', parent: body });
    arm.fill(put(box(-30, -38, 60, 76, 9), 178, 244, 1, -10), C.ink).fill(put(box(-24, -32, 48, 64, 5), 178, 244, 1, -10), '#CFE6FF').fill(put(box(-17, -24, 34, 22, 4), 178, 244, 1, -10), C.amber).fill(put(box(-17, 5, 34, 4, 2), 178, 244, 1, -10), '#8FB4E8').fill(put(box(-17, 14, 24, 4, 2), 178, 244, 1, -10), '#8FB4E8')
      .line('M146 200C134 226 134 252 146 264S178 274 190 268', 'accentDark', 25).line('M194 268L200 264', C.skin, 13).line('M204 258L190 250M207 264L192 260', C.skin, 6.500);
    face(c, 200, 122, 1.280, {
      grin: true,
      layer: { move: bob(1.500, T, { n: 2 }), turn: [[0, 0], [0.500, 5], [1.300, 3], [2.100, 5], [2.900, 0, 'hold'], [T, 0]] },
      back: (l, q) => l.fill(q('M-26 2C-30-34-14-42 2-41C22-42 31-28 26 2Z'), HAIR),
      front: (l, q) => l.fill(q('M-25-6C-28-22-20-32-8-33C-12-40-2-46 8-43C22-42 30-28 25-6C23-14 21-19 17-22C6-17-8-18-15-22C-20-18-23-13-25-6Z'), HAIR).line(q('M-8-34C0-38 10-37 16-31'), HAIR_LIT, 3.500),
    });
    // The waving arm: the elbow stays, the forearm swings.
    const swing = [[0, 22], [0.450, -14], [0.850, 14], [1.250, -14], [1.650, 14], [2.050, -14], [2.500, 12], [3, 8], [T, 22]];
    const fore = c.layer({ name: 'Forearm', parent: body, pivot: [290, 224], turn: swing });
    hand(fore, 298, 128, 1.220, 6);
    fore.line('M290 224L297 158', 'accent', 25).line('M297.500 150L298 140', C.skin, 14).line('M286 158L308 160', 'accentSoft', 7);
    c.layer({ name: 'Upper arm', parent: body }).line('M252 198C264 214 276 224 290 224', 'accentDark', 27);
  });
  s.layer({ pivot: [124, 116], scale: [[0, 0, 'hold'], [0.350, 0, 'back'], [0.800, 1, 'hold'], [T - 0.500, 1, 'in'], [T - 0.200, 0, 'hold'], [T, 0]], move: bob(2, T, { n: 2 }) }).fill('M74 84H122A17 17 0 0 1 122 118H118L126 130L104 118H74A17 17 0 0 1 74 84Z', '#FFFFFF').line('M74 84H122A17 17 0 0 1 122 118H118L126 130L104 118H74A17 17 0 0 1 74 84Z', '#D4E2FA', 1.500).fill(heart(82, 102, 7.500), C.pink).fill(heart(99, 102, 7.500), C.coral).fill(heart(116, 102, 7.500), C.amber);
  twinkles(s, [[318, 92, 9, C.amber], [92, 178, 8, '#FFFFFF'], [246, 48, 8, 'accentSoft']]);
}]; }

function jasmine(l, x, y, k) {
  for (let n = 0; n < 5; n++) l.fill(put('M0 0C-6-4-6-12 0-15C6-12 6-4 0 0Z', x, y, k, n * 72), '#FFFFFF');
  l.fill(oval(x, y, 3.400 * k), C.amber);
}

export function sampeah() { return ['khmer', 4.4, (s) => {
  const T = s.t;
  backdrop(s, '#FFF3DE', '#FFD9B8');
  // A gold halo of Khmer flame leaves turns slowly behind her.
  const halo = s.layer({ name: 'Halo', pivot: [200, 118], turn: [[0, 0, 'lin'], [T, 22.500]], fade: 0.75 });
  for (let n = 0; n < 16; n++) halo.fill(put('M0-74C-10-84-12-94-4-102C-5-98-2-96 0-108C2-96 5-98 4-102C12-94 10-84 0-74Z', 200, 118, 0.960, n * 22.500), n % 2 ? '#FFC96B' : '#F7AE4A');
  halo.line(oval(200, 118, 70), '#F7B955', 3).line(oval(200, 118, 62), '#FFD48A', 2.500, { dash: [2, 8] });
  const bow = (v) => [[0, v(0)], [0.700, v(0)], [1.400, v(1)], [2.300, v(1)], [3.100, v(0), 'hold'], [T, v(0)]];
  s.clip(STAGE, (c) => {
    const body = c.layer({ name: 'Body', pivot: [200, 290], scale: bow((n) => [1, 1 - 0.022 * n]) });
    body.fill('M130 300C126 226 140 190 180 180H220C260 190 274 226 270 300Z', grad(130, 0, 270, 0, '#FFF8E8', '#F6E3C2')).fill('M185 146H215V178C212 196 188 196 185 178Z', C.skinDark).fill('M178 180C184 204 216 204 222 180L214 176C210 190 190 190 186 176Z', C.skin)
      // Sash over one shoulder.
      .fill('M146 196C156 186 168 182 178 180C196 220 236 256 272 272V300H232C190 276 158 236 146 196Z', grad(150, 180, 260, 300, '#F0589B', '#C93B86')).line('M150 194C166 238 200 274 238 298M172 184C192 224 234 262 270 278', '#FFD070', 3.500)
      .line('M182 184C188 200 212 200 218 184', '#FFC14A', 4.500).fill(oval(200, 200, 5), '#FFC14A').fill(oval(200, 200, 2.200), C.coral);
    face(c, 200, 125, 1.220, {
      calm: true, brows: 'M-14.500-10Q-10-13-5.500-10.500M14.500-10Q10-13 5.500-10.500',
      layer: { move: bow((n) => [0, 11 * n]), scale: bow((n) => [1, 1 - 0.035 * n]) },
      back: (l, q) => { l.fill(q(oval(0, -44, 17, 14)), HAIR).line(q('M-10-48C-6-54 4-55 9-50'), HAIR_LIT, 3).fill(q('M-27 6C-31-36-14-40 0-40S31-36 27 6C24 12 22 4 23-6H-23C-22 4-24 12-27 6Z'), HAIR); },
      front: (l, q) => {
        l.fill(q('M-25 0C-27-30-14-38 0-38S27-30 25 0C24-14 14-24 0-28C-14-24-24-14-25 0Z'), HAIR).line(q('M-14-31C-8-35-3-36 3-35'), HAIR_LIT, 3)
          .line(q('M-17-34C-8-40 8-40 17-34'), '#FFC14A', 5).fill(q('M0-47L5-38H-5Z'), '#FFC14A').fill(q(oval(0, -39, 2.600)), C.coral)
          .fill(q(oval(-23.500, 10, 2.800, 4.500)), '#FFC14A').fill(q(oval(23.500, 10, 2.800, 4.500)), '#FFC14A');
        jasmine(l, 200 + 23 * 1.220, 125 - 27 * 1.220, 0.860); jasmine(l, 200 + 31 * 1.220, 125 - 17 * 1.220, 0.620);
      },
    });
    const arms = c.layer({ name: 'Arms', parent: body, pivot: [200, 230], move: bow((n) => [0, -5 * n]) });
    arms.line('M150 206C132 226 130 248 142 254S174 246 188 228', '#F9E9CC', 25).line('M250 206C268 226 270 248 258 254S226 246 212 228', '#EFD9B2', 25)
      .line('M178 240L190 226M222 240L210 226', C.skin, 14).line('M170 234L182 250M230 234L218 250', '#FFC14A', 5.500)
      .fill('M200 164C192 174 187 196 186 218C186 232 194 238 200 238S214 232 214 218C213 196 208 174 200 164Z', C.skin).fill('M200 164C208 174 213 196 214 218C214 232 206 238 200 238Z', C.skinDark, { fade: 0.550 }).line('M200 170V232', '#C98058', 1.800).line('M193 188C191 198 190 206 190 214M207 188C209 198 210 206 210 214', '#C98058', 1.500, { fade: 0.6 });
  });
  // Petals drift down.
  [[92, 0, 26], [306, 0.300, -22], [132, 0.550, 18], [272, 0.720, -26]].forEach(([x, d, dx], n) => {
    const a = d * T * 0.450, b = a + T * 0.530;
    s.layer({ name: 'Petal', pivot: [x, 60], move: [...(a ? [[0, [0, -10], 'hold']] : []), [a, [0, -10], 'io'], [(a + b) / 2, [dx, 72], 'io'], [b, [0, 176]]], turn: [[a, 0, 'lin'], [b, n % 2 ? 260 : -260]], fade: [[0, 0, 'hold'], [a + 0.010, 0, 'io'], [a + 0.300, 1, 'hold'], [b - 0.350, 1, 'io'], [b, 0]] }).fill(put('M0 9C-8 4-8-6 0-11C8-6 8 4 0 9Z', x, 60, 0.900), n % 2 ? '#FF9CC6' : '#FFFFFF').line(put('M0 6V-6', x, 60, 0.900), n % 2 ? '#FFD3E5' : '#FFD9B8', 1.500);
  });
}]; }

export function working_laptop() { return ['work', 4.8, (s) => {
  const T = s.t;
  backdrop(s, '#EFEDFF', '#D5D0FF');
  s.clip(oval(200, 148, 124), (c) => {
    c.layer().fill(box(228, 44, 70, 84, 8), '#FFFFFF').fill(box(234, 50, 58, 72, 4), grad(0, 50, 0, 122, '#BFE0FF', '#E9F4FF')).line('M263 50V122M234 84H292', '#FFFFFF', 4).fill(box(222, 126, 82, 8, 4), '#C4BCF6');
    puff(c, 262, 74, 0.360, { move: wave([10, 0], T) });
    c.layer().line('M100 112H164', '#B5ABF2', 6).fill(box(108, 82, 10, 28, 2), C.coral).fill(box(120, 76, 9, 34, 2), C.teal).fill(box(131, 86, 11, 24, 2), C.amber).fill(put(box(-5, -14, 10, 28, 2), 150, 96, 1, 14), C.sky);
  });
  shadow(s, 200, 268, 130);
  s.layer().line('M96 246V266M304 246V266', C.navy, 9);
  // A plant sways on the desk.
  const pl = s.layer({ name: 'Plant', pivot: [96, 212], turn: wave(2.500, T) });
  for (const [a, k, col] of [[-48, 0.9, C.leafDark], [44, 0.95, C.leafDark], [-22, 1.150, C.leaf], [20, 1.200, C.leaf], [0, 1.300, '#5AD497']]) pl.fill(put('M0 0C-11-10-12-30 0-44C12-30 11-10 0 0Z', 96, 214, k, a), col);
  s.layer().fill('M80 208H112L108 238H84Z', C.coral).fill('M78 204H114V213H78Z', '#FF9A7D');
  const body = s.layer({ name: 'Body', pivot: [200, 240], scale: wave([0.004, 0.010], T, { n: 2 }).map(([t, v, e]) => [t, v.map((n) => n + 1), e]) });
  body.fill('M136 240C136 186 148 160 180 150H220C252 160 264 186 264 240Z', grad(136, 0, 264, 0, '#2FD3B6', '#14A88D')).fill('M185 118H215V146C215 160 185 160 185 146Z', C.skinDark).fill('M178 148C184 170 216 170 222 148L228 152C224 184 176 184 172 152Z', C.tealDark).line('M190 170V190M210 170V186', '#FFFFFF', 3);
  face(s, 200, 97, 1.180, {
    layer: { parent: body, turn: [[0, 0], [1, -3], [2, 2.500], [3.200, 2.500], [4, -1], [T, 0]], move: wave([0, 1.500], T, { n: 4 }) },
    brows: 'M-14.500-12Q-10-14.500-5.500-12.500M14.500-12Q10-14.500 5.500-12.500',
    back: (l, q) => l.fill(q('M-29 24C-36-10-30-42 0-42S36-10 29 24C24 34 14 30 12 22H-12C-14 30-24 34-29 24Z'), HAIR),
    front: (l, q) => l.fill(q('M-25 2C-28-28-14-38 2-38S28-26 25 2C23-10 18-17 11-21C6-14-10-12-19-14C-22-10-24-5-25 2Z'), HAIR).line(q('M-6-33C2-36 11-33 16-27'), HAIR_LIT, 3.200)
      .line(q(oval(-9.500, -2, 7.500)), '#5F55B5', 1.900).line(q(oval(9.500, -2, 7.500)), '#5F55B5', 1.900).line(q('M-2-3Q0-4.500 2-3'), '#5F55B5', 1.900)
      .line(q('M-29-4C-31-34-16-46 0-46S31-34 29-4'), C.coral, 5).fill(q(box(-34, -9, 10, 21, 5)), C.coral).fill(q(box(24, -9, 10, 21, 5)), C.coral),
  });
  // Typing: the arms bob in turn.
  const tap = (q) => wave([0, 1.800], T, { n: 10, q });
  s.layer({ parent: body, move: tap(0) }).line('M150 188C134 206 132 224 150 230H172', '#1FBFA2', 23).line('M172 231H182', C.skin, 13);
  s.layer({ parent: body, move: tap(2) }).line('M250 188C266 206 268 224 250 230H228', '#12A58A', 23).line('M228 231H218', C.skin, 13);
  s.layer({ name: 'Laptop' }).fill(box(142, 166, 116, 74, 9), grad(142, 166, 258, 240, '#F4F2FF', '#BDB5EE')).line(box(142, 166, 116, 74, 9), '#A79EE2', 1.500).fill(twinkle(200, 203, 13), 'accent').fill(box(128, 236, 144, 8, 4), '#A79EE2');
  s.layer({ name: 'Desk' }).fill(box(62, 242, 276, 12, 6), C.navy).fill(box(62, 242, 276, 5, 2.500), '#5F57A8');
  // Coffee with steam.
  s.layer().line('M312 220A8 8 0 0 1 312 234', C.amber, 5).fill('M284 212H314V232A10 10 0 0 1 304 242H294A10 10 0 0 1 284 232Z', C.amber).fill('M284 212H291V240A10 10 0 0 1 284 232Z', '#FFD98C');
  for (const [x, d] of [[293, 0], [305, 0.300]]) for (const k of [0, 1]) {
    const a = (k * T) / 2 + d, b = a + T / 2 - 0.350;
    s.layer({ move: [...(a ? [[0, [0, 6], 'hold']] : []), [a, [0, 6], 'lin'], [b, [0, -10]]], fade: [...(a ? [[0, 0, 'hold']] : []), [a, 0, 'io'], [(a + b) / 2, 0.850, 'io'], [b, 0]] }).line(`M${x} 204C${x - 6} 197 ${x + 6} 192 ${x} 184`, '#B9B0F0', 3.500);
  }
  // Ideas float up on both sides.
  const code = s.layer({ name: 'Code', pivot: [70, 128], move: bob(5, T) });
  code.fill(box(28, 134, 84, 56, 11), C.ink).fill(oval(39, 144, 2.500), C.coral).fill(oval(47, 144, 2.500), C.amber).fill(oval(55, 144, 2.500), C.teal);
  [[38, 156, 22, C.pink], [44, 165, 40, C.teal], [44, 174, 28, C.amber]].forEach(([x, y, w, c], n) => { const a = 0.300 + n * 0.700; s.layer({ parent: code }).line(`M${x} ${y}H${x + w}`, c, 4.200, { trim: [[0, 0, 'hold'], [a, 0, 'lin'], [a + 0.600, 1, 'hold'], [T, 1]], fade: [[0, 0, 'hold'], [a, 1, 'hold'], [T - 0.500, 1, 'io'], [T - 0.200, 0, 'hold'], [T, 0]] }); });
  const note = s.layer({ name: 'Done', pivot: [322, 156], move: bob(5, T, { q: 2 }), scale: [[0, 0, 'hold'], [2.300, 0, 'back'], [2.800, 1, 'hold'], [T - 0.450, 1, 'in'], [T - 0.200, 0, 'hold'], [T, 0]] });
  note.fill(oval(322, 156, 24), '#FFFFFF').line(oval(322, 156, 24), C.edge, 1.500).fill(oval(322, 156, 18), C.teal).line('M313 156L319.500 162.500L331 150', '#FFFFFF', 5);
}]; }
