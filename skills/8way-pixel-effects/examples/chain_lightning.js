import { THREE, Bits, rgb, rng } from '8way-pixel-effects';
// Chain lightning: a bolt leaps from the hand to one target, then the next, then the next, each hop flashing a star before it snaps apart.
export const info = { title: 'Chain lightning', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.4, .95, 0], time: i => .012 + i * .026 };
const V = (...a) => new THREE.Vector3(...a);
// Jagged path from a to b: n segments pushed sideways at random
function jag(R, a, b, n, amp) {
  const d = b.clone().sub(a), u = d.clone().cross(Math.abs(d.y) > .9 * d.length() ? V(1, 0, 0) : V(0, 1, 0)).normalize(), w = d.clone().cross(u).normalize(), p = [a.clone()];
  for (let i = 1; i < n; i++) { const f = i / n, k = amp * Math.sqrt(Math.sin(Math.PI * f)); p.push(a.clone().addScaledVector(d, f).addScaledVector(u, (R() * 2 - 1) * k).addScaledVector(w, (R() * 2 - 1) * k)); }
  p.push(b.clone()); return p;
}
// Each segment is three nested boxes: dark rim, body, white core. MAX blending keeps the hottest.
function bolt(list, pts, s, on) {
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], m = a.clone().add(b).multiplyScalar(.5), v = b.clone().sub(a), L = v.length(), f0 = i / (pts.length - 1);
    for (const [k, h] of [[3, .08], [2.3, .38], [1.4, .7], [.55, 1]]) list.push(t => { const f = on(t, f0, i); if (!(f > .05)) return null; const w = s * k * f; return { p: m, v, s: w, len: L + w * .7, heat: h }; }); }
}
const MAXB = { blendEquation: THREE.MaxEquation, depthTest: false };

export function create(root) {
  const R = rng(3), C = { A: rgb(.03, .10, .32), B: rgb(.12, .45, .96), C: rgb(.45, .86, 1.), D: rgb(.95, 1., 1.) }, list = [];
  const P = [V(.35, 1.15, .15), V(1.4, .65, -1.2), V(2.4, 1.45, .2), V(1.2, .5, 1.3)], cut = Array.from({ length: 60 }, () => R());
  for (let k = 0; k < 3; k++) { const t0 = k * .08, t1 = t0 + .15;
    const live = (t, i) => { if (t < t0) return 0; const q = t - t1 - cut[(i + k * 17) % 60] * .07; return q < 0 ? 1 : 1 - q / .05; };
    // two shapes of the same hop flicker in turn
    for (let v = 0; v < 2; v++) bolt(list, jag(R, P[k], P[k + 1], 6, .34), .11, (t, f, i) => (Math.floor((t - t0) / .03) % 2 === v) ? live(t, i) : 0);
    // a star of short spikes where it lands
    for (let j = 0; j < 5; j++) { const a = j / 5 * 6.28 + R(), e = Math.acos(R() * 1.6 - .8), d = V(Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)).multiplyScalar(.45 + R() * .2);
      bolt(list, jag(R, P[k + 1], P[k + 1].clone().add(d), 2, .14), .085, (t, f, i) => { const q = t - t0 - .02; return q < 0 ? 0 : live(t, i + j * 3) * Math.min(1, q / .03 + .3); }); }
  }
  const B = new Bits(root, list, C, new THREE.BoxGeometry(1, 1, 1), MAXB);
  return t => B.update(t);
}
