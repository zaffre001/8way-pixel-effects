import { THREE, Bits, rgb, layer, clamp, easeOut, rng } from '8way-pixel-effects';
// Firework: a spark climbs from the ground, bursts into a ball of stars, and the stars droop under gravity trailing short tails before going out.
export const info = { title: 'Firework', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.75, 0], time: i => .02 + i * .054 };
const UP = .3, TOP = 2.45;
export function create(root) {
  const V = (...a) => new THREE.Vector3(...a);
  const PINK = { A: rgb(.36, .05, .30), B: rgb(.90, .22, .58), C: rgb(1., .62, .70), D: rgb(1., .96, .86) };
  const GOLD = { A: rgb(.40, .20, .04), B: rgb(.92, .58, .12), C: rgb(1., .84, .38), D: rgb(1., 1., .86) };
  const climb = t => V(0, TOP * easeOut(t / UP, 1.6), 0);
  const rise = [0, .03, .06, .09].map((d, j) => t => { const q = t - d; if (q < 0 || t > UP) return null; return { p: climb(q), v: V(0, 1, 0), s: .19 - j * .025, len: .3, heat: 1 - j * .22 }; });
  // stars on a sphere; each star and its tail are samples of the same path a little earlier
  const N = 18, path = (d, q) => { const e = (1 - Math.exp(-3.2 * q)) / 3.2; return V(0, TOP, 0).addScaledVector(d, 6.4 * e).add(V(0, -1.2 * q * q, 0)); };
  const stars = [];
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, y, Math.sin(a) * r);
    for (let j = 0; j < 4; j++) stars.push(t => { const q = t - UP - j * .028, n = (t - UP) / .62; if (q < 0 || n > 1) return null; if (n > .75 && j > 3 - (n - .75) * 16) return null;
      const p = path(d, q), p2 = path(d, q + .01); return { p, v: p2.sub(p), s: (j ? .16 - j * .02 : .22) * (1 - n * .3), len: j ? .3 : .2, heat: (1 - j * .2) * (1 - n * .55) }; }); }
  const flash = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, d = V(Math.cos(a), Math.sin(a) * .6, Math.sin(a));
    return t => { const q = t - UP, n = q / .1; if (q < 0 || n > 1) return null; return { p: V(0, TOP, 0).addScaledVector(d, .15), v: d, s: .2, len: .5 * (1 - n) + .15, heat: 1 }; }; });
  const B1 = new Bits(root, [...rise, ...flash], GOLD), B2 = new Bits(root, stars, PINK);
  return t => { B1.update(t); B2.update(t); };
}
