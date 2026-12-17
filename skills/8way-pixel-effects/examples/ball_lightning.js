import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Ball lightning: a dark crackling core flies forward while short arcs jump across its surface. Loops seamlessly.
export const info = { title: 'Ball lightning', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.12, 0, 0], time: i => i / 8 };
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
// Solid lit part: one tone per face, light fixed at the top left of the screen, dark back face one dot thicker behind
function solid(geo, C) {
  const m = new THREE.Mesh(geo, layer(C, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .66 : .93), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .036, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; const g = new THREE.Group(); g.add(o, m); return g;
}

export function create(root) {
  const R = rng(9), C = { A: rgb(.20, .03, .30), B: rgb(.72, .25, .96), C: rgb(.96, .66, 1.), D: rgb(1., .96, 1.) }, list = [], RAD = .52;
  root.add(solid(new THREE.IcosahedronGeometry(RAD, 1), { A: rgb(.05, .02, .10), B: rgb(.16, .07, .28), C: rgb(.34, .16, .52), D: rgb(.62, .42, .86) }));
  const dir = () => V(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize();
  // every frame gets its own arcs that hug the surface
  for (let s = 0; s < 8; s++) for (let j = 0; j < 3; j++) {
    const a = dir(), b = a.clone().addScaledVector(dir(), .9).normalize(), n = 4, pts = [];
    for (let i = 0; i <= n; i++) { const f = i / n; pts.push(a.clone().lerp(b, f).normalize().multiplyScalar(RAD + .04 + Math.sin(Math.PI * f) * (.16 + R() * .12) + (i % n ? (R() - .5) * .1 : 0))); }
    bolt(list, pts, .06, t => Math.floor(t * 8 + 1e-4) % 8 === s ? 1 : 0);
  }
  // chunks shed behind as it flies
  for (let i = 0; i < 4; i++) { const ph = i / 4, z = (R() - .5) * .5, y = (R() - .5) * .4;
    list.push(t => { const n = (ph + t) % 1; return { p: V(-.35 - n * .55, y * (1 - n), z * (1 - n)), v: V(-1, (R() - .5) * 0, .3), s: .07 * (1 - n) + .02, len: .12 * (1 - n) + .05, heat: .9 - n * .6 }; }); }
  const B = new Bits(root, list, C, new THREE.BoxGeometry(1, 1, 1), MAXB);
  return t => B.update(t);
}
