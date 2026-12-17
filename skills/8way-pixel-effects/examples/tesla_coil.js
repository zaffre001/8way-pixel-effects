import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Tesla coil: a copper coil post throws crackling arcs from its crown in a new direction every few frames. Loops seamlessly.
export const info = { title: 'Tesla coil', place: 'caster', cell: 128, frames: 16, fps: 16, loop: true, center: [0, 1.0, 0], time: i => i / 16 };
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
  const R = rng(31), C = { A: rgb(.16, .08, .42), B: rgb(.50, .44, 1.), C: rgb(.80, .86, 1.), D: rgb(1., 1., 1.) }, list = [];
  const cu = { A: rgb(.22, .08, .04), B: rgb(.62, .30, .12), C: rgb(.92, .58, .28), D: rgb(1., .88, .62) };
  const add = g => root.add(solid(g, cu));
  add(new THREE.CylinderGeometry(.3, .38, .22, 8).translate(0, .11, 0));
  add(new THREE.CylinderGeometry(.11, .13, 1.15, 6).translate(0, .78, 0));
  for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(.21, .055, 4, 10).rotateX(Math.PI / 2).translate(0, .45 + i * .22, 0));
  add(new THREE.TorusGeometry(.3, .11, 5, 12).rotateX(Math.PI / 2).translate(0, 1.42, 0));
  add(new THREE.IcosahedronGeometry(.17, 0).translate(0, 1.5, 0));
  // eight arc directions per loop, each held two frames with a flicker in between
  for (let s = 0; s < 8; s++) for (const off of [0, 2.6]) { const a = s * 2.4 + off + R() * .6, r = 1.45 + R() * .45, y = .1 + R() * 1.5, o = V(Math.cos(a) * .32, 1.48, Math.sin(a) * .32), end = V(Math.cos(a) * r, y, Math.sin(a) * r);
    for (let v = 0; v < 2; v++) { const main = jag(R, o, end, 6, .26), on = t => { const k = Math.floor(t * 16 + 1e-4); return (k >> 1) === s && (k & 1) === v ? 1 : 0; };
      bolt(list, main, .09, on); const m = main[3], b = m.clone().add(V((R() - .5) * .9, (R() - .4) * .7, (R() - .5) * .9)); bolt(list, jag(R, m, b, 3, .12), .065, on); } }
  const B = new Bits(root, list, C, new THREE.BoxGeometry(1, 1, 1), MAXB);
  return t => B.update(t);
}
