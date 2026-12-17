import { THREE, Bits, rgb, rng, easeOut, clamp } from '8way-pixel-effects';
// Thunder clap: two flat fans of lightning swing in from the sides, slam together in front, and burst outward in a star of bolts.
export const info = { title: 'Thunder clap', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.0, .9, 0], time: i => .01 + i * .029 };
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
    for (const [k, h] of [[2.8, .08], [2, .45], [.8, 1]]) list.push(t => { const f = on(t, f0, i); if (!(f > .05)) return null; const w = s * k * f; return { p: m, v, s: w, len: L + w * .7, heat: h }; }); }
}
const MAXB = { blendEquation: THREE.MaxEquation, depthTest: false };

export function create(root) {
  const R = rng(17), C = { A: rgb(.30, .12, .02), B: rgb(.96, .60, .10), C: rgb(1., .90, .40), D: rgb(1., 1., .90) }, list = [], CLOSE = .13, HIT = V(1.25, 1.05, 0);
  const up = V(0, 1, 0), tmp = V(0, 0, 0);
  // fan ray points in the fan own frame: x along the fan axis, y across it
  for (const s of [-1, 1]) for (let r = 0; r < 5; r++) {
    const ang = (r / 4 - .5) * 1.1, L = 1.05 + R() * .2, loc = jag(R, V(0, 0, 0), V(Math.cos(ang) * L, Math.sin(ang) * L, 0), 4, .1), hinge = V(.15, 1.05, s * .4);
    const frame = t => { const th = (.25 + .75 * easeOut(clamp(t / CLOSE), 2)) * Math.PI / 2, ax = V(Math.sin(th), 0, s * Math.cos(th)), side = ax.clone().cross(up).multiplyScalar(s);
      const pp = up.clone().multiplyScalar(Math.cos(.7)).addScaledVector(side, Math.sin(.7)); return [ax, pp]; };
    for (let i = 0; i < loc.length - 1; i++) { const f0 = i / (loc.length - 1), cut = R();
      for (const [k, h] of [[2.8, .08], [2, .45], [.8, 1]]) list.push(t => { const q = t - CLOSE - .01 - cut * .05; const f = q < 0 ? 1 : 1 - q / .04; if (f < .05) return null;
        const [ax, pp] = frame(t), P = l => hinge.clone().addScaledVector(ax, l.x).addScaledVector(pp, l.y), a = P(loc[i]), b = P(loc[i + 1]), v = b.clone().sub(a), w = .06 * k * f;
        return { p: a.add(b).multiplyScalar(.5), v, s: w, len: v.length() + w * .7, heat: h }; }); }
  }
  // the burst where they meet
  for (let j = 0; j < 9; j++) { const a = j / 9 * 6.28 + R() * .3, e = (j % 3 - 1) * .75 + (R() - .5) * .3, d = V(Math.sin(e), Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e)).normalize().multiplyScalar(1.2 + R() * .4);
    d.y *= .85; bolt(list, jag(R, HIT, HIT.clone().add(d), 4, .16), .07, (t, f) => { const q = t - CLOSE - f * .06; if (q < 0) return 0; const e2 = t - .3 - (1 - f) * .12; return e2 < 0 ? 1 : 1 - e2 / .06; }); }
  const sp = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.28, v = V(.6 + R(), Math.sin(a) * 2.4, Math.cos(a) * 2.4);
    return t => { const q = t - CLOSE, n = q / .3; if (q < 0 || n > 1) return null; return { p: HIT.clone().addScaledVector(v, q), v, s: .065 * (1 - n * .4), len: .13, heat: .95 - n * .5 }; }; });
  const B = new Bits(root, [...list, ...sp], C, new THREE.BoxGeometry(1, 1, 1), MAXB);
  return t => B.update(t);
}
