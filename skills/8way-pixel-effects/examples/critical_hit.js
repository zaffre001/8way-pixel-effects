import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Critical hit: shards rush inward to a white flash, then two long crossed spikes stab out and snap into pieces.
export const info = { title: 'Critical hit', place: 'target', cell: 128, frames: 16, fps: 22, loop: false, center: [0, 1.0, 0], time: i => .01 + i * .03 };
const IN = .12;
export function create(root) {
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const U = { A: rgb(.28, .02, .18), B: rgb(.88, .10, .36), C: rgb(1., .52, .62), D: rgb(1., .97, .95) };
  const g = new THREE.Group(); g.position.y = 1.0; root.add(g);
  // Stage 1: shards converge from a sphere around the hit point
  const conv = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.28, d = V(RR(-.6, .6), Math.sin(a), Math.cos(a)).normalize(), b = RR(0, .03);
    return t => { const n = (t - b) / (IN - b); if (n < 0 || n >= 1) return null; const r = 1.6 * (1 - easeOut(n, 2));
      return { p: d.clone().multiplyScalar(r + .1), v: d, s: .09, len: .16 + .22 * n, heat: .5 + n * .5 }; }; });
  const flash = t => { const n = (t - IN + .03) / .1; if (n < 0 || n > 1) return null; const s = .5 * Math.sin(n * Math.PI) + .1; return { p: V(0, 0, 0), v: V(0, 1, 0), s, len: s, heat: 1 }; };
  // Stage 2: crossed spikes, each in three segments that separate when they break
  const spikes = [];
  // Two crosses, one facing the attacker and a shorter one side-on, so some X shows from every side
  [[.78, 0, 1, 1], [-.78, 0, 1, 1], [.78, 1, 0, .7], [-.78, 1, 0, .7]].forEach(([k, x, z, m], j) => { const d = V(Math.cos(k) * x, Math.sin(k), Math.cos(k) * z).normalize();
    for (const sg of [-1, 1]) for (let q = 0; q < 3; q++) spikes.push(t => { const n = (t - IN) / .08; if (n < 0) return null;
      const br = clamp((t - IN - .14) / .2); if (br >= 1) return null; const L = 1.7 * m * easeOut(n, 2), seg = L / 3, c = (q + .5) * seg + br * (q + 1) * .18;
      return { p: d.clone().multiplyScalar(sg * c), v: d, s: (.20 - q * .045) * (1 - br * .45) + .02 * (1 - n), len: seg * .62 * (1 - br * .35), heat: 1 - q * .12 - br * .55 - (j >> 1) * .15 }; }); });
  const B = new Bits(g, [...conv, flash, ...spikes], U);
  return t => B.update(t);
}
