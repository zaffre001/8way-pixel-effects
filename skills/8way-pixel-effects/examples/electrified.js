import { THREE, Bits, rgb, rng } from '8way-pixel-effects';
// Electrified: short yellow arcs crawl and snap across the surface of a body, wrapping it front and back. Loops seamlessly.
export const info = { title: 'Electrified', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, split: .9, center: [0, .95, 0], time: i => i / 16 };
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
  const R = rng(41), C = { A: rgb(.32, .18, .02), B: rgb(.96, .78, .12), C: rgb(1., .96, .55), D: rgb(1., 1., 1.) }, list = [];
  const on = (y, a, r) => V(Math.cos(a) * r * 1.15, y, Math.sin(a) * r * 1.15);
  // each arc lives two frames: it crawls a little sideways on the second
  for (let s = 0; s < 16; s++) for (let j = 0; j < 3; j++) {
    const a0 = R() * 6.28, da = (R() < .5 ? -1 : 1) * (.2 + R() * .3), y0 = .15 + R() * 1.6, dy = (y0 > .95 ? -1 : 1) * (.55 + R() * .35), n = 4, rr = [];
    for (let i = 0; i <= n; i++) rr.push(i % n ? (R() - .3) * .18 : 0);
    for (let c = 0; c < 2; c++) { const sh = c * .35 * Math.sign(da), pts = [];
      for (let i = 0; i <= n; i++) { const f = i / n; pts.push(on(Math.min(1.85, Math.max(.08, y0 + dy * f + (i % n ? (R() - .5) * .14 : 0))), a0 + sh + da * f, .55 + rr[i] + Math.sin(Math.PI * f) * .12)); }
      bolt(list, pts, .11, t => (Math.floor(t * 16 + 1e-4) - s - c + 32) % 16 === 0 ? 1 : 0); }
  }
  // sparks snapping off the body
  for (let i = 0; i < 6; i++) { const ph = i / 6, a = R() * 6.28, y = .3 + R() * 1.3, v = on(.6 + R(), a, 1.2);
    list.push(t => { const n = (ph + t * 2) % 1; if (n > .45) return null; const p = on(y, a, .6).addScaledVector(v, n * .5); return { p, v, s: .07, len: .14, heat: .9 - n }; }); }
  const B = new Bits(root, list, C, new THREE.BoxGeometry(1, 1, 1), MAXB);
  return t => B.update(t);
}
