import { THREE, Bits, rgb, rng } from '8way-pixel-effects';
// Spark dash: a zigzag of lightning is burned along the floor in a flash, then crumbles into chunks starting from where the dash began.
export const info = { title: 'Spark dash', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.05, .3, 0], time: i => .01 + i * .028 };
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
  const R = rng(23), C = { A: rgb(.28, .05, .22), B: rgb(.98, .30, .60), C: rgb(1., .74, .86), D: rgb(1., .98, 1.) }, list = [];
  const Z = [V(-.4, .05, 0), V(.25, .05, .6), V(.9, .05, -.55), V(1.55, .05, .55), V(2.15, .05, -.35), V(2.5, .05, 0)];
  // cut each leg into chunks so the trail breaks into pieces from behind
  const pts = []; Z.forEach((p, k) => { if (!k) return pts.push(p); const a = Z[k - 1], n = Math.max(2, Math.round(a.distanceTo(p) / .3)); for (let i = 1; i <= n; i++) pts.push(a.clone().lerp(p, i / n)); });
  const cut = pts.map(() => R()), NN = pts.length - 1;
  bolt(list, pts, .17, (t, f, i) => { if (t < f * .1) return 0; const q = t - .14 - f * .26 - cut[i] * .05; return q < 0 ? 1 : 1 - q / .05; });
  // small arcs crackling up from the trail
  for (let j = 0; j < 4; j++) { const i = Math.floor(R() * NN), b = pts[i], top = b.clone().add(V((R() - .5) * .4, .35 + R() * .35, (R() - .5) * .4)), f = i / NN;
    bolt(list, jag(R, b, top, 3, .1), .07, t => { const q = t - f * .1; return q < 0 || q > .09 + R() * 0 + (j % 3) * .03 ? 0 : 1; }); }
  // chunks flicked up as the trail breaks
  const sp = Array.from({ length: 6 }, (_, j) => { const i = Math.floor(R() * NN), o = pts[i], t0 = .14 + i / NN * .26, v = V((R() - .3) * 1.2, 1.4 + R() * 1.2, (R() - .5) * 1.4);
    return t => { const q = t - t0, n = q / .22; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y -= 5 * q * q; return { p, v, s: .17 * (1 - n * .5), len: .24, heat: .85 - n * .5 }; }; });
  const B = new Bits(root, [...list, ...sp], C, new THREE.BoxGeometry(1, 1, 1), MAXB);
  return t => B.update(t);
}
