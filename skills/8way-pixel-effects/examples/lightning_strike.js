import { THREE, Bits, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Lightning strike: a jagged bolt flickers down from the sky, a star cracks open on the ground, and forks crawl outward before everything snaps into pieces.
export const info = { title: 'Lightning strike', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, 1.15, 0], time: i => .01 + i * .03 };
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
export function create(root) {
  const R = rng(7), C = { A: rgb(.10, .05, .30), B: rgb(.40, .30, .96), C: rgb(.62, .86, 1.), D: rgb(.97, .99, 1.) }, list = [];
  const cut = Array.from({ length: 40 }, () => R());
  // Three flickering versions of the sky bolt, then the last one breaks apart
  for (let k = 0; k < 3; k++) {
    const top = V(-.5 + R() * .3, 3.0, -.6 + R() * .4), main = jag(R, top, V(0, 0, 0), 8, .42);
    const live = (t, f, i) => { const kk = Math.min(2, Math.floor(t / .055)); if (kk !== k) return 0; if (k < 2) return 1; const q = t - .2 - cut[i] * .14; return q < 0 ? 1 : 1 - q / .06; };
    bolt(list, main, .085, live);
    for (const j of [2, 4]) { const a = main[j], end = a.clone().add(V((R() - .5) * 1.4, -.7 - R() * .5, (R() - .5) * 1.4)); bolt(list, jag(R, a, end, 3, .2), .05, (t, f, i) => live(t, f, i + 9)); }
  }
  // Ground star: jagged rays shoot out, then crawling forks continue from their tips
  for (let r = 0; r < 7; r++) {
    const a = r / 7 * 6.28 + R() * .4, L = 1.0 + R() * .45, tip = V(Math.cos(a) * L, .03, Math.sin(a) * L), ray = jag(R, V(0, .03, 0), tip, 3, .12).map(p => (p.y = .03, p));
    bolt(list, ray, .055, (t, f, i) => { const q = t - .03 - f * .07; if (q < 0) return 0; const e = t - .26 - (1 - f) * .16; return e < 0 ? 1 : 1 - e / .07; });
    for (const s of [-1, 1]) { if (R() < .3) continue; const b = a + s * (.5 + R() * .4), end = tip.clone().add(V(Math.cos(b) * .55, 0, Math.sin(b) * .55)), fk = jag(R, tip, end, 3, .1).map(p => (p.y = .03, p));
      bolt(list, fk, .04, (t, f, i) => { const q = t - .12 - f * .14; if (q < 0) return 0; const e = t - .34 - f * .1; return e < 0 ? 1 : 1 - e / .07; }); }
  }
  // Chunky sparks kicked up where it lands
  const sp = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.28, v = V(Math.cos(a) * (1.4 + R()), 2.2 + R() * 1.5, Math.sin(a) * (1.4 + R()));
    return t => { const q = t - .05, n = q / .3; if (q < 0 || n > 1) return null; const p = v.clone().multiplyScalar(q); p.y -= 6 * q * q; return { p, v: V(v.x, v.y - 12 * q, v.z), s: .06 * (1 - n * .4), len: .14, heat: .9 - n * .5 }; }; });
  const B = new Bits(root, [...list, ...sp], C, new THREE.BoxGeometry(1, 1, 1), { blendEquation: THREE.MaxEquation, depthTest: false });
  return t => B.update(t);
}
