import { THREE, Bits, rgb, rng, easeOut } from '8way-pixel-effects';
// Shotgun blast: a wide cone of fat hot pellets fans out from the barrel while thick smoke puffs billow forward around the muzzle.
export const info = { title: 'Shotgun blast', place: 'caster', cell: 128, frames: 8, fps: 20, loop: false, center: [1.55, .95, 0], time: i => .015 + i * .03 };
export function create(root) {
  const V = (...a) => new THREE.Vector3(...a), R = rng(31), M = V(.35, 1.0, 0);
  const P = { A: rgb(.42, .13, .03), B: rgb(.93, .50, .10), C: rgb(1., .82, .34), D: rgb(1., .98, .82) };
  // Pellets on a cone: azimuth round the barrel, so E shows a vertical fan and S a ring
  const pel = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 + R() * .4, w = .42 + R() * .18, d = V(1, Math.sin(a) * w, Math.cos(a) * w).normalize(), sp = 13 + R() * 3, s = .16 + R() * .05;
    return t => { const n = t / .23; if (n > 1) return null; const p = M.clone().addScaledVector(d, .35 + sp * t * (1 - n * .3)); return { p, v: d, s: s * (1 - n * .45), len: .12 + .4 * (1 - n), heat: 1 - n * .55 }; }; });
  const fl = [V(1, 0, 0), V(.7, .6, 0), V(.7, -.6, 0), V(.7, 0, .6), V(.7, 0, -.6)].map((d, k) => { d.normalize(); const L = k ? .45 : .8;
    return t => t > .07 ? null : { p: M.clone().addScaledVector(d, L * .6), v: d, s: (k ? .2 : .32) * (1 - t * 9), len: L * (1 - t * 7), heat: 1 }; });
  const Bp = new Bits(root, [...pel, ...fl], P, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  const S = { A: rgb(.16, .15, .17), B: rgb(.40, .38, .40), C: rgb(.62, .60, .60), D: rgb(.82, .80, .78) };
  const puff = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2 + .3, s = .21 + R() * .05, b = .02 + R() * .03;
    return t => { const q = t - b, n = q / .2; if (q < 0 || n > 1) return null; const r = .25 + .35 * easeOut(n, 2);
      return { p: V(M.x + .35 + .6 * easeOut(n, 2), M.y + Math.sin(a) * r, Math.cos(a) * r), v: V(1, 0, 0), s: s * (n < .3 ? .6 + n * 1.3 : 1 - (n - .3) * .7), len: s * 1.6, heat: .8 - n * .4 }; }; });
  const Bs = new Bits(root, puff, S, new THREE.IcosahedronGeometry(1, 1)); Bs.mesh.renderOrder = 8;
  return t => { Bp.update(t); Bs.update(t); };
}
