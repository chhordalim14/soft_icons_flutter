// Colors and small parts shared by the scenes.
import { box, cloud, grad, oval, put, twinkle, wave } from './kit.mjs';

export const C = {
  ink: '#2B2559', navy: '#3A3478', haze: '#B9B4E6', mist: '#ECEAFF', white: '#FFFFFF', paper: '#F7F6FF', edge: '#D9D5F7',
  coral: '#FF7A59', coralDark: '#E85B3A', amber: '#FFB938', amberDark: '#F0982A', butter: '#FFE2A3',
  teal: '#22C7A9', tealDark: '#12A58A', mint: '#C9F4EA', sky: '#4FA8FF', skyDark: '#2F86E0', ice: '#D3EAFF',
  pink: '#FF7FB0', pinkDark: '#E85C93', rose: '#FFDCE9', leaf: '#3FBF7F', leafDark: '#2A9763',
  skin: '#F2B48C', skinDark: '#DE9569', wood: '#A8694A', steel: '#8D88B8',
};

/** The soft round backdrop most scenes sit on. */
export function backdrop(s, top = '#F1EFFF', bottom = '#DEDAFF', { x = 200, y = 148, r = 124 } = {}) {
  s.layer({ name: 'Backdrop' }).fill(oval(x, y, r), grad(x, y - r, x, y + r, top, bottom));
}

export function shadow(s, x, y, rx, o = {}) {
  return s.layer({ name: 'Shadow', pivot: [x, y], ...o }).fill(oval(x, y, rx, Math.max(4, rx * 0.075)), C.ink, { fade: 0.13 });
}

/** A cloud with a lit top. */
export function puff(s, x, y, size, o = {}, tint = '#FFFFFF', shade = '#E3E0FB') {
  const l = s.layer({ name: 'Cloud', pivot: [x, y], ...o });
  l.fill(cloud(x, y, size), grad(x, y - 30 * size, x, y + 16 * size, tint, shade));
  return l;
}

/** Twinkles that grow and shrink in turn. Each is [x, y, size, color]. */
export function twinkles(s, list, o = {}) {
  list.forEach(([x, y, r, color], n) => {
    const t = s.t, a = ((n * 0.37) % 0.6) * t, d = t * 0.36;
    s.layer({ name: 'Twinkle', pivot: [x, y], ...o, scale: [...(a > 0 ? [[0, 0, 'hold']] : []), [a, 0, 'out'], [a + d / 2, 1, 'in'], [a + d, 0]], turn: [[a, 0, 'lin'], [a + d, 50]] })
      .fill(twinkle(x, y, r), color);
  });
}

/** Little shapes thrown out from a point at [start], falling as they fade. */
export function confetti(s, x, y, start, { count = 18, spread = 130, drop = 46, seconds = 1.5, colors = [C.coral, C.amber, C.teal, C.sky, C.pink, 'accent'], from = -180, to = 0 } = {}) {
  for (let n = 0; n < count; n++) {
    const jig = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
    const a = ((from + ((n + 0.5) / count) * (to - from)) * Math.PI) / 180;
    const far = spread * (0.55 + 0.45 * jig);
    const dx = Math.cos(a) * far, dy = Math.sin(a) * far;
    const end = start + seconds * (0.8 + 0.2 * jig);
    const l = s.layer({
      name: 'Confetti', pivot: [x, y],
      move: [[start, [0, 0], 'out'], [start + seconds * 0.42, [dx, dy], 'in'], [end, [dx * 1.12, dy + drop]]],
      turn: [[start, 0, 'lin'], [end, (n % 2 ? 1 : -1) * (200 + 260 * jig)]],
      scale: [...(start > 0 ? [[0, 0, 'hold']] : []), [start, 0, 'out'], [start + 0.18, 1, 'lin'], [end - 0.35, 1, 'in'], [end, 0]],
    });
    const c = colors[n % colors.length];
    if (n % 3 === 0) l.fill(oval(x, y, 3.6), c);
    else if (n % 3 === 1) l.fill(box(x - 3, y - 5, 6, 10, 1.6), c);
    else l.line(put('M-6 3Q-3-5 0 0T6-3', x, y), c, 3);
  }
}

export const bob = (amp, t, o) => wave([0, amp], t, o);
